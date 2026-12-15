<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';

const props = defineProps<{ headline: string; sub: string; closed: boolean }>();
const stem = 'ring-' + useId() + '-';
const id = (key: string) => stem + key;
const paint = (key: string) => 'url(#' + id(key) + ')';
const link = (key: string) => '#' + id(key);
const art = ref<SVGSVGElement>();
const frozen = ref(true);
let media: MediaQueryList | undefined;
const systemMotion = () => { frozen.value = !!media?.matches; };
onMounted(() => {
  media = art.value?.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  systemMotion();
  media?.addEventListener?.('change', systemMotion);
});
onBeforeUnmount(() => media?.removeEventListener?.('change', systemMotion));
const position = ref(50);
const target = computed(() => 150 + position.value * 6.6);
const beam = computed(() => 'M472 39H488L' + (target.value + 85) + ' 385Q' + target.value + ' 405 ' + (target.value - 85) + ' 385Z');
function aim(e: PointerEvent) {
  if (props.closed || !art.value || !e.isPrimary || e.buttons !== 1) return;
  const bounds = art.value.getBoundingClientRect();
  if (!bounds.width) return;
  const x = (e.clientX - bounds.left) / bounds.width * 960;
  position.value = Math.round(Math.max(0, Math.min(100, (x - 150) / 6.6)));
}
const lamps = [
  { x: 112, y: 53, angle: -25, side: 'a' }, { x: 224, y: 49, angle: 10, side: 'b' },
  { x: 320, y: 47, angle: -21, side: 'a' }, { x: 640, y: 47, angle: 21, side: 'b' },
  { x: 736, y: 49, angle: -10, side: 'a' }, { x: 848, y: 53, angle: 25, side: 'b' },
];
</script>

