<script setup lang="ts">
import { leisureTitles } from '../runtime/leisure-data';
import ReceiptClose from './ReceiptClose.vue';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import type { ActivityReceipt } from './activity-receipt';
import { useReceipt } from './use-receipt';
import { computed, ref, shallowRef, watch } from 'vue';
import { hasDiningCounter } from './dining-order';
import { getLocationServiceQuote, getLocationStatus } from '../runtime/location-services';
import { hotelEntry, quickLocationServices } from './hotel-desk';
import { hotelCheckoutLabel } from '../runtime/lodging';
import { hereResidentialDoor, ownsResidentialDoor } from '../runtime/residential-doors';
import { getCampusInterior } from '../runtime/campus-interiors';
import { getStoreAvailability } from '../runtime/convenience-store';
import { bookReadingVenueAt } from '../runtime/academics';
import { locations } from '../runtime/model';
import { GYM_ID, TRAINING_DAYS_REQUIRED, TRAINING_DAILY_HEALTH, TRAINING_DAILY_ENERGY, TRAINING_EXPOSURE_SAVINGS, TRAINING_TRAVEL_SAVINGS, gymTrainingProgress } from '../runtime/neighborhood-gym';
import { activeProtagonist } from '../runtime/protagonist-world';
import { formatGameNumber } from './format-game-number';
import { completeLocationService, serviceEffects as effects, signedServiceEffect as signed } from './location-service-action';
import type { ShellActions, ShellModel } from './types';
import { MARGO_CAFE_ROOM_ID } from '../runtime/margo-cafe-venue';
import { atMargoCafe } from '../runtime/margo-cafe-menu';
import { RING_ENTRANCE_ID, RING_STUDIO_ID, isRingRoom } from '../runtime/ring-venue';
import { LAW_OFFICE_ID } from '../runtime/law-career';
import { cityOfLocation } from '../runtime/city';
import { PRO200_RESELL_SERVICE_ID, isOverseasLocation, travelLocalClock } from '../runtime/california';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ leisure: []; map: []; instruments: []; store: []; counter: []; stationery: []; books: []; activities: []; law: []; enter: [roomId: string]; homeDoor: [] }>();
const status = computed(() => getLocationStatus(props.model.state.locationId, props.model.state.clock));
const place = computed(() => locations.find(item => item.id === props.model.state.locationId));
const homeDoor = computed(() => hereResidentialDoor(props.model.state));
const room = computed(() => getCampusInterior(props.model.state.interior?.roomId));
// Food and drink live in the counter window, so this list only keeps the other activities.
const services = computed(() => quickLocationServices(props.model.state).map(service => ({ service, quote: getLocationServiceQuote(props.model.state, service.id) })));
const hereHotel = computed(() => hotelEntry(props.model.state));
const gymProgress = computed(() => room.value?.id === GYM_ID
  ? gymTrainingProgress(props.model.state, activeProtagonist(props.model.state)) : null);
