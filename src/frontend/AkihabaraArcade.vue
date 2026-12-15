<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import type { StoreItem } from '../runtime/convenience-store';

const props = defineProps<{ item: StoreItem; locked: boolean; order: number; delivered: number }>();
const emit = defineEmits<{ step: [delta: number] }>();
const uid = 'aki-' + useId() + '-';
const link = (id: string) => '#' + uid + id;
const paint = (id: string) => 'url(' + link(id) + ')';
const cartridge = computed(() => props.item.id === 'goods-retro-cartridge');
const pad = computed(() => props.item.id === 'goods-game-controller');
const capsule = computed(() => props.item.id === 'goods-capsule-toy');
const open = ref(false);
const shake = ref(0);
const test = ref(0);
const pressed = ref('');
const feet = ref(0);
const colors = ['#ff895c', '#eee5cb', '#46cfce', '#c46288', '#6485dc', '#f6cd61', '#b4d283'];
const keys = [
  { x: 337, y: 156, label: 'X', fill: '#3284ce' },
  { x: 369, y: 188, label: 'A', fill: '#e4483e' },
  { x: 337, y: 220, label: 'B', fill: '#e69c25' },
  { x: 305, y: 188, label: 'Y', fill: '#209675' },
];
const balls = [
  [192, 73, -36, 0], [226, 63, 22, 2], [260, 76, 56, 5], [295, 66, -12, 3],
  [176, 103, 22, 4], [213, 105, -28, 5], [250, 106, -11, 3], [285, 106, 43, 0], [312, 99, -22, 2],
  [190, 143, 13, 2], [232, 143, -42, 0], [275, 147, 26, 4], [315, 144, -63, 5],
];
const hint = computed(() => cartridge.value ? (open.value ? '合上盒盖' : '打开卡带盒')
  : pad.value ? (test.value ? '再试一个键' : '试按手柄上的按键') : shake.value ? '咔哒 · 再摇一摇' : '摇一摇样品');
