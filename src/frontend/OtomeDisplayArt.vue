<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ itemId: string }>();

// Keep paint servers and fragment references local to each piece, even in a ShadowRoot.
const prefix = 'otome-' + useId() + '-';
const key = (name: string) => prefix + name;
const paint = (name: string) => 'url(#' + key(name) + ')';
const acrylic = 'M41 73Q47 45 74 33L70 21Q70 12 80 14L97 21Q120 11 145 23L167 11Q175 10 176 18L175 34Q197 49 203 76Q229 92 224 126L228 158Q228 185 209 192Q217 219 188 226L168 238L165 253Q178 273 156 278H91Q64 275 81 254L78 237L59 227Q39 227 34 209L33 191Q8 181 14 152L13 117Q9 88 41 73Z';
</script>

<template>
  <svg class="otome-art" :data-product-image="itemId" viewBox="0 0 240 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient :id="key('foil')" x1="0" y1="0" x2="1" y2=".7">
        <stop stop-color="#9fdedc"/><stop offset=".22" stop-color="#fff5ff"/><stop offset=".36" stop-color="#d2c9ff"/>
        <stop offset=".53" stop-color="#fff6cf"/><stop offset=".68" stop-color="#fcbad6"/><stop offset=".85" stop-color="#b8eff8"/><stop offset="1" stop-color="#fff6fb"/>
      </linearGradient>
      <linearGradient :id="key('midnight')" x2=".25" y2="1">
        <stop stop-color="#373365"/><stop offset=".42" stop-color="#56549e"/><stop offset=".84" stop-color="#b099db"/><stop offset="1" stop-color="#ffc9db"/>
      </linearGradient>
      <linearGradient :id="key('glint')" x2="1" y2="0">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".45" stop-color="white" stop-opacity=".04"/>
        <stop offset=".58" stop-color="white" stop-opacity=".43"/><stop offset=".61" stop-color="white" stop-opacity=".04"/>
        <stop offset=".72" stop-color="white" stop-opacity=".24"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <linearGradient :id="key('rose')" x2=".1" y2="1">
        <stop stop-color="#ffdae4"/><stop offset=".48" stop-color="#ff92b2"/><stop offset="1" stop-color="#d05082"/>
      </linearGradient>
      <path :id="key('spark')" d="M0-9Q1.4-1.6 7 0Q1.4 1.6 0 9Q-1.4 1.6-7 0Q-1.4-1.6 0-9Z"/>
      <path :id="key('star')" d="M0-10L3-3.4L10-2L5 3L6 10L0 6.5L-6 10L-5 3L-10-2L-3-3.4Z"/>
      <path :id="key('heart')" d="M0 9C-2 7-13 0-9-6Q-6-11 0-6Q6-11 9-6C13 0 2 7 0 9Z"/>
      <template v-if="itemId !== 'goods-badge-blind'">
        <radialGradient :id="key('hair')" cx=".44" cy=".21" r=".81">
          <stop stop-color="#aaa4e5"/><stop offset=".42" stop-color="#827bc4"/><stop offset=".81" stop-color="#615b9e"/><stop offset="1" stop-color="#9287d2"/>
        </radialGradient>
        <linearGradient :id="key('eye')" x2="0" y2="1">
          <stop stop-color="#362447"/><stop offset=".48" stop-color="#704884"/><stop offset=".81" stop-color="#ea78af"/><stop offset="1" stop-color="#ffcd8c"/>
        </linearGradient>
        <radialGradient :id="key('blush')">
          <stop stop-color="#ff95a2" stop-opacity=".9"/><stop offset="1" stop-color="#ffa1a2" stop-opacity="0"/>
        </radialGradient>
        <g :id="key('curl')" stroke="#433759" stroke-width="2.5">
          <path d="M38 81C13 93 24 118 20 145Q11 175 38 181C29 167 43 158 54 145Q65 174 47 189C85 178 77 141 64 117Z" :fill="paint('hair')"/>
          <path d="M24 129Q22 156 36 164Q34 156 39 145L47 129L32 109Z" fill="#494478" stroke="none"/>
          <path d="M30 107Q19 143 28 155M48 124Q47 145 34 152" stroke="#bbb0ef" stroke-width="2"/>
          <path d="M29 80Q8 87 21 110L39 105L49 120L58 93Z" :fill="paint('rose')"/>
          <path d="M24 89Q23 95 26 101M34 90L42 99" stroke="#fff2d8" stroke-width="2"/>
        </g>
        <g :id="key('eye-detail')">
          <path d="M66 110Q79 99 98 108C108 114 108 139 91 142Q66 145 66 110Z" fill="#fffef6"/>
          <ellipse cx="86" cy="123" rx="14" ry="18" :fill="paint('eye')" stroke="#3f2b49" stroke-width="1.7"/>
          <ellipse cx="87" cy="120" rx="7.2" ry="13.5" fill="#391e43"/>
          <path d="M75 131Q83 143 97 133Q84 148 75 131" fill="#ffe6ab"/>
          <path d="M58 104Q67 109 69 106L66 100Q70 103 74 103Q92 97 102 111Q86 104 75 112L67 119Q64 111 58 104Z" fill="#372640"/>
          <path d="M69 135L66 137M75 140L73 143" stroke="#48334f" stroke-width="1.4"/>
          <ellipse cx="80.6" cy="115" rx="5.6" ry="5.2" fill="#fff"/>
          <circle cx="85" cy="123" r="1.7" fill="#fff"/>
          <circle cx="96" cy="114" r="2" fill="#ffc3ed"/>
          <use :href="'#'+key('spark')" transform="translate(92 129) scale(.69)" fill="#fff4bc"/>
          <path d="M74 124L75 127M80 134L82 136" stroke="#ffb285" stroke-width="1.5"/>
        </g>
        <g :id="key('head')">
          <use :href="'#'+key('curl')"/>
          <use :href="'#'+key('curl')" transform="translate(240 0) scale(-1 1)"/>
          <path d="M120 24C63 22 32 61 40 125Q44 164 72 170C65 165 62 157 65 150Q114 189 180 155L174 173Q205 161 201 104C206 51 168 22 120 24Z" :fill="paint('hair')" stroke="#3e3355" stroke-width="3"/>
          <path d="M54 104Q47 170 121 166Q194 169 187 105Q168 56 112 58Q70 64 54 104Z" fill="#fff1df" stroke="#4c3450" stroke-width="2.7"/>
          <path d="M64 112Q72 101 94 90Q89 97 88 101Q107 99 117 82L122 98L128 95Q144 104 164 95L177 110L171 66L76 59Z" fill="#f2b1aa" opacity=".75"/>
          <ellipse cx="74" cy="142" rx="15" ry="7.5" :fill="paint('blush')"/>
          <ellipse cx="165" cy="142" rx="15" ry="7.5" :fill="paint('blush')"/>
          <use :href="'#'+key('eye-detail')"/>
          <use :href="'#'+key('eye-detail')" transform="translate(240 0) scale(-1 1)"/>
          <path d="M114 146Q120 148 126 146Q121 160 114 146Z" fill="#fd8a97" stroke="#753d56" stroke-width="1.7"/>
          <path d="M65 141L63 145M70 142L68 146M175 141L173 145M170 142L168 146" stroke="#d5758b" stroke-width="1"/>
          <path d="M75 95Q82 90 90 94M151 94Q159 90 166 95" stroke="#724765" stroke-width="1.7"/>
          <path d="M53 147C21 57 77 20 124 26C175 26 222 69 183 147L179 124Q176 89 152 75L159 92C138 91 121 75 120 63Q115 91 93 95L98 82Q81 93 63 98L61 126Z" :fill="paint('hair')" stroke="#3f3556" stroke-width="2.6"/>
          <path d="M59 117L56 132Q47 100 54 83L54 98Q70 61 99 50C77 64 72 83 65 92Q58 98 59 117ZM98 84L104 74L101 88Q110 80 117 61Q117 74 106 86L99 91ZM153 89Q124 65 129 48C130 66 141 72 157 75L148 70ZM164 76Q182 89 183 118L193 91L188 98Q182 70 163 59L174 77Z" fill="#514a8a"/>
          <path d="M52 83Q66 55 89 55L84 60L113 54Q119 53 124 59Q148 54 173 67L166 55L180 63Q171 44 143 41L151 46Q90 30 60 63Z" fill="#d3c4f2" opacity=".68"/>
          <path d="M51 85Q50 55 80 40M66 80Q81 60 96 56M101 72L105 59M114 49L117 40M140 47Q164 52 176 69" stroke="#e9d8f9" stroke-width="2"/>
          <path d="M46 113C47 160 80 150 73 116Q65 151 61 115M191 115C185 161 164 153 168 121Q175 147 180 117" fill="#8d79be" stroke="#41365b" stroke-width="2"/>
          <ellipse cx="69" cy="66" rx="6" ry="3.5" transform="rotate(-32 69 66)" fill="#fff8e8"/>
          <ellipse cx="80" cy="59" rx="3.5" ry="2.3" fill="#fff"/>
          <path d="M56 85L71 76M59 93L75 84" stroke="#483058" stroke-width="5.6"/>
          <path d="M56 85L71 76M59 93L75 84" stroke="#ffdea2" stroke-width="3"/>
          <g stroke="#463350" stroke-width="2.3">
            <path d="M81 41Q75 30 77 19L99 30Q120 19 143 29L169 17Q173 27 166 43C131 31 104 34 81 41Z" fill="#4d416b"/>
            <path d="M84 34L82 26L91 31M155 32L166 24L163 36" fill="#fc9fb4" stroke="none"/>
            <path d="M154 65C163 43 156 25 187 44L188 57L177 72L197 84L178 95L159 78Z" :fill="paint('rose')"/>
            <path d="M169 63L176 55M172 73L182 81" stroke="#c54d78"/>
            <path d="M177 44Q183 53 176 60M181 78L190 84" stroke="#fff7d3"/>
            <path d="M161 55C149 43 135 62 145 75C156 90 176 71 170 66Q167 80 154 72Q144 62 161 55Z" fill="#ffe490"/>
            <use :href="'#'+key('star')" transform="translate(166 61) rotate(12) scale(.78)" fill="#fff2c4"/>
          </g>
          <path d="M184 91L186 108" stroke="#ffde95" stroke-width="2.6"/>
          <use :href="'#'+key('star')" transform="translate(186 109) rotate(20) scale(.65)" fill="#ffe18b" stroke="#655073" stroke-width="2"/>
        </g>
        <path :id="key('die-cut')" :d="acrylic"/>
        <clipPath :id="key('acrylic-clip')"><use :href="'#'+key('die-cut')"/></clipPath>
        <clipPath :id="key('cover-clip')"><rect x="30" y="26" width="183" height="239" rx="1.5"/></clipPath>
      </template>
    </defs>

    <g v-if="itemId === 'goods-acrylic-stand'">
      <!-- A pearlescent plate, its bottom edge and a translucent, shaped insert. -->
      <path d="M42 276Q47 261 120 260Q192 262 198 276V283C194 299 46 299 42 283Z" :fill="paint('foil')" stroke="#9c84b8" stroke-width="1.5"/>
      <ellipse cx="120" cy="276" rx="78" ry="13.6" fill="#edffff" stroke="#fff" stroke-width="2"/>
      <ellipse cx="120" cy="276" rx="74" ry="10.6" :fill="paint('foil')" opacity=".83"/>
      <path d="M53 279Q70 286 150 285M165 284L181 281" stroke="#fff" stroke-width="2.7"/>
      <rect x="74" y="270" width="92" height="8" rx="4" fill="#9475b0"/>
      <use :href="'#'+key('die-cut')" transform="translate(2 3)" fill="#e6f5ff" fill-opacity=".51" stroke="#9a7fb4" stroke-width="4"/>
      <use :href="'#'+key('die-cut')" :stroke="paint('foil')" stroke-width="5"/>
      <use :href="'#'+key('die-cut')" fill="#fff" fill-opacity=".53" stroke="white" stroke-width="2"/>
      <g stroke="#473556" stroke-width="2.5">
        <path d="M89 218L91 255L109 257L118 220M125 221L135 258L154 256L151 218" fill="#ffedda"/>
        <path d="M89 240L111 242L109 257L90 255ZM131 242L153 239L154 255L135 258Z" fill="#514e7d"/>
        <path d="M88 245L110 248M133 247L154 244" stroke="#ffe6eb" stroke-width="3"/>
        <path d="M87 254Q100 254 107 259L107 271C103 275 77 274 81 266ZM136 258Q150 252 154 254L164 266Q168 274 138 272Z" fill="#483857"/>
        <path d="M86 266L95 258M151 258L158 265" stroke="#ffabb4" stroke-width="4"/>
        <path d="M85 266L88 262M157 265L155 262" stroke="#fff4dd" stroke-width="2"/>
        <path d="M94 174Q74 151 71 184L47 169L39 202L66 216L75 208L81 216L98 207Z" fill="#493a64"/>
        <path d="M68 183Q62 177 51 185L45 166L56 164L44 155L39 162Q26 150 23 161C20 172 28 186 39 190L56 200L72 194Z" fill="#ffebdb"/>
        <path d="M91 164Q75 159 70 180L49 174L38 194Q52 212 78 208L93 196Z" fill="#fff9f1"/>
        <path d="M48 174L38 194L45 200L55 177ZM78 188L66 191L75 200" fill="#ee85a6"/>
        <path d="M76 178Q78 195 88 192" stroke="#9984b1"/>
        <path d="M147 161Q175 156 179 176L194 181L185 209L153 200Z" fill="#f8f4fd"/>
        <path d="M83 206Q82 198 88 175L97 154L143 150L158 169L156 206Z" fill="#554877"/>
        <path d="M93 172C101 166 106 178 120 183C131 178 140 162 149 171L125 195H109Z" fill="#fff8eb"/>
        <path d="M102 187L105 199L123 207L141 197L145 186M106 185L135 198M132 185L112 199" stroke="#ffdc8d" stroke-width="1.7"/>
        <path d="M85 195Q121 205 157 195L182 218Q180 228 167 226Q165 237 151 231Q143 242 126 236Q117 242 105 236Q94 241 85 231Q77 234 70 226Q56 226 58 217Z" fill="#faf4ff"/>
        <path d="M87 195Q120 203 153 195L177 216Q162 224 151 218Q137 230 122 224Q108 230 94 220Q78 226 64 215Z" :fill="paint('rose')"/>
        <path d="M80 210L75 215L84 218L96 205L92 218L106 221L113 207L110 222Q119 219 127 222L123 206L135 223L146 217L141 205L153 215L166 214L152 199Q112 209 88 199Z" fill="#f7a4bc" stroke="none"/>
        <path d="M82 202L97 204L94 219M148 217L143 202L156 200M120 204L121 221" stroke="#a4557b" stroke-width="1.8"/>
        <path d="M74 212Q87 219 94 214Q111 221 121 218Q139 222 149 214Q162 218 168 213" stroke="#ffecc3" stroke-width="2.2"/>
        <path d="M114 180Q96 158 95 180Q94 192 116 186Q111 196 104 197L117 201L121 186L131 200L143 194L126 184Q151 195 147 176Q147 160 125 179Z" :fill="paint('rose')"/>
        <use :href="'#'+key('star')" transform="translate(120 181) rotate(-7) scale(.88)" fill="#ffde86"/>
      </g>
      <use :href="'#'+key('head')" transform="rotate(-4 120 129)"/>
      <g transform="translate(43 170) rotate(-25)" stroke="#493558" stroke-width="2.3">
        <path d="M-7 11Q-12-1-6-6Q-1-11 1-4Q3-9 7-8Q13-7 12 2L8 11Z" fill="#ffefdd"/>
        <path d="M-11 7Q1 12 10 6L13 13Q1 21-10 13Z" fill="#ffadc4"/>
        <use :href="'#'+key('star')" transform="translate(4 -9) rotate(13) scale(1.38)" fill="#ffdf82" stroke-width="1.6"/>
        <path d="M2-14L3-16L5-13" stroke="#fffad5"/>
      </g>
      <!-- A little plush held under one arm. -->
      <g transform="translate(173 190) rotate(12)" stroke="#40324f" stroke-width="2.2">
        <path d="M-20 4Q-29-8-20-18Q-26-42-18-41Q-11-44-8-23L2-24Q6-42 12-40Q21-38 14-20C32-8 18 8 14 9C28 28 4 29 1 23Q-10 33-18 26Q-25 20-16 11Z" fill="#585582"/>
        <path d="M-19-34L-16-26M11-34L8-26" stroke="#ffb0c3" stroke-width="3"/>
        <path d="M-10-10V-6M7-10V-6M-6-4L-3-2L0-5" stroke="#fff7dc"/>
        <path d="M-18 10L-5 16L6 8L10 19L-5 16L-18 19Z" fill="#ff91b3"/>
        <use :href="'#'+key('star')" transform="translate(14 -21) scale(.67)" fill="#ffdd91"/>
        <path d="M-16 6Q-24-5-28 3L-28 10Q-19 19-12 13Z" fill="#ffebdc"/>
      </g>
      <g :clip-path="paint('acrylic-clip')">
        <path d="M-35 121L88-29L108-31L-44 163ZM127 284L258 127L257 142L142 285Z" fill="#fff" opacity=".19"/>
        <g class="otome-reflection"><rect x="-5" y="-15" width="120" height="310" transform="skewX(-22)" :fill="paint('glint')"/></g>
      </g>
    </g>

    <g v-else-if="itemId === 'goods-doujinshi'" transform="rotate(6 120 154)">
      <path d="M22 26L212 30L217 269L27 276L20 267Z" fill="#4c4362" stroke="#57456b" stroke-width="1.5"/>
      <path d="M25 35L211 29L214 268L29 273L24 268Z" fill="#fff6e3"/>
      <path d="M31 270L205 266" stroke="#cebccc"/>
      <rect x="20" y="23" width="193" height="244" rx="3" fill="#372e5b"/>
      <g :clip-path="paint('cover-clip')">
        <rect x="30" y="26" width="183" height="240" :fill="paint('midnight')"/>
        <circle cx="129" cy="131" r="80" stroke="#fff3c1" stroke-width=".9"/>
        <circle cx="130" cy="131" r="75" fill="#ffebbf"/>
        <circle cx="154" cy="122" r="71" fill="#5b5491"/>
        <path d="M21 114Q45 106 68 112Q79 95 107 109Q119 101 145 117L53 122ZM149 87Q165 71 182 80Q194 62 230 73L228 85ZM29 196L43 172Q75 151 91 173L95 188Q120 167 147 180Q181 162 212 176L223 260L16 265Z" fill="#e6c6f3"/>
        <use v-for="(point, n) in ['47 53','68 80','199 61','89 102','191 103','49 139','144 76','174 47']" :key="n"
          :href="'#'+key('spark')" :transform="'translate(' + point + ') scale(' + (.37 + .21*(n%3)) + ')'" fill="#fff5d5"/>
        <use :href="'#'+key('head')" transform="translate(-12 44) scale(1.10) rotate(-14 126 110)"/>
        <path d="M18 183Q32 179 53 199Q72 191 88 207Q120 211 137 198Q161 199 164 206Q198 189 225 193V285H10Z" fill="#ffb7d0"/>
        <path d="M12 208Q42 191 71 211Q92 196 118 218Q145 192 174 213Q201 187 236 217V277H12Z" fill="#fff0e7"/>
        <path d="M24 208Q42 198 68 213Q89 204 110 220M155 206L171 212Q196 192 217 214" stroke="#d5719b" stroke-width="1.6"/>
        <text x="122" y="240" font-family="Georgia,serif" font-size="33" font-style="italic" font-weight="bold" text-anchor="middle" fill="#584784">Nocturne</text>
        <path d="M62 250H91M154 250H184" stroke="#af809c"/>
        <text x="122" y="253" font-family="sans-serif" font-size="7.6" font-weight="bold" letter-spacing="2" text-anchor="middle" fill="#a45e84">Z I N E</text>
        <rect x="35" y="31" width="172" height="229" rx="2" stroke="#ffefd6" stroke-width=".8"/>
        <rect x="94" y="35" width="54" height="10" fill="#45406b"/>
        <text x="121" y="43" text-anchor="middle" font-family="serif" font-size="8" letter-spacing="2.2" fill="#fff8cf">LUNA</text>
        <g class="otome-reflection"><rect x="44" y="0" width="130" height="280" transform="skewX(-23)" :fill="paint('glint')"/></g>
      </g>
      <path d="M27 26V264M32 26V264" stroke="#f3dbf4" stroke-opacity=".42"/>
      <path d="M24 53V74M24 206V227" stroke="#f0dbcc" stroke-width="2"/>
    </g>

    <g v-else-if="itemId === 'goods-badge-blind'" transform="rotate(-5 120 159)">
      <path d="M16 75L179 60L225 81L223 242L58 260L15 235Z" fill="#71619c" stroke="#54467f" stroke-width="2"/>
      <path d="M16 75L179 60L225 81L58 98Z" :fill="paint('foil')"/>
      <path d="M23 75L178 62L216 81L60 95ZM45 76L148 67" stroke="white" stroke-width="1.8"/>
      <path d="M16 75L58 98V260L15 235Z" fill="#9884c1"/>
      <path d="M20 84L52 102V248L20 231Z" fill="#685899"/>
      <path d="M22 91L51 107M22 101L51 117M22 212L51 228M22 222L51 238" stroke="#c5a3cf" stroke-width="2"/>
      <use v-for="i in 4" :key="i" :href="'#'+key('star')" :transform="'translate(37 ' + (116 + 21*i) + ') skewY(28) scale(.55)'" fill="#ffd99c"/>
      <g transform="matrix(1 -.104 0 1 58 98)">
        <rect width="166" height="162" fill="#fff0e4"/>
        <rect x="3" y="3" width="160" height="156" fill="#ff9fb9"/>
        <path d="M4 91L161 22V157H4Z" fill="#ff86aa"/>
        <path d="M4 52L121 4H148L4 64ZM33 157L162 102V125L88 157Z" fill="#ffc8cd"/>
        <rect x="7" y="7" width="152" height="148" rx="6" stroke="#fff7d9" stroke-width="1.8" stroke-dasharray="3 4"/>
        <circle cx="84" cy="78" r="55" fill="#a65176"/>
        <circle cx="83" cy="75" r="55" :fill="paint('foil')"/>
        <circle cx="83" cy="75" r="50" :fill="paint('midnight')"/>
        <path d="M45 95Q37 72 60 49L56 34L76 47Q86 45 89 47L109 35L105 50Q129 66 119 100C138 114 45 140 45 95Z" fill="#3b3864"/>
        <text x="84" y="102" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="72" fill="#fff7d6">?</text>
        <use :href="'#'+key('spark')" transform="translate(44 75) scale(.75)" fill="#fff3c7"/>
        <use :href="'#'+key('spark')" transform="translate(116 89) scale(.55)" fill="#fff3c7"/>
        <use v-for="p in ['23 27','144 117','22 133','146 28']" :key="p" :href="'#'+key('star')" :transform="'translate('+p+') rotate(16) scale(.77)'" fill="#fff9d2" stroke="#f285a0" stroke-width="1"/>
        <path d="M28 126Q81 111 139 126L136 149Q92 134 29 149Z" fill="#fff4d5" stroke="#57416c" stroke-width="2"/>
        <text x="84" y="136" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="900" letter-spacing="2" fill="#513a71">PIN BADGE</text>
        <path d="M154 8V46L139 52L124 46V8" :fill="paint('foil')" stroke="#fff1cc" stroke-width="1.2"/>
        <use :href="'#'+key('heart')" transform="translate(139 30)" fill="#fff" stroke="#9e6aa4" stroke-width="1.5"/>
        <g class="otome-reflection"><path d="M28 5H128L71 157H5V70Z" :fill="paint('glint')"/></g>
      </g>
    </g>
    <g v-else>
      <rect x="35" y="68" width="170" height="183" rx="13" :fill="paint('foil')" stroke="#fff" stroke-width="3"/>
      <use :href="'#'+key('star')" transform="translate(120 157) scale(4)" fill="#fff8d3" stroke="#e38aa4" stroke-width=".6"/>
    </g>
  </svg>
</template>
