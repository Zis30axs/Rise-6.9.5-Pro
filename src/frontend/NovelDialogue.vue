<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import StoryText from './StoryText';
import { speakerKey } from './reading-preferences';
import { speakerCover } from './novel-speaker-cover';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import type { MapAvatarIdentity } from './map-character-avatar';
import { parseNovelDialogue, type NovelSegment, type NovelSpeakerDetails } from './novel-dialogue';
import { storyDisplayText } from './story-text';
import { isUnidentifiedNovelSpeaker, novelPortraitFocus, resolveNovelReadingStage, type NovelReadingStage } from './novel-portrait-focus';
import { novelInvitationPortraitFocus, type NovelInvitationPortraitPair, type NovelInvitationPortraitFocus } from './novel-invitation-portraits';
import { protagonistNames } from '../runtime/protagonist-world';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import type { WorldState } from './types';
import {
  resolveReadingCursor,
  saveNovelReadingProgress,
} from './novel-reading-progress';

const props = defineProps<{
  entries: WorldState['story'];
  readOnly?: boolean;
  busy: boolean;
  rerollEntryId?: string;
  storyBranches?: boolean;
  rerolling?: boolean;
  rerollDisabled?: boolean;
  active: boolean;
  autoBlocked?: boolean;
  protagonist: string;
  protagonistId?: ProtagonistId | string;
  memoryScope?: string;
  recognizesSpeaker: (speaker: string) => boolean;
  speakerAvatar?: (speaker: string, viewpoint: string) => MapAvatarIdentity;
  readSpeakerDetails?: (speaker: MapAvatarIdentity, entryId: string, viewpoint: string, label: string) => NovelSpeakerDetails;
  invitationPair?: NovelInvitationPortraitPair | null;
  stageCapacity?: 1 | 2 | 3;
  focusTarget?: { id: string; token: number };
}>();

const emit = defineEmits<{
  segment: [segment: ViewingRow];
  focus: [focus: { speaker: string; emotion: string; dimmed: boolean }];
  invitationFocus: [focus: NovelInvitationPortraitFocus | null];
  stageFocus: [stage: NovelReadingStage | null];
  history: [];
  edit: [entryId: string];
  summary: [entryId: string];
  reroll: [entryId: string];
  fork: [entryId: string];
  switchSide: [target: ProtagonistId];
  message: [contactId: string];
  profile: [personId: string];
}>();

type ViewingRow = NovelSegment & { id: string; entryId: string; viewpoint: string; choiceTargets?: ProtagonistId[] };
const cursor = ref(0);
const rows = computed<ViewingRow[]>(() => props.entries.flatMap(entry => {
  const segments: ViewingRow[] = [];
  const add = (segment: NovelSegment, choiceTargets?: ProtagonistId[], viewpoint = props.protagonist) => {
    segments.push({ ...segment, id: `${entry.id}:${segments.length}`, entryId: entry.id, viewpoint,
      ...(choiceTargets ? { choiceTargets } : {}) });
  };
  if (entry.role === 'user') {
    add({ speaker: '你的行动', emotion: '平静', text: entry.text });
    return segments;
  }
  for (const segment of parseNovelDialogue(storyDisplayText(entry.text))) add(segment);
  if (!entry.otherSideBeats?.length) return segments;
  for (const beat of entry.otherSideBeats) {
    const viewpoint = protagonistNames[beat.protagonists[0]!];
    add({ speaker: '', emotion: '平静',
      text: `与此同时 · ${beat.protagonists.map(id => protagonistNames[id]).join('、')}` }, undefined, viewpoint);
    for (const segment of parseNovelDialogue(storyDisplayText(beat.text))) add(segment, undefined, viewpoint);
  }
  const targets = [...new Set(entry.otherSideBeats.flatMap(beat => beat.protagonists))];
  add({ speaker: '', emotion: '平静', text: '这一侧的故事已发生。回到现在，还是继续另一位主角的视角？' }, targets);
  add({ speaker: '', emotion: '平静', text: `镜头回到${props.protagonist}。` });
  if (entry.returnStory) for (const segment of parseNovelDialogue(storyDisplayText(entry.returnStory))) add(segment);
  return segments;
}));

