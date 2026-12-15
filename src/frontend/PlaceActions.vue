<script setup lang="ts">
import { leisureTitles } from '../runtime/leisure-data';
import { highSchoolStudy } from '../runtime/high-schools';
import { STUDY_EXHAUSTED, STUDY_EFFICIENCY_MIN, studyEfficiency } from '../runtime/study-efficiency';
import { computed } from 'vue';
import { LAW_OFFICE_ID } from '../runtime/law-career';
import { PRO200_RESELL_SERVICE_ID } from '../runtime/california';
import { canManageLivehouseAndBand, getCampusInterior, getMlmWorkBlockedReason, isStudyInteraction } from '../runtime/campus-interiors';
import { hereResidentialDoor, ownsResidentialDoor, residentialDoorLabel } from '../runtime/residential-doors';
import { activeProtagonist } from '../runtime/protagonist-world';
import { getStoreAvailability } from '../runtime/convenience-store';
import { bookReadingVenueAt } from '../runtime/academics';
import { kitchenAt } from '../runtime/cooking';
import { getAdjacentLocations } from '../runtime/location-links';
import { teaRoomDishes } from '../runtime/dining';
import { hasDiningCounter } from './dining-order';
import { getLocationServiceQuote, getLocationStatus, getTakeawayQuote } from '../runtime/location-services';
import { hotelEntry, hotelRoomBlock, quickLocationServices } from './hotel-desk';
import { atMargoCafe } from '../runtime/margo-cafe-menu';
import { getNovelTravelQuote } from '../runtime/model';
import { campusCourseQuote, isInteriorInteractionAvailable } from '../runtime/world-presence';
import { formatGameNumber } from './format-game-number';
import type { ShellModel } from './types';

const props = defineProps<{ model: ShellModel; catalog?: boolean }>();
const emit = defineEmits<{ leisure: []; travel: [locationId: string]; service: [serviceId: string]; package: [serviceId: string]; activity: [interactionId: string]; store: []; counter: []; stationery: []; books: []; law: []; map: []; more: []; enter: [roomId: string]; cook: []; homeDoor: []; hotel: [] }>();
const hereHotel = computed(() => hotelEntry(props.model.state));
const homeDoor = computed(() => hereResidentialDoor(props.model.state));
const ownHomeDoor = computed(() => !!homeDoor.value && ownsResidentialDoor(activeProtagonist(props.model.state),homeDoor.value.id));
const room = computed(() => getCampusInterior(props.model.state.interior?.roomId));
const roomInteractions = computed(() => (room.value?.interactions ?? [])
  .filter(item => !teaRoomDishes(item.id) && isInteriorInteractionAvailable(props.model.state, item.id)));
const status = computed(() => getLocationStatus(props.model.state.locationId, props.model.state.clock));
// Food and drink are ordered from the counter window; the list keeps one entry for it.
const otherServices = computed(() => quickLocationServices(props.model.state));
const services = computed(() => otherServices.value.map(service => ({ service, quote: getLocationServiceQuote(props.model.state, service.id) })));
const takeaways = computed(() => otherServices.value.map(service => ({ service, quote: getTakeawayQuote(props.model.state, service.id) })).filter(item => item.quote.item));
const counterAvailable = computed(() => hasDiningCounter(props.model.state));
const counterVenue = computed(() => atMargoCafe(props.model.state) ? '玛格咖啡馆' : status.value?.label ?? '');
const adjacent = computed(() => getAdjacentLocations(props.model.state)
  .filter(place => hereHotel.value?.inside || place.id !== hereHotel.value?.hotel.lobbyId)
  .map(place => ({ place, quote: getNovelTravelQuote(props.model.state, place.id) })));
