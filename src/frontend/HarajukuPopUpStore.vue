<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { getPurchaseQuote, type ShopFront } from '../runtime/convenience-store';
import { getLocationStatus } from '../runtime/location-services';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { runInteraction } from './interaction-action';
import InventoryPanel from './InventoryPanel.vue';
import { protagonistPhotos } from './protagonist-photos';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const uid = useId() + '-harajuku-';
const url = (name: string) => 'url(#' + uid + name + ')';
const href = (name: string) => '#' + uid + name;
const price = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const art: Record<string, { face: string; inspect: string; back: string }> = {
  'goods-handmade-clip': { face: 'clip', inspect: '翻看背面', back: '翻回正面' },
  'goods-print-handkerchief': { face: 'cloth', inspect: '展开手帕', back: '叠起手帕' },
  'goods-photo-sticker': { face: 'booth', inspect: '预览样片', back: '看看拍贴机' },
};
const selected = ref(0);
const quantity = ref(1);
const inspecting = ref(false);
const pending = ref(false);
const printing = ref(false);
const receipt = ref('');
const failure = ref('');
const view = ref<HTMLElement>();
const display = ref<SVGGElement>();
const status = computed(() => getLocationStatus(props.shop.locationId, props.model.state.clock));
const current = computed(() => props.shop.items[selected.value]);
const design = computed(() => art[current.value.id]);
const quote = computed(() => getPurchaseQuote(props.model.state, current.value.id, quantity.value));
const inactive = computed(() => pending.value || props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const owner = computed(() => activeProtagonist(props.model.state));
const scope = computed(() => JSON.stringify([props.model.memoryScope, owner.value, props.model.state.locationId, props.model.state.interior?.roomId]));
const portrait = computed(() => owner.value === 'custom' ? props.model.state.protagonists?.customProfile?.avatar : protagonistPhotos[owner.value]);
const initial = computed(() => Array.from(protagonistName(props.model.state, owner.value))[0]);
const failedPortrait = ref<string | null>(null);

function clearNote() {
  receipt.value = '';
  failure.value = '';
  printing.value = false;
}
function choose(index: number) {
  if (pending.value) return;
  selected.value = index;
  inspecting.value = false;
  clearNote();
}
function step(direction: number) {
  choose((selected.value + props.shop.items.length + direction) % props.shop.items.length);
}
watch(scope, () => {
  selected.value = 0;
  inspecting.value = false;
  quantity.value = 1;
  failedPortrait.value = null;
  clearNote();
  view.value?.scrollTo?.(0, 0);
});
async function buy() {
  if (inactive.value) return;
  const order = getPurchaseQuote(props.model.state, current.value.id, quantity.value);
  if (order.blockedReason || !order.item) return;
  const here = scope.value;
  pending.value = true;
  clearNote();
  try {
    const accepted = await runInteraction(props.model, props.actions, { type: 'buy_item', itemId: order.item.id, quantity: order.quantity });
    if (scope.value !== here) return;
    if (!accepted) {
      failure.value = props.model.notice || '这次没有结账。';
      return;
    }
    receipt.value = order.item.name + ' × ' + order.quantity + '，共 ' + price(order.totalPrice) + '，已放入背包。';
    printing.value = design.value.face === 'booth';
    inspecting.value = printing.value;
  } catch {
    if (scope.value === here) failure.value = '没能确认这笔付款，请先查看余额和背包。';
  } finally {
    pending.value = false;
  }
}

// Horizontal flicks change the object on the plinth; the page keeps native vertical scrolling.
let gesture: { id: number; x: number; y: number } | undefined;
let swiped = false;
function grip(event: PointerEvent) {
  if (pending.value || !event.isPrimary || event.button !== 0) return;
  swiped = false;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  if (event.isTrusted) (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function slide(event: PointerEvent) {
  if (gesture?.id !== event.pointerId || !display.value) return;
  const dx = event.clientX - gesture.x;
  if (Math.abs(dx) <= Math.abs(event.clientY - gesture.y)) return;
  const shift = Math.max(-64, Math.min(dx, 64));
  display.value.classList.add('hj-held');
  display.value.style.transform = 'translateX(' + shift + 'px) rotate(' + (shift / 9) + 'deg)';
}
function letGo() {
  gesture = undefined;
  display.value?.classList.remove('hj-held');
  display.value?.style.removeProperty('transform');
}
function release(event: PointerEvent) {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
  letGo();
  if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
  swiped = true;
  step(dx < 0 ? 1 : -1);
}
function inspect(event: MouseEvent) {
  if (!pending.value && (!event.detail || !swiped)) {
    printing.value = false;
    inspecting.value = !inspecting.value;
  }
  swiped = false;
}
</script>

<template>
  <section ref="view" class="hj-shop" data-harajuku-store :data-display="design.face" :aria-label="shop.tagline">
    <div class="hj-paper">
      <header class="hj-sign">
        <div class="hj-logo" aria-hidden="true">
          <svg viewBox="-28 -28 56 56"><g><ellipse v-for="i in 6" :key="i" cy="-13" rx="8.5" ry="13" :transform="'rotate(' + 60*i + ')'"/></g><circle r="7" fill="#ffed71"/></svg>
          <span>HARAJUKU<small>OMOTESANDO</small></span>
        </div>
        <div class="hj-wallet"><small>可用余额</small><strong data-store-balance>{{ price(model.state.player.balance) }}</strong></div>
      </header>
      <button type="button" class="hj-window" :data-inspect-art="design.face" :aria-pressed="inspecting"
        :aria-label="current.name + ' · ' + (inspecting ? design.back : design.inspect)"
        @pointerdown="grip" @pointermove="slide" @pointerup="release" @pointercancel="letGo" @lostpointercapture="letGo"
        @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)" @click="inspect">
        <svg class="hj-scene" viewBox="0 0 640 386" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient :id="uid+'silver'" x1=".1" y1="0" x2=".2" y2="1">
              <stop stop-color="#392851"/><stop offset=".08" stop-color="#f5d8ff"/><stop offset=".22" stop-color="white"/>
              <stop offset=".47" stop-color="#b1a7cb"/><stop offset=".54" stop-color="#705782"/><stop offset=".57" stop-color="#402747"/>
              <stop offset=".68" stop-color="#7d6f92"/><stop offset=".9" stop-color="#eaf7ff"/><stop offset="1" stop-color="#78728d"/>
            </linearGradient>
            <linearGradient :id="uid+'gold'" x2=".5" y2="1">
              <stop stop-color="#9d5521"/><stop offset=".12" stop-color="#ffd580"/><stop offset=".27" stop-color="#fffedd"/>
              <stop offset=".47" stop-color="#d8872f"/><stop offset=".58" stop-color="#994925"/><stop offset=".72" stop-color="#ffcc5b"/>
              <stop offset=".91" stop-color="#fff4bd"/><stop offset="1" stop-color="#b16625"/>
            </linearGradient>
            <linearGradient :id="uid+'holo'" x1=".1" y1=".3" x2="1" y2=".47">
              <stop stop-color="#9c98df"/><stop offset=".11" stop-color="#d7c3ff"/><stop offset=".27" stop-color="#f5c6ed"/>
              <stop offset=".41" stop-color="#fff2d8"/><stop offset=".57" stop-color="#ddffda"/><stop offset=".72" stop-color="#b6fbff"/>
              <stop offset=".85" stop-color="#cdb8ff"/><stop offset="1" stop-color="#9678bc"/>
            </linearGradient>
            <radialGradient :id="uid+'pearl'" cx=".34" cy=".21" r=".81">
              <stop stop-color="white"/><stop offset=".14" stop-color="#fff6db"/><stop offset=".5" stop-color="#f9e2e9"/>
              <stop offset=".75" stop-color="#c698bb"/><stop offset=".94" stop-color="#f7dbff"/><stop offset="1" stop-color="#ad81a0"/>
            </radialGradient>
            <radialGradient :id="uid+'shadow'">
              <stop stop-color="#4a1d65" stop-opacity=".52"/><stop offset="1" stop-color="#421e58" stop-opacity="0"/>
            </radialGradient>
            <linearGradient :id="uid+'glass'" x1=".1" y1=".52" x2=".92" y2=".76">
              <stop stop-color="white" stop-opacity=".48"/><stop offset=".2" stop-color="white" stop-opacity=".15"/>
              <stop offset=".31" stop-color="white" stop-opacity=".32"/><stop offset=".32" stop-color="white" stop-opacity=".05"/>
              <stop offset=".62" stop-color="white" stop-opacity=".08"/><stop offset=".63" stop-color="white" stop-opacity=".26"/>
              <stop offset=".88" stop-color="white" stop-opacity=".07"/><stop offset="1" stop-color="white" stop-opacity=".32"/>
            </linearGradient>
            <linearGradient :id="uid+'wall'" x1="0" y1="0" x2=".16" y2="1">
              <stop stop-color="var(--hj-cove)"/><stop offset=".64" stop-color="var(--hj-wall)"/><stop offset="1" stop-color="var(--hj-tile)"/>
            </linearGradient>
            <linearGradient :id="uid+'floor'" x1="0" x2=".02" y2="1">
              <stop stop-color="var(--hj-tile)"/><stop offset=".45" stop-color="var(--hj-wall)"/><stop offset="1" stop-color="var(--hj-cove)"/>
            </linearGradient>
            <pattern :id="uid+'grid'" patternUnits="userSpaceOnUse" width="42" height="42">
              <path d="M42 1H1V42" fill="none" stroke="#fffdf0" stroke-width="2.5" opacity=".63"/>
              <path d="M42 3H3V42" fill="none" stroke="var(--hj-rim)" stroke-width="1" opacity=".23"/>
            </pattern>
            <path :id="uid+'spark'" d="M0-28C3-7 6-4 22 0 6 3 3 7 0 28-3 7-6 4-22 0-6-3-3-7 0-28Z"/>
            <path :id="uid+'star'" d="M0-26Q2-27 9-10L26-7Q30-6 14 8L17 25Q17 29 0 18L-15 26Q-19 28-14 8L-27-5Q-30-8-9-10L-3-24Z"/>
            <g :id="uid+'bead'">
              <circle r="12" :fill="url('pearl')" stroke="#bc7da4" stroke-width=".9"/>
              <ellipse cx="-3" cy="-5" rx="4.6" ry="2.7" transform="rotate(-32)" fill="white"/>
              <path d="M4 9Q10 5 10 1" fill="none" stroke="#fffde8" stroke-width="1.6"/>
            </g>
            <g :id="uid+'pendant'">
              <path d="M0-88V7" stroke="#91719d" stroke-width="2"/>
              <use v-for="n in 8" :key="n" :href="href('bead')" :transform="'translate(0 '+(-n*10)+') scale(.4)'"/>
              <use :href="href('star')" y="24" :fill="url('holo')" stroke="#965080" stroke-width="2.3" stroke-linejoin="round"/>
              <path d="M-20 19-7 17-1 4M7 36l5-5" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
            </g>
            <radialGradient :id="uid+'rose'" cx=".35" cy=".22" r=".8">
              <stop stop-color="#ffddd3"/><stop offset=".4" stop-color="#ff959f"/><stop offset=".87" stop-color="#f64473"/><stop offset="1" stop-color="#ac325f"/>
            </radialGradient>
            <radialGradient :id="uid+'mint'" cx=".32" cy=".22" r=".8">
              <stop stop-color="#ffffdf"/><stop offset=".5" stop-color="#8bfff4"/><stop offset="1" stop-color="#2194a5"/>
            </radialGradient>
            <radialGradient :id="uid+'honey'" cx=".23" cy=".2" r=".86">
              <stop stop-color="#fffbd7"/><stop offset=".5" stop-color="#ffe064"/><stop offset=".91" stop-color="#f79732"/><stop offset="1" stop-color="#a66e28"/>
            </radialGradient>
            <linearGradient :id="uid+'acrylic'" x2=".06" y2="1">
              <stop stop-color="#813983"/><stop offset=".12" stop-color="#fff2f4"/><stop offset=".27" stop-color="#f2c8ff"/>
              <stop offset=".8" stop-color="#be89e8"/><stop offset=".92" stop-color="#9e5da1"/><stop offset="1" stop-color="#663563"/>
            </linearGradient>
            <g :id="uid+'daisy'">
              <g v-for="n in 7" :key="n" :transform="'rotate('+(n*360/7)+')'">
                <path d="M0-6C-25-18-39-65-2-67 34-69 29-24 0-6Z" stroke="#982f5d" stroke-width="1.7"/>
                <path d="M-18-43Q-19-58-5-61M-13-29-15-33M14-51Q21-42 13-31" fill="none" stroke="#fffce6" stroke-width="3.5" stroke-linecap="round" opacity=".88"/>
              </g>
              <circle r="26" :fill="url('gold')" stroke="#a64546" stroke-width="1.5"/>
              <circle r="21" :fill="url('honey')" stroke="#f4b742" stroke-width="2"/>
              <path d="M-14-6Q-11-15-1-15M11 10l3-4" fill="none" stroke="#fffde0" stroke-width="5" stroke-linecap="round"/>
            </g>
            <path :id="uid+'clip-path'" d="M66 94Q176 70 302 99C352 110 342 157 306 161Q201 173 78 171C4 170-3 108 66 94Z"/>
            <g :id="uid+'base'">
              <use :href="href('clip-path')" y="8" fill="#753366" stroke="#6e384b" stroke-width="3"/>
              <use :href="href('clip-path')" :fill="url('acrylic')" stroke="#733763" stroke-width="2.3"/>
              <path d="M55 106Q144 73 291 104 317 108 324 122M64 162Q112 171 288 155" stroke="#fff9eb" stroke-width="4" fill="none" stroke-linecap="round"/>
            </g>
            <g :id="uid+'drop'" stroke="#a6672c">
              <g fill="none" stroke-width="3.7">
                <ellipse cy="4" rx="6" ry="9"/><ellipse cy="17" rx="6" ry="8"/><ellipse cy="31" rx="7" ry="11"/>
              </g>
              <g fill="none" stroke="#ffe098" stroke-width="2.1">
                <ellipse cy="4" rx="6" ry="9"/><ellipse cy="17" rx="6" ry="8"/><ellipse cy="31" rx="7" ry="11"/>
              </g>
              <use :href="href('star')" y="66" :fill="url('gold')" stroke-width="2.2"/>
              <use :href="href('star')" transform="translate(0 66) scale(.75)" :fill="url('honey')" stroke="#ffe482" stroke-width="2"/>
              <path d="M-14 62-5 61-1 53" stroke="#fffbbf" stroke-width="3.4" fill="none" stroke-linecap="round"/>
              <use :href="href('bead')" transform="translate(5 2) scale(.62)"/>
            </g>
            <g :id="uid+'clip'">
              <g transform="rotate(-19 176 129)">
                <use :href="href('base')"/>
                <path d="M99 137Q180 91 305 128" fill="none" :stroke="url('gold')" stroke-width="19"/>
                <g v-for="(b,i) in [[157,133,1.16],[177,104,.83],[193,145,1],[245,143,.74],[285,108,.8],[309,132,.9],[146,99,.57]]"
                  :key="i" :transform="'translate('+b[0]+' '+b[1]+') scale('+b[2]+')'"><use :href="href('bead')"/></g>
                <use :href="href('daisy')" transform="translate(100 127) scale(1.18)" :fill="url('rose')"/>
                <use :href="href('daisy')" transform="translate(224 104) scale(.71)" :fill="url('mint')"/>
                <use :href="href('daisy')" transform="translate(276 134) scale(.4)" :fill="url('rose')"/>
                <use :href="href('star')" transform="translate(169 140) rotate(15) scale(.87)" :fill="url('gold')" stroke="#b66b24" stroke-width="2"/>
                <g transform="translate(300 155) rotate(19)"><use :href="href('drop')"/></g>
              </g>
              <use :href="href('spark')" transform="translate(45 117) scale(.74)" fill="#fff"/>
              <use :href="href('spark')" transform="translate(303 60) scale(.6)" fill="white"/>
              <use :href="href('spark')" transform="translate(138 202) scale(.49)" fill="#fff8d6"/>
            </g>
            <g :id="uid+'clip-back'" transform="rotate(16 181 127)">
              <use :href="href('daisy')" transform="translate(100 127) scale(1.18)" fill="#ec7a9b"/>
              <use :href="href('daisy')" transform="translate(224 104) scale(.71)" fill="#77d6d3"/>
              <use :href="href('base')"/>
              <path d="M54 115Q166 89 306 123Q325 129 309 142Q210 162 52 150Q31 131 54 115Z" :fill="url('silver')" stroke="#4c3456" stroke-width="2.5"/>
              <path d="M73 117Q152 110 271 127L269 144Q135 152 72 141Z" fill="#4b315c"/>
              <path d="M58 117Q190 133 292 124L293 139Q173 148 58 135Z" :fill="url('silver')" stroke="#856680" stroke-width="1.8"/>
              <rect x="66" y="108" width="16" height="42" rx="4" :fill="url('silver')" stroke="#53355b" stroke-width="2"/>
              <rect x="277" y="113" width="16" height="35" rx="3" :fill="url('silver')" stroke="#53355b" stroke-width="2"/>
              <circle v-for="x in [55,305]" :key="x" :cx="x" cy="132" r="6" :fill="url('silver')" stroke="#67426f" stroke-width="2"/>
              <use :href="href('drop')" transform="translate(295 154) rotate(-16) scale(.82)"/>
              <use :href="href('spark')" transform="translate(79 110) scale(.63)" fill="white"/>
            </g>
            <g :id="uid+'flower'">
              <ellipse v-for="n in 5" :key="n" cy="-9" rx="6" ry="9.4" :transform="'rotate('+(72*n)+')'"/>
              <circle r="5.7" fill="#fed758"/>
            </g>
            <pattern :id="uid+'print'" patternUnits="userSpaceOnUse" width="88" height="88">
              <rect width="88" height="88" fill="#355fba"/>
              <use :href="href('flower')" x="20" y="22" fill="#fffcea"/>
              <use :href="href('flower')" transform="translate(65 66) rotate(-31) scale(1.18)" fill="#ff9aaa"/>
              <use :href="href('flower')" transform="translate(66 22) rotate(12) scale(.39)" fill="#fffbd2"/>
              <use :href="href('flower')" transform="translate(21 66) rotate(-10) scale(.48)" fill="#ffbea4"/>
              <path d="M34 38Q35 24 46 27Q43 37 34 38M46 64Q34 62 34 52Q46 53 46 64" fill="#8be1af"/>
              <circle cx="11" cy="47" r="2" fill="#fff"/><circle cx="82" cy="37" r="3" fill="#ffd565"/>
            </pattern>
            <pattern :id="uid+'weave'" width="4.8" height="4.8" patternUnits="userSpaceOnUse">
              <path d="M0 0H5" stroke="#ffdfbf" stroke-width="1.5"/>
              <path d="M2 0V5" stroke="#3b306f" stroke-width="1"/>
            </pattern>
            <linearGradient :id="uid+'fold'" x2="1" y2=".04">
              <stop stop-color="#1c155f" stop-opacity=".45"/><stop offset=".09" stop-color="white" stop-opacity=".16"/>
              <stop offset=".46" stop-color="#232247" stop-opacity=".12"/><stop offset=".5" stop-color="#110742" stop-opacity=".42"/>
              <stop offset=".54" stop-color="#fffcf7" stop-opacity=".25"/><stop offset=".93" stop-color="#101141" stop-opacity=".1"/>
              <stop offset="1" stop-color="#312046" stop-opacity=".52"/>
            </linearGradient>
            <g :id="uid+'fabric'">
              <rect x="-128" y="-122" width="256" height="244" rx="8" fill="#1e3675" stroke="#251b59" stroke-width="2.8"/>
              <rect x="-124" y="-120" width="248" height="239" rx="6" fill="#fdceb7"/>
              <rect x="-119" y="-115" width="238" height="229" fill="#ffe3cd" stroke="#4264c4" stroke-dasharray="3 3" stroke-width="1.8"/>
              <rect x="-112" y="-108" width="224" height="216" :fill="url('print')"/>
              <rect x="-128" y="-122" width="256" height="244" rx="8" :fill="url('weave')" opacity=".28"/>
              <rect x="-128" y="-122" width="256" height="244" rx="8" :fill="url('fold')" opacity=".75"/>
            </g>
            <g :id="uid+'cloth'" transform="translate(177 137) rotate(-14)">
              <g transform="matrix(1.1 .15 -.16 .66 1 10)">
                <rect x="-131" y="-102" width="265" height="238" rx="12" fill="#313273" stroke="#263060" stroke-width="3"/>
                <path d="M-121 131H126M-122 126H124" stroke="#ffb5bf" stroke-width="2"/>
                <use :href="href('fabric')"/>
                <use :href="href('fabric')" transform="translate(-10 -11) rotate(-6)"/>
                <path d="M-143-71Q-56-41 110-41L113-10Q-75-11-144-41Z" :fill="url('fold')"/>
              </g>
              <g transform="rotate(7) translate(38 -5)">
                <rect x="-42" y="-91" width="83" height="189" rx="5" fill="#341d7d" opacity=".46"/>
                <rect x="-46" y="-96" width="82" height="189" rx="6" fill="#fff1ca" stroke="#c38372" stroke-width="1.8"/>
                <path d="M-39-93H29V85H-39Z" fill="none" stroke="#e29782" stroke-width="1.6" stroke-dasharray="5 3"/>
                <use :href="href('flower')" transform="translate(-5 -15) scale(1.52)" fill="#ee5570"/>
                <text x="-5" y="33" text-anchor="middle" font-size="13" font-weight="900" fill="#624227" letter-spacing=".8">COTTON</text>
                <path d="M-25 40H14M-17 47H6" stroke="#af6b5a" stroke-width="2"/>
              </g>
            </g>
            <g :id="uid+'cloth-back'" transform="translate(181 136) rotate(-5) scale(.96)">
              <use :href="href('fabric')"/>
              <path d="M-127-7Q-18 4 128-6V6Q-63 0-127 8Z" fill="#1f1658" opacity=".25"/>
              <path d="M-126 5Q-19-1 127 6" fill="none" stroke="#f6fff5" stroke-width="5" opacity=".27"/>
              <path d="M128 121H76L127 75Z" fill="#25164d" opacity=".4"/>
              <path d="M128 120Q106 106 80 115L127 74Z" fill="#4460b7" stroke="#fce3c9" stroke-width="3"/>
              <use :href="href('flower')" transform="translate(115 103) scale(.4)" fill="#ffb7ae"/>
            </g>
            <linearGradient :id="uid+'curtain'" x2="1" y2=".03" spreadMethod="repeat" gradientTransform="scale(.25 1)">
              <stop stop-color="#762370"/><stop offset=".22" stop-color="#d64d9d"/><stop offset=".46" stop-color="#ff98be"/>
              <stop offset=".72" stop-color="#e05592"/><stop offset="1" stop-color="#762370"/>
            </linearGradient>
            <radialGradient :id="uid+'lens'" cx=".4" cy=".45" r=".58">
              <stop stop-color="#16132a"/><stop offset=".45" stop-color="#342e55"/><stop offset=".6" stop-color="#566fd1"/>
              <stop offset=".78" stop-color="#392a48"/><stop offset="1" stop-color="#141026"/>
            </radialGradient>
            <g :id="uid+'booth'">
              <path d="M56 36 88 12H301L277 36Z" fill="#fdedf9" stroke="#654060" stroke-width="3"/>
              <path d="M277 36 301 12V236L277 260Z" fill="#c384b5" stroke="#604068" stroke-width="3"/>
              <path d="M283 47 297 33V227L283 240Z" :fill="url('holo')" opacity=".77"/>
              <rect x="54" y="34" width="225" height="227" rx="6" fill="#ffacae" stroke="#60365d" stroke-width="3.5"/>
              <rect x="60" y="40" width="213" height="214" rx="3" fill="none" stroke="#fff4f6" stroke-width="3"/>
              <rect x="67" y="88" width="114" height="171" rx="14" fill="#351f54" stroke="#af518d" stroke-width="5"/>
              <path d="M68 241H182V260H68Z" :fill="url('silver')"/>
              <path d="M74 102Q76 94 86 94H176V222Q155 232 134 223L118 215 109 226Q91 232 74 225Z" :fill="url('curtain')"/>
              <path d="M124 97Q124 177 117 217M136 225Q128 192 130 92" fill="none" stroke="#91316e" stroke-width="3"/>
              <rect x="65" y="44" width="203" height="37" rx="10" :fill="url('holo')" stroke="#884b78" stroke-width="2.5"/>
              <text x="166" y="72" text-anchor="middle" font-size="27" font-weight="900" letter-spacing="2" fill="#46245f">PHOTO</text>
              <use :href="href('spark')" transform="translate(88 62) scale(.5)" fill="#fff"/> <use :href="href('spark')" transform="translate(244 62) scale(.5)" fill="#fff"/>
              <rect x="191" y="91" width="75" height="159" rx="19" fill="#fff3de" stroke="#914678" stroke-width="2.7"/>
              <circle cx="229" cy="130" r="30" :fill="url('silver')" stroke="#623768" stroke-width="2.8"/>
              <circle cx="229" cy="130" r="23" :fill="url('lens')" stroke="#533266" stroke-width="3"/>
              <ellipse cx="219" cy="121" rx="7" ry="5" fill="white" opacity=".89"/><circle cx="238" cy="140" r="3.5" fill="#70fff0"/>
              <rect x="204" y="170" width="49" height="14" rx="7" fill="#392540"/>
              <circle v-for="i in 3" :key="i" :cx="198+i*15" cy="177" r="4.2" :fill="['#78ffdb','#ffc874','#ff8abe'][i-1]"/>
              <rect x="199" y="206" width="60" height="14" rx="4" fill="#392549" stroke="#e38890" stroke-width="3.5"/>
              <path d="M205 214H253L243 247H193Z" fill="#ffffed" stroke="#d698ad" stroke-width="1.5"/>
              <path d="M211 218H248L241 239H203Z" :fill="url('holo')"/>
              <use :href="href('flower')" transform="translate(220 227) scale(.5)" fill="#ef6793"/>
              <use :href="href('spark')" transform="translate(294 90) scale(.83)" fill="white"/>
            </g>
            <clipPath :id="uid+'portrait'"><rect x="-83" y="-101" width="166" height="187" rx="8"/></clipPath>
            <g :id="uid+'booth-back'" transform="translate(180 136) rotate(-8)">
              <rect x="-107" y="-120" width="216" height="241" rx="12" fill="#a380ca" stroke="#683d83" stroke-width="2.8" transform="rotate(16)"/>
              <rect x="-102" y="-118" width="205" height="237" rx="8" fill="#fff3fb" stroke="#66365e" stroke-width="2.6"/>
              <rect x="-96" y="-113" width="193" height="226" rx="8" :fill="url('holo')"/>
              <rect x="-85" y="-103" width="170" height="191" rx="9" fill="#fffbe5" stroke="white" stroke-width="4"/>
              <image v-if="design.face === 'booth' && inspecting && portrait && portrait !== failedPortrait" :key="portrait"
                :href="portrait" x="-83" y="-101" width="166" height="187" :clip-path="url('portrait')" preserveAspectRatio="xMidYMid slice"
                @error="failedPortrait = ($event.currentTarget as SVGImageElement).getAttribute('href')"/>
              <text v-else x="0" y="16" font-size="72" text-anchor="middle" font-weight="900" fill="#e45284">{{ initial }}</text>
              <use :href="href('flower')" transform="translate(-76 70) rotate(-21) scale(1.68)" fill="#ff7394" stroke="white" stroke-width=".65"/>
              <use :href="href('daisy')" transform="translate(86 -66) scale(.5)" :fill="url('mint')"/>
              <use :href="href('star')" transform="translate(84 76) rotate(16) scale(.81)" :fill="url('honey')" stroke="white" stroke-width="4"/>
              <use :href="href('spark')" transform="translate(-70 -76) scale(.65)" fill="white"/>
              <use :href="href('spark')" transform="translate(58 57) scale(.51)" fill="white"/>
              <text x="0" y="106" fill="#432751" text-anchor="middle" letter-spacing="2.3" font-size="13.5" font-weight="900">HARAJUKU</text>
            </g>
          </defs>
          <path d="M0 0H640V275H0Z" :fill="url('wall')"/>
          <path d="M0 0H640V275H0Z" :fill="url('grid')"/>
          <path d="M0 275H640V386H0Z" :fill="url('floor')"/>
          <path d="M0 275H640M0 300H640M0 337H640M0 383H640M38 275-137 386M110 275-15 386M180 275 98 386M250 275 212 386M320 275V386M390 275 428 386M460 275 542 386M530 275 655 386M602 275 777 386"
            stroke="white" stroke-opacity=".48" stroke-width="2" fill="none"/>
          <rect x="80" y="-152" width="480" height="436" rx="96" fill="var(--hj-cove)" stroke="#54336d" stroke-opacity=".28" stroke-width="3"/>
          <rect x="89" y="-142" width="462" height="415" rx="88" :fill="url('wall')" stroke="#fffbec" stroke-width="5"/>
          <rect x="97" y="-137" width="446" height="398" rx="82" :fill="url('glass')" stroke="var(--hj-rim)" stroke-opacity=".65" stroke-width="2"/>
          <ellipse cx="320" cy="320" rx="295" ry="55" :fill="url('shadow')"/>
          <path d="M66 281H574V309A254 40 0 0 1 66 309Z" :fill="url('holo')" stroke="var(--hj-rim)" stroke-width="1.8"/>
          <path d="M66 286V301A254 40 0 0 0 574 301V286Z" :fill="url('glass')"/>
          <path d="M67 304A253 40 0 0 0 573 304" fill="none" stroke="#fff9f6" stroke-width="3.5" opacity=".74"/>
          <ellipse cx="320" cy="280" rx="254" ry="39" fill="var(--hj-plinth)" stroke="#fffcec" stroke-width="4"/>
          <ellipse cx="320" cy="280" rx="234" ry="31" :fill="url('glass')" stroke="var(--hj-rim)" stroke-width="1.7" stroke-opacity=".8"/>
          <ellipse cx="320" cy="283" rx="192" ry="23" :fill="url('shadow')"/>
          <g transform="translate(48 70) rotate(-9)"><g class="hj-swing"><use :href="href('pendant')"/></g></g>
          <g transform="translate(588 41) rotate(9) scale(.84)"><g class="hj-swing hj-late"><use :href="href('pendant')"/></g></g>
          <g v-for="([x,y,s],i) in [[112,165,1],[532,95,.83],[572,213,1.2],[75,227,.43],[137,76,.46],[520,254,.36],[610,155,.55]]"
            :key="i" :transform="'translate('+x+' '+y+') scale('+s+')'">
            <use class="hj-twinkle" :style="{ animationDelay: -i*.46+'s' }" :href="href('spark')" stroke="var(--hj-rim)" stroke-width="1.55" fill="white"/>
          </g>
          <g transform="translate(140 17)">
            <g ref="display" class="hj-slide">
              <g :key="design.face + '-' + inspecting + (printing ? '-print' : '')" class="hj-object"
                :class="{ 'hj-turned': inspecting, 'hj-print': printing }">
                <use :href="href(design.face + (inspecting ? '-back' : ''))"/>
              </g>
            </g>
          </g>
        </svg>
        <span class="hj-inspect" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 16-5l2 3m-6-1 6 1 1-6M21 12a9 9 0 0 1-16 5l-2-3m6 1-6-1-1 6" /></svg>
          {{ inspecting ? design.back : design.inspect }}
        </span>
      </button>
      <nav class="hj-rail" aria-label="沿街橱窗">
        <button v-for="(item, index) in shop.items" :key="item.id" type="button" :data-product-id="item.id"
          :aria-pressed="selected === index" :aria-label="item.name + '详情'" @click="choose(index)">
          <svg viewBox="0 0 360 270" :data-product-image="item.id" aria-hidden="true"><use :href="href(art[item.id].face)" /></svg>
          <span>{{ item.name }}<small>{{ price(item.price) }}</small></span>
        </button>
      </nav>
      <article class="hj-till" :data-harajuku-item="current.id">
        <div class="hj-label">
          <h2>{{ current.name }}<small>{{ current.brand }}</small></h2>
          <span data-product-owned>背包里有 {{ quote.owned }} {{ current.useUnit }}</span>
        </div>
        <p class="hj-copy">{{ current.description }}</p>
        <div class="hj-actions">
          <div class="hj-quantity" role="group" aria-label="购买数量">
            <button v-for="count in [1, 3, 5]" :key="count" type="button" :data-store-quantity="count"
              :aria-pressed="quantity === count" :disabled="pending" @click="quantity = count; clearNote()">{{ count }}{{ current.purchaseUnit }}</button>
          </div>
          <button type="button" class="hj-pay" :disabled="inactive || !!quote.blockedReason" data-harajuku-buy data-store-buy
            :aria-label="'购买' + current.name + '，' + quantity + current.purchaseUnit + '，共' + quote.totalPrice + '日元'"
            @keydown.enter="($event.repeat && $event.preventDefault())" @click="buy">
            <span>{{ pending ? '结账中' : '购买' }}</span><strong>{{ price(quote.totalPrice) }}</strong>
          </button>
        </div>
        <p v-if="receipt" class="hj-note" role="status" data-purchase-receipt>{{ receipt }}</p>
        <p v-if="quote.blockedReason || failure" class="hj-note hj-blocked" role="status" data-store-blocked>{{ quote.blockedReason || failure }}</p>
      </article>
      <footer v-if="status" class="hj-footer">
        <span>{{ status.isOpen ? '营业中' : '已打烊' }}　{{ status.hoursLabel }}</span>
        <i aria-hidden="true"></i><b aria-hidden="true">TOKYO</b>
      </footer>
    </div>
    <details :key="scope" class="hj-bag">
      <summary>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16l2 15H2ZM8 10V6a4 4 0 1 1 8 0v4"/></svg>
        随身背包
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
      </summary>
      <InventoryPanel :model="model" :actions="actions" />
    </details>
  </section>
</template>