const current = computed(() => rows.value[cursor.value]);
const turnPosition = computed(() => {
  const row = current.value;
  if (!row) return { current: 0, total: 0, percent: 0 };
  let start = cursor.value;
  while (start > 0 && rows.value[start - 1]?.entryId === row.entryId) start--;
  let end = cursor.value;
  while (end + 1 < rows.value.length && rows.value[end + 1]?.entryId === row.entryId) end++;
  const total = end - start + 1;
  const step = cursor.value - start + 1;
  const percent = total <= 1 ? 100 : ((step - 1) / (total - 1)) * 100;
  return { current: step, total, percent };
});
const currentIsReply = computed(() => props.entries.some(entry => entry.id === current.value?.entryId && entry.role === 'assistant'));
const speakerAvatar = computed(() => {
  const row = current.value;
  const speaker = row?.speaker.trim();
  if (!row || !speaker || /^(旁白|叙述|narrator|你的行动)$/i.test(speaker) || isUnidentifiedNovelSpeaker(speaker)) return null;
  return props.speakerAvatar?.(speaker, row.viewpoint) ?? { name: speaker };
});
const cover = ref<ReturnType<typeof speakerCover>>();
const cleanCover = ref(false);
const speakerDialog = ref<HTMLDialogElement>();
const speakerDetails = ref<NovelSpeakerDetails>({});

function openSpeakerDetails(event: MouseEvent) {
  const row = current.value;
  const speaker = speakerAvatar.value;
  const dialog = speakerDialog.value;
  if (props.readOnly || !row || !speaker || !props.active || !dialog || dialog.open) return;
  cover.value = speakerCover(speaker);
  cleanCover.value = false;
  dialog.scrollTop = 0;
  speakerDetails.value = props.readSpeakerDetails?.(speaker, row.entryId, row.viewpoint, row.speaker.trim()) ?? {};
  (event.currentTarget as HTMLButtonElement).focus({ preventScroll: true });
  dialog.showModal();
}

function closeSpeakerDetails(): boolean {
  if (!speakerDialog.value?.open) return false;
  speakerDialog.value.close();
  cover.value = undefined;
  speakerDetails.value = {};
  return true;
}

const speakerOutfit = computed(() => speakerDetails.value.outfit?.map(detail => detail.text.trim()).filter(Boolean).join(' · ') ?? '');
const speakerAffinityWidth = computed(() => `${Math.max(0, Math.min(100, speakerDetails.value.affinity ?? 0))}%`);
const speakerHasBody = computed(() => {
  const details = speakerDetails.value;
  return details.affinity !== undefined || !!details.presence || !!speakerOutfit.value || !!details.innerThought || !!details.items?.length;
});

function messageSpeaker() {
  const contactId = speakerDetails.value.contactId;
  if (!contactId) return;
  closeSpeakerDetails();
  emit('message', contactId);
}

function openSpeakerProfile() {
  const personId = speakerDetails.value.relationsId;
  if (!personId) return;
  closeSpeakerDetails();
  emit('profile', personId);
}

const speechBox = ref<HTMLButtonElement>();
watch(() => current.value?.id, () => {
  // A long paragraph can be scrolled independently. Always start the new one at its first line.
  if (speechBox.value) speechBox.value.scrollTop = 0;
}, { flush: 'post' });

