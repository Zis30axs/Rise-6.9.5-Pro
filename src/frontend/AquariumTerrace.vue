<script setup lang="ts">
import { computed } from 'vue';
import type { DayPhase } from '../runtime/day-phase';
const props = defineProps<{ phase: DayPhase }>();
const colors = computed(() => ({
  day: ['#218bee','#89e3f4','#fbf7cb','#5289b5','#145383','#ccfcff'],
  dusk: ['#644eac','#fe94a6','#ffdb87','#946fa0','#473978','#ffe5c6'],
  night: ['#030e37','#0f3477','#367db0','#212e64','#0e1f4b','#ffe688'],
})[props.phase]);
const buildings = [211, 121, 218, 151, 118, 180, 136, 57, 103, 124, 94, 140, 162, 209, 141, 220, 195];
</script>

<template>
  <g>
    <defs>
      <linearGradient id="sa-dome" x2="0" y2="1">
        <stop :stop-color="colors[0]"/><stop offset=".54" :stop-color="colors[1]"/><stop offset=".88" :stop-color="colors[2]"/>
      </linearGradient>
      <linearGradient id="sa-tunnel" x2=".12" y2="1">
        <stop stop-color="#024c8d"/><stop offset=".45" stop-color="#138fbd" stop-opacity=".85"/>
        <stop offset=".83" stop-color="#26d6db" stop-opacity=".53"/><stop offset="1" stop-color="#c5faff" stop-opacity=".73"/>
      </linearGradient>
      <linearGradient id="sa-wetback" x1=".12" y1="0" x2=".8" y2=".76">
        <stop stop-color="#386d9e"/><stop offset=".5" stop-color="#112849"/><stop offset="1" stop-color="#030b23"/>
      </linearGradient>
      <linearGradient id="sa-feathers" x2=".2" y2="1">
        <stop stop-color="#ebffff"/><stop offset=".57" stop-color="#d9fafb"/><stop offset=".98" stop-color="#9cbdd1"/>
      </linearGradient>
      <pattern id="sa-city-lights" patternUnits="userSpaceOnUse" width="20" height="22">
        <path :fill="colors[5]" d="M2 0H9V8H2ZM12 11H19V19H12Z"/>
        <path fill="#003463" d="M12 0H19V8H12ZM2 11H9V19H2Z"/>
      </pattern>
      <g id="sa-penguin">
        <path d="M357 209Q398 179 435 117Q455 89 467 99Q456 119 451 142Q447 190 415 212Z" fill="#0b2e4e"/>
        <path d="M530 224Q562 221 616 246Q601 254 566 256L555 279L508 255Z" fill="#08203c"/>
        <path d="M509 261L562 272Q587 268 597 286L584 286L581 292L545 283L502 274Z" fill="#8c6265"/>
        <path d="M313 185C340 166 359 189 389 188C471 173 519 199 576 247C544 276 499 299 422 289C373 278 349 245 305 235Q269 226 289 201Z" fill="url(#sa-wetback)" stroke="#153c62" stroke-width="3"/>
        <path d="M284 216Q313 252 334 216Q352 197 342 187Q380 203 344 236Q379 252 394 244Q473 231 556 259Q469 321 381 272Q342 245 306 237Z" fill="url(#sa-feathers)"/>
        <path d="M338 226Q347 214 342 203Q354 207 361 205L338 238L327 239Z" fill="#fbfdf4"/>
        <path d="M289 202L242 190Q231 191 257 207L289 221Z" fill="#7a504e"/>
        <path d="M291 203Q274 192 242 190L287 211Z" fill="#132439"/>
        <path d="M293 204Q319 185 328 208L320 216L305 209Z" fill="#df9c8b"/>
        <circle cx="309" cy="203" r="6.3" fill="#0d1c2a"/><circle cx="307" cy="200.5" r="2.1" fill="#fff"/>
        <path d="M382 264Q388 251 402 236Q411 228 435 232Q399 252 399 275Z" fill="#112f4d"/>
        <g class="aq-flipper">
          <path d="M403 224Q427 207 456 237C488 264 523 297 515 313Q484 309 443 269Q407 242 403 224Z" fill="url(#sa-wetback)" stroke="#89c7d5" stroke-width="1.5"/>
          <path d="M436 253Q480 295 511 309Q482 304 436 253Z" fill="#d9ffff"/>
        </g>
        <path d="M341 181C383 204 415 168 475 195M482 197Q518 208 543 224" fill="none" stroke="#96f1ef" stroke-linecap="round" stroke-width="3.3" opacity=".66"/>
        <path d="M392 195Q434 184 456 194L429 201L397 198Z" fill="#4298b8" opacity=".54"/>
        <g fill="#2c5776"><circle cx="463" cy="279" r="2.5"/><circle cx="474" cy="269" r="3.2"/><circle cx="497" cy="276" r="1.7"/></g>
      </g>
    </defs>
    <rect width="900" height="560" fill="url(#sa-dome)"/>
    <g fill="#fff" :opacity="phase === 'night' ? .12 : .66">
      <path d="M180 300Q214 277 276 279Q305 254 357 280L497 286Q335 309 180 300ZM557 348Q681 318 733 344L823 352Z"/>
    </g>
    <g v-for="(h,i) in buildings" :key="i" :transform="'translate('+(i*56-16)+' '+(560-h)+')'">
      <path :d="'M0 0H50V'+h+'H0Z'" :fill="colors[3]"/>
      <rect x="4" y="6" width="41" :height="h" fill="url(#sa-city-lights)" :opacity="phase === 'night' ? .8 : .45"/>
      <path :d="'M50 0L62 -12V'+h+'H50Z'" :fill="colors[4]"/>
      <path d="M0 0L9 -12H62L50 0Z" :fill="colors[5]" opacity=".77"/>
      <path v-if="i%3 === 0" d="M15 -7V-30H37V-7ZM19 -30V-62H22V-30Z" :fill="colors[4]"/>
    </g>
    <g :fill="colors[4]">
      <path d="M0 560V283L58 276V336H85V371L158 365V560ZM592 560V455L648 435V560ZM709 560V321L797 307V423L860 419V275H900V560Z"/>
      <path d="M708 339L794 325V546H708ZM4 307H49V556H4Z" fill="url(#sa-city-lights)" opacity=".56"/>
    </g>
    <path d="M-30 0H930V167Q472 491 -30 289Z" fill="url(#sa-tunnel)"/>
    <g class="aq-caustics"><use href="#sa-surface"/></g>
    <g class="aq-rays" opacity=".64"><use href="#sa-rays"/></g>
    <g transform="translate(934 74) scale(-.59 .59) rotate(-11 450 234)" opacity=".8"><use href="#sa-penguin"/></g>
    <g transform="translate(74 -10) scale(.51) rotate(15 450 230)" opacity=".65"><use href="#sa-penguin"/></g>
    <g transform="translate(33 7) rotate(-7 450 215)"><g class="aq-glide"><use href="#sa-penguin"/></g></g>
    <g class="aq-bubbles" fill="#f5ffff" stroke="#d6faff" stroke-width="1.5" fill-opacity=".22">
      <circle v-for="i in 18" :key="i" :cx="622+i*8" :cy="234-i*4+Math.sin(i*2)*13" :r="1+i%5"/>
    </g>
    <g fill="none">
      <path d="M-30 294Q463 505 930 164" stroke="#173b63" stroke-width="24"/>
      <path d="M-30 287Q456 494 930 159" stroke="#61bbdc" stroke-width="9"/>
      <path d="M-30 281Q456 488 930 153" stroke="#f1fffd" stroke-width="4"/>
      <path d="M-30 265Q456 458 930 147" stroke="#d0ffff" stroke-width="2.5" opacity=".8"/>
      <path d="M166 358L111 560M768 264L874 560" stroke="#123759" stroke-width="29"/>
      <path d="M183 360L131 560M752 277L852 560" stroke="#9bd9e3" stroke-width="7"/>
    </g>
  </g>
</template>
