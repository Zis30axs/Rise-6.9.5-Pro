<script setup lang="ts">
import { computed, nextTick, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { achievements, discoveries, talentTree } from '../runtime/talent-catalog';
import { available, earned, freshTalents, has } from '../runtime/talent-state';
import { nearbyFriends, talentOffers } from '../runtime/talent-world';
import { getAcademicMajor } from '../runtime/academics';
import { getBook } from '../runtime/book-reading';
import chart from './talent-chart.html?raw';
import { icons } from './talent-icons';
import TalentTreeNative from './TalentTreeNative.vue';
import { useNativeTalentTree } from './talent-tree-host';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ close: []; compose: [text: string] }>();
const frame = ref<HTMLIFrameElement>();
const owner = activeProtagonist(props.model.state);
const native = ref(props.model.mode === 'tavern' || useNativeTalentTree(window));
// Assemble the sandbox document only for a standalone desktop preview.
const desktopChart = computed(() => chart.replace('/*__TALENT_ICONS__*/{}', () => JSON.stringify(icons)));
const nativePane = ref<InstanceType<typeof TalentTreeNative>>();
const feedback = ref('');
let port: MessagePort | undefined;
let handshake: ReturnType<typeof setTimeout> | undefined;
const view = computed(snapshot);
function disconnect() {
  clearTimeout(handshake);
  handshake = undefined;
  if (port) {
    port.onmessage = null;
    port.onmessageerror = null;
    port.close();
    port = undefined;
  }
}
function showNative() {
  disconnect();
  native.value = true;
  nextTick(() => nativePane.value?.focusClose());
}
let lastSent: ShellModel['state'] | undefined;
// Vue reads these getters on demand. The standalone chart still receives a full snapshot.
// In particular, opening the native chart need not build the world roster for a social action.
const socialSuggestions = computed(() => {
  const s = props.model.state;
  const friends = has(s, 'introduce') || has(s, 'subtext') || has(s, 'company') ? nearbyFriends(s) : [];
  const conversation = friends.some((r) => r.person.id === s.scene?.encounterId);
  const suggestions: Record<string, string> = {};
  if (has(s, 'subtext') && conversation) suggestions.subtext = '我想就刚才没说完的那件事，再追问一句。';
  if (has(s, 'company') && conversation && s.talents?.used.company !== s.clock.day)
    suggestions.company = '我问对方愿不愿意和我出去走走，散散心。';
  if (has(s, 'introduce') && friends.length >= 2)
    suggestions.introduce =
      '我想介绍' + friends[0].person.name + '和' + friends[1].person.name + '认识，先问问两人的意思。';
  return suggestions;
});
const practices = computed(() => talentOffers(props.model.state, { includeCompany: false }));
const completedBooks = computed(() => {
  const { bookReading, talents } = props.model.state;
  return Object.entries(bookReading ?? {}).flatMap(([id, r]) =>
    r.completedAt === undefined
      ? []
      : [{ id, title: getBook(id)?.name, text: talents?.notes.find((n) => n.book === id)?.text }],
  );
});
function snapshot() {
  const s = props.model.state,
    p = s.talents ?? freshTalents(),
    major = s.academics?.majorId;
  return {
    receipt: s.journal.at(-1)?.text,
    field: major,
    label: major ? getAcademicMajor(major)?.name + '专业' : '待选专业',
    name: protagonistName(s, owner),
    earned: earned(p),
    points: available(p),
    nodes: talentTree(major).map((n) => ({ ...n, lit: p.unlocked.includes(n.key) })),
    obtained: p.milestones.map((id) => achievements[id]),
    awards: p.awards.map((a) => '第 ' + a.day + ' 天 · ' + a.reason),
    hidden: p.found.map((k) => discoveries[k]),
    get suggestions() { return socialSuggestions.value; },
    get offers() { return practices.value; },
    companyUsed: s.talents?.used.company === s.clock.day,
    research: p.research,
    aero: !!p.used.aero,
    get books() { return completedBooks.value; },
  };
}
function send(error = '', ack = '') {
  // Send a projection, never the Vue proxy, world save or host capabilities.
  lastSent = props.model.state;
  feedback.value = error;
  if (!port) return;
  try { port.postMessage(JSON.parse(JSON.stringify({ ...view.value, error, ack }))); }
  catch { showNative(); }
}
function handle(data: { action?: string; key?: string; use?: string; text?: string } | null) {
  const s = props.model.state;
  if (!data || typeof data !== 'object') return;
  if (data.action === 'ready') { clearTimeout(handshake); return; }
  if (data.action === 'close' || activeProtagonist(s) !== owner) {
    emit('close');
    return;
  }
  if (props.model.busy || props.model.interaction || props.model.switchingProtagonist) {
    send('请稍候再试。');
    return;
  }
  const key = String(data.key ?? '');
  if (data.action === 'compose') {
    const { suggestions } = view.value;
    const suggestion = Object.hasOwn(suggestions, key) ? suggestions[key] : undefined;
    if (suggestion) emit('compose', suggestion);
    else send('请先和身边的熟人交谈。');
    return;
  }
  const prior = props.model.state;
  if (data.action === 'learn' || data.action === 'refund') {
    props.actions.dispatch({ type: 'talent_edit', owner, command: { operation: data.action, key } });
  } else if (data.action === 'reset') {
    props.actions.dispatch({ type: 'talent_edit', owner, command: { operation: 'reset' } });
  } else if (data.action === 'use') {
    const offer = practices.value.find((o) => o.use === data.use);
    if (!offer || offer.blocked) {
      send(offer?.blocked || '这项活动暂时不可用。');
      return;
    }
    props.actions.dispatch({ type: 'talent_use', owner, use: offer.use });
  } else if (data.action === 'note' && typeof data.text === 'string') {
    props.actions.dispatch({ type: 'talent_note', owner, book: key, text: data.text });
  } else return;
  send(props.model.notice || (props.model.state === prior ? '这次操作未能保存。' : ''), data.action);
}
function connect() {
  disconnect();
  if (native.value) return;
  const content = frame.value?.contentWindow;
  if (!content) { showNative(); return; }
  try {
    const { port1, port2 } = new MessageChannel();
    port = port1;
    port.onmessage = ({ data }) => handle(data);
    port.onmessageerror = showNative;
    handshake = setTimeout(showNative, 1800);
    content.postMessage('uc-talents', '*', [port2]);
    send();
    frame.value?.focus();
  } catch { showNative(); }
}
watch(
  () => props.model.state,
  () => {
    if (activeProtagonist(props.model.state) !== owner) emit('close');
    else if (lastSent !== props.model.state) send();
  },
);
onMounted(() => {
  if (native.value) nativePane.value?.focusClose();
  else handshake = setTimeout(showNative, 2500);
});
onBeforeUnmount(disconnect);
</script>
<template>
  <TalentTreeNative v-if="native" ref="nativePane" :view="view" :feedback="feedback"
    :busy="model.busy || !!model.interaction || !!model.switchingProtagonist" @action="handle" />
  <iframe
    v-else
    ref="frame"
    title="天赋树"
    sandbox="allow-scripts"
    :srcdoc="desktopChart"
    @load="connect"
    style="
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
      z-index: 12000;
      background: #071421;
      pointer-events: auto;
    "
  />
</template>
