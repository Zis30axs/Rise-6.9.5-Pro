<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ hour: number; open: boolean; blocked: boolean }>();
const emit = defineEmits<{ object: ['ticket' | 'sign'] }>();
const twilight = computed(() => props.hour < 7 || props.hour >= 17);
</script>

<template>
  <section class="fortune-scene" :class="{ 'is-twilight': twilight }" :inert="blocked"
    :aria-hidden="blocked || undefined" aria-label="福运亭的柜台">
    <div class="fortune-scene-board">
      <svg class="fortune-scene-art" viewBox="0 0 760 474" role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="fk-sky" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop class="fk-sky-top" stop-color="#765352"/><stop class="fk-sky-bottom" offset="1" stop-color="#bea078"/>
          </linearGradient>
          <linearGradient id="fk-wood" x2="0" y2="1">
            <stop stop-color="#4b362b"/><stop offset=".36" stop-color="#2f211b"/><stop offset="1" stop-color="#1a1514"/>
          </linearGradient>
          <linearGradient id="fk-beam" x2="0" y2="1">
            <stop stop-color="#a14431"/><stop offset=".36" stop-color="#6b2a20"/><stop offset=".92" stop-color="#391c1b"/>
          </linearGradient>
          <linearGradient id="fk-desk" x2=".1" y2="1">
            <stop stop-color="#7a4e30"/><stop offset=".58" stop-color="#4d2f20"/><stop offset="1" stop-color="#2e1d18"/>
          </linearGradient>
          <radialGradient id="fk-light" cx=".5" cy=".2" r=".86">
            <stop stop-color="#ffe6a2" stop-opacity=".54"/><stop offset="1" stop-color="#f2a65e" stop-opacity="0"/>
          </radialGradient>
          <pattern id="fk-grain" patternUnits="userSpaceOnUse" width="39" height="21">
            <path d="M-4 2q8 6 28 0t25 0M-5 8q8 5 20 0t27 0M-3 19q8-5 21 0t30-1" fill="none" stroke="#f5c18b" stroke-width=".65" opacity=".14"/>
          </pattern>
          <pattern id="fk-roof" patternUnits="userSpaceOnUse" width="31" height="20">
            <path d="M-8 18Q7 9 9 0m6 20Q28 10 30 0" fill="none" stroke="#c9834c" stroke-width="1.5" opacity=".35"/>
          </pattern>
          <pattern id="fk-paper" patternUnits="userSpaceOnUse" width="20" height="10">
            <path d="M0 8q5-5 10 0q5-5 10 0" fill="none" stroke="#e5bd76" opacity=".22" stroke-width="1"/>
          </pattern>
        </defs>
        <path d="M0 66H760V472H0Z" fill="url(#fk-sky)"/>
        <path d="M0 119h16v-16h30v52h22v154H0m760-182h-32v30h-22v-40h-28v208h82" fill="#241e23" opacity=".76"/>
        <path d="M0 269 128 183v211L0 424m760-150-104-91v196l104 45" fill="#19171a" opacity=".8"/>
        <path d="m0 401 112-86h541l107 86v73H0" fill="#322a24"/>
        <path d="M0 448h760M105 410h551m-501-19h450m-426 81 100-143m278 143-90-143" fill="none" stroke="#ad8358" opacity=".24"/>
        <path d="M71 127h619v291H71Z" fill="url(#fk-wood)" stroke="#211a18" stroke-width="7"/>
        <path d="M97 140h566v263H97Z" fill="url(#fk-grain)"/>
        <path d="M147 147h467v217H147Z" fill="#120f12" stroke="#9b6240" stroke-width="4"/>
        <path d="M158 155h445v194H158Z" fill="#232026"/>
        <path d="M173 158h415v185H173Z" fill="url(#fk-grain)" opacity=".48"/>
        <path d="M176 220h409M176 254h409M176 289h409" stroke="#866442" opacity=".24"/>
        <path d="M232 163v180m105-180v180m97-180v180m108-180v180" stroke="#0e0d10" stroke-width="3" opacity=".68"/>
        <path d="M165 198h423v6H165Zm0 73h423v6H165Z" fill="#58352a" stroke="#190f12" stroke-width="2"/>
        <path d="M247 190h30m7 0h23m7 0h24m77 1h20m7 0h23m7 0h24" stroke="#dbb884" stroke-width="7" stroke-linecap="round" opacity=".35"/>
        <path d="M69 129h25v293H69m596-293h25v293h-25" fill="url(#fk-beam)" stroke="#342022" stroke-width="2"/>
        <path d="M99 129h37v278H99m526-278h37v278h-37" fill="url(#fk-beam)" stroke="#332022" stroke-width="2"/>
        <path d="M110 143V397m542-254V399" stroke="#d7865a" opacity=".45"/>
        <path d="M145 140h471v195H145Z" fill="url(#fk-light)"/>
        <path d="M144 314h474l52 47-28 25H117l-32-25Z" fill="url(#fk-desk)" stroke="#271915" stroke-width="5"/>
        <path d="M146 316h470l48 45H93Z" fill="url(#fk-grain)"/>
        <path d="M93 362h570l-20 19H118Z" fill="#4b2822" stroke="#be8456" stroke-width="2"/>
        <path d="M119 383h522v51H119Z" fill="url(#fk-beam)" stroke="#2b191a" stroke-width="3"/>
        <path d="M142 393h143v26H142Zm165 0h145v26H307Zm166 0h144v26H473Z" fill="#442221" stroke="#ba7550" opacity=".7"/>
        <path d="M398 342q41-7 94-2m-252 4q36-6 77-4" stroke="#d4a46e" opacity=".37" fill="none"/>
        <path d="M199 337q43-11 115 0m113 8q70-13 131 0" stroke="#191413" stroke-width="7" opacity=".34" fill="none"/>
        <path d="M83 131H677L716 99 652 58H111L45 100Z" fill="#2a2021" stroke="#22171a" stroke-width="4"/>
        <path d="M89 103h585l-16-45H101Z" fill="#54302a"/>
        <path d="M89 103h585l-16-45H101Z" fill="url(#fk-roof)"/>
        <path d="M63 108q317 21 634 0l-17 25H80Z" fill="url(#fk-beam)" stroke="#382125" stroke-width="4"/>
        <path d="M87 119q300 16 587 0" fill="none" stroke="#d09662" stroke-width="2" opacity=".65"/>
        <path d="M272 98h216l14 13-10 55H270l-12-55Z" fill="#2e191c" stroke="#b68755" stroke-width="4"/>
        <path d="M273 107h213l5 8-6 42H276l-9-42Z" fill="#632721" stroke="#dca367" stroke-width="1"/>
        <path d="M283 111h194v42H283Z" fill="url(#fk-paper)" opacity=".53"/>
        <text x="380" y="141" text-anchor="middle" fill="#ffdd9d" font-size="29" letter-spacing="12" class="fk-sign-writing">福运亭</text>
        <path d="M186 130v32m386-32v32" stroke="#191416" stroke-width="3"/>
        <g fill="#efab61" stroke="#6d3a29" stroke-width="2">
          <ellipse cx="186" cy="183" rx="21" ry="25"/><ellipse cx="572" cy="183" rx="21" ry="25"/>
        </g>
        <g fill="none" stroke="#b76545" opacity=".76">
          <path d="M169 172h34m-34 21h34m-21-34q-12 24 0 47m8-47q12 24 0 47"/>
          <path d="M555 172h34m-34 21h34m-21-34q-12 24 0 47m8-47q12 24 0 47"/>
        </g>
        <path d="M181 207v13m5-13v16m5-16v11m376-11v13m5-13v16m5-16v11" stroke="#c47f59" opacity=".8"/>
        <path d="M302 446h153" stroke="#e0a56d" opacity=".34"/>
      </svg>

      <span class="fortune-placard"><i aria-hidden="true"></i>{{ open ? '营业中' : '已打烊' }}<small>09:00–20:00</small></span>

      <button type="button" data-fortune-object="ticket" class="fortune-hotspot fortune-hotspot-ticket"
        aria-label="查看柜台上的刮卡" @click="emit('object', 'ticket')">
        <svg viewBox="0 0 148 94" aria-hidden="true" class="fortune-object-art">
          <ellipse cx="77" cy="77" rx="65" ry="14" fill="#1d1112" opacity=".72"/>
          <path d="M13 54 106 22l31 35-96 24Z" fill="#d7b17e" stroke="#321b1b" stroke-width="2"/>
          <path d="M13 49 105 17l32 33-96 24Z" fill="#e0b67c" stroke="#43211e" stroke-width="2"/>
          <path d="m17 43 86-31 29 32-92 26Z" fill="#992f34" stroke="#f2cd86" stroke-width="2"/>
          <path d="m24 44 77-27 23 24-81 25Z" fill="none" stroke="#e9b96d" stroke-width="1" stroke-dasharray="1.5 3"/>
          <path d="m69 31 29-10 17 19-31 9Z" fill="#aaa6a0" stroke="#f4d99e" stroke-width="1.2"/>
          <path d="m70 32 11 3m-6 4 21-15m-13 20 22-15m-16 17 17-11" stroke="#ede0c8" opacity=".72"/>
          <text x="42" y="54" fill="#ffe2a1" font-size="13" font-weight="bold" transform="rotate(-18 42 54)">福</text>
          <path d="m2 23 12-4m-6-9 1 18M133 10l10-1m-5-4 .5 9" stroke="#ffdf91" opacity=".8"/>
        </svg>
        <span aria-hidden="true">刮奖票</span>
      </button>

      <button type="button" data-fortune-object="sign" class="fortune-hotspot fortune-hotspot-sign"
        aria-label="查看柜台上的签筒" @click="emit('object', 'sign')">
        <svg viewBox="0 0 124 126" aria-hidden="true" class="fortune-object-art">
          <ellipse cx="63" cy="112" rx="49" ry="13" fill="#211315" opacity=".75"/>
          <path d="m30 50 7 51q24 19 50 0l6-51Z" fill="#9c4730" stroke="#331b1a" stroke-width="2.6"/>
          <path d="m34 52 8 49q19 11 38 2l8-51Z" fill="#ba6940"/>
          <path d="M44 55v52m9-51 2 53m11-52v52m10-54-3 52m10-53-3 49" stroke="#592b23" opacity=".63"/>
          <ellipse cx="61" cy="50" rx="31" ry="13" fill="#261819" stroke="#e8ad69" stroke-width="3"/>
          <path d="M38 49 22 20l6-4 25 35m3 3-8-45 7-2 13 46m7 0 8-41 7 2-6 37m-24 1 7-32 6 1-3 31" fill="#eac785" stroke="#503225" stroke-width="1.5"/>
          <path d="M35 85q26 13 54 0m-49 15q21 10 45 0" fill="none" stroke="#e6ac6a" stroke-width="2"/>
          <path d="m54 72 7-6 8 6v12l-8 6-8-6Z" fill="#682a28" stroke="#f0ce8c"/>
          <text x="61" y="82" text-anchor="middle" font-size="10" fill="#ffe3a8">签</text>
        </svg>
        <span aria-hidden="true">一日签</span>
      </button>
    </div>
  </section>
</template>
