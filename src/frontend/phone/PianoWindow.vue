<script setup lang="ts">
defineProps<{ prefix: string }>();
</script>
<template>
  <g>
    <defs>
      <linearGradient :id="prefix+'-lacquer'" x1=".12" y1=".3" x2=".86" y2=".94">
        <stop stop-color="#0c102a"/><stop offset=".32" stop-color="#242d53"/><stop offset=".34" stop-color="#2c3b69"/><stop offset=".58" stop-color="#11132d"/><stop offset="1" stop-color="#05071b"/>
      </linearGradient>
      <linearGradient :id="prefix+'-velvet'">
        <stop stop-color="#18142f"/><stop offset=".55" stop-color="#423766"/><stop offset=".88" stop-color="#695d98"/><stop offset="1" stop-color="#bbb8ff"/>
      </linearGradient>
      <linearGradient :id="prefix+'-pearl'" x2=".2" y2="1">
        <stop stop-color="#6576ab"/><stop offset=".45" stop-color="#d7dcff"/><stop offset="1" stop-color="#fff0de"/>
      </linearGradient>
      <g :id="prefix+'-gothic'">
        <path d="M-300-600H22V207H-300ZM48-400H54V201H48ZM153-400H158V189H153Z" fill="#111434"/>
        <path d="M50 147V88Q50 35 105 4Q155 32 155 88V147M50 93Q52 38 155 5Q186-5 200-36" fill="none" stroke="#0d143a" stroke-width="5"/>
        <path d="M55 147V88Q55 37 105 9Q151 34 151 88V147M51 93Q52 38 155 5Q186-5 200-36M158 85Q160 37 201 14" fill="none" stroke="#a2a0ca" stroke-width="1.3" opacity=".8"/>
        <path d="M50 75Q56 54 105 40Q147 50 155 77M104 40L104 3M89 15L104 31 120 15M80 23L91 31 90 45M130 23L118 31 119 45" fill="none" stroke="#15153a" stroke-width="2.6"/>
        <path d="M104 35L99 24 104 13 109 24Z" fill="#8e90d2" stroke="#fcdfa7"/>
        <path d="M20 127H156M20 131H156" stroke="#111535" stroke-width="2"/>
        <path d="M-36-570H75V-22Q68 37 15 117Q45 151 49 250H-40Z" :fill="'url(#'+prefix+'-velvet)'"/>
        <path d="M26-568Q18 49 4 107Q45 36 46-568M3 126Q22 148 23 203L7 191Z" fill="#211b42"/>
        <path d="M-4 105L25 109 19 120-4 119ZM18 121Q24 124 21 131L26 149 14 148 17 131Q12 125 18 121" fill="#ce9f69"/>
        <path d="M-6 110L21 114M13 141L25 142" stroke="#ffe6ac" stroke-width="2"/>
      </g>
    </defs>
    <path d="M46 154L52 144 68 141V130L73 118 76 133 84 138V126L95 107 105 126V137L114 131V114L119 106 121 114V134L144 149 164 154V158H46Z" fill="#2a3059"/>
    <path d="M94 126V130M91 127V129M100 144V148M120 143V146M75 140V143" stroke="#ffe0a1" stroke-width="2"/>
    <use :href="'#'+prefix+'-gothic'"/>
    <use :href="'#'+prefix+'-gothic'" transform="translate(400) scale(-1 1)"/>
    <path d="M-120 184H520V260H-120Z" fill="#171833"/>
    <path d="M0 181H400M0 186H400" stroke="#7776ad" stroke-width="2"/>
    <g fill="#a3bff8" opacity=".16"><path d="M48 188H94L181 246H107ZM103 188H138L271 246H203ZM144 188H158L315 246H286Z"/></g>
    <!-- Grand piano, raised lid and music desk. -->
    <path d="M159 149L320 58 325 59 319 148" stroke="#101429" stroke-width="5" fill="none"/>
    <path d="M173 150L316 71 309 148" stroke="#d9b47f" stroke-width="1.1" fill="none"/>
    <path d="M377 43Q388 57 370 69L350 75Q308 81 270 106L162 156 138 150 139 144 298 65Q319 55 354 50Z" :fill="'url(#'+prefix+'-lacquer)'" stroke="#9394c6" stroke-width="1.2"/>
    <path d="M139 145L299 66Q320 56 355 51L376 44M168 151L294 88" stroke="#f2d199" fill="none" stroke-width="1.3"/>
    <path d="M169 207L174 245 185 246 189 202M324 181L326 232 334 232 342 180" fill="#090b1c" stroke="#6876a0" stroke-width="1.2"/>
    <path d="M131 154L317 130Q366 123 378 136V172L315 199 159 206 125 173Z" :fill="'url(#'+prefix+'-lacquer)'" stroke="#8893c5" stroke-width="1.2"/>
    <path d="M143 159L335 137Q361 132 371 136L346 145 162 169Z" fill="#8c5d54"/>
    <path d="M166 163L339 139M218 157L337 144M279 140L303 145" stroke="#dbb786" fill="none"/>
    <path d="M119 168L274 152 289 162 285 178 130 197 115 181Z" fill="#0d1127" stroke="#868dba" stroke-width="1.2"/>
    <path d="M115 170L274 154M121 178L276 161M130 188L288 169" stroke="#d9ae72" stroke-width="1.3"/>
    <path d="M181 172L187 136 243 126 251 164Z" fill="#141733" stroke="#d9b883"/>
    <g transform="translate(180 134) rotate(-7)">
      <path d="M0-3Q19-6 32 1Q48-6 65-2L61 30Q44 26 30 32Q14 26-4 29Z" fill="#fff0d7" stroke="#cdab8c" stroke-width="1.1"/>
      <path d="M32 1L30 32 26 29Z" fill="#b4aed3"/>
      <g v-for="x in [3,35]" :key="x" :transform="'translate('+x+' 4) skewX(-6)'">
        <g v-for="y in [0,13]" :key="y" :transform="'translate(0 '+y+')'">
          <path d="M0 0H23M0 2H23M0 4H23M0 6H23M0 8H23" stroke="#908297" stroke-width=".54"/>
          <path d="M3 6V0M8 4V-2M14 7V1L19-1V5" stroke="#5a4963" fill="none" stroke-width="1"/>
          <path d="M1 6H3M6 4H8M12 7H14M17 5H19" stroke="#514761" stroke-width="1.9"/>
        </g>
      </g>
    </g>
    <path d="M96 192L278 172 315 188V201L131 228 93 209Z" :fill="'url(#'+prefix+'-lacquer)'" stroke="#8889bb" stroke-width="1.1"/>
    <path d="M96 192L131 213 314 189M131 213V228M135 218L307 195" fill="none" stroke="#deae75" stroke-width="1.3"/>
    <g transform="matrix(1 -.125 1.08 .67 107 192)">
      <rect width="174" height="22" :fill="'url(#'+prefix+'-pearl)'"/>
      <path v-for="n in 28" :key="n" :d="'M'+n*6+' 0v22'" stroke="#29223f" stroke-width=".78"/>
      <g v-for="n in 4" :key="n" :transform="'translate('+(n-1)*42+' 0)'">
        <path d="M6 0V13M12 0V13M24 0V13M30 0V13M36 0V13" stroke="#0c0e24" stroke-width="3.9"/>
      </g>
    </g>
    <path d="M119 216L114 245M287 205L290 245" stroke="#080a21" stroke-width="11"/>
    <path d="M112 230L126 236 122 249H91V239Z" fill="#28213d" stroke="#977395"/>
    <path d="M23 227V206L92 202 129 217V233L64 242Z" fill="#0e1229"/>
    <path d="M18 202Q19 197 29 196L82 190Q93 190 99 194L128 209Q135 218 126 222L64 229Q55 231 49 227L20 211Z" fill="#4b385d" stroke="#a7899f"/>
    <path d="M25 213L78 194M51 225L107 201M36 196L98 225M64 192L124 220" stroke="#956081" opacity=".58"/>
    <g class="hw-bloom">
      <path d="M304 250Q316 214 355 217Q332 208 334 192Q352 193 368 212Q348 183 377 164L381 188 409 154 419 250Z" fill="#132044"/>
      <use :href="'#'+prefix+'-rose'" color="#9085d0" transform="translate(378 193) rotate(-17) scale(1.22)"/>
      <use :href="'#'+prefix+'-rose'" color="#789cd6" transform="translate(348 222) rotate(12) scale(1.74)"/>
      <use :href="'#'+prefix+'-rose'" color="#bcb7ec" transform="translate(391 227) scale(1.64)"/>
      <use :href="'#'+prefix+'-rose'" color="#889acc" transform="translate(316 243) rotate(58)"/>
    </g>
    <g class="hw-petals" fill="#ded6ff">
      <path d="M61 91Q69 93 69 102Q60 104 61 91M323 142Q330 130 336 135Q333 142 323 142M87 161Q95 155 98 161Q95 165 87 161M177 74Q172 79 167 76Q169 71 177 74"/>
    </g>
    <use :href="'#'+prefix+'-star'" class="hw-flash" transform="translate(267 82) scale(1.24)"/>
    <use :href="'#'+prefix+'-star'" class="hw-flash" transform="translate(161 211)"/>
  </g>
</template>
