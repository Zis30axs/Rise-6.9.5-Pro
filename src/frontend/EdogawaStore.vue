<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { getPurchaseQuote, getStoreAvailability, MAX_PURCHASE_QUANTITY, type ShopFront } from '../runtime/convenience-store';
import { EDOGAWA, TAE, SOYO_BASS, shopHours, benchInstruments, conditionLabels, isStringed, partLabel, slots } from '../runtime/edogawa';
import { activeProtagonist } from '../runtime/protagonist-world';
import { scenePersonLabel } from '../runtime/scene-context';
import { worldSceneRoster } from '../runtime/world-presence';
import { majoExpressionFor } from './majo-art';
import { RECEIPT_STAT_LABELS, signedReceiptNumber } from './activity-receipt';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import { useReceipt } from './use-receipt';
import InventoryPanel from './InventoryPanel.vue';
import EdogawaDisplay from './instruments/EdogawaDisplay.vue';
import { benchImage } from './instruments/bench-art';
import { counterSounds, soundPad } from './instruments/edogawa-demo';
import interior from '../../assets/backgrounds/edogawa-music.webp?inline';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const emit = defineEmits<{ encounter: [personId: string]; instruments: [] }>();
const state = computed(() => props.model.state);
const scope = computed(() => [props.model.memoryScope, activeProtagonist(state.value), state.value.locationId, state.value.interior?.roomId].join('|'));
const availability = computed(() => getStoreAvailability(state.value));
const open = computed(() => availability.value.available && availability.value.shop?.locationId === EDOGAWA);
const tae = computed(() => open.value ? worldSceneRoster(state.value).find(row => row.person.id === TAE) : undefined);
const receiving = ref(false), bag = ref(false), selected = ref(0), quantity = ref(1);
const room = ref<HTMLElement>();
const cash = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const item = computed(() => props.shop.items[selected.value]);
const quote = computed(() => getPurchaseQuote(state.value, item.value.id, quantity.value));
const gear = computed(() => benchInstruments(state.value, activeProtagonist(state.value)));
const carried = computed(() => gear.value[0]);
const receipt = ref(''), error = ref('');
const { visible: printed } = useReceipt(receipt);
const locked = computed(() => receiving.value || props.model.busy || !!props.model.switchingProtagonist || !!props.model.interaction);
const sound = computed(() => counterSounds[item.value.id]);
const stats = ['energy', 'morale', 'health', 'stress', 'satiety', 'foodEnergy'] as const;
const effects = computed(() => (['energy','morale','stress','satiety','health'] as const).flatMap(key => {
  const change = item.value.effects[key];
  return change ? [RECEIPT_STAT_LABELS[key] + ' ' + signedReceiptNumber(change)] : [];
}));
const enrolledPart = (i: number) => Number(carried.value?.build[i] ?? 0);
const clerk = computed(() => majoExpressionFor(TAE, printed.value ? 'happy' : bag.value ? 'thinking' : 'neutral') || undefined);
// A reduced-asset edition may use a transparent single pixel instead of a photograph.
const missing = reactive({ room: false, body: false, parts: false });
function checkPhoto(event: Event, key: keyof typeof missing) {
  if ((event.currentTarget as HTMLImageElement).naturalWidth < 2) missing[key] = true;
}

