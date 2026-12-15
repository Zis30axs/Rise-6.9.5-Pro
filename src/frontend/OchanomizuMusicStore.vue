<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { getAcademicSubjectById } from '../runtime/academics';
import { getPurchaseQuote, getStoreAvailability, type ShopFront } from '../runtime/convenience-store';
import { getLocationServiceQuote, getLocationServices, getLocationStatus } from '../runtime/location-services';
import { ESP_ULTRATONE_ITEM_ID } from '../runtime/online-shop';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import InventoryPanel from './InventoryPanel.vue';
import OchanomizuGuitar from './OchanomizuGuitar.vue';
import OchanomizuSampler from './OchanomizuSampler.vue';
import { RECEIPT_STAT_LABELS, type ReceiptContent } from './activity-receipt';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import { completeLocationService, serviceEffects, signedServiceEffect as signed } from './location-service-action';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const TRIAL = 'ochanomizu-try-instrument';
const RESTRING = 'ochanomizu-restring';
const JOB = 'major-job-music-demo';
const stations = [
  { id: TRIAL, label: '试奏', icon: 'M3 13H6L9 4L13 21L16 8L18 13H21' },
  { id: 'buy', label: '选购', icon: 'M3 4H12L21 13L13 21L3 11ZM8 8h.01' },
  { id: RESTRING, label: '换弦', icon: 'M21 3Q17 10 10 10a6 6 0 1 0 6 6a6 6 0 1 0-12 0M13 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0' },
  { id: JOB, label: '兼职', icon: 'M3 8H21V20H3ZM8 8V4H16V8M3 13H21M12 13V15' },
];
const availableStations = computed(() => {
  const services = getLocationServices(props.model.state);
  return stations.filter(station => station.id === 'buy' || services.some(s => s.id === station.id));
});
const station = ref(TRIAL);
const selected = ref(0);
const closeup = ref(false);
const quantity = ref(1);
const saving = ref(false);
const receipt = shallowRef<ReceiptContent | null>(null);
const failed = ref(false);
const scope = computed(() => [props.model.memoryScope, props.model.state.protagonists?.accounts.active,
  props.model.state.locationId, props.model.state.academics?.majorId].join('|'));
const availability = computed(() => getStoreAvailability(props.model.state));
const hours = computed(() => getLocationStatus(props.shop.locationId, props.model.state.clock));
const clock = computed(() => [props.model.state.clock.hour, props.model.state.clock.minute].map(n => String(n).padStart(2, '0')).join(':'));
const locked = computed(() => saving.value || props.model.busy || !!props.model.switchingProtagonist || !!props.model.interaction);
const item = computed(() => props.shop.items[selected.value]);
const purchase = computed(() => getPurchaseQuote(props.model.state, item.value.id, quantity.value));
const service = computed(() => station.value === 'buy' ? null : getLocationServiceQuote(props.model.state, station.value));
const requirement = computed(() => service.value?.service?.requiredSubject);
const reason = computed(() => station.value === 'buy' ? purchase.value.blockedReason : service.value?.blockedReason);
const practice = computed(() => (['energy','morale','stress','health','satiety'] as const).flatMap(key => {
  const amount = item.value.effects[key];
  return amount ? [RECEIPT_STAT_LABELS[key] + ' ' + signed(amount)] : [];
}));
const cash = (value: number) => '¥' + value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
function clearReceipt() {
  receipt.value = null;
  failed.value = false;
}
watch(scope, () => {
  selected.value = 0;
  closeup.value = false;
  station.value = TRIAL;
  quantity.value = 1;
  clearReceipt();
});
function choose(i: number) {
  if (locked.value) return;
  closeup.value = selected.value === i && !closeup.value;
  if (selected.value !== i) quantity.value = 1;
  selected.value = i;
  if (station.value !== 'buy') station.value = TRIAL;
  clearReceipt();
}
function move(id: string) {
  if (locked.value || station.value === id) return;
  station.value = id;
  clearReceipt();
}
async function confirm() {
  if (locked.value || reason.value || receipt.value || !availability.value.available ||
      !availableStations.value.some(entry => entry.id === station.value)) return;
  const owner = scope.value;
  saving.value = true;
  failed.value = false;
  try {
    let result: ReceiptContent | null = null;
    if (station.value === 'buy') {
      const quote = getPurchaseQuote(props.model.state, item.value.id, quantity.value);
      if (!quote.item || quote.blockedReason) return;
      const ok = await runInteraction(props.model, props.actions, { type: 'buy_item', itemId: quote.item.id, quantity: quote.quantity });
      if (ok) result = quote.item.name + ' × ' + quote.quantity + ' ' + quote.item.purchaseUnit + '，共 ' + cash(quote.totalPrice) + '，已放入背包。';
    } else {
      result = await completeLocationService(props.model, props.actions, station.value);
    }
    if (owner !== scope.value) return;
    receipt.value = result;
    failed.value = !result;
  } finally { saving.value = false; }
}
</script>