const store = computed(() => getStoreAvailability(props.model.state));
const storeAvailable = computed(() => !!store.value.shop);
const kitchen = computed(() => kitchenAt(props.model.state));
const atStationery = computed(() => !props.model.state.interior && props.model.state.locationId === 'bookshop');
const atBookshop = computed(() => !!bookReadingVenueAt(props.model.state));
const activityBlockedReason = (id: string): string | null => {
  if (highSchoolStudy(id)) {
    if (!props.model.state.academics) return '请先选择专业';
    if (studyEfficiency(props.model.state) === STUDY_EFFICIENCY_MIN) return STUDY_EXHAUSTED;
  }
  const course = campusCourseQuote(props.model.state,id);
  if (course) return course.reason;
  if (id === 'livehouse-booking' || id === 'livehouse-create-band') {
    const who = activeProtagonist(props.model.state);
    const check = canManageLivehouseAndBand(props.model.state, who);
    if (!check.allowed) return check.reason ?? '未选修音乐专业';
  }
  const item = room.value?.interactions.find(activity => activity.id === id);
  return item ? hotelRoomBlock(props.model.state, item) ?? getMlmWorkBlockedReason(item, props.model.state.player.stress) : null;
};
const activityDisabled = (id: string) => {
  const item = room.value?.interactions.find(activity => activity.id === id);
  if (item?.bedSleep) return props.model.busy || !!activityBlockedReason(id);
  const closed = status.value && (!status.value.isOpen || status.value.minutesUntilClose !== null && !!item && item.minutes > status.value.minutesUntilClose);
  if (props.model.busy || !!closed || !!(item && !isStudyInteraction(id) && item.energyDelta < 0 && props.model.state.player.energy < -item.energyDelta) || !!(item && item.balanceDelta && item.balanceDelta < 0 && props.model.state.player.balance < -item.balanceDelta)) return true;
  return Boolean(activityBlockedReason(id));
};
</script>

