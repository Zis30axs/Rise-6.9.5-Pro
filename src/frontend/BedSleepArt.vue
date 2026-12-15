<script setup lang="ts">
import { computed, useId } from 'vue';

const props = defineProps<{ startHour: number; endHour: number; phase: 'choose' | 'sleep' | 'awake'; kind: 'hotel' | 'dorm' | 'home'; protagonist?: string }>();
const id = 'sleep-art-' + useId();
const colors: Record<string, string> = { soyo: '#83a4a4', sakiko: '#9babe0', emma: '#db9e94', renako: '#ca96b0' };
const accent = computed(() => colors[props.protagonist ?? ''] ?? '#8baebc');
const light = (hour: number) => hour < 5 || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
</script>

<template>
  <svg class="sleep-art" :data-sleep-art="phase" :data-start-light="light(startHour)" :data-end-light="light(endHour)"
    viewBox="0 0 680 306" aria-hidden="true" focusable="false" :style="{ '--sleep-accent': accent }"
    xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient :id="id+'-wall'" x2="1" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#324361"/><stop offset=".6" stop-color="#243349"/><stop offset="1" stop-color="#1a2538"/>
      </linearGradient>
      <linearGradient :id="id+'-floor'" x2="0" y2="1">
        <stop stop-color="#34485d"/><stop offset="1" stop-color="#17263b"/>
      </linearGradient>
      <linearGradient :id="id+'-day'" x2=".18" y2="1">
        <stop stop-color="#789fc4"/><stop offset=".63" stop-color="#d6e5dc"/><stop offset="1" stop-color="#f8d9a7"/>
      </linearGradient>
      <linearGradient :id="id+'-dusk'" x2=".12" y2="1">
        <stop stop-color="#4f669b"/><stop offset=".62" stop-color="#d39098"/><stop offset="1" stop-color="#ffd096"/>
      </linearGradient>
      <linearGradient :id="id+'-night'" x2="0" y2="1">
        <stop stop-color="#0c1c3c"/><stop offset="1" stop-color="#364c77"/>
      </linearGradient>
      <linearGradient :id="id+'-dawn'" x2=".18" y2="1">
        <stop stop-color="#5d78a1"/><stop offset=".68" stop-color="#e3a7a8"/><stop offset="1" stop-color="#ffe1ae"/>
      </linearGradient>
      <linearGradient :id="id+'-duvet'" x2=".52" y2="1">
        <stop stop-color="#e2e5e7"/><stop offset=".34" :stop-color="accent"/><stop offset="1" stop-color="#566f8b"/>
      </linearGradient>
      <radialGradient :id="id+'-lamp'">
        <stop stop-color="#ffd69b" stop-opacity=".55"/><stop offset="1" stop-color="#e18b54" stop-opacity="0"/>
      </radialGradient>
      <clipPath :id="id+'-window'"><rect x="56" y="33" width="305" height="145" rx="4"/></clipPath>
    </defs>

    <rect width="680" height="306" :fill="'url(#'+id+'-wall)'"/>
    <path d="M0 224h680v82H0Z" :fill="'url(#'+id+'-floor)'"/>
    <path d="M0 224h680m-508 0-62 82m151-82-39 82m129-82-10 82m95-82 41 82m54-82 95 82" fill="none" stroke="#172538" stroke-opacity=".49" stroke-width="2"/>
    <path d="M520 0v224h160V0Z" fill="#19263b" opacity=".29"/>
    <path d="M520 0v224" stroke="#7185a4" stroke-opacity=".12"/>
    <path d="M49 181V32q0-6 6-6h309q6 0 6 6v155H49Z" fill="#192538" stroke="#50647e" stroke-width="2"/>
    <g :clip-path="'url(#'+id+'-window)'">
      <g v-for="period in ['day', 'dawn', 'dusk', 'night']" :key="period" class="sleep-sky" :data-light="period">
        <rect x="54" y="32" width="309" height="148" :fill="'url(#'+id+'-'+period+')'"/>
        <g v-if="period==='night'" class="sleep-nightlights" fill="#fff0c9">
          <path d="M290 56a17 17 0 1 1-19 19 17 17 0 0 0 19-19Z"/>
          <path d="M96 47v5m-2.5-2.5h5m54 17v5m-2.5-2.5h5m65 11v4m-2-2h4m109-28v6m-3-3h6" fill="none" stroke="#fcedcd" stroke-width="1.1"/>
          <circle cx="112" cy="75" r="1.2"/><circle cx="194" cy="55" r="1.3"/><circle cx="242" cy="52" r=".9"/><circle cx="327" cy="73" r=".85"/>
        </g>
        <circle v-else-if="period==='dawn'||period==='dusk'" cx="272" :cy="period==='dawn' ? 113 : 132" r="21" fill="#ffe6b9" opacity=".82"/>
        <g v-else fill="#f7f5e5" opacity=".49">
          <path d="M52 69q20-18 44-9 15-16 37-5 13-4 39 9Z"/><path d="M183 57q17-11 32-6 18-16 38 1l34 5Z"/><path d="M285 74q15-12 38-6 24-14 41-1v7Z"/>
        </g>
      </g>
      <path d="M45 126l26-16 13 6 36-24 44 21 17-9 32 17 19-24 19 14 18-8 17 7 30-17 45 25 14-5v72H45Z" fill="#475e7d" opacity=".57"/>
      <path d="M54 171v-29h24v-22h26v27h11v-11h27v-14h14v14h11v-26h19v48h17v-19h22v-8h22v-14h12v19h19v-28h22v41h11v-25h20v12h17v-15h18v49Z" fill="#333f5c"/>
      <path class="sleep-nightlights sleep-city" d="M83 128h15m-15 6h15m-15 6h15m74-24h9m-9 6h9m-9 6h9m20 20h18m63-30h9m-9 6h9m-9 6h9m24 2h11m-11 6h11m-11 6h11" fill="none" stroke="#f5ca94" stroke-width="1.3" opacity=".8"/>
      <path d="M54 170q41-16 91-2t111-1q57-17 110 2v14H54Z" fill="#323b56"/>
    </g>
    <path d="M211 30v149M55 111h307" stroke="#293b57" stroke-width="6"/>
    <path d="M211 31v147M55 110h307" stroke="#b5bdc4" stroke-opacity=".33" stroke-width="1.3"/>
    <path d="M40 177h337v8H40Z" fill="#495a71"/><path d="M40 177h337" stroke="#8897a9" stroke-width="1.3"/>
    <path :d="kind==='hotel' ? 'M27 23h75Q78 94 88 193l-58 8q8-64-3-178Zm268 0h84q-9 89 4 179l-55-8Q334 93 295 23Z' : 'M27 23h52q-11 60-1 158l-48 12q3-56-3-170ZM335 23h44q-9 89 4 170l-43-10q4-91-5-160Z'" class="sleep-curtains" fill="#536784" opacity=".83"/>
    <path d="M30 21h353M38 31q14 59 4 158m322-158q-11 67 3 157" fill="none" stroke="#9babc0" stroke-opacity=".33" stroke-width="2"/>
    <path d="M47 199h315m-295 5h279" stroke="#7589a5" stroke-width="2" opacity=".22"/>
    <path class="sleep-rays" d="M104 147h87l204 159H186Z" fill="#ffdb9c" opacity=".15"/>

    <g>
      <path d="M438 173h129l14 10H429Z" fill="#9c8579"/><path d="M429 183h152v87H429Z" fill="#675a64"/>
      <path d="M437 198h135v31H437ZM437 233h135v28H437Z" fill="#6f6875" stroke="#514b5d" stroke-width="2"/>
      <path d="M494 211h26m-26 33h26" stroke="#b5988c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M430 270h12v12h-10Zm137 0h12l-2 12h-10Z" fill="#394559"/>
      <ellipse cx="487" cy="143" rx="106" ry="86" class="sleep-lamp-glow" :fill="'url(#'+id+'-lamp)'"/>
      <path d="M483 169h38m-19-1v-45" fill="none" stroke="#9f7c72" stroke-width="4" stroke-linecap="round"/>
      <path d="M468 130l9-36q21-5 47 0l12 36q-28 13-68 0Z" class="sleep-lamp" fill="#efc195" stroke="#d5a68b" stroke-width="1.2"/>
      <ellipse cx="502" cy="129" rx="33" ry="6" fill="#ffddae" opacity=".55"/>
      <g v-if="kind==='hotel'">
        <path d="M535 168h20v5h-20Z" fill="#92b3bf"/><path d="M554 166h14v7h-14Z" fill="#d9b88e"/>
      </g>
      <g v-else>
        <path d="M535 168h25v5h-25Z" :fill="accent"/><path d="M539 164h24v4h-24Z" fill="#c39488"/>
        <path d="M568 169h8m-4-7v7m0-8-4-4m4 4 4-6" fill="none" stroke="#b1bcc1" stroke-width="1.4"/>
      </g>
    </g>

    <path d="M47 286q231-44 459-19l104 39H39Z" fill="#101d31" opacity=".48"/>
    <path d="M86 245v-88q0-17 18-20h225q15 2 15 18v89Z" fill="#546b81" stroke="#29394f" stroke-width="3"/>
    <path d="M95 150q0-7 12-7h222q8 1 9 8" fill="none" stroke="#8494a7" stroke-width="2"/>
    <path d="M87 244l77-38h202l96 47-12 17H98Z" fill="#b4c2cd"/>
    <path d="M88 245l15 27q187-1 351 0l8-19-1 24-17 17H99q-12-1-12-14Z" fill="#605d6d" stroke="#344358" stroke-width="2"/>
    <path d="M98 288h20v18H99Zm331 0h18v18h-18Z" fill="#334154"/>
    <path d="M114 206q14-22 55-23l70 4 19 28q-33 11-82 9Z" fill="#dee2e4"/>
    <path d="M226 198q35-19 74-11l33 2 26 28q-40 10-91 3Z" fill="#f1e5da" opacity=".87"/>
    <path d="M119 206q54 8 111-10m46 18q33 2 64-8" fill="none" stroke="#8995ad" opacity=".41"/>
    <g class="sleep-breath">
      <path class="sleep-silhouette" d="M238 195c4-17 29-25 46-13 11 7 14 14 14 20l-38 15-30-7Z" fill="#404b66"/>
      <path d="M102 229q30-14 70-16 29-9 66-5c38 7 56 5 98-5q35-2 53 9l60 35q10 6 10 19l-21 12-298-2-38-14Z" :fill="'url(#'+id+'-duvet)'"/>
      <path d="M110 240q71-20 122-20 48 8 101-8m-210 40q70-9 106-13m-94 26q112-11 225 7m20-45q36 17 59 23" stroke="#d4e0e9" stroke-opacity=".4" stroke-width="1.7" fill="none"/>
      <path d="m157 239 18 10m35-19 19 12m45-12 17 15m40-22 21 12m-86 25 18 13m68-27 23 18" fill="none" stroke="#637e97" stroke-opacity=".44" stroke-width="1.6"/>
    </g>
    <path v-if="kind==='dorm'" d="M599 198v-63h35v63m-31-54h26m-27 13h27m-28 12h29m-28 12h29m-41 17h54v8h-54Z" fill="none" stroke="#8192aa" stroke-width="2" opacity=".55"/>
    <path v-else d="M600 51h36v38h-36Z" fill="#525e73" stroke="#71809a" opacity=".57"/>
    <path class="sleep-night-tint" d="M0 0h680v306H0Z" fill="#101c3d" opacity="0"/>
  </svg>
</template>
