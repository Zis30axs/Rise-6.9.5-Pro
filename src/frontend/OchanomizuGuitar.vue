<script setup lang="ts">
import { computed, useId } from 'vue';

const props = defineProps<{ esp: boolean }>();
const prefix = useId();
const paint = (id: string) => 'url(#' + prefix + id + ')';
// All hardware, frets, strings and reflections are drawn at the same scale as the body.
const body = computed(() => props.esp
  ? 'M80 286 Q72 298 59 302 C41 307 48 288 41 281 C33 274 21 289 23 313 C24 343 42 359 19 399 C7 418 2 452 20 476 C38 501 83 508 125 486 C155 471 189 450 174 417 C165 395 140 394 144 364 C147 346 175 330 166 309 C164 303 159 302 154 308 C143 324 111 335 109 308 L109 286Z'
  : 'M80 294 C69 305 59 301 54 278 C49 253 33 257 26 282 C19 305 26 323 33 344 C42 369 21 387 13 404 C-3 446 7 492 76 498 C122 503 166 493 179 460 C191 427 164 401 151 378 C136 349 166 348 166 311 C166 295 155 289 148 302 C133 330 109 331 109 296Z');
const head = computed(() => props.esp
  ? 'M84 91 C82 78 76 73 77 58 L84 20 90 14 135 3 Q125 12 125 27 L120 52 Q119 58 114 64 Q105 72 105 91Z'
  : 'M84 91 Q84 81 80 75 L62 23 C57 6 70 0 80 6 C90 10 84 26 95 31 C109 37 109 44 103 51 C95 61 105 69 105 91Z');
const guard = computed(() => props.esp
  ? 'M78 302 C65 310 48 314 39 297 C19 328 54 356 32 390 C20 409 8 433 22 451 C47 438 64 432 90 430 C122 429 135 447 160 432 C172 407 132 400 136 364 C138 341 151 346 155 320 C134 337 106 340 109 306Z'
  : 'M79 301 Q53 318 44 277 Q29 286 33 306 C34 325 51 350 37 377 L18 419 Q16 431 29 430 L60 410 L71 422 L115 421 Q126 423 126 439 L129 473 Q164 460 160 430 C157 403 129 384 138 355 Q153 333 153 314 Q135 341 109 317 L109 301Z');
// Nut at 91; bridge at 406. Pitch doubles every 12 frets.
const frets = Array.from({ length: 22 }, (_, i) => 91 + 315 * (1 - 2 ** (-(i + 1) / 12)));
const pegs = computed(() => Array.from({ length: 6 }, (_, i) => props.esp
  ? { x: i < 3 ? 86 + i * 3 : 118 - (i - 3) * 3, y: i < 3 ? 57 - i * 17 : 17 + (i - 3) * 18, side: i < 3 ? -1 : 1 }
  : { x: 87 - i * 3.4, y: 70 - i * 11, side: -1 }));
</script>

