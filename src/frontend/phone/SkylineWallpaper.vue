<script setup lang="ts">
import { useId } from 'vue';
import type { WeatherId } from '../../runtime/weather';

// Scenery, not a second clock or map. SVG references are unique across simultaneous phone mounts.
defineProps<{ weather: WeatherId }>();
const id = 'hs-shore-' + useId();
const paint = (part: string) => 'url(#' + id + '-' + part + ')';
const towers = [
  [-4,26,51],[24,12,36],[39,18,48],[61,12,27],[77,25,40],[104,14,33],[130,25,24],
  [160,16,32],[203,20,34],[225,8,24],[275,13,40],[292,18,52],[317,13,44],[346,18,56],[367,25,65],
];
</script>

<template>
  <svg class="hs-sky" :data-weather="weather" viewBox="0 0 390 260" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id+'-sky'" x1=".15" x2=".28" y1="0" y2="1">
        <stop stop-color="var(--hs-zenith)"/>
        <stop offset=".5" stop-color="var(--hs-haze)"/>
        <stop offset=".93" stop-color="var(--hs-light)"/>
      </linearGradient>
      <linearGradient :id="id+'-water'" x2="0" y2="1">
        <stop stop-color="var(--hs-haze)"/>
        <stop offset=".5" stop-color="var(--hs-river)"/>
        <stop offset="1" stop-color="var(--hs-water)"/>
      </linearGradient>
      <radialGradient :id="id+'-halo'">
        <stop stop-color="var(--hs-ray)" stop-opacity=".7"/>
        <stop offset="1" stop-color="var(--hs-ray)" stop-opacity="0"/>
      </radialGradient>
      <pattern :id="id+'-windows'" patternUnits="userSpaceOnUse" width="17" height="14">
        <path d="M0 0h3v1.4H0zm4 0h3v1.4H4zm8 4h3v1.4h-3ZM0 8h3v1.4H0zm8 0h3v1.4H8z" fill="var(--hs-ray)"/>
      </pattern>
      <pattern :id="id+'-rail'" patternUnits="userSpaceOnUse" width="63" height="15">
        <rect x="1" y=".5" width="61" height="13" rx="1.6" fill="var(--hs-coach)"/>
        <path d="M1 11.3h61v1.7H1Z" fill="var(--hs-stripe)"/>
        <path d="M3 4h5v5H3zm8 0h11v5H11zm14 0h5v5h-5zm8 0h11v5H33zm14 0h5v5h-5zm8 0h5v5h-5Z" fill="#ffeabc"/>
        <path d="M13 4h1v5h-1zm24 0h1v5h-1zM7 13h6v2H7zm43 0h6v2h-6z" fill="var(--hs-iron)"/>
      </pattern>
      <pattern :id="id+'-truss'" patternUnits="userSpaceOnUse" width="24" height="14">
        <path d="m0 1 12 12L24 1M0 1v12" fill="none" stroke="var(--hs-iron)" stroke-width="1.8"/>
      </pattern>
    </defs>
    <path d="M0 0h390v198H0Z" :fill="paint('sky')"/>
    <circle cx="295" cy="99" r="96" :fill="paint('halo')"/>
    <g class="hs-sky-stars" fill="#fff">
      <circle v-for="n in 27" :key="n" :cx="(n*91+13)%389" :cy="(n*n*41+19)%122" :r="n%4===1?1.05:.54"/>
      <path d="m49 36 1.4 4.6L55 42l-4.6 1.4L49 48l-1.4-4.6L43 42l4.6-1.4ZM331 15l.8 3.2 3.2.8-3.2.8L331 23l-.8-3.2-3.2-.8 3.2-.8Z"/>
    </g>
    <g class="hs-sky-orb">
      <circle cx="295" cy="99" r="21" fill="var(--hs-ray)"/>
      <circle cx="295" cy="99" r="23.5" stroke="#fff" stroke-opacity=".27" stroke-width=".7" fill="none"/>
    </g>
    <g class="hs-sky-cloud" fill="var(--hs-ray)">
      <path d="M-15 79Q1 78 22 69q14 0 22 2c12-4 16-3 20-1 9 4 20 6 36 6l21 3ZM248 104l18-2 21-5 19 1c6-5 19-5 27-4 15-11 28-15 55-13l30-10v32Z" opacity=".28"/>
      <path d="M-20 88q31 1 52-5l12-1 26 4 35 2Zm221 27 36-3 31-1 13-3 24 2 18-4 38 1 52 6v3Z" opacity=".49"/>
      <path d="M24 99h40l23-5 11 2 18 4ZM331 70h38l26-8v9Z" opacity=".32"/>
    </g>
    <path d="M0 137q19-10 37-11l10 2 22-6 22 2 20 8 15-3 20 2 9 5 20 1 36-12 11 1 22-8 23 8 14-2 34 8 10-8 19 1 16-4 30 3v63H0Z" fill="var(--hs-haze)" opacity=".63"/>
    <path d="M0 151v-9h11v-7h8v4h22v-7h11v16h22v-14h10v-4h8v11h26v-7h12v10h14v-5h7v-4h9v9h11v-11h9v14h13v-11h22v2h16v-8h12v-4h7v15h20v-7h13v-3h8v6h12v-12h7v13h32v-8h19v-19h12v9h18v71H0Z" fill="var(--hs-city)" opacity=".42"/>
    <g fill="var(--hs-city)" opacity=".81">
      <path d="M237 170 250 124l4-36 4 36 13 46-9-3-8-31-8 31Zm13-58h8v3h-8Zm-2 10h12v4h-12Zm-5 20h22v3h-22Z"/>
      <path d="M254 81v37m-8 26 15-9m-13 0 13 8" stroke="var(--hs-city)" fill="none"/>
      <circle cx="254" cy="81" r="1.3" fill="#ff8858"/>
      <g v-for="[x,width,height] in towers" :key="x">
        <rect :x="x" :y="171-height" :width="width" :height="height"/>
        <rect :x="x+3" :y="167-height" :width="width*.46" height="5"/>
        <rect :x="x+2" :y="174-height" :width="width-4" :height="height-5" :fill="paint('windows')" opacity=".63"/>
      </g>
    </g>
    <path d="M-2 175v-32h15v-8h9v6h9v13h9v-10h21v7h17v5h10v-5h26v3h9v-4h10v5h26v4h10v-9h22v5h16v-10h8v11h17v-6h27v2h20v-7h28v4h12v-12h7v10h8v-6h17v-9h6v11h10v-29h25v76H0Z" fill="var(--hs-river)"/>
    <path d="M0 148h63v18H0zm318-2h81v21h-81zm-222 7h18v6H96z" :fill="paint('windows')" opacity=".56"/>
    <path d="M0 179h390v81H0Z" :fill="paint('water')"/>
    <g fill="var(--hs-ray)" opacity=".48">
      <path d="m270 189 52-.5-6 1.7 15 1-32 .6-3 2-25-.6 10-2.4Zm4 10 27-1-1.4 2-32 .6Zm2 4 30-.6-9 1.6Zm9 4 26 .9-22 1Zm5 6 13 .8-18 1ZM72 190h16l-5 1H65Zm4 8h19l-6 1H69ZM131 196h47l-24 1Zm104 26h35l-23 1Zm84-5h26l-9 1Z"/>
      <path d="M35 195h22m304-2h26m-202 10h48m-190 5h7m83-1h18m-119 5H7m102 11h10m238-16h15m-86 23h11" stroke="var(--hs-ray)" stroke-width=".8"/>
    </g>
    <g stroke="var(--hs-iron)" stroke-width=".9" fill="none">
      <path d="M0 142q55 5 103 0 52 5 99 0 50 5 99 0 52 5 99 0M0 148h390"/>
      <path v-for="x in [4,103,202,301]" :key="x" :d="'M'+x+' 170v-32m-4 4h13l-9 6'" stroke-width="1.75"/>
    </g>
    <g class="hs-sky-train">
      <path d="M0 151h237q4 0 6 4l4 9v1H0Z" fill="var(--hs-coach)"/>
      <rect y="150" width="232" height="15" :fill="paint('rail')"/>
      <path d="M237 154h6l2.1 5H237Z" fill="#ffe3a1"/>
      <path d="M232 161h14v2h-14z" fill="var(--hs-stripe)"/>
      <circle cx="246" cy="162" r="1.65" fill="#fff"/>
      <path d="M15 150h22m80 0h20m-52 0-7-3 7-3 7 3-7 3m108 0-7-3 7-3 7 3-7 3" stroke="var(--hs-iron)" stroke-width="1.4" fill="none"/>
    </g>
    <g fill="var(--hs-iron)">
      <path d="M0 165h390v5H0Zm0 14h390v4H0Zm45 4h19l-3 5v10H48v-10Zm117 0h19l-3 5v10h-13v-10Zm157 0h19l-3 5v10h-13v-10Z"/>
      <rect y="169" width="390" height="11" :fill="paint('truss')"/>
      <path d="M0 182v25l16-6 12-3-14 .3L9 182Zm390 0v30l-16-6-14-1 9-5v-18Z"/>
      <path d="M41 199h27l-9 2 8 1-23 2-7-2 11-1Zm116 0h28l-10 2 6 1-23 1 4-2Zm159 0h27l-6 1.5 5 1-23 1.5-9-.5 13-1Z" opacity=".44"/>
    </g>
    <path d="M0 167h390" fill="none" stroke="var(--hs-ray)" stroke-width=".5" opacity=".68"/>
    <g v-if="weather === 'rain' || weather === 'storm' || weather === 'snow'" class="hs-sky-fall" fill="#fff" stroke="#fff" stroke-linecap="round">
      <g v-for="n in (weather === 'storm' ? 46 : 24)" :key="n" :transform="'translate('+(n*73%397)+' '+(n*n*23%178-12)+')'">
        <circle v-if="weather==='snow'" :r="n%3===0 ? 1.15 : .5"/>
        <path v-else d="m0 0-2.5 6" stroke-width=".8"/>
      </g>
    </g>
  </svg>
</template>