const margo = computed(() => atMargoCafe(props.model.state));
const counterAvailable = computed(() => hasDiningCounter(props.model.state));
const store = computed(() => getStoreAvailability(props.model.state));
const storeAvailable = computed(() => !!store.value.shop);
const atStationery = computed(() => !props.model.state.interior && props.model.state.locationId === 'bookshop');
const atBookshop = computed(() => !!bookReadingVenueAt(props.model.state));
const receipt = shallowRef<ActivityReceipt | null>(null);
const { visible: receiptVisible, dismiss: dismissReceipt } = useReceipt(receipt);
const attempted = ref(false);
const revealingJob = ref<string | null>(null);
const localClock = computed(() => travelLocalClock(props.model.state.locationId, props.model.state.clock));
const localZoneLabel = computed(() => isOverseasLocation(props.model.state.locationId) ? `（${cityOfLocation(props.model.state.locationId).name}当地）` : '');
const time = computed(() => `${String(localClock.value.hour).padStart(2, '0')}:${String(localClock.value.minute).padStart(2, '0')}`);
const guidance = computed(() => {
  const entry = hereHotel.value;
  if (entry?.stay) return entry.hotel.name + ' · ' + entry.detail + ' · ' + hotelCheckoutLabel(entry.stay) + ' 退房';
  if (entry) return entry.inside ? '在前台办好入住，凭房卡进入客房。' : entry.hotel.name + ' · ' + entry.detail + '，可在前台办理入住。';
  if (room.value?.id === LAW_OFFICE_ID) return '可以翻阅委托卷宗、核对证物并在模拟庭审中质证；雪莉会协助艾玛参与案件。';
  if (room.value?.id === 'court-hearing') return '旁听席在法庭后方，开庭时请安静就座。';
  if (!room.value && props.model.state.locationId === 'courthouse') return '从广场东侧的公开入口可以进入旁听席。';
  if (room.value?.id === 'livehouse') return '可以买票看排期演出，或按小时租练习室。花费、时间和乐器熟练度当场结算。';
  if (room.value?.id === RING_ENTRANCE_ID) return '可以在门口买当晚的演出票，也可以进去到前台问问。';
  if (room.value?.id === RING_STUDIO_ID) return '可以按小时租下排练室。花费、时间和乐器熟练度当场结算。';
  if (isRingRoom(room.value?.id)) return '可以买票看排期演出，或按小时租排练室。花费、时间和乐器熟练度当场结算。';
  if (room.value?.id === MARGO_CAFE_ROOM_ID || margo.value) return '可以向在场的店主与来客打招呼，从菜单买一杯带走，或在窗边坐一会儿。';
  if (room.value?.id === 'takao-teahouse') return '';
  if (room.value?.interactions.length) return '上方可直接选择房间里的学习、整理与休息。';
  if (atBookshop.value) return '可以从书架上选书读一会儿：选本专业学科巩固，也可探索其他专业；选科后查看耗时与学习代价。';
  if (services.value.length || counterAvailable.value || storeAvailable.value) return '';
  if (props.model.state.locationId === 'dorm' || props.model.state.locationId === 'teaching' || props.model.state.locationId === 'library') return '学习与休息在建筑内进行。点击上方“进入”可直接走进房间。';
  return '这里可以停留、观察环境，或打开地图继续探索。此处暂未提供可结算的消费或活动。';
});

async function useService(serviceId: string) {
  const quote = getLocationServiceQuote(props.model.state, serviceId);
  if (props.model.busy || !quote.service) return;
  receipt.value = null;
  if (quote.service.reveal && revealingJob.value !== serviceId) {
    attempted.value = false;
    revealingJob.value = serviceId;
    return;
  }
  if (quote.blockedReason) return;
  attempted.value = true;
  const savedReceipt = await completeLocationService(props.model, props.actions, serviceId);
  if (!savedReceipt) return;
  attempted.value = false;
  revealingJob.value = null;
  receipt.value = savedReceipt;
}
watch(() => [props.model.state.locationId, props.model.state.protagonists?.accounts.active, props.model.state.academics?.majorId], () => {
  receipt.value = null;
  attempted.value = false;
  revealingJob.value = null;
});
</script>

