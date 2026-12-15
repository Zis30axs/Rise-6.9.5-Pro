<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { getCampusInterior } from '../runtime/campus-interiors';
import { getLocationServices, getLocationServiceQuote, getLocationStatus } from '../runtime/location-services';
import type { AdjacentLocation } from '../runtime/location-links';
import type { NovelTravelQuote } from '../runtime/model';
import type { ShellModel } from './types';
import { formatGameNumber } from './format-game-number';
import { serviceEffects, signedServiceEffect } from './location-service-action';
import type { ReceiptContent } from './activity-receipt';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import ReceiptClose from './ReceiptClose.vue';
import AquariumGlass from './AquariumGlass.vue';

const props = defineProps<{
  model: ShellModel;
  time: string;
  activities: { id: string; label: string; disabled: boolean; minutes: number }[];
  adjacent: { place: AdjacentLocation; quote: NovelTravelQuote }[];
  receipt: ReceiptContent | null;
}>();
const emit = defineEmits<{
  dismiss: []; service: [id: string]; activity: [id: string]; counter: []; map: []; travel: [id: string];
}>();

// A window is a view, not a new world destination or an admission entitlement.
const windows = [
  { id: 'aquarium-visit', scene: 'lagoon', tab: '大水槽', title: '全景大水槽', action: '购票游览',
    caption: '银色的鱼群忽然分开，给一双宽大的翅膀让出了一条路。',
    close: '蝠鲼贴着玻璃滑过，白色的腹面上露出两排细细的鳃裂。',
    icon: 'M2 15Q6 14 9 11L13 6Q14 11 17 12L25 10Q21 15 17 16Q13 17 10 21Q10 15 2 15ZM9 14Q12 12 15 14M17 15Q23 15 26 20' },
  { id: 'aquarium-jellyfish-observe', scene: 'jelly', tab: '水母廊', title: '水母梦幻长廊', action: '驻足凝视',
    caption: '回廊里的灯光转成淡紫，成群的海月水母缓缓升起。',
    close: '透过薄薄的伞盖，能看见四枚花瓣一样的浅色环。',
    icon: 'M5 14a9 9 0 0 1 18 0Q14 17 5 14ZM9 14Q8 8 14 5Q19 8 19 14M8 18Q10 20 7 23M12 18Q15 21 12 25M16 18Q14 20 17 23M20 18Q18 20 21 22' },
  { id: 'aquarium-penguin', scene: 'sky', tab: '空中企鹅', title: '天空企鹅露台', action: '观赏企鹅',
    caption: '隔着头顶的透明水槽，一只企鹅从东池袋的楼顶飞过去。',
    close: '两只短翼向下一划，企鹅身后拖出一串亮晶晶的气泡。',
    icon: 'M14 3C8 3 7 11 7 16Q7 23 15 23Q22 23 21 14L19 9L23 7L19 6Q17 3 14 3ZM14 7h.1M8 11L3 17Q6 18 8 16M18 12Q20 17 25 16L21 11M12 23L9 25M17 23L20 25' },
  { id: 'aquarium-bench-rest', scene: 'bench', tab: '长椅', title: '水槽前的长椅', action: '坐一会儿',
    caption: '长椅前空着一小片地方，鱼群的倒影正从脚边游过。',
    close: '靠近椅背，能看见木纹里细碎的蓝光。',
    icon: 'M5 6H23V13H5ZM8 6V4M20 6V4M5 13L3 17V19H25V17L23 13M4 17H24M7 19V24M21 19V24M6 9.5H22' },
  { id: 'aquarium-soda', scene: 'cafe', tab: '甜点吧', title: '海洋甜点吧', action: '翻开菜单',
    caption: '海蓝柑橘气泡饮旁边，趴着一只白绒绒的小海豹。',
    close: '杯口挂着一片柑橘，小海豹的胡须是细细的巧克力线。',
    icon: 'M8 8L10 24H20L22 8ZM6 8H24M14 11L16 4L20 3M10 15Q13 12 16 15Q18 16 21 14M6 10A4 4 0 1 1 11 7M14 19H14.1M18 17H18.1' },
  { id: 'major-job-bio-guide', scene: 'guide', tab: '讲解员', title: '讲解员值班台', action: '接下这班',
    caption: '站在大水槽前，给游客讲讲鱼群和水母的习性，回答孩子们的问题。',
    close: '话筒旁摊着讲解册。两小时一班，结束时结算工资。',
    icon: 'M14 3Q18 3 18 7V13a4 4 0 0 1-8 0V7Q10 3 14 3ZM6 12a8 8 0 0 0 16 0M14 20V25M10 25H18M11 9H14M11 12H14' },
] as const;
const state = computed(() => props.model.state);
const status = computed(() => getLocationStatus(state.value.locationId, state.value.clock));
const available = computed(() => {
  const services = getLocationServices(state.value);
  return windows.filter(item => services.some(s => s.id === item.id) || props.activities.some(a => a.id === item.id));
});
const index = ref(0);
const current = computed(() => available.value[index.value] ?? available.value[0] ?? windows[0]);
const roomActivity = computed(() => props.activities.find(item => item.id === current.value.id));
const activityInfo = computed(() => getCampusInterior(state.value.interior?.roomId)?.interactions.find(item => item.id === roomActivity.value?.id));
const quote = computed(() => roomActivity.value ? undefined : getLocationServiceQuote(state.value, current.value.id));
const label = computed(() => roomActivity.value?.label ?? quote.value?.service?.label);
const minutes = computed(() => roomActivity.value?.minutes ?? quote.value?.minutes ?? 0);
const effects = computed(() => quote.value ? serviceEffects(quote.value).filter(item =>
  item.value !== 0 && (item.key === 'energy' || item.key === 'morale' || item.key === 'stress')) : []);