const padNames: Record<string, string> = { '←': '左', '→': '右', '↑': '上', '↓': '下' };
function pressKey(dir: number, right: boolean) {
  pressed.value = right ? keys[dir].label : ['↑', '→', '↓', '←'][dir];
  feet.value = right ? 0 : dir === 1 ? 25 : dir === 3 ? -25 : 0;
  test.value++;
}
function tryPad(event: MouseEvent, right: boolean) {
  if (props.locked) return;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const dir = event.detail === 0 ? test.value % 4 : Math.abs(y) > Math.abs(x) ? y < 0 ? 0 : 2 : x < 0 ? 3 : 1;
  pressKey(dir, right);
}
let start: { x: number; y: number } | undefined;
let swiped = false;
function down(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return;
  start = { x: e.clientX, y: e.clientY };
  swiped = false;
  (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
}
function up(e: PointerEvent) {
  if (!start || !e.isPrimary) return;
  const dx = e.clientX - start.x;
  swiped = Math.abs(dx) > Math.max(34, Math.abs(e.clientY - start.y) * 1.5);
  start = undefined;
  if (swiped) emit('step', dx > 0 ? -1 : 1);
}
function suppressSwipe(e: MouseEvent) {
  if (swiped && e.detail > 0) { e.stopPropagation(); e.preventDefault(); }
  swiped = false;
}
</script>

<template>
  <div class="aki-stage" :class="{ 'aki-unboxed': open }" @pointerdown="down" @pointerup="up"
    @pointercancel="start = undefined" @click.capture="suppressSwipe">
    <svg class="aki-arcade" viewBox="0 0 480 370" aria-hidden="true">
      <defs>
        <linearGradient :id="uid+'wall'" x2="0" y2="1">
          <stop stop-color="#142037"/><stop offset=".52" stop-color="#413f64"/><stop offset="1" stop-color="#0a1822"/>
        </linearGradient>
        <linearGradient :id="uid+'screen'" x2="0" y2="1">
          <stop stop-color="#10294c"/><stop offset=".42" stop-color="#235b89"/><stop offset=".77" stop-color="#ed756e"/><stop offset="1" stop-color="#ffca7b"/>
        </linearGradient>
        <linearGradient :id="uid+'metal'" x2=".1" y2="1">
          <stop stop-color="#b8c8c4"/><stop offset=".12" stop-color="#7f96a7"/><stop offset=".42" stop-color="#d1d7d4"/>
          <stop offset=".62" stop-color="#647b8d"/><stop offset=".76" stop-color="#364557"/><stop offset="1" stop-color="#8595a2"/>
        </linearGradient>
        <linearGradient :id="uid+'case'" x2=".7" y2=".85">
          <stop stop-color="#fff7db"/><stop offset=".42" stop-color="#e1dbc9"/><stop offset=".6" stop-color="#fdf9ea"/><stop offset="1" stop-color="#b9b8af"/>
        </linearGradient>
        <linearGradient :id="uid+'edge'" x2=".32" y2=".9">
          <stop stop-color="#a8adb6"/><stop offset=".55" stop-color="#6c7785"/><stop offset="1" stop-color="#4b5466"/>
        </linearGradient>
        <linearGradient :id="uid+'red'" x2=".5" y2="1">
          <stop stop-color="#ff8151"/><stop offset=".32" stop-color="#ed5037"/><stop offset=".75" stop-color="#c42d35"/><stop offset="1" stop-color="#751a2d"/>
        </linearGradient>
        <linearGradient :id="uid+'surface'" x2="0" y2="1">
          <stop stop-color="#5a6879"/><stop offset=".25" stop-color="#334a5e"/><stop offset=".83" stop-color="#162635"/><stop offset="1" stop-color="#0e1e2c"/>
        </linearGradient>
        <linearGradient :id="uid+'foil'" x2="1" y2=".44">
          <stop stop-color="#baf6ff" stop-opacity=".2"/><stop offset=".16" stop-color="white" stop-opacity=".58"/>
          <stop offset=".27" stop-color="white" stop-opacity="0"/><stop offset=".7" stop-color="white" stop-opacity="0"/>
          <stop offset=".88" stop-color="#fff3e7" stop-opacity=".34"/><stop offset="1" stop-color="#9aa3ee" stop-opacity=".08"/>
        </linearGradient>
        <radialGradient :id="uid+'shadow'"><stop stop-color="#03091b" stop-opacity=".96"/><stop offset="1" stop-color="#081023" stop-opacity="0"/></radialGradient>
        <radialGradient :id="uid+'rim'"><stop stop-color="#98f9ff" stop-opacity="0"/><stop offset=".7" stop-color="#dbffff" stop-opacity="0"/><stop offset=".86" stop-color="#6c9dbe" stop-opacity=".45"/><stop offset="1" stop-color="#e7fdff" stop-opacity=".8"/></radialGradient>
        <pattern :id="uid+'lines'" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h5" stroke="#030e26" stroke-opacity=".38" stroke-width="2"/></pattern>
        <pattern :id="uid+'vents'" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="5" height="3" rx="1.5" fill="#060e19"/></pattern>
        <clipPath :id="uid+'tv'"><path d="M104 34Q105 21 122 20Q242 10 358 20Q375 21 376 34Q383 117 375 179Q373 192 360 193Q240 201 120 193Q106 192 105 179Q97 119 104 34Z"/></clipPath>
        <clipPath :id="uid+'glass'"><path d="M164 44H316L323 166H157Z"/></clipPath>
        <g :id="uid+'shelf'">
          <rect x="-5" width="94" height="265" fill="#0b1627"/>
          <g v-for="row in 4" :key="row" :transform="'translate(0 '+((row-1)*69-18)+')'">
            <g v-for="slot in 7" :key="slot" :transform="'translate('+((slot-1)*12-1)+' '+((slot*row)%3*2)+')'">
              <rect width="11" height="54" rx="1" :fill="colors[(slot*3+row*5)%colors.length]"/>
              <path d="M1 4h9m0 4H1m1 39h7" stroke="#e9edd9" stroke-width="2"/>
              <rect x="2" y="12" width="7" height="30" fill="#112137" opacity=".72"/>
              <path d="M5 16v5m0 2v8m0 3v4" stroke="#efeed5" stroke-width="2"/>
            </g>
            <rect y="57" width="88" height="11" fill="#141f30"/>
            <path d="M0 57h88" stroke="#718395" stroke-width="3"/>
            <rect x="10" y="59" width="31" height="7" fill="#b2b7a2"/><rect x="32" y="59" width="10" height="7" fill="#f45c45"/>
          </g>
          <rect width="91" height="265" fill="#08112a" opacity=".48"/>
          <rect x="82" width="8" height="270" fill="#0c1926"/><path d="M84 0v258" stroke="#6ac7c8" stroke-width="2"/>
        </g>
        <g :id="uid+'pixel'">
          <path fill="#101d38" d="M2 0h4v2h2v2h8V2h2V0h4v4h2v14h-2v2H2v-2H0V4h2z"/>
          <path fill="#ffab56" d="M4 2h2v2h2v2h8V4h2V2h2v4h2v10h-2v2H4v-2H2V6h2z"/>
          <path fill="#ffeed3" d="M6 10h12v2h2v4H4v-4h2z"/>
          <path fill="#1d2344" d="M6 8h2v5H6zm10 0h2v5h-2zm-6 4h4v2h-4z"/>
          <path fill="#ec6555" d="M3 13h3v2H3zm15 0h3v2h-3z"/>
        </g>
        <g :id="uid+'bolt'">
          <circle r="4.5" fill="#182237"/><circle r="3.4" :fill="paint('metal')"/><path d="M-2 0h4m-2-2v4" stroke="#354153" stroke-width="1.2"/>
        </g>
        <g :id="uid+'ball'">
          <circle r="22" fill="#eee6d3" stroke="#26324a" stroke-width="1.5"/>
          <path d="M-22 0a22 22 0 0 1 44 0q-22 6-44 0" fill="currentColor"/>
          <circle r="22" :fill="paint('rim')"/>
          <path d="M-21 0q21 6 42 0" fill="none" stroke="#1d2941" stroke-width="2"/>
          <path d="M-15-8q3-7 12-8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".83" fill="none"/>
          <path d="M7 16q5-2 8-7" stroke="#b1a7ac" stroke-width="1.3" fill="none" />
        </g>
        <g :id="uid+'cover'">
          <rect width="146" height="180" rx="3" fill="#102748"/>
          <rect x="3" y="3" width="140" height="174" rx="2" fill="#184a70"/>
          <circle cx="81" cy="91" r="60" fill="#ffa34e"/>
          <path d="M18 92h129m0 9H17m0 10h130m0 11H15m0 12h132" stroke="#bf4860" stroke-width="4"/>
          <g fill="#fff5be"><path d="M20 39l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM126 66l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle v-for="i in 15" :key="i" :cx="(i*57)%130+6" :cy="(i*i*7)%84 + 12" r="1"/></g>
          <path d="M3 107h12V89h12v8h5v19h7v-6h28v17h13v-6h21v-15h9V90h6v-9h8v9h8v22h11v65H3z" fill="#442952" />
          <path d="M3 135h14v-18h14v9h6v4h21v5h38v-12h14v6h11v-20h17v8h5v60H3z" fill="#101a3c"/>
          <path d="M8 150L112 81M16 156l90-65M36 156l70-56" stroke="#fff9cf" stroke-width="3"/>
          <g transform="translate(75 92) rotate(-19)">
            <path d="M-45 2h96l-5 11-32 8h-45l-14-7z" fill="#fb6c4f" stroke="#1c193e" stroke-width="4"/>
            <path d="M-20-3a23 23 0 1 1 46 0z" fill="#6edddd" stroke="#1c193e" stroke-width="3"/>
            <use :href="link('pixel')" transform="translate(-14 -25) scale(1.4)"/>
            <path d="M-44 4h88" stroke="#fff8db" stroke-width="5"/>
            <circle v-for="i in 4" :key="i" :cx="-40+16*i" cy="13" r="3" fill="#fff4ca"/>
          </g>
          <text x="74" y="32" fill="#131932" font-size="24" text-anchor="middle" font-weight="1000" letter-spacing="1">星际邮差</text>
          <text x="73" y="29" fill="#fff6d0" font-size="24" text-anchor="middle" font-weight="1000" letter-spacing="1">星际邮差</text>
          <text x="73" y="46" fill="#f9c467" font-size="8" letter-spacing="2" text-anchor="middle" font-weight="bold">NIGHT POST</text>
          <rect x="8" y="163" width="65" height="9" fill="#fbd680"/>
          <path d="M13 167h20m4 0h9m4 0h18" stroke="#462444" stroke-width="2"/>
          <path d="M96 168h39" stroke="#ed9582" stroke-width="5"/>
        </g>
      </defs>

      <rect width="480" height="370" :fill="paint('wall')"/>
      <use :href="link('shelf')" transform="translate(-9 0) skewY(7)"/>
      <use :href="link('shelf')" transform="translate(489 0) scale(-1 1) skewY(7)"/>
      <rect x="79" y="2" width="322" height="254" rx="22" fill="#15212d" stroke="#49586a" stroke-width="3"/>
      <path d="M82 26q0-21 21-21h274q21 0 21 21" stroke="#85929d" stroke-width="2" fill="none"/>
      <path d="M100 32Q105 17 121 16Q242 6 359 16Q375 17 380 32Q388 117 379 181Q378 196 362 198Q240 207 118 198Q102 196 101 181Q92 119 100 32Z" fill="#060d1d" stroke="#405364" stroke-width="3"/>
      <g :clip-path="paint('tv')">
        <rect x="94" y="10" width="290" height="194" :fill="paint('screen')"/>
        <circle cx="300" cy="103" r="43" fill="#ffdaa0" opacity=".9"/>
        <path d="M257 97h86m0 9h-86m2 10h82m-4 11h-74m9 10h56" stroke="#ec846f" stroke-width="4"/>
        <path d="M99 135h6v-32h19V86h14v43h8v-15h21v17h16V98h12v16h12V88h6V76h6v12h8v31h22v-9h18v25h16v-10h18v20h16v-32h13V98h13v25h13v-19h19v50h9v55H99z" fill="#28315a"/>
        <path d="M95 159h25v-25h22v10h19v-9h17v27h31v-38h28v27h18v-16h21v16h20v-2h48v-20h25v20h10v52H95z" fill="#102340"/>
        <path v-for="i in 22" :key="i" :d="'M'+ (100+i*12)+' '+(145+i%5*8)+'v4m0 5v3'" stroke="#ffbf76" stroke-width="4"/>
        <g fill="#fff3cc" class="aki-stars">
          <rect v-for="i in 34" :key="i" :x="104+(i*79)%270" :y="18+(i*i*23)%80" width="2" height="2"/>
          <path d="M224 19v12m-6-6h12m107 25v12m-6-6h12" stroke="currentColor" stroke-width="2"/>
        </g>
        <g v-if="pad" class="aki-test-monitor">
          <path d="M135 70h206" stroke="#84e5df" stroke-width="1" stroke-dasharray="3 6"/>
          <g :key="test" :transform="'translate('+(183+feet)+' '+(pressed==='↑'?33:pressed==='↓'?63:48)+')'">
            <g :class="{ 'aki-hop': test }"><use :href="link('pixel')" transform="scale(2.2)"/></g>
          </g>
          <text x="284" y="83" fill="#fff4bf" stroke="#20213d" stroke-width="5" paint-order="stroke" text-anchor="middle" font-family="monospace" font-size="38" font-weight="bold">{{ pressed || '▶' }}</text>
        </g>
        <rect x="94" width="290" height="207" :fill="paint('lines')"/>
        <path d="M95 78L215 9H95Zm0 26L242 9h39L97 140Z" fill="#defaff" opacity=".065"/>
        <rect x="93" y="8" width="293" height="193" rx="25" :fill="paint('rim')" opacity=".31"/>
      </g>
      <rect x="100" y="212" width="145" height="22" :fill="paint('vents')"/>
      <circle cx="363" cy="223" r="14" stroke="#080d15" stroke-width="4" :fill="paint('metal')"/>
      <path d="M361 213l2 9" stroke="#121c31" stroke-width="2"/>
      <rect x="315" y="221" width="14" height="4" rx="2" fill="#80ffd0"/>
      <path d="M0 248H480V370H0Z" :fill="paint('surface')"/>
      <g fill="none" stroke="#77c7d4" stroke-width="1" opacity=".25">
        <path v-for="i in 17" :key="i" :d="'M'+(240+(i-9)*27)+' 249L'+(240+(i-9)*48)+' 373'"/>
        <path d="M0 249h480M0 260h480M0 275h480M0 294h480M0 317h480M0 346h480"/>
      </g>
      <path d="M0 247h480" stroke="#041128" stroke-width="7"/>
      <path d="M0 247h480" stroke="#53dbd6" stroke-width="2"/>
      <ellipse cx="240" cy="314" rx="194" ry="35" :fill="paint('shadow')"/>
      <g v-if="cartridge" class="aki-arrive">
        <g class="aki-pack">
          <g transform="translate(132 48) rotate(-10 90 113)">
            <rect x="1" y="6" width="186" height="234" rx="10" fill="#37445a" stroke="#0f1824" stroke-width="4"/>
            <rect width="185" height="230" rx="9" :fill="paint('case')" stroke="#627794" stroke-width="2.8"/>
            <rect x="9" y="8" width="166" height="213" rx="6" fill="#9da3af" stroke="#fff3db" stroke-width="3"/>
            <path d="M18 36h144v155H18z" fill="#536379"/>
            <rect x="29" y="44" width="121" height="139" rx="5" fill="#a8a79e"/>
            <path d="M15 35v155h153M121 195h44" fill="none" stroke="#dcd5c5" stroke-width="3"/>
            <g class="aki-manual">
              <rect x="15" y="21" width="147" height="192" rx="2" fill="#536379"/>
              <rect x="14" y="17" width="147" height="192" rx="2" fill="#ede4cb" stroke="#867262" stroke-width="2"/>
              <path d="M15 21h144m-144 179h144" stroke="#fffceb" stroke-width="4"/>
              <path d="M18 29h139v29H18z" fill="#d34632"/>
              <text x="88" y="50" text-anchor="middle" fill="#fff9e6" font-size="16" font-weight="bold">原装说明书</text>
              <use :href="link('pixel')" transform="translate(31 71) scale(1.7)" />
              <path d="M83 76h59m-59 9h35m-35 10h52m-52 9h28M31 122h111m-111 8h105m-105 8h111m-111 8h89m-89 8h105M31 178h68" stroke="#81796f" stroke-width="3"/>
              <rect x="120" y="171" width="24" height="17" fill="#c54639"/>
            </g>
            <g class="aki-lid">
              <path d="M0 4q1-6 8-6h165l12 11v210q0 11-10 11H9q-9 0-9-9Z" fill="#f5e9c6" stroke="#6a7b8d" stroke-width="3"/>
              <rect x="4" y="2" width="15" height="226" rx="6" fill="#d64a35"/>
              <path d="M19 4v220M7 9v206" stroke="#ffc585" stroke-width="2"/>
              <path d="M31 13h42m5 0h14" stroke="#372d3e" stroke-width="3"/>
              <path d="M173 12h-26m-5 0h-8" stroke="#d04b40" stroke-width="5"/>
              <use :href="link('cover')" x="28" y="22"/>
              <path d="M29 210h6m3 0h20m4 0h12m5 0h6m-56 7h39m4 0h12" stroke="#5b585c" stroke-width="2"/>
              <rect x="115" y="207" width="56" height="15" rx="3" fill="#28283b"/>
              <text x="143" y="217.5" fill="#eee6cb" text-anchor="middle" font-size="9" font-weight="bold">HANDHELD</text>
              <path d="M177 2l-6 6 3 10 5-2 4 5 1-12zM3 214l-1 9 6 6h14l-6-4-8-3Z" fill="#ae9571"/>
              <path d="M39 3h48L21 143V79zM178 80v35l-51 108h-24z" fill="#fff" opacity=".095"/>
            </g>
          </g>
        </g>
        <g class="aki-loose">
          <g transform="translate(243 166) rotate(11 70 78)">
            <rect x="1" y="9" width="142" height="145" rx="7" fill="#354456" stroke="#0a172c" stroke-width="3"/>
            <path d="M1 6Q1 1 6 1H120L142 21V140Q142 146 136 146H7Q1 146 1 140Z" :fill="paint('case')" stroke="#e7e3d2" stroke-width="3"/>
            <rect x="17" y="9" width="101" height="20" rx="10" fill="#989e9f" stroke="#b7bbb8" stroke-width="2"/>
            <text x="67" y="23" fill="#e0dccb" font-size="12" font-weight="bold" text-anchor="middle" letter-spacing="1">UC • POCKET</text>
            <path d="M4 10h10M4 16h9M4 22h10M124 22h12M4 28h14m105 0h16" stroke="#89949e" stroke-width="2"/>
            <rect x="12" y="36" width="117" height="88" rx="5" fill="#49566b" stroke="#858787" stroke-width="2"/>
            <path d="M20 41h30v77H20z" fill="#c84338"/>
            <text transform="rotate(-90 38 112)" x="38" y="112" fill="#fff7d9" font-size="10" font-weight="bold" letter-spacing="1">NIGHT POST</text>
            <use :href="link('cover')" transform="translate(49 41) scale(.51 .43)"/>
            <path d="M54 131h31l-15 10z" fill="#939894"/>
            <path d="M10 144h120" stroke="#c5c2b4" stroke-width="2"/>
            <path d="M15 27v106m112-106v106" stroke="white" stroke-width="1" opacity=".32"/>
          </g>
        </g>
      </g>

      <g v-else-if="pad" class="aki-arrive">
        <path d="M239 140C201 66 424 161 416 63S381 2 377 -16" stroke="#050e1c" stroke-width="15" fill="none"/>
        <path d="M235 140C200 69 415 157 412 63S383 2 374 -16" stroke="#758091" stroke-width="3" fill="none"/>
        <rect x="225" y="106" width="30" height="38" rx="5" fill="#1a2336"/>
        <path d="M227 112h26m-26 6h26m-26 6h26" stroke="#55677c" stroke-width="2"/>
        <path d="M92 140q0-35 47-35h59v36M388 140q0-35-47-35h-59v36" :fill="paint('edge')" stroke="#132036" stroke-width="4"/>
        <path d="M82 163Q96 128 139 129H341Q384 128 398 163L420 243Q428 295 382 308Q355 316 330 287L305 263H175L150 287Q125 316 98 308Q52 295 60 243Z" :fill="paint('edge')" stroke="#10182b" stroke-width="5"/>
        <path d="M86 152Q99 117 139 117H341Q381 117 394 152L416 226Q427 274 382 289Q354 296 330 266L305 243H175L150 266Q126 296 98 289Q53 274 64 226Z" :fill="paint('case')" stroke="#f9f5dc" stroke-width="4"/>
        <path d="M85 169Q100 131 143 129H338Q376 131 395 169L407 211Q417 262 375 272L361 271Q346 268 324 240Q302 230 285 231H195Q168 230 155 240Q119 293 88 262Q65 243 73 211Z" fill="#d0c7b8"/>
        <path d="M199 158h82m-82 6h82m-82 6h82m-82 6h82" stroke="#bbb8aa" stroke-width="2"/>
        <circle cx="143" cy="188" r="55" fill="#a7a69d" stroke="#eee6d3" stroke-width="3"/>
        <circle cx="143" cy="188" r="51" fill="#bdb9aa"/>
        <g :key="'d'+test" :class="{ 'aki-clack': padNames[pressed] }">
          <path d="M128 147H158V174H184V205H158V232H128V205H102V174H128Z" fill="#0e1628" stroke="#182339" stroke-width="7" stroke-linejoin="round"/>
          <path d="M129 144H157V172H184V198H157V226H129V198H102V172H129Z" :fill="paint('edge')" stroke="#78808a" stroke-width="3" stroke-linejoin="round"/>
          <path d="M130 145H156V173H183V197H156V225H130V197H103V173H130Z" fill="#252d42"/>
          <circle cx="143" cy="185" r="12" stroke="#505669" stroke-width="1.3" fill="#141d32"/>
          <path v-for="(d, i) in ['↑','→','↓','←']" :key="d" d="M137 160l6-8 6 8z" :transform="'rotate('+i*90+' 143 185)'" :fill="pressed===d?'#74ffe3':'#8492a3'"/>
        </g>
        <circle cx="337" cy="188" r="56" fill="#28344b" stroke="#dcd8ca" stroke-width="4"/>
        <g v-for="button in keys" :key="button.label" :transform="'translate('+button.x+' '+button.y+')'">
          <circle r="19.5" fill="#0c1527"/>
          <g :key="test" :class="{ 'aki-clack': pressed===button.label }">
            <circle r="17" :fill="button.fill"/>
            <circle r="17" fill="black" opacity=".34"/>
            <circle cy="-4" r="16" :fill="button.fill" :stroke="pressed===button.label ? '#ffec9e' : '#faf4de80'" stroke-width="2.3"/>
            <path d="M-11-9q4-9 16-7" stroke="#fffbdf" stroke-opacity=".48" stroke-width="2" fill="none"/>
            <text text-anchor="middle" y="2" font-size="16" font-weight="bold" fill="#fff8ec">{{ button.label }}</text>
          </g>
        </g>
        <g v-for="(word,i) in ['SELECT','START']" :key="word" :transform="'translate('+(221+i*38)+' 200)'">
          <rect transform="rotate(-22)" x="-15" y="-5" width="30" height="11" rx="6" fill="#52596a" stroke="#898990" stroke-width="3"/>
          <text y="21" font-size="7.5" font-weight="bold" fill="#3d4558" text-anchor="middle">{{ word }}</text>
        </g>
        <text x="240" y="146" fill="#b53030" font-family="monospace" font-style="italic" font-size="14" font-weight="bold" text-anchor="middle">PULSE 04</text>
        <use :href="link('bolt')" x="97" y="254"/><use :href="link('bolt')" x="383" y="254"/>
      </g>

      <g v-else-if="capsule" class="aki-arrive">
        <path d="M160 27h160l12 269-16 19H164l-16-19Z" fill="#2a2637" stroke="#142439" stroke-width="5"/>
        <path d="M164 44H316L323 166H157Z" fill="#b8f0ef" stroke="#8fa6bd" stroke-width="6"/>
        <g :clip-path="paint('glass')">
          <path d="M172 53h137v122H172z" fill="#25485d"/>
          <g :key="shake" :class="{ 'aki-rattle': shake > 0 }">
            <use v-for="([x,y,r,c],i) in balls" :key="i" :href="link('ball')" :color="colors[c]" :transform="'translate('+x+' '+y+') rotate('+r+')'" />
          </g>
          <path d="M164 44H316L323 166H157Z" :fill="paint('foil')"/>
          <path d="M175 48L167 161m17-112-4 64m126-64 6 111" stroke="#fff" stroke-width="3" stroke-opacity=".42"/>
        </g>
        <path d="M149 38q0-23 25-23h132q25 0 25 23v11H149Z" :fill="paint('red')" stroke="#732434" stroke-width="3"/>
        <path d="M160 32q2-11 19-11h120" stroke="#ffe0b0" stroke-width="4" stroke-linecap="round" fill="none"/>
        <text x="240" y="41" text-anchor="middle" font-size="16" font-weight="1000" fill="#fff5d3" letter-spacing="3">CAPSULE</text>
        <path d="M149 161H331V294Q331 306 319 306H161Q149 306 149 294Z" :fill="paint('red')" stroke="#7c1e35" stroke-width="3"/>
        <path d="M152 164h176M155 170v118q0 9 8 10" stroke="#ffb395" stroke-width="3" fill="none"/>
        <rect x="161" y="172" width="158" height="77" rx="7" :fill="paint('case')" stroke="#8f4a44" stroke-width="2"/>
        <rect x="167" y="186" width="40" height="28" rx="2" fill="#fcce3b" stroke="#dd8e2e" stroke-width="2"/>
        <text x="187" y="205" text-anchor="middle" font-size="14" font-weight="bold" fill="#4e2b27">¥{{ item.price }}</text>
        <use :href="link('pixel')" transform="translate(178 220) scale(.82)"/>
        <rect x="286" y="181" width="22" height="39" rx="7" :fill="paint('metal')" stroke="#738397" stroke-width="2"/>
        <path d="M297 187v27" stroke="#152235" stroke-width="4"/>
        <rect x="288" y="226" width="18" height="11" rx="4" fill="#bc3441"/>
        <g transform="translate(245 211)">
          <circle r="35" fill="#2a3240" stroke="#657585" stroke-width="3"/>
          <circle r="31" :fill="paint('metal')" stroke="#edf0e4" stroke-width="1.6"/>
          <circle r="24" fill="#352e42" stroke="#687481" stroke-width="2"/>
          <g :key="'knob'+order" :class="{ 'aki-crank': delivered > 0 }">
            <rect x="-26" y="-8" width="52" height="21" rx="7" fill="#152038"/>
            <rect x="-26" y="-11" width="52" height="19" rx="6" :fill="paint('case')" stroke="#f9f8f4" stroke-width="2"/>
            <path d="M-16-4v6m7-6v6m7-6v6m7-6v6m7-6v6" stroke="#978b78" stroke-width="2"/>
          </g>
        </g>
        <path d="M196 296v-31q0-8 11-8h66q11 0 11 8v31z" fill="#0a1421" stroke="#8e2e38" stroke-width="4"/>
        <path d="M204 289h73l14 16H190z" :fill="paint('metal')"/>
        <use :href="link('bolt')" x="167" y="290"/><use :href="link('bolt')" x="314" y="290" />
        <g :key="'drops'+order">
          <g v-for="i in delivered" :key="i" class="aki-dispense" :style="{ '--to': (-76+(i-1)*32)+'px', animationDelay: (330+i*90)+'ms' }">
            <use :href="link('ball')" :color="colors[i%colors.length]" transform="scale(.8)"/>
          </g>
        </g>
        <g transform="translate(364 265)">
          <ellipse cy="47" rx="62" ry="14" :fill="paint('shadow')"/>
          <g :key="shake" :class="{ 'aki-shake': shake }"><use :href="link('ball')" color="#ffa62c" :transform="shake % 2 ? 'rotate(22) scale(2)' : 'rotate(-25) scale(2)'"/></g>
        </g>
      </g>
    </svg>

    <button v-if="cartridge" type="button" class="aki-part aki-box" data-aki-box :aria-expanded="open" aria-label="查看卡带与原装说明书"
      :disabled="locked" @click="open = !open" />
    <template v-if="pad">
      <button type="button" class="aki-part aki-dpad" aria-label="试按方向键" data-aki-pad="direction" :disabled="locked" @click="tryPad($event, false)" />
      <button type="button" class="aki-part aki-abxy" aria-label="试按彩色键" data-aki-pad="color" :disabled="locked" @click="tryPad($event, true)" />
      <span class="sr-only" role="status" data-aki-pad-result>{{ pressed ? '按下了' + (padNames[pressed] ?? pressed) + '键' : '' }}</span>
    </template>
    <button v-else-if="capsule" type="button" class="aki-part aki-sample" aria-label="摇一摇扭蛋样品" data-aki-sample :disabled="locked" @click="shake++" />
    <button v-for="delta in [-1, 1]" :key="delta" type="button" class="aki-cycle" :class="{ 'aki-right': delta > 0 }"
      :aria-label="delta > 0 ? '下一件商品' : '上一件商品'" :disabled="locked" @click="emit('step', delta)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 4 8 12l8 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/></svg>
    </button>
    <button v-if="cartridge || pad || capsule" type="button" class="aki-hint" :disabled="locked"
      @click="cartridge ? open = !open : pad ? pressKey(test % 4, true) : shake++">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10V6q0-2 2-2t2 2v4l2-1 5 2v5l-2 3H8l-6-7q1-3 4-1zM2 6H0m3-4L1 0m7 2V0m4 3 2-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>
      {{ hint }}
    </button>
  </div>
</template>