<template>
  <nav class="place-actions" :class="{ 'place-actions-catalog': catalog }" data-place-actions aria-label="此地交互与相邻地点">
    <div class="place-action-row">
      <span class="place-row-label">此地<br><small v-if="status && !status.isOpen">休息中</small><small v-else>可做</small></span>
      <div class="place-action-options" tabindex="0" aria-label="此地活动，可左右滚动">
        <button v-if="leisureTitles[model.state.locationId]" type="button" class=+css+ @click="emit('leisure')"><span>{{ leisureTitles[model.state.locationId] }} ↗</span></button>
        <button v-if="hereHotel" type="button" class="place-action-shop" :data-hotel-entry="hereHotel.hotel.id" :disabled="model.busy || !!model.interaction" @click="emit('hotel')">
          <span>{{ hereHotel.label }} ↗</span><small>{{ hereHotel.hotel.name }} · {{ hereHotel.detail }}{{ hereHotel.walk }}</small>
        </button>
        <button v-if="homeDoor" type="button" :data-home-door="homeDoor.id" :disabled="model.busy || !!model.interaction" @click="emit('homeDoor')"><span>{{ ownHomeDoor ? '开门回家' : '进门' }}</span><small>{{ residentialDoorLabel(homeDoor) }}</small></button>
        <button v-if="counterAvailable" type="button" class="place-action-shop" data-place-counter data-counter-entry :disabled="model.busy" @click="emit('counter')"><span>点单 ↗</span><small>{{ counterVenue || room?.label }} · 看菜单</small></button>
        <button v-if="store.shop" type="button" class="place-action-shop" data-place-store data-store-entry :disabled="model.busy || !store.available" :title="store.blockedReason ?? undefined" @click="emit('store')"><span>{{ store.shop.entry }} ↗</span><small>{{ store.available ? '货架 · 买入背包' : `开放 ${status?.hoursLabel ?? ''}` }}</small></button>
        <button v-if="atStationery" type="button" class="place-action-shop" data-stationery-entry data-place-stationery :disabled="model.busy" @click="emit('stationery')"><span>逛文具店 ↗</span><small>R-27ET1 · ¥500 / 支</small></button>
        <button v-for="{ service, quote } in services" :key="service.id" type="button" :data-quick-service="service.id" :disabled="model.busy || (!service.reveal && !!quote.blockedReason)" :title="service.reveal ? service.description : quote.blockedReason ?? service.description" @click="emit('service', service.id)"><span>{{ service.label }}</span><small>{{ service.reveal ? '两人招聘 · 点击查看完整条件' : quote.blockedReason ? (status && !status.isOpen ? `开放 ${status.hoursLabel}` : quote.blockedReason) : service.id === PRO200_RESELL_SERVICE_ID ? `收购 ¥${formatGameNumber(service.payout ?? 0)} · 精力 −${-service.effects.energy} · ${quote.minutes} 分钟` : service.payout ? `工资 ¥${formatGameNumber(service.payout)} · 精力 −${-service.effects.energy} · ${quote.minutes} 分钟` : `${quote.price ? `¥${formatGameNumber(quote.price)}` : '免费'} · ${quote.minutes} 分钟` }}</small></button>
        <button v-for="{ service, quote } in takeaways" :key="`pack-${service.id}`" type="button" :data-quick-package-service="service.id" :disabled="model.busy || !!quote.blockedReason" :title="quote.blockedReason ?? '含打包费，放入背包；稍后可使用或送人'" @click="emit('package', service.id)"><span>{{ quote.item?.name }}</span><small>{{ quote.blockedReason ?? `¥${formatGameNumber(quote.totalPrice)} · 含打包费 ¥${quote.packagingFee}` }}</small></button>
        <button v-if="kitchen" type="button" data-place-cook :disabled="model.busy" title="指针来回摆，看准再停" @click="emit('cook')"><span>下厨</span><small>指针来回摆，看准再停</small></button>
        <button v-for="activity in roomInteractions" :key="activity.id" type="button" :data-place-activity="activity.id" :disabled="activityDisabled(activity.id)" :title="activityBlockedReason(activity.id) ?? activity.description" @click="emit('activity', activity.id)"><span>{{ campusCourseQuote(model.state,activity.id)?.label ?? activity.label }}</span><small>{{ activityBlockedReason(activity.id) ?? (activity.bedSleep ? '选择睡眠时长' : isStudyInteraction(activity.id) ? '选择科目与时长' : `${campusCourseQuote(model.state,activity.id)?.task?.minutes ?? activity.minutes} 分钟${activity.energyDelta < 0 ? ` · 精力 ${activity.energyDelta}` : ''}${activity.balanceDelta ? ` · ¥+${formatGameNumber(activity.balanceDelta)}` : ''}${!activity.energyDelta && !activity.balanceDelta ? ' · 免费' : ''}`) }}</small></button>
        <button v-if="!room && model.state.locationId === 'courthouse'" type="button" data-place-court-enter :disabled="model.busy || !status?.isOpen" @click="emit('enter', 'court-hearing')"><span>进入公开法庭</span><small>{{ status?.isOpen ? '旁听席 · 法庭论证' : status?.hoursLabel }}</small></button>
        <button v-if="room?.id === LAW_OFFICE_ID" type="button" data-place-law @click="emit('law')"><span>案件卷宗与法庭</span><small>调查证据 · 当庭质证 · 雪莉协助</small></button>
        <button v-if="atBookshop" type="button" data-place-books data-book-reading-entry :disabled="model.busy || !status?.isOpen" :title="status?.hoursLabel" @click="emit('books')"><span>选书阅读</span><small>{{ status?.isOpen ? '选择科目与时长' : `开放 ${status?.hoursLabel}` }}</small></button>
        <button v-if="!catalog" type="button" data-place-more @click="emit('more')"><span>{{ services.length || room || storeAvailable || counterAvailable || atBookshop ? '查看详情' : '看看此地' }}</span><small>地点与开放时间</small></button>
        <span v-else-if="!homeDoor && !hereHotel && !services.length && !room && !storeAvailable && !counterAvailable && !atBookshop" class="place-action-empty">可以在这里停留，或直接说出你的行动。</span>
      </div>
    </div>
    <div class="place-action-row">
      <span class="place-row-label">前往<br><small>相邻</small></span>
      <div class="place-action-options" tabindex="0" aria-label="相邻地点，可左右滚动">
        <button v-for="{ place, quote } in adjacent" :key="place.id" type="button" :data-adjacent-place="place.id" :disabled="model.busy || !!quote.blockedReason" :title="quote.blockedReason ?? `前往${place.label}，${quote.minutes} 分钟，精力消耗 ${formatGameNumber(quote.energyCost)}${quote.fare ? `，车费 ${quote.fare} 元` : ''}`" @click="emit('travel', place.id)"><span>{{ place.kind === 'enter' ? '进入' : place.kind === 'exit' ? '走出至' : place.kind === 'flight' ? '乘机至' : place.kind === 'transit' ? '乘车至' : '' }}{{ place.label }} <span aria-hidden="true">↗</span></span><small>{{ quote.blockedReason ?? (quote.minutes === 0 ? '不耗时' : `${quote.minutes} 分钟 · 精力 −${formatGameNumber(quote.energyCost)}${quote.fare ? ` · ¥${quote.fare}` : ''}`) }}</small></button>
        <button type="button" data-place-map aria-label="打开地图切换地点" @click="emit('map')"><span>其他地点 ↗</span><small>打开地图</small></button>
      </div>
    </div>
  </nav>
</template>