const blocked = computed(() => {
  const venue = status.value;
  if (!venue?.isOpen) return '已闭馆，下次开放再来吧。';
  if (venue.minutesUntilClose !== null && minutes.value > venue.minutesUntilClose)
    return '离闭馆只剩 ' + venue.minutesUntilClose + ' 分钟，来不及了。';
  return quote.value?.blockedReason ?? null;
});
const locked = computed(() => props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const disabled = computed(() => locked.value || !!blocked.value || (roomActivity.value?.disabled ?? !quote.value?.service));
const yen = (amount: number) => '¥' + amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const cost = computed(() => quote.value?.payout ? '工资 ' + yen(quote.value.payout)
  : quote.value?.price ? yen(quote.value.price) : '免费');
const rail = ref<HTMLElement>();
const close = ref(false);
const paused = ref(false);
const attempted = ref(false);

function choose(next: number, focus = false) {
  const count = available.value.length;
  if (locked.value || !count) return;
  index.value = (next + count) % count;
  close.value = false;
  attempted.value = false;
  if (props.receipt) emit('dismiss');
  if (focus) void nextTick(() => rail.value?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true }));
}
function act() {
  if (disabled.value) return;
  if (current.value.scene === 'cafe') return emit('counter');
  attempted.value = true;
  if (roomActivity.value) emit('activity', roomActivity.value.id);
  else emit('service', current.value.id);
}

// Browsing, swiping and zooming never invoke a paid or time-consuming action.
let start: { x: number; y: number; id: number } | undefined;
let swiped = false;
function begin(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return;
  swiped = false;
  start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
}
function finish(e: PointerEvent) {
  if (!start || e.pointerId !== start.id) return;
  const dx = e.clientX - start.x, dy = e.clientY - start.y;
  start = undefined;
  if (e.type === 'pointercancel') return;
  swiped = Math.hypot(dx, dy) > 10;
  if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) choose(index.value + (dx < 0 ? 1 : -1));
}
function zoom(event: MouseEvent) {
  if (!event.detail || !swiped) close.value = !close.value;
  swiped = false;
}
</script>

