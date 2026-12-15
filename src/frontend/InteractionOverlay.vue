<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import TransitProgress from './TransitProgress.vue';
import HomeFloorPlan from './HomeFloorPlan.vue';
import TravelControls from './TravelControls.vue';
import { diningMenu } from '../runtime/dining';
import { diningPicture } from './dining-art';
import ConsumableEffect from './ConsumableEffect.vue';
import { travelSprite } from './travel-art/cast';
import { protagonistNames } from '../runtime/protagonist-world';

const props = defineProps<{ model: ShellModel; actions: ShellActions; inline?: boolean }>();
const emit = defineEmits<{ met: [] }>();
const anchor = ref<HTMLElement>();
const dialog = ref<HTMLElement>();
const interaction = computed(() => props.model.interaction);
const walking = computed(() => interaction.value?.phase === 'progress' ? interaction.value.journey?.indoor : undefined);
const actor = computed(() => {
  const scene = interaction.value?.journey?.scene;
  return !props.inline && scene && travelSprite(scene.actor) ? scene.actor : undefined;
});
const eating = computed(() => interaction.value?.phase === 'progress' && interaction.value.eating);
const progress = computed(() => Math.round(Math.max(0, Math.min(100, interaction.value?.progress ?? 0))));
let previousFocus: HTMLElement | null = null;
let previousReplyId = '';
watch(() => interaction.value?.phase, async (phase, previous) => {
  if (phase && !previous) {
    previousReplyId = props.model.state.story.filter(entry => entry.role === 'assistant').at(-1)?.id ?? '';
    const root = anchor.value?.getRootNode() as ShadowRoot | Document | undefined;
    const active = root?.activeElement ?? anchor.value?.ownerDocument.activeElement;
    previousFocus = active && typeof (active as HTMLElement).focus === 'function' ? active as HTMLElement : null;
  }
  await nextTick();
  if (!phase) {
    const latestReplyId = props.model.state.story.filter(entry => entry.role === 'assistant').at(-1)?.id ?? '';
    if (latestReplyId === previousReplyId && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null; previousReplyId = ''; return;
  }
  if (phase === 'choice' || phase === 'error' || phase === 'sighting') dialog.value?.querySelector<HTMLElement>('[data-interaction-reject]')?.focus({ preventScroll: true });
  else dialog.value?.focus({ preventScroll: true });
}, { immediate: true });
function meet() {
  if (!props.actions.answerTraveler?.(true)) return;
  previousFocus = null;
  emit('met');
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault(); event.stopPropagation();
    if (interaction.value?.meeting) props.actions.answerTraveler?.(false);
    else props.actions.cancelInteraction?.();
    return;
  }
  if (props.inline || event.key !== 'Tab' || !dialog.value) return;
  const controls = Array.from(dialog.value.querySelectorAll<HTMLElement>('button:not(:disabled)'));
  const first = controls[0], last = controls.at(-1);
  if (!first || !last) { event.preventDefault(); return; }
  if (event.shiftKey && (event.target === first || event.target === dialog.value)) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && (event.target === last || event.target === dialog.value)) { event.preventDefault(); first.focus(); }
}
onBeforeUnmount(() => { previousFocus = null; });
</script>

