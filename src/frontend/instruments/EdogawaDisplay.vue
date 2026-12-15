<script setup lang="ts">
import { computed, useId } from 'vue';
import { ESP_ULTRATONE_ITEM_ID, STARTER_GUITAR_ITEM_ID } from '../../runtime/online-shop';

const props = defineProps<{ itemId: string; note?: number }>();
// The full-size counter and all six previews share a ShadowRoot. Keep every paint server local.
const uid = 'ed' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const paint = (name: string) => 'url(#' + uid + name + ')';
const bass = computed(() => props.itemId === 'edogawa-bass');
const esp = computed(() => props.itemId === ESP_ULTRATONE_ITEM_ID);
const strings = computed(() => bass.value ? 4 : esp.value || props.itemId === STARTER_GUITAR_ITEM_ID ? 6 : 0);
const lacquer = computed(() => bass.value
  ? ['#ffdb77', '#ee9641', '#b54020', '#4c1b16']
  : esp.value ? ['#ffccd6', '#df5889', '#992157', '#3b0c2a']
    : ['#cefff0', '#68d8c2', '#398c82', '#133b42']);
const body = computed(() => bass.value
  ? 'M61 79C99 40 139 60 169 71S224 81 252 64Q300 37 316 52Q328 68 305 74C246 87 244 135 266 161Q273 171 295 180Q319 192 302 205C274 222 248 182 207 196S103 242 64 209Q35 185 46 142Q32 103 61 79Z'
  : esp.value
    ? 'M41 79C78 81 119 68 148 65Q168 63 199 76Q233 91 258 64L290 37Q303 28 309 39L302 79Q300 90 274 102Q235 119 253 153Q270 190 321 169Q315 207 272 207L203 203Q168 208 141 227Q112 247 75 226Q42 208 49 165Q61 121 41 79Z'
    : 'M56 82C101 34 141 79 187 83S239 54 280 52Q316 50 314 66Q312 75 293 80Q255 85 247 111Q235 142 257 161Q266 169 290 175Q311 183 300 198Q289 210 249 199C195 184 171 218 122 223Q69 228 49 186Q38 159 49 138Q36 109 56 82Z');
const fretX = (i: number) => 112 + 496 * 2 ** (-i / 12);
</script>