function talk() {
  if (!locked.value && open.value && tae.value?.canTalk) emit('encounter', tae.value.person.id);
}
function bench() {
  if (!locked.value && open.value && gear.value.length) emit('instruments');
}
function switchShelf(index: number) {
  if (locked.value) return;
  selected.value = (index + props.shop.items.length) % props.shop.items.length;
}
function step(delta: number) {
  quantity.value = Math.max(1, Math.min(MAX_PURCHASE_QUANTITY, quantity.value + delta));
}
function chooseWithKeyboard(event: KeyboardEvent) {
  if (locked.value) return;
  const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!offset && !['Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  switchShelf(offset ? selected.value + offset : event.key === 'Home' ? 0 : -1);
  (event.currentTarget as HTMLElement).querySelectorAll('button')[selected.value]?.focus({ preventScroll: true });
}
const dragX = ref(0);
let swipe: { x: number; y: number; id: number } | undefined;
function startSwipe(event: PointerEvent) {
  if (event.button || !event.isPrimary || locked.value) return;
  swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function moveSwipe(event: PointerEvent) {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  if (Math.abs(dx) > Math.abs(event.clientY - swipe.y)) dragX.value = Math.max(-55, Math.min(55, dx));
}
function endSwipe(event?: PointerEvent) {
  if (event && event.pointerId === swipe?.id && Math.abs(dragX.value) > 34) switchShelf(selected.value - Math.sign(dragX.value));
  swipe = undefined;
  dragX.value = 0;
}

// Short sounds and changing strings/keys stay inside the counter. There is no practice settlement here.
const note = ref<number>(), performing = ref(false), soundError = ref('');
let audio: AudioContext | undefined;
let padPointer: number | undefined, lastPad = -1;
let timers: ReturnType<typeof setTimeout>[] = [];
function stopAudio() {
  const ctx = audio;
  audio = undefined;
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
  timers.forEach(clearTimeout);
  timers = [];
  performing.value = false;
  note.value = undefined;
}
function play(pad?: number, from?: number) {
  if (!open.value || !sound.value || locked.value) return;
  if (performing.value || pad === undefined) {
    const stopping = performing.value && pad === undefined;
    stopAudio();
    if (stopping) return;
  }
  soundError.value = '';
  try {
    const ctx = audio ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => { if (ctx === audio) failedSound(); });
    const demo = pad === undefined;
    performing.value = demo;
    // Touch screens can deliver one move for several crossed keys. Keep the intermediate notes.
    const sequence = demo ? sound.value.phrase : from == null ? [pad] :
      Array.from({ length: Math.abs(pad - from) }, (_, i) => from + (i + 1) * Math.sign(pad - from));
    const beat = demo ? 290 : 24;
    const now = ctx.currentTime + .005;
    timers.forEach(clearTimeout);
    timers = [];
    sequence.forEach((pitch, i) => {
      soundPad(ctx, sound.value, pitch, now + i * beat / 1000);
      if (!i) note.value = pitch;
      else timers.push(setTimeout(() => { note.value = pitch; }, i * beat));
      if (demo || i === sequence.length - 1) timers.push(setTimeout(() => { note.value = undefined; }, i * beat + 220));
    });
    timers.push(setTimeout(stopAudio, (sequence.length - 1) * beat + 1600));
  } catch { failedSound(); }
}
function failedSound() {
  stopAudio();
  soundError.value = '这次没能发出声音，点一下示范再试。';
}
function touchPad(event: PointerEvent, index: number) {
  if (event.button || !event.isPrimary) return;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  padPointer = event.pointerId;
  lastPad = index;
  play(index);
}
function glide(event: PointerEvent) {
  if (padPointer !== event.pointerId) return;
  const buttons = (event.currentTarget as HTMLElement).querySelectorAll('button');
  for (let index = 0; index < buttons.length; index++) {
    const r = buttons[index].getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) continue;
    if (lastPad !== index) { play(index, lastPad); lastPad = index; }
    break;
  }
}
function resetPad() { padPointer = undefined; lastPad = -1; }
onBeforeUnmount(stopAudio);
watch([selected, bag, open, locked, scope], () => {
  stopAudio(); resetPad(); endSwipe(); soundError.value = '';
});
watch([selected, quantity, bag], () => { receipt.value = error.value = ''; });
watch(selected, () => { quantity.value = 1; });
watch(bag, () => { if (room.value) room.value.scrollTop = 0; });
watch(scope, () => { bag.value = false; selected.value = 0; quantity.value = 1; receipt.value = error.value = ''; });
async function buy() {
  if (locked.value || !open.value || bag.value) return;
  const order = getPurchaseQuote(state.value, item.value.id, quantity.value);
  if (!order.item || order.blockedReason) return;
  const before = scope.value;
  receiving.value = true;
  receipt.value = error.value = '';
  try {
    const ok = await runInteraction(props.model, props.actions, { type: 'buy_item', itemId: order.item.id, quantity: order.quantity });
    if (scope.value !== before) return;
    if (ok) receipt.value = order.item.name + ' × ' + order.quantity + '，共 ' + cash(order.totalPrice) + '，已放入背包。';
    else error.value = props.model.notice || '本次结账未完成。';
  } catch {
    if (scope.value === before) error.value = props.model.notice || '未能确认结账结果，请先核对背包。';
  } finally {
    receiving.value = false;
  }
}
</script>