<template>
  <div class="rg-theatre" :class="{ 'is-still': frozen || closed, 'is-closed': closed }">
    <svg ref="art" class="rg-art" viewBox="0 0 960 444" aria-hidden="true" @pointerdown="aim" @pointermove="aim">
      <defs>
        <linearGradient :id="id('drape')" x2="0" y2="1">
          <stop stop-color="#050719"/><stop offset=".44" stop-color="#141932"/><stop offset="1" stop-color="#080c1e"/>
        </linearGradient>
        <linearGradient :id="id('duo')">
          <stop stop-color="var(--rg-a)"/><stop offset=".5" stop-color="#edfbff"/><stop offset="1" stop-color="var(--rg-b)"/>
        </linearGradient>
        <radialGradient :id="id('floor')">
          <stop stop-color="#354167"/><stop offset=".65" stop-color="#1d2947"/><stop offset="1" stop-color="#090e1e"/>
        </radialGradient>
        <radialGradient :id="id('spot')">
          <stop stop-color="#fff"/><stop offset=".21" stop-color="#dfedff" stop-opacity=".8"/>
          <stop offset=".6" stop-color="#bdedff" stop-opacity=".29"/><stop offset="1" stop-color="#a4dcff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient :id="id('follow')" x2="0" y2="1">
          <stop stop-color="#fff" stop-opacity=".85"/><stop offset=".42" stop-color="#e5f8ff" stop-opacity=".10"/>
          <stop offset="1" stop-color="#fbf9ea" stop-opacity=".27"/>
        </linearGradient>
        <template v-for="tone in ['a','b']" :key="tone">
          <radialGradient :id="id('bloom'+tone)">
            <stop :stop-color="'var(--rg-' + tone + ')'" stop-opacity=".89"/>
            <stop offset=".3" :stop-color="'var(--rg-' + tone + ')'" stop-opacity=".46"/>
            <stop offset="1" :stop-color="'var(--rg-' + tone + ')'" stop-opacity="0"/>
          </radialGradient>
          <linearGradient :id="id('beam'+tone)" x2="0" y2="1">
            <stop stop-color="#fff"/><stop offset=".07" :stop-color="'var(--rg-' + tone + ')'" stop-opacity=".86"/>
            <stop offset=".62" :stop-color="'var(--rg-' + tone + ')'" stop-opacity=".24"/>
            <stop offset="1" :stop-color="'var(--rg-' + tone + ')'" stop-opacity="0"/>
          </linearGradient>
        </template>
        <pattern :id="id('mesh')" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 0h5v5H0z" fill="#0a0b1a"/><circle cx="2" cy="2" r="1.4" fill="#273353"/>
        </pattern>
        <pattern :id="id('led')" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.5" fill="#abbfff" opacity=".22"/>
        </pattern>
        <pattern :id="id('truss')" width="45" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 0L22.5 22 45 0M0 22L22.5 0 45 22" fill="none" stroke="#526280" stroke-width="2"/>
        </pattern>
        <g :id="id('amp')">
          <rect x="-56" y="-102" width="112" height="102" rx="5" stroke="#586789" stroke-width="2" fill="#080b18"/>
          <rect x="-50" y="-76" width="100" height="70" rx="2" :fill="paint('mesh')" stroke="#4f5975"/>
          <rect x="-51" y="-97" width="102" height="14" fill="#29314a"/>
          <circle v-for="n in 7" :key="n" :cx="-44 + n*10" cy="-90" r="2.5" fill="#d8c69f"/>
          <circle cx="-43" cy="-90" r="2.5" fill="#ffa77e"/>
          <path d="M-14-57l5-6 6 7 6-7 6 7 5-6M-47 0v6m94 0v6" stroke="#8798b9" stroke-width="3" fill="none"/>
        </g>
        <g :id="id('guitar')">
          <path d="M-19 4L0-52 19 4M-15-15H15" stroke="#17223d" stroke-width="5" fill="none"/>
          <path d="M-3-56H3V-148L7-162 3-168-5-163-4-145Z" fill="#9f7256" stroke="#080f22" stroke-width="2"/>
          <path d="M-4-142H4V-53H-4z" fill="#211e2e" stroke="#c18d60"/>
          <path d="M-4-136H4m-8 9H4m-8 9H4m-8 7H4m-8 7H4m-8 6H4m-8 6H4m-8 5H4m-8 5H4" stroke="#9c8a85" fill="none"/>
          <path d="M-3-64C-14-62-12-77-17-77Q-24-72-18-52C-17-41-29-37-25-19Q-21-3 0-5Q31-5 22-32C19-40 11-46 16-55C18-59 19-67 14-70Q7-54 3-62Z" fill="currentColor" stroke="#0c1324" stroke-width="2"/>
          <path d="M-14-58Q-10-50 5-54Q0-38 13-31L8-23-10-25Z" fill="#f3ecdf" opacity=".83"/>
          <path d="M-7-50H7m-14 11H7M-7-29H7" stroke="#19243e" stroke-width="4"/>
          <path d="M-1-159V-28m2-127V-28" stroke="#f5edd9" stroke-width=".85" fill="none"/>
          <circle cx="13" cy="-23" r="2.6" fill="#1b2443"/>
          <path d="M-5-151h-4m4-5h-4m4-5h-4" stroke="#b1bed5" stroke-width="3"/>
        </g>
        <g :id="id('stand')" fill="none" stroke-linecap="round">
          <path d="M0 0V-145L-28-159M-24 1L0-21 24 1M0-18V4" stroke="#070919" stroke-width="5"/>
          <path d="M-1-24V-143l-27-15" stroke="#97aac8" stroke-width="1.6"/>
          <path d="M-33-159l21 4" stroke="#101426" stroke-width="8"/>
          <circle cx="-35" cy="-160" r="5" fill="#1a2034" stroke="#b7bedd" stroke-width="1.4"/>
          <path d="M-15-155Q17-131 3-99Q-9-56 4-6" stroke="#090d1c" stroke-width="2"/>
        </g>
        <g :id="id('cymbal')">
          <path d="M0 0V-106M-17 0L0-23 17 0" fill="none" stroke="#abb6d8" stroke-width="2.7"/>
          <path d="M-33-93Q-8-96-5-99L5-99Q12-95 33-93Q8-90-33-93" fill="#efbe72" stroke="#ffde9c" stroke-width="1.7"/>
        </g>
        <g :id="id('tom')">
          <path d="M-21-17h42v31q-21 6-42 0z" fill="#1c678e" stroke="#a2cbd6" stroke-width="2"/>
          <ellipse cy="-17" rx="21" ry="4" fill="#8ba6bc" stroke="#dae5f3" stroke-width="2"/>
          <path d="M-17-15V13M-4-13V16M14-14V15" stroke="#b0c6d7" stroke-width="2.5"/>
        </g>
      </defs>
      <!-- LED wall: the selected bill, never an assertion that a performer is present. -->
      <rect width="960" height="444" :fill="paint('drape')"/>
      <ellipse cx="227" cy="259" rx="373" ry="276" :fill="paint('blooma')" opacity=".48"/>
      <ellipse cx="735" cy="270" rx="308" ry="268" :fill="paint('bloomb')" opacity=".56"/>
      <rect x="223" y="65" width="514" height="247" fill="#080f22"/>
      <rect x="223" y="65" width="514" height="247" :fill="paint('led')"/>
      <g fill="none" stroke-width="3">
        <rect x="209" y="53" width="542" height="260" :stroke="paint('duo')" opacity=".38"/>
        <circle v-for="r in [103,113,138]" :key="r" cx="480" cy="184" :r="r" :stroke="paint('duo')" :stroke-opacity="r === 113 ? .85 : .19" :stroke-width="r === 113 ? 3 : 1.5"/>
        <circle cx="480" cy="184" r="121" :stroke="paint('duo')" stroke-dasharray="1 7" stroke-width="4" opacity=".5"/>
        <path d="M382 107A124 124 0 0 1 480 60m99 200a124 124 0 0 1-99 48" :stroke="paint('duo')" stroke-width="5"/>
      </g>
      <g v-for="side in [0,1]" :key="side" :transform="side ? 'translate(960) scale(-1 1)' : ''">
        <path d="M62 38Q126 124 241 33M54 26Q157 104 340 24M233 17Q315 87 431 20" fill="none" stroke="#050919" stroke-width="4"/>
        <g transform="translate(165 45) rotate(90)">
          <rect width="269" height="22" :fill="paint('truss')"/>
          <path d="M0 0H269M0 22H269" stroke="#506381" stroke-width="4"/>
        </g>
        <g v-for="n in 7" :key="n" :transform="'translate(199 ' + (64+n*29) + ')'">
          <rect x="-4" width="8" height="19" rx="3" fill="#d8fbff"/>
          <ellipse cy="10" rx="20" ry="39" :fill="paint(side ? 'bloomb' : 'blooma')"/>
        </g>
        <g transform="translate(93 54) rotate(9)">
          <g v-for="n in 6" :key="n" :transform="'translate(0 ' + (n*26) + ')'">
            <rect x="-44" y="-11" width="80" height="24" rx="3" fill="#080b14" stroke="#535b73"/>
            <rect x="-38" y="-8" width="68" height="17" :fill="paint('mesh')"/>
            <path d="M30-7V8" stroke="#a3b3cb" stroke-width="2"/>
          </g>
        </g>
        <g :fill="side ? 'var(--rg-b)' : 'var(--rg-a)'">
          <rect v-for="n in 20" :key="n" :x="243+5*n" :y="182-(n*11%25)" width="2.5" :height="2*(n*11%25)" opacity=".68"/>
        </g>
      </g>
      <rect y="0" width="960" height="22" :fill="paint('truss')"/>
      <path d="M0 22H960M0 28H960" stroke="#2b3756" stroke-width="5"/>
      <g v-for="lamp in lamps" :key="lamp.x" :transform="'translate(' + lamp.x + ' ' + lamp.y + ') rotate(' + lamp.angle + ')'">
        <g :class="'rg-ray rg-ray-' + lamp.side">
          <path d="M-9 0H9L101 374H-101Z" :fill="paint('beam'+lamp.side)"/>
          <path d="M-8 1L-45 304 2 1ZM5 1L80 300 9 1Z" :fill="paint('beam'+lamp.side)" opacity=".55"/>
          <rect x="-18" y="-23" width="36" height="26" fill="#11182e" stroke="#44547b" stroke-width="2" rx="7"/>
          <ellipse cy="4" rx="14" ry="5" fill="#fff"/>
        </g>
        <ellipse cy="6" rx="58" ry="49" :fill="paint('bloom' + lamp.side)"/>
        <ellipse cy="6" rx="26" ry="21" :fill="paint('spot')"/>
      </g>
      <g text-anchor="middle" fill="#f7fbff" class="rg-poster">
        <text x="480" y="118" font-size="23" letter-spacing="5" font-weight="900">RiNG</text>
        <text x="480" y="195" font-size="61" font-weight="900" stroke="#071024" stroke-width="6" paint-order="stroke">{{ headline }}</text>
        <text x="480" y="228" font-size="22" letter-spacing="4" font-weight="700" :fill="paint('duo')">{{ sub }}</text>
      </g>
      <g class="rg-motes" fill="#f1f2ff">
        <circle v-for="i in 44" :key="i" :cx="(i*573)%894+30" :cy="(i*239)%229+67" :r=".6+i%4*.42" :opacity=".25+i%5*.12"/>
      </g>
      <!-- Isolated drum riser, instruments, floor wedges and patch leads. -->
      <path d="M0 312H960V444H0Z" :fill="paint('floor')"/>
      <g fill="none" stroke="#a9bfee" opacity=".17">
        <path v-for="n in 18" :key="n" :d="'M' + (n*54-35) + ' 312L' + (n*103-508) + ' 444'"/>
        <path d="M0 321H960M0 335H960M0 355H960M0 384H960M0 422H960"/>
      </g>
      <ellipse cx="205" cy="353" rx="226" ry="55" :fill="paint('blooma')" opacity=".45"/>
      <ellipse cx="767" cy="343" rx="226" ry="60" :fill="paint('bloomb')" opacity=".46"/>
      <g stroke="#0a0e1d" fill="none" stroke-width="3.6">
        <path d="M82 316C91 365 211 337 155 368S253 401 359 366S424 402 510 392S562 381 525 359"/>
        <path d="M771 342C847 365 640 357 711 380S923 392 946 333M215 359C77 415 48 368 114 382S91 409 41 407"/>
      </g>
      <path d="M370 294H590L619 337H341Z" fill="#333e56" stroke="#a4adc1" stroke-width="2"/>
      <rect x="341" y="337" width="278" height="20" rx="2" fill="#0c1023" stroke="#475b74" stroke-width="2"/>
      <path d="M347 341H613" :stroke="paint('duo')" stroke-width="2"/>
      <g transform="translate(480 327)">
        <use :href="link('cymbal')" transform="translate(-76 0) rotate(-7) scale(.92)"/>
        <use :href="link('cymbal')" transform="translate(81 -1) rotate(5) scale(.97)"/>
        <use :href="link('cymbal')" transform="translate(98 2) scale(.74)"/>
        <path d="M-56-39V2M-86-39V1M49-31V1M80-31V1M-25-65V-19M24-65V-17" stroke="#9fb1cd" stroke-width="3"/>
        <use :href="link('tom')" transform="translate(-67 -37) scale(1.1 1.23)"/>
        <use :href="link('tom')" transform="translate(63 -35) scale(1.16 .64)"/>
        <use :href="link('tom')" transform="translate(-23 -68) rotate(8)"/>
        <use :href="link('tom')" transform="translate(23 -68) rotate(-5)"/>
        <circle cy="-33" r="40" fill="#203f66" stroke="#b8daec" stroke-width="4"/>
        <circle cy="-33" r="34.5" fill="#0c1328" stroke="#7896bd" stroke-width="2"/>
        <circle v-for="n in 10" :key="n" cy="-70" r="1.8" :transform="'rotate('+n*36+' 0 -33)'" fill="#fff"/>
        <text y="-27" font-size="17" font-style="italic" font-weight="900" text-anchor="middle" fill="#c3d7ec">RiNG</text>
      </g>
      <use :href="link('amp')" transform="translate(153 331)"/>
      <use :href="link('amp')" transform="translate(800 328) scale(1.08)"/>
      <use :href="link('amp')" transform="translate(695 325) scale(.7)"/>
      <use :href="link('guitar')" transform="translate(224 364) rotate(13) scale(1.12)" color="#fff0b6"/>
      <use :href="link('guitar')" transform="translate(752 364) rotate(-12) scale(-1.09 1.16)" color="#e98783"/>
      <use :href="link('stand')" transform="translate(328 367) scale(-.96 .96)"/>
      <use :href="link('stand')" transform="translate(554 382) scale(1 .85)"/>
      <use :href="link('stand')" transform="translate(638 361) scale(.9)"/>
      <g v-for="x in [69,303,638,863]" :key="x" :transform="'translate('+x+' 407)'">
        <path d="M-56 0L-42-34H47L60 0Z" :fill="paint('mesh')" stroke="#657393" stroke-width="2"/>
        <path d="M-56 0H60V11H-56Z" fill="#050817"/><path d="M-42-34H47" stroke="#8e9fbf" stroke-width="2"/>
      </g>
      <path d="M0 424H960" :stroke="paint('duo')" stroke-width="3"/>
      <path d="M0 434H960" :stroke="paint('duo')" stroke-dasharray="4 13" stroke-width="3" opacity=".62"/>
      <g v-if="!closed" class="rg-follow">
        <path :d="beam" :fill="paint('follow')" data-ring-beam/>
        <ellipse :cx="target" cy="384" rx="93" ry="16" :fill="paint('spot')" opacity=".76" data-ring-pool/>
        <ellipse cx="480" cy="42" rx="62" ry="49" :fill="paint('spot')"/>
        <rect x="457" y="4" width="46" height="36" rx="12" fill="#080b1b" stroke="#576882" stroke-width="3"/>
        <ellipse cx="480" cy="40" rx="15" ry="6" fill="#fff"/>
      </g>
    </svg>
    <div v-if="!closed" class="rg-lights">
      <label>追光
        <input type="range" min="0" max="100" step="1" v-model.number="position" data-ring-light
          aria-label="移动舞台追光" :aria-valuetext="position < 35 ? '舞台左侧' : position > 65 ? '舞台右侧' : '舞台中央'"/>
      </label>
      <button type="button" data-ring-motion :aria-pressed="!frozen" :aria-label="frozen ? '开启动态灯光' : '暂停动态灯光'" @click="frozen = !frozen">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path :d="frozen ? 'M5 3L16 10 5 17Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z'"/></svg>
        {{ frozen ? '静态' : '动态' }}
      </button>
    </div>
  </div>
</template>
