<script setup lang="ts">
defineProps<{ prefix: string }>();
</script>
<template>
  <g>
    <defs>
      <linearGradient :id="prefix+'-china'" x2=".95" y2=".25">
        <stop stop-color="#c6a591"/><stop offset=".15" stop-color="#fff0cd"/><stop offset=".48" stop-color="#fffbe3"/><stop offset=".85" stop-color="#f7d2ac"/><stop offset="1" stop-color="#ffe8c3"/>
      </linearGradient>
      <linearGradient :id="prefix+'-drape'">
        <stop stop-color="#47363b"/><stop offset=".32" stop-color="#884653"/><stop offset=".69" stop-color="#eb9868"/><stop offset="1" stop-color="#ffeaad"/>
      </linearGradient>
      <linearGradient :id="prefix+'-desk'" x2=".25" y2="1">
        <stop stop-color="#ce7852"/><stop offset=".26" stop-color="#9f503d"/><stop offset="1" stop-color="#472637"/>
      </linearGradient>
      <g :id="prefix+'-side'">
        <path d="M-350-600H35V190H-350Z" fill="#482a37"/>
        <path d="M49-610V187" stroke="#522e37" stroke-width="6"/>
        <path d="M52-610V187" stroke="#ffca7f" stroke-width="1.8"/>
        <path d="M-12-370H61Q77-2 12 133Q39 163 32 215H-12Z" :fill="'url(#'+prefix+'-drape)'"/>
        <path d="M14-368Q12 67 1 118M39-368Q27 79 9 122M6 136Q19 169 16 206" fill="none" stroke="#663542" stroke-width="8"/>
        <path d="M-6 124L18 127 14 136-6 133ZM10 151L14 139 18 151 19 164 10 163" fill="#edb360"/>
      </g>
      <path :id="prefix+'-leaf'" d="M0 0Q-15-1-22-21Q-1-18 0 0" fill="currentColor"/>
    </defs>
    <!-- A Ferris wheel beyond the glass. Its lights turn with the rim. -->
    <g stroke="#714653" transform="translate(134 124)">
      <path d="M-14 32L0-3 14 32M-7 17H8" fill="none" stroke-width="2.6"/>
      <g class="hw-wheel" fill="none">
        <circle r="27" stroke-width="1.6"/><circle r="24" stroke-width=".7"/>
        <g v-for="i in 16" :key="i" :transform="'rotate('+i*22.5+')'">
          <path d="M0 0V-27" stroke-width=".55"/>
          <circle cy="-27" r="2.25" fill="#95505a" stroke-width=".9"/>
          <circle cy="-27" r="1" fill="#ffdb8c" stroke="none"/>
        </g>
      </g>
      <circle r="3" fill="#ffce80"/>
    </g>
    <g stroke="#6f4250" fill="none">
      <path d="M155 147Q195 146 211 111Q254 173 335 115" stroke-width="1.5"/>
      <path d="M113 148H350M211 110V162M335 111V159" stroke-width="3"/>
      <path d="M199 135V148M222 125V148M230 131V148M238 137V148M246 141V148M291 139V148M306 133V148M321 125V148"/>
    </g>
    <path d="M0 185H400" stroke="#5c3540" stroke-width="10"/>
    <path d="M0 178H400" stroke="#ffe099" stroke-width="2"/>
    <use :href="'#'+prefix+'-side'"/>
    <use :href="'#'+prefix+'-side'" transform="translate(400) scale(-1 1)"/>
    <path d="M-50 186H450V247H-50Z" :fill="'url(#'+prefix+'-desk)'"/>
    <path d="M134 187H290L427 214H231Z" fill="#ffc673" opacity=".34"/>
    <path d="M0 199H400M-10 226H420M37 240H360" stroke="#5f3440" opacity=".52"/>
    <path d="M115 199L180 186 235 211 126 236 51 211Z" fill="#512934" opacity=".52"/>
    <path d="M137 224L186 194 213 202 225 214Z" fill="#be7e53"/>
    <g transform="translate(67 203) skewX(34) rotate(-12)">
      <rect width="109" height="35" rx="2" fill="#ebbd86"/><path d="M0 0L55 23 109 0" fill="#ffe3ac" stroke="#c78b5b"/>
      <circle cx="55" cy="20" r="6.8" fill="#942e36"/><circle cx="55" cy="20" r="4.8" stroke="#e88a5a" fill="none"/>
      <path d="M52 22L57 18M52 18L57 22" stroke="#edac73"/>
    </g>
    <g transform="translate(274 206)">
      <ellipse rx="83" ry="15" cy="8" fill="#361d2e" opacity=".58"/>
      <ellipse rx="70" ry="13" cy="2" fill="#ae7156"/>
      <ellipse rx="70" ry="13" :fill="'url(#'+prefix+'-china)'" stroke="#ac6841" stroke-width="2"/>
      <ellipse rx="61" ry="10" stroke="#c48945" fill="none"/>
      <ellipse rx="38" ry="6.5" fill="#af704b"/>
      <path d="M34-35C72-57 76-13 37-13L28-8 32-16C66-22 64-46 35-29Z" fill="#ffe6b2" stroke="#a75834" stroke-width="2"/>
      <ellipse rx="22" ry="4.6" fill="#ffdeb3" stroke="#d3964e" stroke-width="2.5"/>
      <path d="M-43-42C-41-18-33-10-19-5L-18-1Q0 3 18-1L19-5Q40-12 43-42Z" :fill="'url(#'+prefix+'-china)'" stroke="#ac673d" stroke-width="1.5"/>
      <path d="M-41-33Q0-16 41-33M-40-30Q0-13 40-30M-27-10Q0-2 27-10" stroke="#cd883f" fill="none"/>
      <g v-for="x in [-25,0,25]" :key="x" :transform="'translate('+x+' '+(x?-19:-15)+')'">
        <path d="M-6-1Q-2-5 0 1Q4-5 6-1L0 3Z" fill="#56877a"/><circle cy="-1" r="2.8" fill="#ca6459"/>
      </g>
      <ellipse cy="-42" rx="43" ry="9" fill="#fff4d4" stroke="#d89745" stroke-width="2.3"/>
      <ellipse cy="-40" rx="37" ry="6" fill="#9c3d1d"/>
      <path d="M-34-39Q-11-44 6-39T32-40Q5-29-34-39" fill="#e7892b"/>
      <path d="M-26-41Q-11-44 2-42M9-37l12-1" stroke="#ffd477" stroke-width="1.7" stroke-linecap="round" fill="none"/>
      <g class="hw-steam" stroke="#fffae3" fill="none" stroke-linecap="round">
        <path d="M-12-47C-31-67 7-66-8-87" stroke-width="2.4"/>
        <path d="M4-49C-12-73 32-74 7-105" stroke-width="3.6"/>
        <path d="M17-49Q13-58 25-66" stroke-width="1.6"/>
      </g>
    </g>
    <g transform="translate(36 195)">
      <path d="M-23-52Q-35-2-16 5Q3 11 18 4Q35-8 23-52Z" fill="#467671" stroke="#f7cc8a" stroke-width="2"/>
      <path d="M-17-48Q-22-15-14 0M16-47Q20-18 16-8" stroke="#a1b9a0" stroke-width="3" fill="none"/>
      <g class="hw-bloom">
        <g color="#224644">
          <use v-for="(p,i) in [[0,-44,-61],[14,-73,16],[21,-50,134],[36,-38,159],[53,-46,116],[-1,-92,35],[40,-83,39],[60,-74,80]]" :key="i" :href="'#'+prefix+'-leaf'" :transform="'translate('+p[0]+' '+p[1]+') rotate('+p[2]+') scale(1.5)'"/>
        </g>
        <g color="#527663"><use :href="'#'+prefix+'-leaf'" transform="translate(14 -69) rotate(50) scale(2)"/><use :href="'#'+prefix+'-leaf'" transform="translate(40 -62) rotate(96) scale(2)"/></g>
        <use :href="'#'+prefix+'-rose'" color="#f99478" transform="translate(-22 -84) scale(1.37)"/>
        <use :href="'#'+prefix+'-rose'" color="#ffddb1" transform="translate(9 -88) scale(1.52)"/>
        <use :href="'#'+prefix+'-rose'" color="#ff9068" transform="translate(39 -73) rotate(40) scale(1.25)"/>
        <use :href="'#'+prefix+'-rose'" color="#ffd694" transform="translate(60 -56) scale(.88)"/>
        <use :href="'#'+prefix+'-rose'" color="#e67461" transform="translate(1 -54) scale(1.33)"/>
        <use :href="'#'+prefix+'-rose'" color="#ffe6c8" transform="translate(28 -47) scale(.85)"/>
      </g>
    </g>
    <path d="M79 233Q94 219 105 229Q99 239 79 233M176 224Q183 214 192 218Q191 228 176 224M341 216Q357 201 363 210Q353 219 341 216" fill="#f68874"/>
    <use :href="'#'+prefix+'-star'" class="hw-flash" transform="translate(312 160) scale(1.2)"/>
    <use :href="'#'+prefix+'-star'" class="hw-flash" transform="translate(124 206)"/>
  </g>
</template>