const turnSheet = ref<HTMLDialogElement>();
function openTurnSheet(event: MouseEvent) {
  if (!turnSheet.value || turnSheet.value.open) return;
  (event.currentTarget as HTMLButtonElement).focus({ preventScroll: true });
  turnSheet.value.showModal();
}
function closeTurnSheet() {
  if (!turnSheet.value?.open) return false;
  turnSheet.value.close();
  return true;
}
watch([() => current.value?.id, () => props.active, () => props.memoryScope, () => props.protagonist], closeTurnSheet);
// Do not reveal characters in unread lines via the colour picker.
function readSpeakers() {
  const seen = new Set<string>();
  for (let i = cursor.value; i >= 0; i--) {
    const row = rows.value[i];
    if (!row || !row.speaker) continue;
    const key = speakerKey(row.speaker, row.viewpoint);
    if (key) seen.add(key);
  }
  return Array.from(seen);
}
defineExpose({ closeSpeakerDetails, closeTurnSheet, stopAuto, readSpeakers });
watch([current, () => props.active, () => props.memoryScope, () => props.protagonist], closeSpeakerDetails);

// A text edit can reduce the number of dialogue segments without changing entry IDs.
watch(() => rows.value.length, count => {
  if (count && cursor.value >= count) cursor.value = count - 1;
});
const sideChoice = computed(() => current.value?.choiceTargets ?? null);
const canAdvance = computed(() => cursor.value < rows.value.length - 1);
const portraitFocus = computed(() => novelPortraitFocus(rows.value, cursor.value, current.value?.viewpoint ?? props.protagonist, props.recognizesSpeaker));
const readingStage = computed(() => resolveNovelReadingStage(rows.value, cursor.value, props.recognizesSpeaker, speakerKey, props.stageCapacity ?? 2));
const invitationFocus = computed(() => props.invitationPair ? novelInvitationPortraitFocus(rows.value, cursor.value, props.invitationPair) : null);

const currentProtagonistKey = computed(() => props.protagonistId || props.protagonist);

// Only move the local reading cursor. Never submit an action or answer a choice.
const auto = ref(false);
const autoAvailable = computed(() => props.active && !props.busy && !props.autoBlocked
  && canAdvance.value && !sideChoice.value);
function stopAuto() { auto.value = false; }
watch([rows, currentProtagonistKey, () => props.memoryScope, () => props.focusTarget], stopAuto);
watch([auto, autoAvailable, current], ([playing, available, row], _, onCleanup) => {
  if (!playing) return;
  const box = speechBox.value;
  const doc = box?.ownerDocument;
  if (!available || !row || !box || !doc || doc.hidden) return stopAuto();
  const delay = Math.max(2400, 1050 + Array.from(row.text).length * 155);
  const timer = setTimeout(() => {
    // Let the reader finish long, independently scrollable paragraphs at their own pace.
    if (!auto.value || !autoAvailable.value || doc.hidden || row !== current.value
      || box.scrollHeight > box.clientHeight + box.scrollTop + 2) return stopAuto();
    advance();
  }, delay);
  doc.addEventListener('visibilitychange', stopAuto);
  onCleanup(() => {
    clearTimeout(timer);
    doc.removeEventListener('visibilitychange', stopAuto);
  });
}, { flush: 'post' });

let lastKnownLatestEntryId: string | null = null;
let lastKnownProtagonistKey = currentProtagonistKey.value;
let lastKnownScope = props.memoryScope;

watch(() => rows.value.length, count => {
  if (cursor.value >= count) { cursor.value = Math.max(0, count - 1); persistCurrentProgress(); }
});
function persistCurrentProgress() {
  const row = current.value;
  if (!row || props.readOnly) return;
  saveNovelReadingProgress(props.memoryScope, currentProtagonistKey.value, {
    entryId: row.entryId,
    segmentId: row.id,
    segmentIndex: cursor.value,
    completed: cursor.value >= rows.value.length - 1,
    updatedAt: Date.now(),
  });
}

function syncCursor() {
  if (props.readOnly) { cursor.value=0;return; }
  const heroChanged = currentProtagonistKey.value !== lastKnownProtagonistKey;
  const scopeChanged = props.memoryScope !== lastKnownScope;

  if (heroChanged || scopeChanged) {
    lastKnownLatestEntryId = null;
    lastKnownProtagonistKey = currentProtagonistKey.value;
    lastKnownScope = props.memoryScope;
    emittedSegment = '';
  }

  const nextCursor = resolveReadingCursor({
    rows: rows.value,
    entries: props.entries,
    scope: props.memoryScope,
    protagonistId: currentProtagonistKey.value,
    lastKnownLatestEntryId,
    switchedHero: heroChanged,
  });

  cursor.value = nextCursor;
  lastKnownLatestEntryId = props.entries.at(-1)?.id ?? null;
  persistCurrentProgress();
}

