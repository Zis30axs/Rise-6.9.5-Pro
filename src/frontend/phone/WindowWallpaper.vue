<script setup lang="ts">
import { useId } from 'vue';
import type { WeatherId } from '../../runtime/weather';
import TeaWindow from './TeaWindow.vue';
import PianoWindow from './PianoWindow.vue';

defineProps<{ owner: 'soyo' | 'sakiko'; weather: WeatherId }>();
const id = 'uc-window-' + useId();
const paint = (part: string) => 'url(#' + id + '-' + part + ')';
</script>

<template>
  <div class="hs-sky hs-window" :data-scene="owner" :data-weather="weather" aria-hidden="true">
    <svg width="100%" height="100%" viewBox="0 0 400 246" preserveAspectRatio="xMidYMax meet" focusable="false">
      <defs>
        <linearGradient :id="id+'-sky'" x2="0" y2="1">
          <stop stop-color="var(--w-top)"/><stop offset=".49" stop-color="var(--w-mid)"/>
          <stop offset=".78" stop-color="var(--w-low)"/><stop offset="1" stop-color="var(--w-edge)"/>
        </linearGradient>
        <linearGradient :id="id+'-bay'" x2="0" y2="1">
          <stop stop-color="var(--w-bay)"/><stop offset="1" stop-color="var(--w-base)"/>
        </linearGradient>
        <radialGradient :id="id+'-light'">
          <stop stop-color="#fffbe0"/><stop offset=".23" stop-color="var(--w-shine)" stop-opacity=".74"/>
          <stop offset="1" stop-color="var(--w-shine)" stop-opacity="0"/>
        </radialGradient>
        <linearGradient :id="id+'-shade'" x2="0" y2="1">
          <stop stop-color="#0b0c22" stop-opacity="0"/><stop offset=".5" stop-color="#0b0c22" stop-opacity=".35"/><stop offset="1" stop-color="#15183c" stop-opacity="0"/>
        </linearGradient>
        <pattern :id="id+'-windows'" width="14" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 2h2m3 0h3m2 4h2M4 6h1" stroke="#ffedb2" opacity=".72"/>
        </pattern>
        <path :id="id+'-star'" d="M0-7Q.6-.65 5 0Q.6.7 0 7Q-.6.65-5 0Q-.6-.65 0-7" fill="#fffde0"/>
        <g :id="id+'-rose'">
          <path d="M-12-2C-16-8-9-14-3-11 0-16 9-13 10-8 17-6 14 1 12 5 13 11 6 13 2 12-4 16-12 11-11 7-17 4-16-1-12-2" fill="currentColor"/>
          <path d="M-12-2Q-11 7 0 5Q-3 10 6 11Q0 13-6 9L-11 7ZM-9-6Q2-10 5-2L8-7Q5-11 0-10Z" fill="#fff6dc" opacity=".53"/>
          <path d="M-9-1Q-9-8-1-6Q-5-6-6-1Q-4 4 3 3Q7 0 5-5Q12-1 4 7Q1 7-1 4Q-9 4-9-1M-4-1Q-2-6 3-4L4 1Q1-3-2 0L2 2Q-3 3-4-1" fill="var(--w-petal)"/>
          <path d="M-11-5Q-7-15 0-9M-7 7Q-1 13 7 9M-3-3Q3-8 5-1" fill="none" stroke="#fffcdf" opacity=".8"/>
        </g>
      </defs>
      <!-- The room stays in proportion. Tall lockscreens reveal more sky above the sill. -->
      <rect x="-500" y="-700" width="1400" height="951" fill="var(--w-top)"/>
      <rect x="-500" y="-5" width="1400" height="161" :fill="paint('sky')"/>
      <g v-if="owner==='sakiko'" fill="#e1f6ff">
        <circle v-for="n in 76" :key="n" :cx="n*107%401" :cy="111-n*n*17%360" :r="n%5===1 ? 1 : .48" :opacity=".26+n%6/8"/>
        <g class="hw-flash">
          <use v-for="(p,i) in [[73,24],[148,49],[309,18],[238,82],[87,-41],[251,-82],[186,-140]]" :key="i" :href="'#'+id+'-star'" :transform="'translate('+p.join(' ')+') scale(.68)'"/>
        </g>
      </g>
      <g class="hw-glow" :transform="owner==='soyo'?'translate(291 112)':'translate(103 89)'">
        <circle :r="owner==='soyo'?106:84" :fill="paint('light')"/>
        <circle v-if="owner==='soyo'" r="21" fill="#fffee0"/>
        <g v-else>
          <circle r="23" fill="#98bbee" opacity=".34"/>
          <path d="M9-21A23 23 0 1 0 21 10A20.5 20.5 0 0 1 9-21" fill="#fffde4"/>
          <use :href="'#'+id+'-star'" transform="translate(10 -4) scale(1.2)"/>
        </g>
      </g>
      <g class="hw-cloud" fill="var(--w-cloud)">
        <path d="M-35 80Q-15 76 7 77L24 73 38 74Q55 62 69 71L78 70 100 81 122 84 160 88H-35ZM245 73L279 69 288 65 308 65Q318 54 337 58Q356 36 378 51L393 54 444 50V75ZM112 105L137 101 163 102 180 96 198 96 207 99 236 102 274 107Z" opacity=".43"/>
        <path d="M-30 100L50 97 97 101 137 102H-30ZM224 120L254 115 277 115 309 109 346 108 365 99 433 103V120Z" opacity=".6"/>
        <path d="M26 91h51m-20 3h47m177-16h62m-82 4h39m-92 30h42m66-18h39" stroke="currentColor" stroke-width=".8" opacity=".38"/>
      </g>
      <path d="M-22 149L32 131 53 134 93 129 113 133 146 120 165 126 182 124 201 132 231 122 256 119 280 129 305 125 325 128 355 114 423 123V164H-22Z" fill="var(--w-ridge)" opacity=".66"/>
      <g fill="var(--w-city)">
        <path d="M-40 161V129H23V119H36V130H47V126H60V140H78V133H86V139H116V129H131V136H145V116H152V112H159V137H176V126H190V136H206V131H228V119H239V140H248V132H264V138H277V143H308V130H320V135H338V120H357V108H375V141H424V161Z"/>
        <path d="M-10 157V143H134V137H156V148H221V141H254V150H313V137H430V157Z" :fill="paint('windows')"/>
      </g>
      <rect x="-120" y="156" width="640" height="56" :fill="paint('bay')"/>
      <g class="hw-tide" fill="none" stroke="var(--w-edge)" stroke-linecap="round">
        <path v-for="n in 16" :key="n" :d="'M'+((owner==='soyo'?280:92)+n*n%21-6)+' '+(157+n*1.97)+'h'+(n*71%20+3)" :opacity=".45+(n%4)/7" :stroke-width=".5+n%3*.5"/>
        <path d="M0 164h61m4 0h16m38 4h29m11 7h62m-2-15h50m42 9h64M54 180h53m87-15h26" opacity=".42"/>
      </g>
      <g v-if="weather==='rain'||weather==='storm'||weather==='snow'" class="hw-weather" fill="#fff" stroke="#fff" stroke-linecap="round">
        <g v-for="n in (weather==='storm'?100:55)" :key="n" :transform="'translate('+(n*73%401)+' '+(n*n*19%255-78)+')'">
          <circle v-if="weather==='snow'" :r="n%3===1?1.2:.45"/>
          <path v-else d="M0 0l-2 8" stroke-width=".65"/>
        </g>
      </g>
      <TeaWindow v-if="owner==='soyo'" :prefix="id"/>
      <PianoWindow v-else :prefix="id"/>
      <rect x="-300" y="-86" width="1000" height="172" :fill="paint('shade')"/>
      <g fill="#ffefd3" class="hw-motes">
        <circle v-for="n in 22" :key="n" :cx="n*59%381" :cy="n*n*7%176+46" :r="n%4===1?1.4:.7" :opacity=".32+n%5*.12"/>
      </g>
    </svg>
  </div>
</template>
