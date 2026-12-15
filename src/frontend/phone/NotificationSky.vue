<script setup lang="ts">
import { computed, useId } from 'vue';
import type { WeatherId } from '../../runtime/weather';

const props = defineProps<{ hour: number; weather: WeatherId; wide: boolean; flight: number }>();
const dusk = computed(() => props.hour >= 17 && props.hour < 19);
const night = computed(() => props.hour < 6 || props.hour >= 19);
const wet = computed(() => props.weather === 'rain' || props.weather === 'storm');
const uid = useId();
const paint = (key: string) => 'url(#' + uid + '-' + key + ')';
// Coordinates stay fixed as the tray fills: only the sky above the train is cropped.
const towers = [
  [0,135,19],[19,120,12],[31,143,8],[39,130,23],[62,147,13],[75,137,9],[84,143,21],[105,142,9],
  [114,154,22],[136,147,13],[149,141,19],[168,126,22],[190,133,17],[207,149,12],[219,132,24],
  [243,137,14],[257,152,28],[285,146,13],[298,151,25],[323,150,13],[336,143,17],[353,149,14],
  [367,136,19],[386,125,15],[401,132,19],
] as const;
const stars = Array.from({ length: 39 }, (_, i) => ({x: (i * 167 + 13) % 419, y: (i * 73 + 11) % 153 - 32, r: i % 3 === 0 ? 1.05 : .58}));
const water = Array.from({length: 27}, (_, i) => ({x: (i * 57 + 3) % 420, y: 197 + i * 7 % 24, w: 7 + i * 43 % 27}));
</script>