<template>
  <div ref="anchor" style="display: contents">
  <div v-if="interaction" :data-travel="actor" :data-indoor="walking?.actor" :class="inline ? 'interaction-inline' : 'interaction-overlay'" :data-interaction-overlay="inline ? undefined : ''" :data-interaction-phase="interaction.phase">
    <section ref="dialog" class="interaction-dialog" :role="inline ? 'group' : 'dialog'" :aria-modal="inline ? undefined : true" aria-labelledby="uc-interaction-heading" tabindex="-1" @keydown="keydown">
      <template v-if="walking">
        <h2 id="uc-interaction-heading" class="sr-only">{{ interaction.label }}</h2>
        <HomeFloorPlan :room-id="walking.rooms[0]" :busy="true" :state="model.state"
          :walk="walking" :elapsed="interaction.travelProgress ?? 0" :protagonist="walking.actor">
          <template #controls>
            <TravelControls :speed="interaction.travelSpeed ?? 1" @speed="actions.setTravelSpeed?.($event)" @skip="actions.skipTravel?.()" />
            <button type="button" aria-label="取消本次移动" data-interaction-cancel @click="actions.cancelInteraction?.()">×</button>
          </template>
        </HomeFloorPlan>
      </template>
      <template v-else>
      <header :class="{ 'travel-controls': actor }">
        <small v-if="!actor">{{ interaction.tableSettlement?'这桌账单':'此刻的行动' }}</small>
        <TravelControls v-if="actor && interaction.phase === 'progress'" :speed="interaction.travelSpeed ?? 1"
          @speed="actions.setTravelSpeed?.($event)" @skip="actions.skipTravel?.()" />
        <button type="button" :aria-label="actor ? '取消本次行程' : interaction.tableSettlement ? '取消结算' : '取消本次交互'" data-interaction-cancel @click="actions.cancelInteraction?.()">×</button>
      </header>
      <h2 id="uc-interaction-heading" :class="{ 'sr-only': actor }">{{ interaction.label }}</h2>
      <TransitProgress v-if="interaction.journey && !interaction.journey.indoor" :journey="interaction.journey" :progress="progress"
        :elapsed="interaction.travelProgress ?? (interaction.phase === 'progress' ? progress : 100)"
        :sightings="actor && interaction.phase === 'progress' ? interaction.travelSightings : undefined" :spotlight="interaction.spotlight" :meeting="interaction.meeting"
        @inspect="(id, slot) => actions.inspectTraveler?.(id, slot)" />
      <template v-if="eating">
        <ConsumableEffect v-if="interaction.diningEffect || !interaction.diningId" :variant="interaction.diningEffect || 'meal'" class="interaction-meal-effect" />
        <div v-else class="table-bite" :data-table-bite="interaction.diningId" :class="{ sip:diningMenu.get(interaction.diningId)?.course==='饮品' }">
          <img :src="diningPicture(interaction.diningId)" alt=""><i aria-hidden="true"></i>
        </div>
      </template>
      <div v-if="!interaction.journey && !interaction.tableSettlement" class="interaction-progress" :class="{ 'is-generating': interaction.phase === 'generating' }" role="progressbar" aria-label="交互进度" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="progress" data-interaction-progress><span :style="{ width: progress + '%' }"></span></div>
      <div v-if="!actor || interaction.phase !== 'progress'" :class="{ 'travel-caption': actor }">
      <template v-if="interaction.meeting">
        <div class="travel-thought">
          <div v-if="actor" class="travel-name">{{ protagonistNames[actor] }}</div>
          <p class="interaction-question" role="status" data-meeting-question>{{ interaction.meeting.question }}</p>
          <div class="travel-meeting-detail">{{ interaction.meeting.detail }}</div>
          <p v-if="interaction.error" class="interaction-error" role="alert">{{ interaction.error }}</p>
        </div>
        <div class="interaction-choices">
          <button type="button" class="interaction-secondary" data-interaction-reject @click="actions.answerTraveler?.(false)">
            {{ interaction.travelProgress === 100 ? '先走一步' : '继续赶路' }}
          </button>
          <button v-if="!interaction.meeting.unavailable" type="button" class="interaction-primary" data-travel-accept @click="meet">
            {{ interaction.error ? '再试一次' : interaction.meeting.call ? '去找' + interaction.meeting.name : '去看看' }}
          </button>
        </div>
      </template>
      <template v-else-if="interaction.phase === 'choice'">
        <p class="interaction-question">{{ interaction.detail ?? (actor ? '附近好像有动静……' : '似乎出现了不同寻常的事……') }}<br v-if="!actor">{{ actor ? '要看看吗？' : '需要继续吗？' }}</p>
        <div class="interaction-choices"><button type="button" class="interaction-secondary" data-interaction-reject @click="actions.resolveInteraction?.(false)">{{ actor ? '就此抵达' : '否，正常进行' }}</button><button type="button" class="interaction-primary" data-interaction-accept @click="actions.resolveInteraction?.(true)">{{ actor ? '去看看' : '是，继续看看' }}</button></div>
      </template>
      <template v-else-if="interaction.phase === 'error'">
        <p class="interaction-error" role="alert">{{ interaction.error || '本次交互尚未保存，请重试。' }}</p>
        <div class="interaction-choices"><button type="button" class="interaction-secondary" data-interaction-reject @click="actions.resolveInteraction?.(false)">{{ interaction.tableSettlement?'重试结算':'正常完成原交互' }}</button><button v-if="!interaction.tableSettlement || interaction.tableEvent" type="button" class="interaction-primary" data-interaction-retry @click="actions.resolveInteraction?.(true)">重试突发事件</button></div>
        <small>也可取消，本次行动不会结算。</small>
      </template>
      <p v-else class="interaction-status" role="status">{{ interaction.phase === 'generating' ? '故事正在发生，稍候片刻……' : eating ? (diningMenu.get(interaction.diningId ?? '')?.course === '饮品' ? '正在喝……' : '正在用餐……') : '正在进行……' }}</p>
      </div>
      </template>
    </section>
  </div>
  </div>
</template>