<template>
  <svg class="ed-art" viewBox="0 0 760 280" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="uid+'metal'" x1="0" x2=".32" y1="0" y2="1">
        <stop stop-color="#fffdf1"/><stop offset=".19" stop-color="#cec6b9"/><stop offset=".36" stop-color="#726a68"/>
        <stop offset=".47" stop-color="#faf9f7"/><stop offset=".58" stop-color="#b3b0ad"/><stop offset=".68" stop-color="#4d4a4c"/>
        <stop offset=".79" stop-color="#f6f2e8"/><stop offset="1" stop-color="#908e8e"/>
      </linearGradient>
      <linearGradient :id="uid+'gold'" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#eb9e3b"/><stop offset=".12" stop-color="#ffefb1"/><stop offset=".22" stop-color="#e9ad46"/>
        <stop offset=".4" stop-color="#94451c"/><stop offset=".5" stop-color="#ffdb7e"/><stop offset=".55" stop-color="#fff8d0"/>
        <stop offset=".7" stop-color="#e6a340"/><stop offset=".88" stop-color="#79370e"/><stop offset="1" stop-color="#f2b946"/>
      </linearGradient>
      <linearGradient :id="uid+'dark'" x1="0" x2=".18" y1="0" y2="1">
        <stop stop-color="#534f53"/><stop offset=".22" stop-color="#353236"/><stop offset=".7" stop-color="#211e23"/><stop offset="1" stop-color="#16151b"/>
      </linearGradient>
      <linearGradient :id="uid+'maple'" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#986035"/><stop offset=".17" stop-color="#edbf78"/><stop offset=".65" stop-color="#ebba78"/><stop offset=".9" stop-color="#d49a5c"/><stop offset="1" stop-color="#a7693f"/>
      </linearGradient>
      <linearGradient :id="uid+'ivory'" x1=".1" x2=".75" y1=".05" y2="1">
        <stop stop-color="#fffdf0"/><stop offset=".45" stop-color="#fff2d3"/><stop offset="1" stop-color="#d3bc9e"/>
      </linearGradient>
      <radialGradient :id="uid+'paint'" cx=".42" cy=".4" r=".64">
        <stop :stop-color="lacquer[0]"/><stop offset=".45" :stop-color="lacquer[1]"/>
        <stop offset=".84" :stop-color="lacquer[2]"/><stop offset="1" :stop-color="lacquer[3]"/>
      </radialGradient>
      <linearGradient :id="uid+'gloss'" x1=".18" x2=".95" y1=".2" y2=".7">
        <stop stop-color="#fff" stop-opacity=".77"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset=".86" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <g v-if="strings" transform="rotate(-6 380 140)">
      <path :d="body" transform="translate(0 5)" :fill="lacquer[3]" stroke="#170e0e" stroke-width="3"/>
      <path :d="body" :fill="paint('paint')" :stroke="lacquer[2]" stroke-width="3"/>
      <path :d="body" transform="translate(3 3) scale(.983 .976)" fill="none" :stroke="paint('gloss')" stroke-width="5"/>
      <path v-if="esp" d="M53 87Q117 88 149 69Q203 67 233 100L197 100Q140 87 91 104Z" fill="#ffb3e1" opacity=".35"/>
      <path v-else-if="bass" d="M289 64Q245 83 240 119L249 159Q254 179 204 177L134 200Q104 191 125 168Q148 156 142 114L121 96Q132 86 167 92Q200 103 233 85Z" fill="#6f2d24" stroke="#eac197" stroke-width="3"/>
      <path v-else d="M282 66Q245 87 240 119L247 160Q255 176 225 189Q179 202 138 195L120 189Q133 168 120 160L91 162L97 116Q159 105 151 90Q222 110 253 76Z" :fill="paint('ivory')" stroke="#ac987c" stroke-width="2.5"/>
      <path d="M74 84Q105 57 155 89Q92 79 62 114Z" :fill="paint('gloss')" opacity=".8"/>
      <path v-if="!esp" d="M241 110L266 91L248 116M170 96L178 99M138 188L133 188" fill="none" stroke="#fff8e4" stroke-width="2"/>
      <g :fill="paint('metal')" stroke="#49413d" stroke-width="1.4">
        <rect x="94" y="114" width="33" height="52" rx="3"/>
        <rect x="115" y="115" width="10" height="48" rx="2" fill="#655951"/>
        <rect v-for="i in strings" :key="i" x="101" :y="116+(i-1)*47/strings" width="20" :height="44/strings" rx="1"/>
        <g v-for="(x, j) in bass ? [156,211] : esp ? [148,211] : [147,182,216]" :key="x" :transform="'translate('+x+' 140) rotate('+(j===0 && strings===6 ? -9 : 0)+')'">
          <rect :x="esp||bass ? -13 : -8" y="-27" :width="esp||bass ? 26 : 16" height="54" rx="5" :fill="esp || bass ? '#211d22' : '#f6e5c5'"/>
          <g v-for="i in strings" :key="i" :transform="'translate(0 '+((i-1)*37/(strings-1)-18.5)+')'">
            <circle :cx="esp ? -6 : 0" r="2.8" stroke="none" fill="#b8ada0"/>
            <circle v-if="esp" cx="6" r="2.8" stroke="none" fill="#b8ada0"/>
          </g>
        </g>
        <g v-for="i in (esp ? 2 : 3)" :key="i+8" :transform="'translate('+(113+28*(i-1))+' '+(185-(i-1)*5)+')'">
          <circle r="10" fill="#201719" opacity=".35" cy="2"/>
          <circle r="8.5" :fill="esp||bass ? paint('metal') : paint('ivory')"/><circle r="5" stroke="#807164" stroke-width="1"/><path d="M0 -7V-3"/>
        </g>
      </g>
      <path d="M234 119L611 124V157L234 162Z" :fill="paint('maple')" stroke="#402824" stroke-width="2"/>
      <path d="M237 121L609 125V154L237 160Z" :fill="bass ? '#f1c78c' : '#4a2e26'"/>
      <g stroke="#d6d1ba" stroke-width="1.8">
        <path v-for="i in 22" :key="i" :d="'M'+fretX(i)+' '+(125-i*.23)+'V'+(155+i*.23)"/>
      </g>
      <g :fill="bass ? '#553a27' : '#f5e5d0'">
        <g v-for="i in [3,5,7,9,12,15,17,19,21]" :key="i" :transform="'translate('+fretX(i-.5)+' 140)'">
          <template v-if="i===12"><circle cy="-7" r="2.9"/><circle cy="7" r="2.9"/></template>
          <path v-else-if="esp" d="M-5 -4L7 0L-4 4L1 0Z"/>
          <circle v-else r="2.9"/>
        </g>
      </g>
      <g :fill="paint('metal')" stroke="#393137">
        <g v-for="i in strings" :key="i" :transform="'translate('+(622+(i-1)*91/(strings-1))+' '+(113-(i-1)*2)+')'">
          <rect x="-3" y="-12" width="6" height="15" rx="2"/>
          <rect x="-7" y="-17" width="14" height="10" rx="3"/>
        </g>
      </g>
      <path d="M609 124Q615 113 625 110L717 98Q739 95 743 116Q745 132 732 140Q720 147 683 146Q658 144 642 158Q622 165 609 154Z" :fill="esp ? paint('paint') : paint('maple')" stroke="#5b372d" stroke-width="2.5"/>
      <rect x="605" y="124" width="5" height="32" rx="1" fill="#f6e7c7"/>
      <text x="687" y="138" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="14" text-anchor="middle" :fill="esp ? '#fff1e0' : '#674523'">{{ esp ? 'ESP' : bass ? 'BASS' : 'EG' }}</text>
      <g v-for="i in strings" :key="i">
        <circle :cx="622+(i-1)*91/(strings-1)" :cy="123-(i-1)*2" r="6" :fill="paint('metal')" stroke="#544640" stroke-width="2"/>
        <path :d="'M111 '+(121+(i-1)*38/(strings-1))+'L609 '+(128+(i-1)*24/(strings-1))+'L'+(622+(i-1)*91/(strings-1))+' '+(123-(i-1)*2)"
          fill="none" :stroke="note===i-1 ? '#fff6aa' : '#f3ece3'" :stroke-width="note===i-1 ? 3 : 1.65-i*.115" :opacity="note===i-1 ? 1 : .83"/>
      </g>
      <path d="M48 114l-6 -2m-1 48 8 -3m240 -95l5 -5" :stroke="paint('metal')" stroke-width="6"/>
    </g>
    <g v-else-if="itemId==='edogawa-keys'" transform="translate(0 -2)">
      <rect x="46" y="34" width="668" height="215" rx="15" fill="#141318" stroke="#0a0a0e" stroke-width="4"/>
      <rect x="46" y="29" width="668" height="209" rx="14" :fill="paint('dark')" stroke="#615c58" stroke-width="2"/>
      <path d="M59 38H701M59 114H701" stroke="#aaa4a2" opacity=".52" stroke-width="3"/>
      <g v-for="x in [68,541]" :key="x" :transform="'translate('+x+' 47)'">
        <rect width="151" height="53" rx="6" fill="#100e14"/>
        <path v-for="i in 9" :key="i" :d="'M5 '+(i*5)+'h141'" stroke="#454144" stroke-width="2.5"/>
      </g>
      <rect x="320" y="46" width="120" height="56" rx="5" fill="#15161b" stroke="#656269" stroke-width="3"/>
      <rect x="330" y="54" width="100" height="39" rx="3" fill="#bcecd2"/>
      <path v-for="i in 18" :key="i" :d="'M'+(337+i*4.5)+' 85v-'+(5+((i*7)%19))" stroke="#477e6a" stroke-width="2.5"/>
      <g v-for="(x, j) in [250,485]" :key="x" :transform="'translate('+x+' 66)'">
        <circle r="17" fill="#07080b"/><circle r="15" :fill="paint('metal')"/><circle r="11" fill="#292730"/>
        <path d="M-5 -11L-3 -6" stroke="#fff" stroke-width="2"/>
        <rect v-for="i in 4" :key="i" :x="-16+i*13" y="23" width="10" height="9" rx="2" :fill="i===j+2?'#e9a058':'#959089'"/>
      </g>
      <rect x="65" y="120" width="630" height="105" rx="4" fill="#0f1015"/>
      <g v-for="i in 36" :key="i">
        <rect :x="68+(i-1)*17.34" y="122" width="16.4" height="100" rx="2" :fill="note===i-15 ? '#87ddbc' : paint('ivory')"/>
        <path :d="'M'+(69+(i-1)*17.34)+' 216h14'" stroke="#b7a48c" stroke-width="2"/>
      </g>
      <rect v-for="i in Array.from({length:35}, (_,j)=>j).filter(j=>![2,6].includes(j%7))" :key="i" :x="79+i*17.34" y="121" width="11.5" height="61" rx="2" fill="#11121a" stroke="#393840" stroke-width="1.5"/>
    </g>
    <g v-else-if="itemId==='edogawa-snare'">
      <defs>
        <linearGradient :id="uid+'drum'">
          <stop stop-color="#481e15"/><stop offset=".17" stop-color="#a24b1d"/><stop offset=".38" stop-color="#f6af55"/><stop offset=".52" stop-color="#bc602b"/><stop offset=".86" stop-color="#622116"/><stop offset="1" stop-color="#c86b32"/>
        </linearGradient>
      </defs>
      <path d="M212 78H548V199Q539 252 380 254Q220 252 212 199Z" :fill="paint('drum')" stroke="#3b221f" stroke-width="3"/>
      <path v-for="i in 14" :key="i" :d="'M216 '+(100+i*6)+'Q240 '+(159+i*6)+' 373 '+(161+i*6)+'T543 '+(100+i*6)" fill="none" stroke="#f1c77c" stroke-width="2" opacity=".19"/>
      <path d="M206 189Q254 241 380 238Q504 242 554 189V208Q527 263 380 262Q231 262 206 208Z" :fill="paint('metal')" stroke="#282530" stroke-width="3"/>
      <path d="M206 77H554V98Q536 145 380 151Q227 144 206 98Z" :fill="paint('metal')" stroke="#292129" stroke-width="2"/>
      <ellipse cx="380" cy="79" rx="174" ry="60" :fill="paint('metal')" stroke="#504549" stroke-width="3"/>
      <ellipse cx="380" cy="79" rx="163" ry="52" :fill="paint('ivory')" stroke="#6c5e5c" stroke-width="3"/>
      <ellipse v-if="note!=null" cx="380" cy="79" rx="99" ry="33" fill="none" stroke="#fff" stroke-width="5"/>
      <g v-for="x in [-163,-122,-46,46,122,163]" :key="x" :transform="'translate('+(380+x)+' '+(135-Math.pow(x/164,2)*33)+')'">
        <rect x="-4" y="-9" width="8" height="127" rx="4" :fill="paint('metal')" stroke="#564d4b" stroke-width="2"/>
        <rect x="-11" y="17" width="22" height="70" rx="7" :fill="paint('metal')" stroke="#493b36" stroke-width="2"/>
        <rect v-for="y in [0,98]" :key="y" x="-8" :y="y" width="16" height="15" rx="3" :fill="paint('metal')"/>
      </g>
      <rect x="353" y="172" width="54" height="35" rx="9" :fill="paint('gold')" stroke="#423128" stroke-width="3"/>
      <path d="M90 211L345 79M670 205L415 81" stroke="#4c2f1d" stroke-width="16" stroke-linecap="round" opacity=".45"/>
      <g :fill="paint('maple')" stroke="#905329" stroke-width="1.5">
        <path d="M91 218Q81 217 85 204L323 83L344 78Q350 72 356 73Q361 80 352 84L344 83L325 94Z"/>
        <path d="M672 211Q681 206 675 196L437 82L416 77Q410 71 404 72Q399 79 408 83L416 82L435 93Z"/>
      </g>
    </g>
    <g v-else-if="itemId==='edogawa-cornet'" transform="translate(62 22) scale(.97) rotate(-5 380 140)">
      <defs><radialGradient :id="uid+'bell'"><stop stop-color="#562210"/><stop offset=".48" stop-color="#a34f1c"/><stop offset=".86" stop-color="#f8c459"/><stop offset="1" stop-color="#7e3e13"/></radialGradient></defs>
      <path d="M327 114H135C52 114 60 210 138 210H466C539 210 539 126 463 126H344M326 90H175Q126 90 126 130Q126 174 172 174H433C466 174 471 139 447 127"
        fill="none" stroke="#723815" stroke-width="25" stroke-linecap="round"/>
      <path v-for="(w,j) in [21,7]" :key="w" d="M327 114H135C52 114 60 210 138 210H466C539 210 539 126 463 126H344M326 90H175Q126 90 126 130Q126 174 172 174H433C466 174 471 139 447 127"
        :transform="'translate(0 '+(-j*3)+')'" fill="none" :stroke="j ? '#fff0a7' : '#eba93b'" :stroke-width="w"/>
      <path d="M166 78H380Q508 75 562 16L572 161Q508 96 380 99H166Z" :fill="paint('gold')" stroke="#94501a" stroke-width="3"/>
      <ellipse cx="568" cy="87" rx="39" ry="81" :fill="paint('bell')" stroke="#ffda71" stroke-width="7"/>
      <ellipse cx="564" cy="87" rx="31" ry="75" fill="none" stroke="#fff9cd" stroke-width="2"/>
      <rect x="87" y="103" width="297" height="18" rx="4" :fill="paint('gold')"/>
      <path d="M44 96L96 104V121L44 128Z" :fill="paint('metal')" stroke="#7b634a" stroke-width="1.6"/>
      <rect x="38" y="94" width="12" height="36" rx="6" :fill="paint('metal')"/>
      <g v-for="(x,j) in [255,297,339]" :key="x" :transform="'translate('+x+' 0)'">
        <rect x="-14" y="64" width="28" height="166" rx="9" :fill="paint('gold')" stroke="#9b5518" stroke-width="3"/>
        <rect x="-8" :y="note!=null && note%3===j ? 49 : 36" width="16" height="29" :fill="paint('metal')"/>
        <rect x="-16" :y="note!=null && note%3===j ? 42 : 29" width="32" height="12" rx="6" :fill="paint('ivory')" stroke="#da9b3e" stroke-width="3"/>
        <rect v-for="y in [65,206]" :key="y" x="-17" :y="y" width="34" height="15" rx="5" :fill="paint('gold')"/>
      </g>
    </g>
    <path v-else d="M366 85V193A29 23 0 1 1 356 175V82L434 60V162A29 23 0 1 1 424 144V81Z" :fill="paint('gold')"/>
  </svg>
</template>
