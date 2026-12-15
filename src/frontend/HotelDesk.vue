<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { luneRates } from '../runtime/leisure-data';
import { leisureArt } from './leisure-art';
import { travelLocalClock } from '../runtime/california';
import type { Hotel } from '../runtime/hotels';
import { activeHotelStay, hotelCheckoutLabel, hotelStayQuote } from '../runtime/lodging';
import { getLocationServiceQuote } from '../runtime/location-services';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; hotel: Hotel }>();
const emit = defineEmits<{ move: [roomId: string] }>();
const atDesk = computed(() => props.model.state.interior?.roomId === props.hotel.lobbyId);
const stay = computed(() => activeHotelStay(props.model.state, props.hotel.id));
const lune = computed(() => props.hotel.id === 'hotel-lune');
const rate = ref(luneRates[0]!);
const booked = computed(() => luneRates.find(r => r.price === stay.value?.price) ?? rate.value);
const deadline = computed(() => stay.value ? hotelCheckoutLabel(stay.value)
  : hotelStayQuote(props.model.state, props.hotel, undefined, lune.value ? rate.value.id : undefined).checkoutLabel);
const localTime = computed(() => {
  const clock = travelLocalClock(props.hotel.locationId, props.model.state.clock);
  return String(clock.hour).padStart(2, '0') + ':' + String(clock.minute).padStart(2, '0');
});
const deskService = computed(() => lune.value && !stay.value ? rate.value.id : props.hotel.id + (stay.value ? '-check-out' : '-check-in'));
const quote = computed(() => getLocationServiceQuote(props.model.state, deskService.value));
const busy = computed(() => props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const returningKey = ref(false);
const checkedOut = ref(false);
const failed = ref(false);
watch([() => props.model.memoryScope, () => props.model.state.locationId, () => stay.value?.checkedInAt], () => {
  returningKey.value = false;
  checkedOut.value = false;
  failed.value = false;
}, { flush: 'sync' });

async function settle(checkOut: boolean) {
  if (!atDesk.value || busy.value || !!stay.value !== checkOut || quote.value.blockedReason) return;
  if (checkOut && !returningKey.value) { returningKey.value = true; return; }
  failed.value = !await runInteraction(props.model, props.actions, { type: 'location_service', serviceId: deskService.value });
  if (failed.value) return;
  checkedOut.value = checkOut && atDesk.value && !stay.value;
}
</script>

<template>
  <section class="hotel-desk" :data-hotel-desk="hotel.id" :aria-label="hotel.name + (atDesk ? '前台' : '房卡')">
    <section v-if="lune && atDesk && !stay && !checkedOut" class="lune-desk">
      <div class="lune-cover" :style="{ backgroundImage: 'linear-gradient(90deg,#20152bda,transparent),url(' + leisureArt['hotel-lune-room'] + ')' }">
        <small>池袋西口 · 情侣酒店</small><strong>月隐　Hotel Lune</strong>
        <span>自助入住 · {{ rate.detail }}</span>
      </div>
      <div class="lune-grid">
        <button v-for="r in luneRates" :key="r.id" type="button" :aria-pressed="r.id === rate.id" :disabled="busy" @click="rate = r">
          <b>{{ r.name }}</b> {{ r.period }}<span>¥{{ formatGameNumber(r.price) }}</span>
        </button>
      </div>
    </section>
    <div class="hotel-key" :class="{ issued: stay }" aria-live="polite" aria-atomic="true">
      <svg viewBox="0 0 36 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
        <rect x="1" y="1" width="34" height="24" rx="4" />
        <path d="M1 7h34" /><circle cx="11" cy="16" r="3.25" /><path d="M14 16h12v3m-5-3v3" />
      </svg>
      <div>
        <strong v-if="stay" data-hotel-key>房卡 · {{ stay.roomNumber }} 号房</strong>
        <strong v-else-if="checkedOut" data-hotel-returned>已退房 · 房卡已交还</strong>
        <strong v-else-if="lune">{{ rate.name }} · {{ rate.period }}</strong>
        <strong v-else>单人客房 · 独立卫浴</strong>
        <span v-if="lune && stay">{{ booked.name }} · {{ booked.period }} · {{ booked.detail }}</span>
        <span v-if="!checkedOut">当地 {{ localTime }}<template v-if="stay || !quote.blockedReason"> · {{ deadline }} 退房</template></span>
      </div>
      <div v-if="atDesk" class="hotel-fee">
        <strong v-if="stay" data-hotel-paid>已付 ¥{{ formatGameNumber(stay.price) }}</strong>
        <strong v-else-if="!checkedOut">¥{{ formatGameNumber(quote.price) }} / {{ lune ? rate.period : '晚' }}</strong>
        <span>Appie Pay 余额 ¥{{ formatGameNumber(model.state.player.balance) }}</span>
      </div>
    </div>
    <template v-if="atDesk">
      <p v-if="quote.blockedReason" class="hotel-warning" role="status">{{ quote.blockedReason }}</p>
      <p v-else-if="failed && model.notice" class="hotel-warning" role="alert">{{ model.notice }}</p>
      <div v-if="!stay" class="hotel-controls">
        <button v-if="checkedOut" type="button" :disabled="busy" @click="checkedOut = false">再次入住</button>
        <button v-else type="button" class="hotel-primary" data-hotel-check-in :disabled="busy || !!quote.blockedReason"
          @click="settle(false)">办理入住 · 支付 ¥{{ formatGameNumber(quote.price) }} · {{ quote.minutes }} 分钟</button>
      </div>
      <div v-else-if="returningKey" class="hotel-controls">
        <p>退房后房卡立即失效，房费不退。</p>
        <button type="button" :disabled="busy" @click="returningKey = false">保留房间</button>
        <button type="button" data-hotel-confirm-out :disabled="busy || !!quote.blockedReason" @click="settle(true)">确认退房 · {{ quote.minutes }} 分钟</button>
      </div>
      <div v-else class="hotel-controls">
        <button type="button" class="hotel-primary" data-hotel-to-room :disabled="busy" @click="emit('move', hotel.roomId)">去 {{ stay.roomNumber }} 号房 ↗</button>
        <button type="button" data-hotel-check-out :disabled="busy || !!quote.blockedReason" @click="settle(true)">交还房卡退房</button>
      </div>
    </template>
    <div v-else class="hotel-controls">
      <button type="button" data-hotel-to-lobby :disabled="busy" @click="emit('move', hotel.lobbyId)">回前台</button>
    </div>
  </section>
</template>