<template>
  <svg viewBox="0 0 190 510" fill="none" aria-hidden="true" class="ocha-guitar">
    <defs>
      <linearGradient :id="prefix+'paint'" x1="0" y1="0" x2=".96" y2=".88">
        <stop stop-color="#fff3df"/>
        <stop offset=".08" :stop-color="esp ? '#ffbfb0' : '#adfff2'"/>
        <stop offset=".25" :stop-color="esp ? '#e66f53' : '#68d1d3'"/>
        <stop offset=".48" :stop-color="esp ? '#883347' : '#188eaa'"/>
        <stop offset=".78" :stop-color="esp ? '#d3444d' : '#59cdd2'"/>
        <stop offset=".92" :stop-color="esp ? '#863640' : '#147590'"/>
        <stop offset="1" :stop-color="esp ? '#381622' : '#073952'"/>
      </linearGradient>
      <linearGradient :id="prefix+'metal'" x2=".96" y2=".18">
        <stop stop-color="#444955"/><stop offset=".15" stop-color="#eee1c6"/>
        <stop offset=".32" stop-color="#fffef2"/><stop offset=".53" stop-color="#81838c"/>
        <stop offset=".65" stop-color="#333540"/><stop offset=".87" stop-color="#c9dfe9"/><stop offset="1" stop-color="#504b4a"/>
      </linearGradient>
      <linearGradient :id="prefix+'wood'" x2="1" y2=".15">
        <stop stop-color="#874b28"/><stop offset=".1" stop-color="#ffcf90"/><stop offset=".32" stop-color="#e59b58"/>
        <stop offset=".77" stop-color="#efb368"/><stop offset=".95" stop-color="#ffdf96"/><stop offset="1" stop-color="#ac643c"/>
      </linearGradient>
      <linearGradient :id="prefix+'guard'" x2=".91" y2=".78">
        <stop :stop-color="esp ? '#12131c' : '#fffce6'"/><stop offset=".43" :stop-color="esp ? '#373746' : '#ede8d5'"/>
        <stop offset=".52" :stop-color="esp ? '#151822' : '#fffbe3'"/><stop offset=".89" :stop-color="esp ? '#242333' : '#dbd5bf'"/>
        <stop offset="1" :stop-color="esp ? '#424354' : '#fff9e5'"/>
      </linearGradient>
      <linearGradient :id="prefix+'gleam'" x1="0" y1="0" x2=".85" y2=".95">
        <stop stop-color="#fffce1" stop-opacity=".7"/><stop offset=".35" stop-color="#ffefce" stop-opacity=".13"/>
        <stop offset=".36" stop-color="white" stop-opacity="0"/><stop offset=".71" stop-color="white" stop-opacity="0"/>
        <stop offset=".72" stop-color="#ffd6c7" stop-opacity=".13"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <clipPath :id="prefix+'cut'"><path :d="body"/></clipPath>
      <g :id="prefix+'wheel'">
        <circle cx="1" cy="2" r="9" fill="#151720" opacity=".7"/>
        <circle r="8" :fill="paint('metal')" stroke="#171821"/>
        <circle r="6.2" :fill="esp ? '#292432' : '#fffdea'" stroke="#514b48"/>
        <path d="M0 -6V-2" :stroke="esp ? '#fcf8df' : '#3c3937'" stroke-width="1.3"/>
      </g>
    </defs>
    <!-- Rolled edge, polished paint and two different pickguard shapes. -->
    <path :d="body" transform="translate(1 4)" :fill="esp ? '#4f1d2d' : '#0c4e65'" stroke="#161722" stroke-width="2.5"/>
    <path :d="body" :fill="paint('paint')" :stroke="esp ? '#ffa18a' : '#c0ffff'" stroke-width="1.6"/>
    <g :clip-path="paint('cut')">
      <g v-if="esp" fill="none" stroke="#57122b" stroke-width="1.2" opacity=".28">
        <path v-for="i of 24" :key="i" :d="'M'+(i*8)+' 250 q-12 74 -2 120 t-2 145'"/>
      </g>
      <path :d="body" :stroke="paint('gleam')" stroke-width="13"/>
      <path d="M-12 385L184 246V306L10 434ZM5 447L185 318L187 325L2 456Z" fill="white" opacity=".1"/>
    </g>
    <path v-if="!esp" d="M38 269Q24 294 36 326M16 415Q-5 481 71 491M164 395Q186 425 176 453" stroke="#d3fffd" opacity=".85" stroke-width="3.5" stroke-linecap="round"/>
    <path v-else d="M34 288Q23 302 33 325M19 411Q-8 478 63 492M116 485Q174 454 173 433" stroke="#ffc08f" opacity=".8" stroke-width="3.5" stroke-linecap="round"/>
    <path :d="guard" :fill="paint('guard')" :stroke="esp ? '#d1a39b' : '#677983'" stroke-width="1.7"/>
    <g :fill="esp ? '#b8a495' : '#645c50'">
      <circle v-for="[x,y] of [[42,313],[47,355],[32,400],[131,360],[147,409],[65,319]]" :key="x" :cx="x" :cy="y" r="1.5"/>
    </g>
    <!-- Headstock, machine heads and binding. -->
    <g v-for="peg in pegs" :key="peg.x" :transform="'translate('+peg.x+' '+peg.y+') scale('+peg.side+' 1)'">
      <path d="M0 0H12" stroke="#c6beb8" stroke-width="4"/>
      <rect x="11" y="-4.2" width="7.5" height="8.4" rx="2.3" :fill="paint('metal')" stroke="#38323a" stroke-width=".6"/>
    </g>
    <path :d="head" :fill="esp ? paint('paint') : paint('wood')" :stroke="esp ? '#e89877' : '#ffd289'" stroke-width="1.4"/>
    <path :d="esp ? 'M97 21L111 12L103 26L110 22L94 44L99 28Z' : 'M81 24Q95 34 92 45T95 60'" :stroke="esp ? '#ffe6b9' : '#825029'" stroke-width="2"/>
    <path d="M84 91H105L111 320H78Z" :fill="esp ? '#231d25' : '#483033'" :stroke="esp ? '#deb9a6' : '#ffd093'" stroke-width="2.5"/>
    <path d="M85 91H104" stroke="#fff9e9" stroke-width="3"/>
    <g v-for="(y,index) in frets" :key="index">
      <path :d="'M'+(84-(y-91)*.027)+' '+y+'H'+(105+(y-91)*.027)" stroke="#dac8ab" stroke-width="1.25"/>
      <circle v-if="[3,5,7,9,15,17,19,21].includes(index+1)" cx="94.5" :cy="(y + frets[index-1]) / 2" r="2.3" fill="#f8dfbe"/>
      <path v-if="index===11" :d="'M88 '+((y+frets[10])/2)+'h2m9 0h2'" stroke="#ffe0af" stroke-width="4" stroke-linecap="round"/>
    </g>
    <!-- Single coils / dual humbuckers and bridge. -->
    <g v-for="y of (esp ? [341,382] : [335,360,386])" :key="y" :transform="'translate(94.5 '+y+') rotate('+(!esp && y===386 ? -8 : 0)+')'">
      <rect x="-26" :y="esp ? -12 : -6" width="52" :height="esp ? 24 : 12" rx="3" :fill="esp ? '#11121b' : '#fffef0'" stroke="#514951" stroke-width="1.3"/>
      <rect v-if="esp" x="-21" y="-9" width="42" height="18" rx="2" :fill="paint('metal')"/>
      <circle v-for="i of 6" :key="i" :cx="(i-3.5)*5.2" :cy="esp ? -4 : 0" r="1.6" fill="#46444c"/>
      <path d="M-22 0h1m42 0h1" stroke="#90857b" stroke-width="2"/>
    </g>
    <rect x="75" y="400" width="39" height="16" rx="2" :fill="paint('metal')" stroke="#25252c" stroke-width="1.5"/>
    <rect v-for="i of 6" :key="i" :x="76.8+(i-1)*6" :y="401+i%3" width="5" height="10" rx=".8" fill="#ddd8cd" stroke="#605e64"/>
    <g v-if="esp">
      <path d="M76 422H113" stroke="#c4b7a9" stroke-width="6" stroke-linecap="round"/>
      <use :href="'#'+prefix+'wheel'" x="134" y="399"/><use :href="'#'+prefix+'wheel'" x="148" y="419"/>
      <path d="M128 378L140 391" stroke="#efebdc" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g v-else>
      <use :href="'#'+prefix+'wheel'" x="129" y="390"/><use :href="'#'+prefix+'wheel'" x="145" y="411"/>
      <use :href="'#'+prefix+'wheel'" x="145" y="433"/>
      <ellipse cx="70" cy="446" rx="9" ry="18" :fill="paint('metal')" stroke="#253b47" transform="rotate(-36 70 446)"/>
      <circle cx="65" cy="440" r="4.8" fill="#22252a" stroke="#dad4c7"/>
      <path d="M111 407Q108 391 124 367L126 362" stroke="#565964" stroke-width="3" stroke-linecap="round"/>
      <path d="M110 406Q107 390 123 366L125 361" stroke="#fff7ef" stroke-width="1.3" stroke-linecap="round"/>
    </g>
    <g v-for="(peg,index) in pegs" :key="index">
      <circle :cx="peg.x" :cy="peg.y" r="4.2" :fill="paint('metal')" stroke="#634a4d"/>
      <circle :cx="peg.x" :cy="peg.y" r="1.5" fill="#473e3e"/>
      <path :d="'M'+peg.x+' '+peg.y+'L'+(86+index*3.4)+' 91L'+(80+index*5.8)+' '+(esp?422:408)" stroke="#fdfaec" :stroke-width="1.1-index*.12" opacity=".74"/>
    </g>
  </svg>
</template>