<template>
  <svg class="nc-sky" :class="{ 'nc-night': night, 'nc-dusk': dusk, 'nc-wet': wet, 'nc-snow': weather === 'snow' }"
    :viewBox="wide ? '0 54 420 176' : '0 -30 420 260'" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="uid+'-sky'" x2="0" y2="1">
        <stop stop-color="var(--nc-zenith)"/>
        <stop offset=".36" stop-color="var(--nc-sky-mid)"/>
        <stop offset=".76" stop-color="var(--nc-haze)"/>
        <stop offset="1" stop-color="var(--nc-horizon)"/>
      </linearGradient>
      <radialGradient :id="uid+'-glow'">
        <stop stop-color="var(--nc-sun)" stop-opacity=".89"/>
        <stop offset=".35" stop-color="var(--nc-glow)" stop-opacity=".61"/>
        <stop offset="1" stop-color="var(--nc-glow)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="uid+'-water'" x2="0" y2="1">
        <stop stop-color="var(--nc-water)"/><stop offset="1" stop-color="var(--nc-water-edge)"/>
      </linearGradient>
      <linearGradient :id="uid+'-shore'" x2="0" y2="1">
        <stop stop-color="var(--hs-bg)" stop-opacity="0"/><stop offset="1" stop-color="var(--hs-bg)"/>
      </linearGradient>
      <linearGradient :id="uid+'-plane'" x2=".65" y2="1">
        <stop stop-color="#fffcf6"/><stop offset="1" stop-color="#ffd6a6"/>
      </linearGradient>
      <linearGradient :id="uid+'-train'" x2="0" y2="1">
        <stop stop-color="#ffefe0"/><stop offset=".3" stop-color="#ffd18f"/><stop offset=".8" stop-color="#ef9364"/><stop offset="1" stop-color="#ae4952"/>
      </linearGradient>
      <pattern :id="uid+'-lights'" width="16" height="10" patternUnits="userSpaceOnUse">
        <path d="M2 1h3v1.6H2zm9 0h2v1.6h-2zM7 6h3v1.6H7z" fill="#ffe3b3"/>
        <path d="M7 1h2v1.6H7zM2 6h3v1.6H2zm10 0h2v1.6h-2z" fill="#a4d5fc" opacity=".52"/>
      </pattern>
      <pattern :id="uid+'-parapet'" width="7" height="8" patternUnits="userSpaceOnUse">
        <path d="M1 0v8" stroke="#292744" stroke-width=".9"/>
      </pattern>
      <pattern :id="uid+'-rain'" width="47" height="50" patternUnits="userSpaceOnUse">
        <path d="m7 4 -4 12m25 8-2 6m17-18-3 9M9 43l-1 3" stroke="#e5f2ff" stroke-width="1" opacity=".7"/>
      </pattern>
      <pattern :id="uid+'-snow'" width="47" height="50" patternUnits="userSpaceOnUse">
        <g fill="#fff"><circle cx="6" cy="6" r="1.7"/><circle cx="30" cy="33" r=".9"/><circle cx="38" cy="16" r="1.3"/></g>
      </pattern>
      <g :id="uid+'-coach'">
        <rect x="0" y="0" width="55" height="14" rx="2" fill="#35334e"/>
        <path d="M2 .4H53M0 11.5H55" stroke="#ff9067" stroke-width="1.7"/>
        <rect x="7" y="-2.3" width="12" height="2.6" rx="1" fill="#36334c"/>
        <path d="M3 3h5v6H3zm7 0h6v6h-6zm8 0h6v6h-6zm8 0h3v7h-3zm5 0h3v7h-3zm5 0h6v6h-6zm8 0h7v6h-7z" :fill="paint('train')"/>
        <path d="M11 9q0-3 2-3t2 3m21 0q0-3 1.6-3T39 9m8 0q0-4 2-4t2 4" fill="#7b4543"/>
      </g>
    </defs>

    <rect x="0" :y="wide ? 54 : -30" width="420" :height="wide ? 124 : 208" :fill="paint('sky')"/>
    <g fill="#fff5de" opacity=".77">
      <circle v-for="(s,i) in stars" :key="i" :cx="s.x" :cy="s.y" :r="s.r"/>
      <path class="nc-twinkle" d="m389 72 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM178 102l.7 2.5 2.5.7-2.5.7-.7 2.5-.7-2.5-2.5-.7 2.5-.7z"/>
    </g>
    <g :opacity="wet || weather === 'snow' ? .25 : 1">
      <ellipse cx="286" cy="136" rx="132" ry="82" :fill="paint('glow')"/>
      <circle cx="286" cy="132" :r="night ? 14 : 21" fill="var(--nc-sun)"/>
      <path v-if="night" d="M277 121a14 14 0 1 1 19 21 16 16 0 0 0-19-21" fill="#89aad6"/>
    </g>
    <g class="nc-clouds" fill="var(--nc-cloud)">
      <path d="M-28 110q9-3 27-3 9-9 29-6 14-4 31 3l38 3-51 .1 16 3zM120 126l35-3q8-6 22-3 11-3 26 2l54 3h-56l-4 2z"/>
      <path d="M299 118q18-5 24-4 1-5 14-6 4-5 17-3 12 0 18 4l55 1 21 9-74-2zM228 137l45-4 39 1-5 1 27 1z" opacity=".82"/>
    </g>
    <!-- The folded sheet lifts on a new count, or when the player taps the sky. -->
    <g :transform="wide ? 'translate(7 57) scale(.91)' : 'translate(-46 8) scale(1.08)'">
      <path pathLength="1" class="nc-trail" d="M160 72c29 13 84-4 89-25 4-22-25-12-15 4 12 20 52 9 80-6" fill="none" stroke="#fff2d9" stroke-width="1.8" stroke-linecap="round" stroke-dasharray=".012 .025"/>
      <g :key="flight" :class="flight ? 'nc-plane-flight' : 'nc-plane-still'">
        <path d="M302 38 370 13 347 62l-14-12-13 8 1-14z" fill="#30345c" opacity=".19" transform="translate(1 4)"/>
        <path d="M302 38 370 13 321 44z" fill="#fffdf7"/>
        <path d="M321 44 370 13 329 46 320 58z" fill="#e7946f"/>
        <path d="m320 58 9-12 5 4z" fill="#ae5660"/>
        <path d="M329 46 370 13 347 62z" :fill="paint('plane')"/>
        <path d="M329 46 370 13 347 62z" fill="none" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>
      </g>
    </g>

    <path d="M0 147 20 136l18 2 7-4 18 10 35-11 18 4 29-9 19 4 45 3 18 5 26-2 8 2 22 1 38-8 35 3 24-8 26 3 17-4v72H0z" fill="var(--nc-far)" opacity=".65"/>
    <g fill="var(--nc-far)">
      <path d="M0 134h36v-19h9v17h13v-8h7v18h14v-11h8v-12h12v8h4v29h93v-39h7v11h10v-7h11v39h12v-26h9v-11h9v15h12v10h29v-10h20v-4h13v25h23v-37h17v11h52v43H0z"/>
      <path d="M92 122v-13m3 13v-7m116 15v-16m144 11v-10" stroke="var(--nc-far)" stroke-width="1.4"/>
    </g>
    <g>
      <g v-for="([x,y,w],i) in towers" :key="i">
        <rect :x="x" :y="y" :width="w" :height="196-y" fill="var(--nc-near)"/>
        <rect :x="x+1" :y="y+2" :width="w-2" :height="192-y" :fill="paint('lights')" :opacity="i%4 === 0 ? .65 : .37"/>
        <rect :x="x" :y="y" :width="Math.floor(w/4)" :height="196-y" fill="#241e40" opacity=".35"/>
        <rect v-if="i%3" :x="x+3" :y="y-3" :width="Math.floor(w/2)" height="3" fill="var(--nc-near)"/>
      </g>
      <g transform="translate(339 78)" stroke="#493351" fill="none">
        <path d="M-17 82Q-3 63-2 27h4Q3 63 17 82M-11 72q11-13 22 0M0 26V4" stroke-width="2.6"/>
        <path d="m-3 32 6 6-7 6 9 6-11 6 15 7M3 32l-6 6 7 6-9 6 11 6-15 7M-6 37H6M-9 55H9M-13 67H13" stroke-width="1.3"/>
        <path d="M-6 37H6M-9 55H9M0 28v-8m0-5v-4" stroke="#ffb467" stroke-width="2.4"/>
        <circle class="nc-beacon" cy="4" r="2" fill="#ff674f" stroke="#ffb38e"/>
      </g>
    </g>

    <rect y="193" width="420" height="39" :fill="paint('water')"/>
    <g class="nc-ripples" stroke-linecap="round" stroke-width="1.4">
      <path v-for="(v,i) in water" :key="i" :d="'M'+v.x+' '+v.y+'h'+v.w" :stroke="i%2 ? '#ffe2a2' : '#adc8fc'" :opacity="i%3 === 0 ? .7 : .42"/>
      <path d="M259 196h46m-38 3h19m9 0h18m-41 3h19m-7 3h27m-35 4h20m-13 4h8" stroke="#fff3c1" opacity=".66"/>
    </g>
    <path fill="#252740" d="M0 176h420v7H0zm22 6h15l-4 5v12h-8v-12zm94 0h16l-4 5v12h-8v-12zm94 0h16l-4 5v12h-8v-12zm94 0h16l-4 5v12h-8v-12zm94 0h16l-4 5v12h-8v-12z"/>
    <path d="M0 178h420M0 174h420" stroke="#b39083" stroke-width="1.5"/>
    <g stroke="#252740" fill="none">
      <path d="M0 153Q37 157 85 150q45 5 90 0 45 5 90 0 45 5 90 0 35 4 75 1"/>
      <path v-for="n in 5" :key="n" :d="'M'+(n*90-5)+' 178v-32m-8 3h16m-15 0 7 7 6-7'" stroke-width="1.6"/>
    </g>
    <g class="nc-train">
      <g transform="translate(0 160)">
        <use v-for="n in 4" :key="n" :href="'#'+uid+'-coach'" :x="(n-1)*56"/>
        <path d="M222 0h7l8 12v2h-15z" fill="#40354a"/><path d="M222 0h6l2 3h-8" fill="#f4d9ce"/>
        <path d="M224 4h6l3 5h-9z" fill="#fcdd9d"/><path d="M222 11h14" stroke="#ff946b" stroke-width="2"/>
        <circle cx="236" cy="11" r="2.1" fill="#fff4ca"/>
      </g>
    </g>
    <rect y="170" width="420" height="7" :fill="paint('parapet')"/>
    <path d="M0 170.5h420" stroke="#252740" stroke-width="1.3"/>
    <g fill="#1d2239" stroke="#1d2239" stroke-width="1.5">
      <path d="M0 192q11-11 19-7 9-11 16-2 6 0 10 7 15-2 21 9 14-2 44 13H0zm420-3q-11-5-19 0-11-8-17 1-7-3-11 4-12-3-25 7l-44 13h116z"/>
      <path d="M46 194v-83h4v85zm-7-75h18v2H39zm-3 6h24v1H36zm2 5h20v1H38z"/>
      <path d="M-20 86q25 19 66 33 79 32 158 27m-217-45q27 14 61 25 84 29 194 23m-265-42q39 19 72 23 60 16 92 18" stroke-width="1.3" fill="none"/>
      <path d="M41 115v5m12-5v5m-17 1v5m22-5v5" stroke-width="2"/>
    </g>
    <path d="M16 175v-22q0-6 7-6h7M392 185v-40q0-5 6-5h6" fill="none" stroke="#1d2239" stroke-width="2.6"/>
    <path d="M23 149h8m366-7h8" stroke="#ffdca7" stroke-width="3" stroke-linecap="round"/>
    <rect v-if="wet || weather==='snow'" class="nc-weather" x="-48" y="-80" width="520" height="325" :fill="paint(wet?'rain':'snow')"/>
    <rect y="194" width="420" height="37" :fill="paint('shore')"/>
  </svg>
</template>
