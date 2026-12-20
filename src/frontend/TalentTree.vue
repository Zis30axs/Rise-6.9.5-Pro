<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { achievements, discoveries, talentTree } from '../runtime/talent-catalog';
import { available, earned, freshTalents, has } from '../runtime/talent-state';
import { nearbyFriends, talentOffers } from '../runtime/talent-world';
import { getAcademicMajor } from '../runtime/academics';
import { getBook } from '../runtime/book-reading';
import TalentTreeNative from './TalentTreeNative.vue';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ close: []; compose: [text: string] }>();
const owner = activeProtagonist(props.model.state);
const panel = ref<InstanceType<typeof TalentTreeNative>>();
const busy = computed(() => props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const feedback = ref('');

// Keep social, practice and book lookups lazy on every host.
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
const view = computed(() => {
  const s = props.model.state,
    p = s.talents ?? freshTalents(),
    major = s.academics?.majorId;
  return {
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
    research: p.research,
    aero: !!p.used.aero,
    get books() { return completedBooks.value; },
  };
});

function handle(data: { action: string; key?: string; use?: string; text?: string }) {
  const s = props.model.state;
  if (data.action === 'close' || activeProtagonist(s) !== owner) {
    emit('close');
    return;
  }
  if (busy.value) {
    feedback.value = '请稍候再试。';
    return;
  }
  const key = String(data.key ?? '');
  if (data.action === 'compose') {
    const { suggestions } = view.value;
    const suggestion = Object.hasOwn(suggestions, key) ? suggestions[key] : undefined;
    if (suggestion) emit('compose', suggestion);
    else feedback.value = '请先和身边的熟人交谈。';
    return;
  }
  if (data.action === 'learn' || data.action === 'refund') {
    props.actions.dispatch({ type: 'talent_edit', owner, command: { operation: data.action, key } });
  } else if (data.action === 'reset') {
    props.actions.dispatch({ type: 'talent_edit', owner, command: { operation: 'reset' } });
  } else if (data.action === 'use') {
    const offer = practices.value.find((o) => o.use === data.use);
    if (!offer || offer.blocked) {
      feedback.value = offer?.blocked || '这项活动暂时不可用。';
      return;
    }
    props.actions.dispatch({ type: 'talent_use', owner, use: offer.use });
  } else if (data.action === 'note' && typeof data.text === 'string') {
    props.actions.dispatch({ type: 'talent_note', owner, book: key, text: data.text });
  } else return;
  feedback.value = props.model.notice || (props.model.state === s ? '这次操作未能保存。' : '');
}

watch(
  () => props.model.state,
  state => {
    if (activeProtagonist(state) !== owner) emit('close');
    else feedback.value = '';
  },
  // Clear the previous result before dispatch returns its new notice.
  { flush: 'sync' },
);
onMounted(() => panel.value?.focusClose());
</script>
<template>
  <TalentTreeNative ref="panel" :view="view" :feedback="feedback" :busy="busy" @action="handle" />
</template>
