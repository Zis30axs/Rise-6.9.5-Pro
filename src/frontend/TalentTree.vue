<script setup lang="ts">
import { ref, onBeforeUnmount, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { achievements, discoveries, talentTree } from '../runtime/talent-catalog';
import { available, earned, freshTalents, has } from '../runtime/talent-state';
import { nearbyFriends, talentOffers } from '../runtime/talent-world';
import { getAcademicMajor } from '../runtime/academics';
import { getBook } from '../runtime/book-reading';
import chart from './talent-chart.html?raw';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ close: []; compose: [text: string] }>();
const frame = ref<HTMLIFrameElement>();
const owner = activeProtagonist(props.model.state);
let port: MessagePort | undefined;
let lastSent: ShellModel['state'] | undefined;
function snapshot() {
  const s = props.model.state,
    p = s.talents ?? freshTalents(),
    major = s.academics?.majorId;
  const friends = has(s, 'introduce') || has(s, 'subtext') || has(s, 'company') ? nearbyFriends(s) : [];
  const conversation = friends.some((r) => r.person.id === s.scene?.encounterId);
  const suggestions: Record<string, string> = {};
  if (has(s, 'subtext') && conversation) suggestions.subtext = '我想就刚才没说完的那件事，再追问一句。';
  if (has(s, 'company') && conversation && s.talents?.used.company !== s.clock.day)
    suggestions.company = '我问对方愿不愿意和我出去走走，散散心。';
  if (has(s, 'introduce') && friends.length >= 2)
    suggestions.introduce =
      '我想介绍' + friends[0].person.name + '和' + friends[1].person.name + '认识，先问问两人的意思。';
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
    suggestions,
    offers: talentOffers(s).filter((o) => o.use !== 'company'),
    companyUsed: s.talents?.used.company === s.clock.day,
    research: p.research,
    aero: !!p.used.aero,
    books: Object.entries(s.bookReading ?? {}).flatMap(([id, r]) =>
      r.completedAt === undefined
        ? []
        : [{ id, title: getBook(id)?.name, text: p.notes.find((n) => n.book === id)?.text }],
    ),
  };
}
function send(error = '', ack = '') {
  // Send a projection, never the Vue proxy, world save or host capabilities.
  lastSent = props.model.state;
  port?.postMessage(JSON.parse(JSON.stringify({ ...snapshot(), error, ack })));
}
function handle({ data }: MessageEvent) {
  const s = props.model.state;
  if (!data || typeof data !== 'object') return;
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
    const { suggestions } = snapshot();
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
    const offer = talentOffers(s).find((o) => o.use === data.use && o.use !== 'company');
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
  port?.close();
  const { port1, port2 } = new MessageChannel();
  port = port1;
  port.onmessage = handle;
  frame.value?.contentWindow?.postMessage('uc-talents', '*', [port2]);
  send();
  frame.value?.focus();
}
watch(
  () => props.model.state,
  () => {
    if (activeProtagonist(props.model.state) !== owner) emit('close');
    else if (lastSent !== props.model.state) send();
  },
);
onBeforeUnmount(() => port?.close());
</script>
<template>
  <iframe
    ref="frame"
    title="天赋树"
    sandbox="allow-scripts"
    :srcdoc="chart"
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