watch(
  [() => props.entries.at(-1)?.id, currentProtagonistKey, () => props.memoryScope],
  () => {
    syncCursor();
  },
  { immediate: true }
);

watch(() => props.focusTarget, target => {
  if (!target) return;
  const start = rows.value.findIndex(row => row.entryId === target.id);
  if (start >= 0) {
    cursor.value = start;
    persistCurrentProgress();
  }
}, { immediate: true });

let emittedSegment = '';
watch([current, portraitFocus, invitationFocus, readingStage, () => props.active], ([row, focus, doubleFocus, stage, active]) => {
  if (active) { emit('focus', focus); emit('invitationFocus', doubleFocus); emit('stageFocus', stage); }
  else emit('stageFocus', null);
  if (!active) { emittedSegment = ''; return; }
  if (!row || row.id === emittedSegment) return;
  emittedSegment = row.id;
  emit('segment', row);
}, { immediate: true });

function advance() {
  if (canAdvance.value) {
    cursor.value++;
    persistCurrentProgress();
  }
}

function retreat() {
  if (cursor.value > 0) {
    cursor.value--;
    persistCurrentProgress();
  }
}
let lastWheelStepAt = 0;

function onDialogueWheel(event: WheelEvent) {
  stopAuto();
  const textBox = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('.novel-dialogue-text');
  if (textBox && textBox.scrollHeight > textBox.clientHeight + 2) {
    const canScrollUp = event.deltaY < 0 && textBox.scrollTop > 0;
    const canScrollDown = event.deltaY > 0 && textBox.scrollTop + textBox.clientHeight < textBox.scrollHeight - 1;
    if (canScrollUp || canScrollDown) return;
  }
  if (sideChoice.value || Math.abs(event.deltaY) < 6) return;
  const now = Date.now();
  if (now - lastWheelStepAt < 280) {
    event.preventDefault();
    return;
  }
  if (event.deltaY < 0 && cursor.value > 0) {
    event.preventDefault();
    lastWheelStepAt = now;
    retreat();
  } else if (event.deltaY > 0 && canAdvance.value) {
    event.preventDefault();
    lastWheelStepAt = now;
    advance();
  }
}
</script>