<template>
  <section class="location-services" data-location-services aria-label="此地服务">
    <header class="location-service-heading">
      <div><small>此刻所在 · 第 {{ localClock.day }} 天 {{ time }}{{ localZoneLabel }}</small><h2>{{ room?.label ?? status?.label ?? place?.name ?? '当前地点' }}</h2></div>
      <span v-if="status" class="location-open-status" :class="{ closed: !status.isOpen }" data-location-open-status>{{ status.statusLabel }}</span>
    </header>
    <p v-if="status" class="location-hours" data-location-hours>开放时间{{ localZoneLabel }} · {{ status.hoursLabel }}</p>
    <p class="location-description">{{ hereHotel?.inside ? room?.description : status?.description ?? place?.description }}</p>
    <p v-if="gymProgress" class="location-hours" data-gym-progress>
      规律训练 · 近七天 {{ gymProgress.days }}/{{ TRAINING_DAYS_REQUIRED }} 天
      <template v-if="gymProgress.active"> · 生效中：每日健康 +{{ TRAINING_DAILY_HEALTH }}、精力 +{{ TRAINING_DAILY_ENERGY }}，天气损害健康概率 −{{ TRAINING_EXPOSURE_SAVINGS }}%，步行与骑行精力消耗 −{{ TRAINING_TRAVEL_SAVINGS }}%</template>
    </p>
    <p v-if="status && !status.isOpen" class="location-closed-note" data-location-closed>此刻暂停服务，距离开放还有 {{ status.minutesUntilOpen }} 分钟。可先去其他地点。</p>
    <div v-if="receiptVisible && receipt" class="location-service-receipt" data-location-service-receipt role="status"><ReceiptClose @dismiss="dismissReceipt" /><ActivityReceiptBody :receipt="receipt" /></div>
    <p v-if="attempted && model.notice" class="location-service-error" data-location-service-error role="alert">{{ model.notice }}<span>本次活动尚未保存，可以重试。</span></p>
    <div v-if="counterAvailable || storeAvailable" class="location-shop-entries">
      <button v-if="counterAvailable" type="button" class="location-shop-entry" data-location-counter :disabled="model.busy" @click="emit('counter')"><span><strong>看菜单点单</strong><small>{{ margo ? '堂食、打包，或买一杯装进背包' : '看看今天有什么' }}</small></span><span aria-hidden="true">↗</span></button>
      <button v-if="leisureTitles[model.state.locationId]" type="button" class="location-shop-entry" @click="emit('leisure')"><span>{{ leisureTitles[model.state.locationId] }} ↗</span></button>
      <button v-if="room?.id === 'edogawa-music'" type="button" class="location-shop-entry" @click="emit('instruments')">乐器保养与改装 ↗</button>
      <button v-if="store.shop" type="button" class="location-shop-entry" data-location-store :disabled="model.busy || !store.available" @click="emit('store')"><span><strong>打开{{ store.shop.label }}货架</strong><small>{{ store.blockedReason ?? (store.shop.categories.includes('book') ? '选一本带走' : store.shop.categories.includes('collectible') ? '买入背包，可以留着或送人' : '买入背包，使用时才结算效果') }}</small></span><span aria-hidden="true">↗</span></button>
    </div>
    <div v-if="services.length" class="location-service-list">
      <article v-for="{ service, quote } in services" :key="service.id" class="location-service-card" :data-location-service="service.id">
        <div class="location-service-title"><h3>{{ service.label }}</h3><strong>{{ service.reveal && revealingJob !== service.id ? '待遇面议' : service.id === PRO200_RESELL_SERVICE_ID ? `收购价 ¥${formatGameNumber(service.payout ?? 0)}` : service.payout ? `报酬 ¥${formatGameNumber(service.payout)}` : quote.price ? `¥${formatGameNumber(quote.price)}` : '免费' }}</strong></div>
        <p :class="{ 'backend-recruitment-copy': !!service.reveal }">{{ quote.livehouse?.summary ?? service.description }}</p>
        <small v-if="!service.reveal || revealingJob === service.id" class="location-service-duration">用时 {{ quote.minutes }} 分钟</small>
        <small v-if="service.id === 'court-observe'" class="location-service-duration">旁听见闻 +10 · 已有学业时额外积累法庭论证学习进度（均有上限）</small>
        <p v-if="!quote.blockedReason && (!service.reveal || revealingJob === service.id)" class="location-service-effects" data-location-service-preview>{{ service.id === PRO200_RESELL_SERVICE_ID ? `出售收入 ¥${formatGameNumber(quote.payout)} · ` : service.payout ? `收工工资 ¥${formatGameNumber(quote.payout)} · ` : "" }}此次实际变化：<template v-for="(effect, index) in effects(quote)" :key="effect.key"><span :class="{ harmful: effect.harmful }">{{ effect.label }} {{ signed(effect.value) }}{{ effect.unit }}</span><template v-if="index < effects(quote).length - 1"> · </template></template></p>
        <p v-else-if="quote.blockedReason && (!service.reveal || revealingJob === service.id)" class="location-service-blocked" data-location-service-blocked>{{ quote.blockedReason }}</p>
        <div v-if="service.reveal && revealingJob === service.id" class="location-service-reveal" :data-job-reveal="service.id" role="group" aria-label="工作安排">
          <p>{{ service.reveal }}</p>
          <div class="location-service-reveal-actions">
            <button type="button" :data-confirm-backend-job="service.id" :disabled="model.busy || !!quote.blockedReason" @click="useService(service.id)">接下这班</button>
            <button type="button" class="location-service-cancel" :data-cancel-backend-job="service.id" @click="revealingJob = null">不接了</button>
          </div>
        </div>
        <button v-else type="button" :data-use-location-service="service.id" :disabled="model.busy || (!service.reveal && !!quote.blockedReason)" @click="useService(service.id)">{{ service.reveal ? '前去应聘' : service.id === PRO200_RESELL_SERVICE_ID ? '确认出售' : service.payout ? '开始打工' : /^(?:livehouse|circle|ring)-watch-/.test(service.id) ? '买票入场' : /^(?:livehouse|circle|ring)-practice-/.test(service.id) ? '租下练习室' : service.price ? (isOverseasLocation(model.state.locationId) && !service.effects.foodEnergy && !service.effects.satiety ? '确认付费' : '购买并享用') : '开始活动' }} <span aria-hidden="true">↗</span></button>
      </article>
    </div>
    <p v-if="services.some(({ service }) => !!service.payout && service.id !== 'pro200-resell')" class="location-service-note">工资在整班结束后发放；请先确认精力充足，也要在收工时间前完成。</p>
    <p v-if="model.state.locationId === 'california-openai' || model.state.locationId === 'california-market'" class="location-service-note">领取的收藏券将放入背包，出售时交付一张并收到相应款项。</p>
    <div v-if="guidance" class="location-guidance" data-location-guidance>
      <p>{{ guidance }}</p>
      <button v-if="homeDoor" type="button" :data-home-door="homeDoor.id" :disabled="model.busy || !!model.interaction" @click="emit('homeDoor')">{{ ownsResidentialDoor(activeProtagonist(model.state), homeDoor.id) ? '开门回家' : '进门' }}</button>
      <button v-if="!room && model.state.locationId === 'courthouse'" type="button" data-location-court-enter :disabled="model.busy || !status?.isOpen" @click="emit('enter', 'court-hearing')">进入公开法庭 ↗</button>
      <button v-if="room?.id === LAW_OFFICE_ID" type="button" data-location-law :disabled="model.busy" @click="emit('law')">打开案件卷宗 ↗</button>
      <button v-if="atStationery" type="button" data-stationery-entry data-location-stationery :disabled="model.busy" @click="emit('stationery')">逛文具店 ↗</button>
      <button v-if="atBookshop" type="button" data-location-books :disabled="model.busy || !status?.isOpen" @click="emit('books')">选书阅读 ↗</button>
      <button v-if="room?.interactions.length" type="button" :disabled="model.busy" @click="emit('activities')">查看上方房间活动 ↑</button>
    </div>
    <footer class="location-service-footer"><small>账户余额 ¥{{ model.state.player.balance.toFixed(2) }}</small><button type="button" data-location-map @click="emit('map')">打开地图 ↗</button></footer>
  </section>
</template>