<template>
  <section class="ocha" data-ocha-store :aria-label="shop.label" :data-esp="item.id === ESP_ULTRATONE_ITEM_ID">
    <header class="ocha-top">
      <div>
        <svg class="ocha-logo" viewBox="0 0 44 42" aria-hidden="true">
          <path d="M5 5Q21-1 39 5C50 10 31 41 22 41S-5 10 5 5Z" fill="currentColor"/>
          <path d="M6 17H13L16 10L21 28L25 9L29 21L32 17H38" stroke="#172022" stroke-width="2.3" fill="none" stroke-linejoin="round"/>
        </svg>
        <span><b>OCHANOMIZU</b><small>{{ hours?.hoursLabel }} · {{ availability.available ? '营业中' : '已打烊' }}</small></span>
      </div>
      <div class="ocha-cash"><small>{{ clock }} · 可用余额</small><strong data-store-balance>{{ cash(model.state.player.balance) }}</strong></div>
    </header>
    <div class="ocha-floor">
      <div class="ocha-wall" role="group" aria-label="电吉他展示墙">
        <div class="ocha-rail" aria-hidden="true"></div>
        <div class="ocha-sign" aria-hidden="true">
          <svg viewBox="0 0 146 72">
            <path d="M2 39H23L29 22L35 48L47 6L56 51L65 33H78L85 20L90 40H144M7 45H20M103 45H136"/>
            <text x="73" y="66" text-anchor="middle">GUITARS</text>
          </svg>
        </div>
        <button v-for="(guitar, i) in shop.items" :key="guitar.id" type="button" class="ocha-hanger"
          :data-product-id="guitar.id" :aria-label="(selected !== i ? '选择' : closeup ? '查看全琴：' : '放大琴身：') + guitar.name + '，单价' + guitar.price + '日元'"
          :aria-pressed="selected === i" :disabled="locked" @click="choose(i)">
          <span class="ocha-stage" :data-closeup="selected === i && closeup" aria-hidden="true">
            <i class="ocha-lamp"></i><i class="ocha-hook"></i>
            <OchanomizuGuitar :esp="guitar.id === ESP_ULTRATONE_ITEM_ID" />
            <svg v-if="selected === i" class="ocha-lens" viewBox="0 0 22 22">
              <circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L19 19M6 9H12"/><path v-if="!closeup" d="M9 6V12"/>
            </svg>
          </span>
          <span class="ocha-tag">
            <span><strong>{{ guitar.name }}</strong><small>{{ cash(guitar.price) }}</small></span>
            <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9"/><path v-if="selected === i" d="M6 11L10 15L16 8"/></svg>
          </span>
        </button>
      </div>
      <div class="ocha-console">
        <nav class="ocha-switches" aria-label="琴行柜台">
          <button v-for="mode in availableStations" :key="mode.id" type="button" :data-ocha-mode="mode.id" :disabled="locked"
            :aria-pressed="station === mode.id" @click="move(mode.id)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mode.icon"/></svg>{{ mode.label }}
          </button>
        </nav>
        <div class="ocha-desk" :data-location-service="service?.service?.id">
          <OchanomizuSampler v-if="station === TRIAL" :key="scope" :esp="item.id === ESP_ULTRATONE_ITEM_ID" :disabled="locked || !availability.available" />
          <div v-else-if="station === 'buy'" class="ocha-offer" data-ocha-offer>
            <header><strong>{{ item.name.startsWith(item.brand) ? item.name : item.brand + ' · ' + item.name }}</strong><span data-product-owned>背包里有 {{ purchase.owned }} {{ item.purchaseUnit }}</span></header>
            <p>{{ item.description }}</p>
            <p>每次练习 {{ item.useMinutes }} 分钟 · 可反复使用</p>
            <p class="ocha-base">{{ practice.join('　') }}</p>
            <div class="ocha-quantity" role="group" aria-label="每次购买数量">
              <span>购买数量</span>
              <button v-for="n in [1, 3, 5]" :key="n" type="button" :data-store-quantity="n" :disabled="locked"
                :aria-pressed="quantity === n" @click="quantity = n; clearReceipt()">{{ n }} {{ item.purchaseUnit }}</button>
            </div>
          </div>
          <div v-else-if="service?.service" class="ocha-work" :class="{ 'is-job': station === JOB }">
            <svg v-if="station === RESTRING" viewBox="0 0 108 119" aria-hidden="true">
              <rect x="4" y="4" width="95" height="110" rx="4" fill="#f8df97"/>
              <path d="M4 9Q4 4 9 4H95Q99 4 99 9V29H4Z" fill="#262633"/>
              <path d="M6 37H97M6 98H97" stroke="#cb6438" stroke-width="3"/>
              <text x="52" y="20" text-anchor="middle" fill="#f5e8d1" font-size="11" font-weight="bold" letter-spacing="2">STRINGS</text>
              <circle v-for="r in [18,20,22,24,26]" :key="r" :r="r" cx="55" cy="67" fill="none" stroke="#735243" stroke-width=".9"/>
              <path d="M17 17C18 45 31 51 39 56M74 74Q94 88 95 104" fill="none" stroke="#6a4530" stroke-width="1.3"/>
              <path d="M45 58L64 58 55 79Z" fill="#ce6334"/>
              <path d="M22 106H82" stroke="#3e3941" stroke-width="5" stroke-dasharray="1 2 1 3 4 2"/>
            </svg>
            <div><strong>{{ station === JOB ? '店内招募 · ' : '' }}{{ service.service.label }}</strong>
              <p>{{ service.service.description }}</p>
              <p v-if="requirement">须有{{ getAcademicSubjectById(requirement.id)?.name }} {{ requirement.points }} 学习点</p>
            </div>
          </div>
          <div v-if="receipt" class="ocha-receipt" role="status" :data-purchase-receipt="station === 'buy' ? '' : undefined"
            :data-location-service-receipt="station !== 'buy' ? '' : undefined">
            <div><ActivityReceiptBody :receipt="receipt" /></div>
            <button type="button" aria-label="收起回执" @click="clearReceipt">收好</button>
          </div>
          <template v-else>
            <p v-if="reason" class="ocha-notice" role="status" data-ocha-blocked>{{ reason }}</p>
            <p v-else-if="service" class="ocha-changes" data-location-service-preview>
              <span v-for="effect in serviceEffects(service)" :key="effect.key" :class="{ cost: effect.harmful }">
                {{ effect.label }} {{ signed(effect.value) }}{{ effect.unit }}
              </span>
            </p>
            <p v-if="failed && model.notice" class="ocha-notice" role="alert">{{ model.notice }}</p>
            <button v-if="station === 'buy'" class="ocha-action" type="button" data-ocha-buy data-store-buy :disabled="locked || !!reason"
              :aria-label="'购买' + item.name + '，' + quantity + item.purchaseUnit + '，共' + purchase.totalPrice + '日元'" @click="confirm">
              <strong>购买 {{ quantity }} {{ item.purchaseUnit }}</strong><span>{{ cash(purchase.totalPrice) }}</span>
            </button>
            <button v-else-if="service?.service" type="button" class="ocha-action" :data-use-location-service="station" :disabled="locked || !!reason" @click="confirm">
              <strong>{{ station === JOB ? '接下这班' : service.service.label }}</strong>
              <span>{{ service.minutes }} 分钟 · {{ service.payout ? '报酬 ' + cash(service.payout) : service.price ? cash(service.price) : '免费' }}</span>
            </button>
          </template>
        </div>
      </div>
    </div>
    <details :key="scope" class="ocha-bag">
      <summary><span>随身背包</span><small>{{ model.state.inventory.length }} 种物品</small></summary>
      <dl aria-label="当前身体状态">
        <div v-for="(label, key) in RECEIPT_STAT_LABELS" :key="key"><dt>{{ label }}</dt>
          <dd :data-store-player-stat="key">{{ formatGameNumber(model.state.player[key]) }} {{ key === 'foodEnergy' ? 'kcal' : '/ 100' }}</dd></div>
      </dl>
      <InventoryPanel :model="model" :actions="actions"/>
    </details>
  </section>
</template>