<template>
  <div class="novel-dialogue" data-novel-dialogue :data-segment="cursor" :data-segment-count="rows.length"
    :data-speaker="current?.speaker ?? ''" :data-emotion="current?.emotion ?? ''" @wheel="onDialogueWheel">
    <svg class="letter-seal" viewBox="0 0 220 128" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linejoin="round">
      <g transform="rotate(-14 114 64)">
        <path d="M3 33q24 12 45 3t38 1m-83 6q24 12 45 3t38 1M3 53q24 12 45 3t38 1M3 63q24 12 45 3t38 1"/>
        <circle cx="139" cy="67" r="57" stroke-width="2.5"/><circle cx="139" cy="67" r="53"/><circle cx="139" cy="67" r="43" stroke-dasharray="2 3"/>
        <path d="M117 85l6-44h16l6 44m-23-32h18l1 7h-20zm-1-16h22v5h-22zm4 0V27h14v10m-16-10 9-6 9 6zM131 21v-4m0 10v10m0 36v8M103 84q11-4 24 0t22 0 25 0M108 90q10-4 19 0t22 0 21 0m-55 6q7-3 15 0t17 0 15 0M143 66q8-6 15 0 4-7 12-7m-24-10q5-2 8 3 2-5 7-5"/>
        <circle cx="162" cy="71" r="6"/><path d="M183 47q14 9 40 3m-40 7q14 9 40 3m-40 7q14 9 40 3m-40 7q14 9 40 3"/>
      </g>
    </svg>
    <div class="novel-reader-head">
      <div class="novel-speaker-line">
        <button v-if="speakerAvatar && !readOnly" type="button" class="speaker-nameplate" :aria-label="`查看${current?.speaker}的人物详情`"
          aria-haspopup="dialog" @click.stop="openSpeakerDetails">
          <span class="novel-speaker-avatar"><MapCharacterAvatar v-bind="speakerAvatar" /></span>
          <span class="novel-speaker">{{ current?.speaker }}</span>
        </button>
        <span v-else class="speaker-nameplate">
          <svg class="paper-plane" viewBox="0 0 55 40" aria-hidden="true">
            <path d="M3 10 51 3 20 22Z" fill="#fff9d4"/><path d="m20 22 3 14 28-33Z" fill="#e49c41"/>
            <path d="M23 36 29 25 51 3Z" fill="#fff2b5"/><path d="m23 23 17 8L51 3Z" fill="#ffd475"/>
            <path d="M.5 21 11 24M8 31l6 1" stroke="#fffde8" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
          <span class="novel-speaker">{{ current?.speaker || '旁白' }}</span>
        </span>
      </div>
      <div class="reading-actions">
        <slot />
        <button type="button" class="story-history" aria-label="全文回看" @click="emit('history')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v5h5M4 9a8.5 8.5 0 1 1 .2 7M12 7v5l3.5 2"/></svg><span>回看</span>
        </button>
        <button type="button" class="story-auto" aria-label="自动阅读" :aria-pressed="auto" :disabled="!autoAvailable" @click="auto = !auto">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="auto ? 'M8 5v14m8-14v14' : 'M6 4v16l13-8z'" /></svg>
          <span>{{ auto ? '暂停' : '自动' }}</span>
        </button>
        <button v-if="current && !readOnly" type="button" class="story-turn-open" aria-label="本轮操作" aria-haspopup="dialog" @click="openTurnSheet">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h.1M12 12h.1M20 12h.1" stroke-width="4"/></svg>
        </button>
      </div>
    </div>
    <button ref="speechBox" type="button" class="novel-dialogue-text" aria-label="点击推进剧情" :disabled="!canAdvance || !!sideChoice" @click="advance">
      <span class="novel-speech" aria-live="polite">
        <StoryText :text="current?.text || '故事即将开始。'" :speaker="current?.speaker" :viewpoint="current?.viewpoint" />
      </span>
    </button>
    <div v-if="sideChoice" class="other-side-choices" data-other-side-choices aria-label="旁线视角选择">
      <button type="button" data-side-continue @click="advance">继续{{ protagonist }}的视角</button>
      <button v-for="target in sideChoice" :key="target" type="button" :data-side-target="target"
        @click="emit('switchSide', target)">切换到{{ protagonistNames[target] }}的视角</button>
    </div>
    <div class="novel-dialogue-controls">
      <button type="button" :disabled="cursor === 0" aria-label="上一句剧情" @click="retreat">上一句</button>
      <div v-if="turnPosition.total" class="story-position" aria-hidden="true">
        <i><b :style="{ width: `${turnPosition.percent}%` }" /></i>
        <span>{{ turnPosition.current }} / {{ turnPosition.total }}</span>
      </div>
      <button v-if="!sideChoice" type="button" :disabled="!canAdvance" aria-label="下一句剧情" @click="advance">{{ canAdvance ? '下一句' : busy ? '等待下一段…' : '本段已读完' }}</button>
    </div>
    <dialog v-if="!readOnly" ref="turnSheet" class="story-sheet story-turn-sheet" aria-label="本轮操作"
      @cancel.prevent="closeTurnSheet" @click.self="closeTurnSheet" @wheel.stop>
      <section>
        <header><strong>本轮操作</strong><button type="button" autofocus aria-label="关闭本轮操作" @click="closeTurnSheet">×</button></header>
        <div class="story-turn-actions">
          <button v-if="current" type="button" :disabled="busy" aria-label="编辑本条剧情消息" @click="closeTurnSheet(); emit('edit', current.entryId)">编辑本条</button>
          <button v-if="current && currentIsReply" type="button" data-summary-open :disabled="busy" aria-label="查看或修改本轮总结" @click="closeTurnSheet(); emit('summary', current.entryId)">本轮总结</button>
          <button v-if="current && currentIsReply && (storyBranches || current.entryId === rerollEntryId)" type="button" data-story-reroll :disabled="busy || rerollDisabled"
            aria-label="重写本轮剧情并重新结算" @click="closeTurnSheet(); emit('reroll', current.entryId)">{{ rerolling ? '重写中…' : '重写本轮' }}</button>
          <button v-if="storyBranches && current && currentIsReply" type="button" data-story-fork :disabled="busy"
            @click="closeTurnSheet(); emit('fork', current.entryId)">从本轮开分支</button>
        </div>
      </section>
    </dialog>
    <dialog ref="speakerDialog" class="novel-speaker-dialog" :aria-label="`${current?.speaker}的人物详情`"
      @cancel.prevent="closeSpeakerDetails" @click.self="closeSpeakerDetails" @wheel.stop>
      <section class="novel-speaker-card">
        <header class="speaker-cover" :class="{ 'clean-cover': cleanCover }">
          <img v-if="cover" :src="cover.src" :data-speaker-cover="cover.key" alt="" decoding="async" />
          <button type="button" class="speaker-close" autofocus aria-label="关闭人物详情" @click="closeSpeakerDetails">×</button>
          <button type="button" class="speaker-view" aria-label="查看完整横图" :aria-pressed="cleanCover" @click="cleanCover = !cleanCover">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path v-if="cleanCover" d="m3 3 18 18"/></svg>
          </button>
          <h2>{{ speakerAvatar?.name || current?.speaker }}</h2>
        </header>
        <p v-if="speakerDetails.subtitle" class="speaker-subtitle" data-speaker-subtitle>{{ speakerDetails.subtitle }}</p>
        <div v-if="speakerHasBody" class="novel-speaker-card-body">
          <p v-if="speakerDetails.affinity !== undefined || speakerDetails.presence" class="novel-speaker-status" data-speaker-status>
            <template v-if="speakerDetails.affinity !== undefined">
              <span>好感</span>
              <b>{{ speakerDetails.affinity }}</b>
              <span class="novel-speaker-affinity" aria-hidden="true"><i :style="{ width: speakerAffinityWidth }" /></span>
            </template>
            <span v-if="speakerDetails.presence" class="novel-speaker-presence">{{ speakerDetails.presence }}</span>
          </p>
          <section v-if="speakerOutfit">
            <h3>衣着</h3>
            <p class="novel-speaker-outfit">{{ speakerOutfit }}</p>
          </section>
          <section v-if="speakerDetails.innerThought">
            <h3>内心戏</h3>
            <p class="novel-speaker-thought dialogue-paper"><StoryText :text="speakerDetails.innerThought" :speaker="current?.speaker" :viewpoint="current?.viewpoint" /></p>
          </section>
          <section v-if="speakerDetails.items?.length" data-speaker-items>
            <h3>随身物品</h3>
            <ul class="novel-speaker-items">
              <li v-for="item in speakerDetails.items" :key="item.itemId">{{ item.name }}<template v-if="item.quantity > 1"> ×{{ item.quantity }}</template></li>
            </ul>
          </section>
        </div>
        <div v-if="speakerDetails.contactId || speakerDetails.relationsId" class="novel-speaker-actions">
          <button v-if="speakerDetails.contactId" type="button" data-speaker-message @click="messageSpeaker">发短信</button>
          <button v-if="speakerDetails.relationsId" type="button" data-speaker-profile @click="openSpeakerProfile">完整档案</button>
        </div>
      </section>
    </dialog>
  </div>
</template>