<template>
  <section class="ed-store" data-edogawa-store aria-label="江户川乐器店">
    <div ref="room" class="ed-room">
      <header class="ed-photo" :class="{ 'ed-closed': !open }">
        <img v-if="!missing.room" class="ed-background" :src="interior" alt="" draggable="false"
          @load="checkPhoto($event,'room')" @error="missing.room=true"/>
        <svg v-else class="ed-background" aria-hidden="true" viewBox="0 0 420 160" preserveAspectRatio="xMidYMid slice">
          <rect width="420" height="160" fill="#503126"/>
          <path v-for="n in 22" :key="n" :d="'M'+(20*n-15)+' 0v160'" stroke="#bd8962" stroke-width="17" opacity=".26"/>
          <path d="M0 32H420M0 144H420" stroke="#2c1e1d" stroke-width="9"/>
          <path d="M0 29H420M0 139H420" stroke="#ce9e62" stroke-width="2"/>
          <g v-for="(color,i) in ['#edb061','#9f413b','#e8b165','#337d77','#d08942','#abe0ce','#ed864e']" :key="i"
            :transform="'translate('+(22+62*i)+' 10) rotate('+(i%2?5:-6)+')'">
            <path d="M-6 23Q0 35 6 23" fill="none" stroke="#f3caa0" stroke-width="4"/>
            <path d="M-12 84Q-20 63 -10 69Q1 78 10 62Q18 57 15 77Q12 87 19 95C37 128 -16 141 -23 115Q-26 102 -14 92Z"
              :fill="color" stroke="#281716" stroke-width="3"/>
            <path d="M-10 87Q-9 73 6 78L14 106Q5 112 -9 100Z" fill="#ffe5b2" opacity=".85"/>
            <path d="M-3 18H3L4 91H-4Z" fill="#2e1d17" stroke="#efbe78"/>
            <path d="M-4 21L-7 7Q-6 1 3 3L5 19Z" fill="#ebc085" stroke="#49302a"/>
            <path d="M-6 92H6M-6 99H6M-7 108H7" stroke="#362320" stroke-width="4"/>
            <path d="M-2 16V108M2 16V108" stroke="#e6d3b9" stroke-width=".7"/>
          </g>
          <g v-for="x in [61,212,343]" :key="x" :transform="'translate('+x+' 0)'">
            <path d="M-12 8H12L54 140H-54Z" fill="#ffcb79" opacity=".16"/>
            <rect x="-13" width="26" height="10" rx="2" fill="#251b1a"/>
            <ellipse cy="10" rx="10" ry="3" fill="#ffebaf"/>
          </g>
        </svg>
        <div class="ed-sign">
          <span class="ed-open"><i></i>{{ open ? '营业中' : '已打烊' }}　{{ shopHours.label }}</span>
          <div class="ed-logotype" aria-hidden="true">Edogawa</div>
          <div class="ed-inscription" aria-hidden="true"><span></span>MUSIC STORE<span></span></div>
        </div>
        <button v-if="tae" type="button" class="ed-clerk" :data-store-clerk="tae.person.id"
          :aria-label="'和' + scenePersonLabel(tae.person) + '聊聊'" :disabled="locked || !tae.canTalk" @click="talk">
          <img v-if="clerk" :src="clerk" alt="" draggable="false"/>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10a7 7 0 0 1 7-7h4a7 7 0 0 1 7 7v1a7 7 0 0 1-7 7h-3l-6 3 1-5a7 7 0 0 1-3-6Z"/><path d="M8 10.5h.2m3.8 0h.2m3.8 0h.2" stroke-width="2.6"/></svg>{{ scenePersonLabel(tae.person) }}</span>
        </button>
      </header>

      <nav class="ed-decks" aria-label="琴行柜台">
        <button type="button" :aria-pressed="!bag" :disabled="locked" @click="bag=false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v4m4-9v14m5-17v20m5-16v12m4-9v6"/></svg>试听选购
        </button>
        <button type="button" data-ed-workbench :disabled="locked || !open || !gear.length" @click="bench">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v8a5 5 0 0 0 10 0V3M12 16v6M10.5 21.5h3"/></svg>保养改装
          <svg class="ed-link" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
        </button>
        <button type="button" :aria-pressed="bag" :disabled="locked" @click="bag=true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6V5a4 4 0 1 1 8 0v1M4 21V11a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v10ZM8 21v-6h8v6M9 10h6"/></svg>背包
        </button>
      </nav>
      <p v-if="!open" class="ed-message" role="status">{{ availability.blockedReason }}</p>
      <p v-else-if="!gear.length" class="ed-message">带上乐器后，就能到工作台保养。</p>
      <template v-if="!bag">
        <article class="ed-booth" :data-ed-current="item.id">
          <div class="ed-nameplate" aria-live="polite">
            <div><small>{{ item.brand }}</small><h2>{{ item.name }}</h2></div>
            <div class="ed-price"><small>单价 / {{ item.purchaseUnit }}</small><strong>{{ cash(item.price) }}</strong></div>
          </div>
          <div class="ed-stand" :class="{ 'ed-dragging': dragX !== 0 }" @pointerdown="startSwipe" @pointermove="moveSwipe" @pointerup="endSwipe" @pointercancel="endSwipe()" @lostpointercapture="endSwipe()">
            <div class="ed-hanger" :style="{ transform: 'translateX('+dragX+'px)' }">
              <EdogawaDisplay :key="item.id" :item-id="item.id" :note="note"/>
            </div>
          </div>
          <div class="ed-shelf" role="group" aria-label="挑选乐器" @keydown="chooseWithKeyboard">
            <button v-for="(instrument, index) in shop.items" :key="instrument.id" type="button" :data-product-id="instrument.id" :aria-pressed="selected===index"
              :aria-label="instrument.name + '详情'" :disabled="locked" @click="switchShelf(index)">
              <EdogawaDisplay :item-id="instrument.id"/><span>{{ counterSounds[instrument.id]?.name ?? instrument.name }}</span>
            </button>
          </div>
        </article>

        <section v-if="sound" class="ed-console" aria-label="琴行试听">
          <div class="ed-meter">
            <i :class="{ 'ed-lit': note!=null || performing }"></i>
            {{ sound.voice==='snare' ? '轻点试鼓' : '滑过音键试听' }}
            <span class="ed-scale" :class="{ 'ed-play': note!=null }" aria-hidden="true"><b v-for="n in 21" :key="n"></b></span>
            <span class="ed-code" aria-hidden="true">MONITOR</span>
          </div>
          <div class="ed-keybed">
            <button type="button" class="ed-demo" data-ed-demo :aria-pressed="performing" :disabled="locked || !open" @click="play()">
              <svg viewBox="0 0 18 18" aria-hidden="true"><path :d="performing ? 'M3 3h12v12H3Z' : 'M4 2l11 7-11 7Z'"/></svg>
              {{ performing ? '停止' : '示范' }}
            </button>
            <div class="ed-pads" role="group" aria-label="按键试音" @pointermove="glide" @pointerup="resetPad" @pointercancel="resetPad" @lostpointercapture="resetPad">
              <button v-for="(label, index) in sound.pads" :key="index" type="button" :disabled="locked || !open" :class="{ 'ed-down': note===index }"
                :aria-label="'试音 ' + label" :data-ed-pad="index" @pointerdown="touchPad($event,index)" @click="!$event.detail && play(index)">{{ label }}</button>
            </div>
          </div>
          <p v-if="soundError" class="ed-message" role="alert">{{ soundError }}</p>
        </section>

        <div class="ed-brief">
          <p>{{ item.description }}</p>
          <div class="ed-effects"><b>练习 {{ item.useMinutes }} 分钟</b><span v-for="effect in effects" :key="effect">{{ effect }}</span></div>
          <div class="ed-stock"><span data-product-owned>背包里有 {{ quote.owned }} {{ item.purchaseUnit }}</span><span>{{ isStringed(item.id) ? '可保养、改装' : '可保养' }} · 可赠送</span></div>
        </div>
      </template>

      <div v-else class="ed-bag">
        <section v-if="carried" class="ed-bag-rig" aria-label="随身乐器">
          <div class="ed-nameplate"><div><small>当前琴况 · {{ conditionLabels[carried.condition] }}</small><h2>{{ carried.name }}</h2></div>
            <button type="button" :disabled="locked || !open" @click="bench">去工作台 ↗</button></div>
          <div v-if="carried.base===SOYO_BASS && !missing.body" class="ed-signature">
            <img :src="benchImage('fixed-body')" :alt="carried.name" @load="checkPhoto($event,'body')" @error="missing.body=true"/>
            <img v-for="(slot, index) in slots" :key="slot.id" :src="benchImage('layer-'+slot.id+'-'+ Math.floor(enrolledPart(index)/3))" alt=""
              @load="checkPhoto($event,'body')" @error="missing.body=true"/>
          </div>
          <EdogawaDisplay v-else-if="carried.base!==SOYO_BASS" :item-id="carried.base"/>
          <div v-if="isStringed(carried.base)" class="ed-parts">
            <div v-for="(slot, index) in slots" :key="slot.id">
              <img v-if="!missing.parts" :src="benchImage(slot.id+'-'+ Math.floor(enrolledPart(index)/3))" alt=""
                @load="checkPhoto($event,'parts')" @error="missing.parts=true"/>
              <small>{{ slot.name }}</small><strong>{{ partLabel(index,enrolledPart(index)) }}</strong>
            </div>
          </div>
          <p v-if="gear.length>1">还有 {{ gear.length-1 }} 款乐器，可在工作台切换。</p>
        </section>
        <dl class="store-current-stats" aria-label="当前身体状态">
          <div v-for="stat in stats" :key="stat"><dt>{{ RECEIPT_STAT_LABELS[stat] }}</dt><dd :data-store-player-stat="stat">{{ formatGameNumber(state.player[stat]) }} <small>{{ stat==='foodEnergy' ? 'kcal' : '/ 100' }}</small></dd></div>
        </dl>
        <InventoryPanel :model="model" :actions="actions"/>
      </div>
    </div>
    <footer v-if="!bag" class="ed-till">
      <p v-if="printed" class="ed-slip" role="status" data-purchase-receipt>{{ receipt }}</p>
      <p v-if="error" class="ed-message" role="alert">{{ error }}</p>
      <div class="ed-wallet"><span>余额 <b data-store-balance>{{ cash(state.player.balance) }}</b></span>
        <span v-if="quote.blockedReason && open" class="ed-short" role="status">{{ quote.blockedReason }}</span>
        <span v-else-if="open">购买后余 {{ cash(state.player.balance - quote.totalPrice) }}</span>
        <span v-else>已打烊</span>
      </div>
      <div class="ed-payment">
        <div class="ed-count" role="group" aria-label="购买数量">
          <button type="button" aria-label="减少一件" :disabled="locked || quantity<=1" @click="step(-1)">−</button>
          <span :data-store-quantity="quantity">{{ quantity }}{{ item.purchaseUnit }}</span>
          <button type="button" aria-label="增加一件" :disabled="locked || quantity>=MAX_PURCHASE_QUANTITY" @click="step(1)">+</button>
        </div>
        <button type="button" class="ed-purchase" :aria-label="'购买'+item.name+'，'+quantity+item.purchaseUnit+'，共'+quote.totalPrice+'日元'" :disabled="locked || !open || !!quote.blockedReason" @click="buy">
          <span>{{ receiving ? '结账中' : '购买' }}</span><strong>{{ cash(quote.totalPrice) }}</strong>
        </button>
      </div>
    </footer>
  </section>
</template>