<template>
  <section class="sun-aq" data-aquarium data-location-services :data-exhibit="current.scene"
    :data-closed="!status?.isOpen" :data-paused="paused || locked" aria-label="阳光水族馆展廊">
    <div class="aq-window">
      <button class="aq-glass" data-aquarium-glass type="button" :aria-pressed="close" :aria-label="(close ? '退后看全景：' : '靠近展窗：') + current.title"
        @pointerdown="begin" @pointerup="finish" @pointercancel="finish" @click="zoom"
        @keydown.left.prevent="choose(index - 1)" @keydown.right.prevent="choose(index + 1)">
        <AquariumGlass :key="current.scene" :scene="current.scene" :hour="state.clock.hour" />
        <span class="aq-id" aria-hidden="true"><span>0{{ index + 1 }}</span>{{ current.title }}</span>
        <span class="aq-lens" aria-hidden="true">
          <svg viewBox="0 0 22 22"><circle cx="9" cy="9" r="6.6"/><path d="M14 14L20 20M6 9H12"/><path v-if="!close" d="M9 6V12"/></svg>
          {{ close ? '全景' : '近看' }}
        </span>
      </button>
      <span class="aq-hours"><time>{{ time }}</time><span data-location-open-status>{{ status?.isOpen ? '开放中' : '已闭馆' }}</span><span data-location-hours>{{ status?.hoursLabel }}</span></span>
      <button v-if="status?.isOpen" class="aq-pause" type="button" :aria-label="paused ? '继续水景动效' : '暂停水景动效'"
        :aria-pressed="paused" @click="paused = !paused">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="paused ? 'M8 5L20 12L8 19Z' : 'M8 6V18M16 6V18'"/></svg>
      </button>
    </div>
    <nav ref="rail" class="aq-rail" aria-label="展馆导览" @keydown.left.prevent="choose(index - 1, true)" @keydown.right.prevent="choose(index + 1, true)">
      <button v-for="(item, i) in available" :key="item.id" type="button" :aria-pressed="current.id === item.id"
        :data-aquarium-tab="item.scene" @click="choose(i)">
        <svg viewBox="0 0 28 28" aria-hidden="true"><path :d="item.icon"/></svg>{{ item.tab }}
      </button>
    </nav>
    <div class="aq-desk" :data-location-service="quote?.service?.id">
      <div class="aq-copy" aria-live="polite" aria-atomic="true">
        <h2>{{ label }}</h2>
        <p v-if="status?.isOpen">{{ close ? current.close : current.caption }}</p>
        <p v-if="blocked" class="aq-blocked" data-location-service-blocked>{{ blocked }}</p>
        <p v-else-if="attempted && model.notice" class="aq-blocked" role="alert">{{ model.notice }}</p>
        <p v-else-if="effects.length" class="aq-changes" data-location-service-preview>
          <span v-for="effect in effects" :key="effect.key" :class="{ loss: effect.harmful }">{{ effect.label }} {{ signedServiceEffect(effect.value) }}</span>
        </p>
        <p v-else-if="activityInfo?.energyDelta" class="aq-changes">
          <span>精力至多 +{{ activityInfo.energyDelta }}</span>
          <span>精神 +{{ activityInfo.moraleDelta }}</span><span>压力 {{ activityInfo.stressDelta }}</span>
        </p>
        <p v-else-if="activityInfo && !activityInfo.minutes && !activityInfo.energyDelta" class="aq-changes">不消耗精力</p>
      </div>
      <div v-if="receipt && attempted" class="aq-receipt" role="status" data-quick-service-receipt data-aquarium-receipt>
        <ReceiptClose @dismiss="emit('dismiss')" /><ActivityReceiptBody :receipt="receipt" hide-consumable-effect />
      </div>
      <button v-else class="aq-ticket" type="button" data-aquarium-action :disabled="disabled"
        :data-use-location-service="current.scene === 'cafe' ? undefined : quote?.service?.id"
        :data-place-activity="roomActivity?.id" :data-location-counter="current.scene === 'cafe' ? '' : undefined"
        @keydown.enter="$event.repeat && $event.preventDefault()" @click="act">
        <strong>{{ current.action }}</strong>
        <span>{{ minutes ? minutes + ' 分钟' : '不耗时' }}<b>{{ cost }}</b></span>
      </button>
    </div>
    <footer class="aq-exit">
      <span>余额 <b>{{ yen(state.player.balance) }}</b></span>
      <button type="button" data-location-map @click="emit('map')">地图</button>
      <button v-for="{ place, quote: trip } in adjacent" :key="place.id" type="button" :data-adjacent-place="place.id"
        :disabled="locked || !!trip.blockedReason" :title="trip.blockedReason ?? ('前往' + place.label + '，' + trip.minutes + ' 分钟，精力消耗 ' + formatGameNumber(trip.energyCost))"
        @click="emit('travel', place.id)">离馆<span aria-hidden="true"> ↗</span><small>{{ trip.blockedReason ?? place.label }}</small></button>
    </footer>
  </section>
</template>
