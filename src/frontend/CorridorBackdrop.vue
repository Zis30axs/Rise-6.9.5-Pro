<script setup lang="ts">
import { computed } from 'vue';
import type { Corridor } from './travel-art/campus';
import type { corridorLayout } from './travel-art/corridor';

const props = defineProps<{ corridor: Corridor; layout: ReturnType<typeof corridorLayout>; uid: string }>();
const paint = (name: string) => 'url(#' + props.uid + '-' + name + ')';
const symbol = (name: string) => '#' + props.uid + '-' + name;
const night = computed(() => props.corridor.phase === 'night');
const gold = computed(() => props.corridor.phase === 'dusk');
const wood = computed(() => props.corridor.school === 'tsukinomori');
const blue = computed(() => props.corridor.school === 'haneoka');
const mint = computed(() => props.corridor.school === 'hanasakigawa');
const accent = computed(() => wood.value ? '#713e47' : blue.value ? '#355983' : mint.value ? '#337e71' : '#225966');
const light = computed(() => wood.value ? '#ba795b' : blue.value ? '#92b7d4' : mint.value ? '#89bdb0' : '#78a29c');
const colors = computed(() => night.value ? ['#1d3059','#6789bc','#738aa2','#31435e','#6f6370','#232e43','#f3d794']
  : props.corridor.wet ? ['#789eb5','#e1eef2','#d7e3e2','#78929e','#acc3c2','#465e78','#f7f0da']
  : gold.value ? ['#858ac0','#ffde9d','#fff0dc','#b69888','#f5cc95','#85677a','#ffeaa8']
  : ['#61b9e0','#fffee7','#fffcef','#9eb5b6','#e9d1ac','#688692','#fff9d5']);
const doors = computed(() => [
  { x: 0, y: 0, level: props.layout.leftLevel, title: props.layout.leftward ? props.corridor.to : props.corridor.from },
  { x: props.layout.length, y: -props.layout.rise, level: props.layout.rightLevel, title: props.layout.leftward ? props.corridor.from : props.corridor.to },
]);
const windows = computed(() => {
  const { length, stairs, rise } = props.layout;
  return [[-774,0],[-371,0],[length+371,-rise],[length+774,-rise], ...(stairs || length < 600 ? [] : [[length/2,0]])];
});
const lightBars = computed(() => {
  const { length, rise } = props.layout;
  return [[-514,0],[0,0],[length,-rise],[length+520,-rise]];
});
const clock = computed(() => props.corridor.minutes);
</script>

<template>
  <g data-campus-architecture>
    <defs>
      <linearGradient :id="uid+'-sky'" x2="0" y2="1">
        <stop :stop-color="colors[0]"/><stop offset=".88" :stop-color="colors[1]"/>
      </linearGradient>
      <linearGradient :id="uid+'-wall'" x2="0" y2="1">
        <stop :stop-color="colors[3]"/><stop offset=".25" :stop-color="colors[2]"/>
        <stop offset=".83" :stop-color="colors[2]"/><stop offset="1" :stop-color="colors[3]"/>
      </linearGradient>
      <linearGradient :id="uid+'-parquet'" x2="0" y2="1">
        <stop :stop-color="colors[5]"/><stop offset=".16" :stop-color="colors[4]"/>
        <stop offset=".54" :stop-color="colors[4]"/><stop offset="1" :stop-color="colors[5]"/>
      </linearGradient>
      <linearGradient :id="uid+'-glazing'" x2=".3" y2="1">
        <stop stop-color="#d3edeb" stop-opacity=".8"/><stop offset=".4" stop-color="#73a0ab" stop-opacity=".5"/>
        <stop offset="1" stop-color="#345569" stop-opacity=".83"/>
      </linearGradient>
      <linearGradient :id="uid+'-sun'" x2=".3" y2="1">
        <stop :stop-color="colors[6]" stop-opacity=".62"/><stop offset="1" :stop-color="colors[6]" stop-opacity=".02"/>
      </linearGradient>
      <radialGradient :id="uid+'-shade'"><stop stop-color="#1a203b" stop-opacity=".62"/><stop offset="1" stop-color="#34293a" stop-opacity="0"/></radialGradient>
      <radialGradient :id="uid+'-halo'"><stop :stop-color="colors[6]" stop-opacity=".83"/><stop offset="1" :stop-color="colors[6]" stop-opacity="0"/></radialGradient>
      <pattern :id="uid+'-tiles'" width="165" height="69" patternUnits="userSpaceOnUse">
        <path d="M0 1H165M0 35H165M6 0V35M88 35V69" fill="none" stroke="#344455" stroke-opacity=".23" stroke-width="1.7"/>
        <path d="M0 3H165M0 37H165" fill="none" stroke="#fff3d3" stroke-opacity=".45"/>
        <path d="M12 21Q77 17 160 21M14 27H93M10 54L70 56M118 46H145" fill="none" stroke="#a67157" opacity=".18"/>
      </pattern>
      <pattern :id="uid+'-slats'" width="40" height="116" patternUnits="userSpaceOnUse">
        <path d="M2 0V116M36 0V116" stroke="#222f3e" stroke-opacity=".18" stroke-width="2"/>
        <path d="M37 0V116" stroke="#fff3d6" stroke-opacity=".21"/>
      </pattern>
      <pattern :id="uid+'-rain'" width="67" height="86" patternUnits="userSpaceOnUse">
        <g v-if="corridor.snow" fill="#fff"><circle cx="13" cy="24" r="2.8"/><circle cx="48" cy="70" r="4.1"/></g>
        <path v-else d="M23 3l-5 20M62 30l-5 19M11 65l-4 16M38 53l-3 12" fill="none" stroke="white" stroke-width="1.8"/>
        <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="0 86" :dur="corridor.snow ? '2.4s' : '.36s'" repeatCount="indefinite"/>
      </pattern>
      <g :id="uid+'-sprig'">
        <path d="M0 0Q-9-49 2-93M-3-39Q-20-51-31-53M-1-68Q12-85 33-82" stroke="#305a51" stroke-width="4" fill="none"/>
        <path d="M0-65Q-24-101 16-118Q29-84 0-65M-2-37Q-33-31-52-71Q-10-73-2-37M3-56Q18-104 58-86Q47-52 3-56" :fill="night?'#367475':'#628e69'"/>
        <path d="M-5-28Q-29-48-55-35Q-33-13-5-28M-2-18Q10-53 51-40Q44-13-2-18" :fill="night?'#549194':'#9eb464'"/>
        <path d="M-2-43L-38-63M3-64L45-84M2-78L11-100M3-25L35-39" stroke="#dbe29e" opacity=".7" stroke-width="2"/>
      </g>
      <g :id="uid+'-tree'">
        <path d="M2 3L-1-67M1-42L-26-81M0-30L32-73" stroke="#49565a" stroke-width="4" fill="none"/>
        <g v-for="n in 18" :key="n" :transform="'translate('+((n*37)%77-38)+' '+(-(n*11)%46-54)+')'">
          <circle :r="16+n%5" :fill="night?'#38566e':gold?'#a97b57':'#54826f'"/>
          <ellipse cy="-8" rx="14" ry="12" :fill="night?'#577494':gold?'#f0b561':mint?'#f9c9ce':'#aac768'"/>
        </g>
      </g>
      <clipPath :id="uid+'-aperture'">
        <path :d="wood ? 'M-155 0V-185Q-155-295 0-295Q155-295 155-185V0Z' : 'M-155 0V-281H155V0Z'"/>
      </clipPath>
      <g :id="uid+'-window'">
        <rect x="-168" y="-300" width="336" height="309" rx="3" :fill="colors[3]"/>
        <g :clip-path="paint('aperture')">
          <rect x="-160" y="-300" width="320" height="300" :fill="paint('sky')"/>
          <path d="M-172-199Q-143-226-113-215Q-97-241-67-224Q-46-210-19-216L29-199ZM-38-176Q11-200 42-186Q97-219 139-177H166Z" fill="#fffaef" opacity=".48"/>
          <path d="M-160-76H-123V-144H82V-120H153V-35H-160Z" :fill="night?'#496487':wood?'#c28b77':'#dde2db'"/>
          <path d="M-125-143H82M-120-102H154" :stroke="accent" stroke-width="6"/>
          <g v-for="n in 6" :key="n" :transform="'translate('+(n*33-150)+' -133)'">
            <rect v-for="j in 2" :key="j" :y="(j-1)*39" width="24" height="21" :fill="night && n%2?'#f6da94':'#7e9baf'"/>
            <path d="M11 0V21M11 39V60" stroke="#f1f4ec" stroke-width="2"/>
          </g>
          <use v-for="n in 5" :key="n" :href="symbol('tree')" :transform="'translate('+(n*73-231)+' 22) scale('+(n%2?1.17:.8)+')'"/>
          <rect x="-156" y="-300" width="312" height="305" :fill="colors[1]" opacity=".19"/>
          <rect v-if="corridor.wet||corridor.snow" x="-158" y="-300" width="316" height="300" :fill="paint('rain')" opacity=".7"/>
          <path d="M-202 0L-64-282H-7L-145 0ZM-126 0L12-282H26L-112 0ZM35 0L173-282H202L67 0Z" fill="#fff" opacity=".23"/>
          <path d="M-155-204H155M-155-86H155M-54-290V0M54-290V0" :stroke="accent" stroke-width="8" fill="none"/>
          <path d="M-155-201H155M-155-83H155M-51-290V0M57-290V0" stroke="#fff5dc" stroke-width="2" fill="none"/>
        </g>
        <rect x="-174" y="-3" width="348" height="12" rx="2" :fill="colors[2]"/>
        <rect x="-166" y="9" width="332" height="7" :fill="accent" opacity=".55"/>
      </g>
      <g :id="uid+'-light'">
        <path d="M-61-62V0M61-62V0" fill="none" stroke="#334957" stroke-width="4"/>
        <rect x="-112" y="-9" width="224" height="13" rx="3" :fill="accent"/>
        <rect x="-106" y="-1" width="212" height="10" rx="3" fill="#fff9de"/>
        <ellipse rx="165" ry="39" :fill="paint('halo')"/>
      </g>
      <g :id="uid+'-clock'">
        <circle cy="4" r="38" :fill="accent" opacity=".45"/>
        <circle r="36" fill="#fff5da" :stroke="accent" stroke-width="6"/>
        <path v-for="n in 12" :key="n" d="M0-29V-25" :transform="'rotate('+n*30+')'" stroke="#253946" stroke-width="2"/>
        <path d="M0 0V-15" :transform="'rotate('+clock/2+')'" stroke="#32405a" stroke-width="4" stroke-linecap="round"/>
        <path d="M0 0V-24" :transform="'rotate('+clock*6+')'" stroke="#32405a" stroke-width="3" stroke-linecap="round"/>
        <circle r="3.5" fill="#d68753"/>
      </g>
      <g :id="uid+'-notice'">
        <rect x="-87" y="-74" width="174" height="148" rx="6" :fill="accent" stroke="#fff2d8" stroke-width="4"/>
        <g v-for="n in 4" :key="n" :transform="'translate('+((n%2)*75-39)+' '+(n>2?32:-32)+') rotate('+(n*7%12-6)+')'">
          <rect x="-30" y="-26" width="60" height="54" :fill="n===3?'#ffdba5':'#fff9df'"/>
          <circle cy="-22" r="2.8" fill="#ad5349"/>
          <path d="M-21-8H20M-21-1H14M-21 6H20M-21 13H8" :stroke="light" stroke-width="2"/>
        </g>
        <g v-if="blue" transform="translate(25 -21)">
          <rect x="-40" y="-37" width="85" height="79" rx="2" fill="#253958"/>
          <path d="M-29 6L-10-16L4 0L17-8L31 14L21 24" fill="none" stroke="#b3d0ef" stroke-width="1.6"/>
          <path d="M-29 6h.1M-10-16h.1M4 0h.1M17-8h.1M31 14h.1M21 24h.1" stroke="#ffda86" stroke-width="6" stroke-linecap="round"/>
          <circle cx="-25" cy="-24" r="6" fill="#fbf2cd"/>
        </g>
        <g v-else-if="mint || /乐|排练|合奏/.test(corridor.building)" transform="translate(-29 4) rotate(-8)">
          <rect x="-39" y="-52" width="78" height="104" fill="#e89587" stroke="#fef7dc" stroke-width="3"/>
          <path d="M-14 12V-24L21-31V5M-14-17L21-24" stroke="#fff3da" stroke-width="5" fill="none"/>
          <ellipse cx="-21" cy="12" rx="10" ry="8" fill="#fff3da"/><ellipse cx="14" cy="6" rx="10" ry="8" fill="#fff3da"/>
          <path d="M-26 31H26M-18 37H18" stroke="#fff3da" stroke-width="2"/>
        </g>
      </g>
    </defs>
    <!-- The high ceiling and floor continue beyond the landscape crop on phones. -->
    <rect x="-1200" y="-1800" width="3500" height="3000" :fill="colors[3]"/>
    <rect x="-1200" y="-1800" width="3500" height="1370" :fill="paint('slats')"/>
    <g v-for="(bar,i) in lightBars" :key="'light'+i" :transform="'translate('+bar[0]+' '+bar[1]+')'">
      <path d="M-218-485L-322-1050M218-485L322-1050" fill="none" :stroke="accent" opacity=".36" stroke-width="10"/>
      <use :href="symbol('light')" y="-523"/>
    </g>
    <g v-for="(door,i) in doors" :key="'wall'+i" :transform="'translate('+door.x+' '+door.y+')'">
      <g :transform="i?'scale(-1 1)':'scale(1 1)'">
        <rect x="-1020" y="-474" :width="1020+layout.left+2" height="426" :fill="paint('wall')"/>
        <rect x="-1020" y="-487" :width="1020+layout.left+2" height="21" :fill="accent"/>
        <rect x="-1020" y="-486" :width="1020+layout.left+2" height="5" :fill="light"/>
        <rect x="-1020" y="-149" :width="1020+layout.left+2" height="101" :fill="light"/>
        <rect x="-1020" y="-149" :width="1020+layout.left+2" height="101" :fill="paint('slats')"/>
        <rect x="-1020" y="-151" :width="1020+layout.left+2" height="8" :fill="accent"/>
        <rect x="-1020" y="-60" :width="1020+layout.left+2" height="13" :fill="accent"/>
        <rect x="-1020" y="-49" :width="1020+layout.left+2" height="1160" :fill="colors[5]"/>
        <rect x="-1020" y="-49" :width="1020+layout.left+2" height="492" :fill="paint('parquet')"/>
        <rect x="-1020" y="-49" :width="1020+layout.left+2" height="750" :fill="paint('tiles')"/>
      </g>
    </g>
    <g v-for="(window,i) in windows" :key="'window'+i" :transform="'translate('+window[0]+' '+window[1]+')'">
      <use :href="symbol('window')" y="-153"/>
      <g v-if="!night && !corridor.wet" :opacity="gold ? .98 : .68">
        <path d="M-150-147H-62L-197 237H-346ZM-48-147H48L-15 237H-174ZM64-147H147L185 237H12Z" :fill="paint('sun')"/>
        <path d="M-155-45H-66L-133 74H-263ZM-49-45H47L20 74H-111ZM63-45H149L162 74H40Z" fill="#fff2b1" opacity=".34"/>
      </g>
      <use v-if="i%3===1" :href="symbol('sprig')" x="-106" y="-177" transform="scale(.7) translate(-55 -70)"/>
      <path v-if="i%3===1" d="M-132-180H-92L-97-153H-127Z" fill="#f5e6ca"/>
    </g>
    <g v-for="(door,i) in doors" :key="'door'+i" :transform="'translate('+door.x+' '+door.y+')'" :data-door="door.title">
      <rect x="-123" y="-362" width="246" height="321" rx="3" fill="#293445" opacity=".22"/>
      <rect x="-118" y="-367" width="236" height="317" rx="3" :fill="accent"/>
      <rect x="-110" y="-359" width="220" height="62" :fill="paint('glazing')"/>
      <rect x="-4" y="-363" width="8" height="67" :fill="accent"/>
      <g v-for="k in [-1,1]" :key="k" :transform="'translate('+k*55+' 0)'">
        <rect x="-52" y="-291" width="104" height="234" :fill="light"/>
        <rect x="-44" y="-280" width="88" height="131" rx="2" :fill="paint('glazing')" :stroke="accent" stroke-width="4"/>
        <path d="M-42-242L-11-278H19L-42-193ZM-42-185L27-278H39L-42-167Z" fill="#e2fbfe" opacity=".33"/>
        <rect x="-42" y="-134" width="84" height="65" rx="2" fill="none" :stroke="accent" opacity=".5" stroke-width="3"/>
        <g :transform="'translate('+(-k*42)+' 0)'">
          <rect x="-5" y="-176" width="10" height="42" rx="5" :fill="accent"/>
          <path d="M-1-172V-139" fill="none" stroke="#ecdfb8" stroke-width="4" stroke-linecap="round"/>
        </g>
      </g>
      <path d="M-121-51H121" :stroke="colors[2]" stroke-width="5"/>
      <rect x="-134" y="-439" width="268" height="51" rx="5" :fill="accent" stroke="#faeed2" stroke-width="2"/>
      <path d="M-77-429V-398" stroke="#dce1c8" stroke-width="1.5"/>
      <text x="-105" y="-405" text-anchor="middle" font-size="24" font-weight="600" fill="#ffda8e">{{ door.level }}</text>
      <text x="27" y="-405" text-anchor="middle" :font-size="Math.min(25,189/door.title.length)" font-weight="650" fill="#fff9e8">{{ door.title }}</text>
      <use :href="symbol('clock')" :x="i?158:-158" y="-318"/>
      <g :transform="'translate('+(i?157:-157)+' -47)'">
        <ellipse cy="1" rx="44" ry="7" :fill="paint('shade')"/>
        <use :href="symbol('sprig')" y="-48"/>
        <path d="M-29-53H29L23-4Q0 3-23-4Z" fill="#e9dbbb"/><path d="M3-53H29L23-4L3-2Z" fill="#b9a588"/>
        <rect x="-33" y="-57" width="66" height="10" rx="3" fill="#faf0dc"/>
      </g>
      <use v-if="layout.stairs" :href="symbol('notice')" :x="i?-246:246" y="-264"/>
      <use v-else-if="layout.length<600 && !i" :href="symbol('notice')" x="215" y="-243"/>
      <use v-else-if="layout.length>=600" :href="symbol('notice')" :x="i?595:-595" y="-268"/>
    </g>
    <g v-if="layout.stairs" :transform="'translate('+layout.left+' 0)'" data-campus-stairs>
      <rect x="-7" y="-662" width="322" height="1540" :fill="colors[2]"/>
      <rect x="1" y="-620" width="306" height="510" :fill="colors[3]"/>
      <use :href="symbol('window')" transform="translate(154 -215) scale(.87 1.33)"/>
      <path d="M-7-486V-665H315V-648H9V-486Z" :fill="accent"/>
      <path d="M-8-44L316-229V-175L-8 10Z" :fill="light"/>
      <path d="M-19-168L326-365M-1-157V-51M76-216V-92M153-260V-136M230-305V-182M307-349V-225" :stroke="accent" stroke-width="5" fill="none"/>
      <path d="M-19-172L326-369" stroke="#d1a56f" stroke-width="4"/>
      <path d="M-7-43L315-226V700H-7Z" :fill="colors[5]"/>
      <g v-for="k in 11" :key="k" :transform="'translate('+((k-1)*28)+' '+(-(k-1)*16)+')'">
        <path d="M0-47H14V-63H28V0H14V16H0Z" :fill="colors[4]"/>
        <path d="M14-63V0H28V-63Z" :fill="colors[3]" opacity=".5"/>
        <path d="M0 9H14V-7H28" :stroke="accent" stroke-width="6" fill="none"/>
        <path d="M0 5H14M13-11H28" stroke="#fff2c9" stroke-width="2"/>
      </g>
      <path d="M-5 13L313-169V-143L-5 40Z" :fill="light"/>
      <path d="M-5 41L313-142V700H-5Z" :fill="accent" opacity=".45"/>
      <path d="M8 92L304-77M8 138L304-31M8 184L304 15M8 230L304 61M8 276L304 107" :stroke="light" opacity=".18" stroke-width="2"/>
    </g>
    <g v-if="!night" :opacity="corridor.wet ? .2 : .7">
      <circle v-for="i in 42" :key="i" :cx="(i*131)%1820-380" :cy="-(i*157)%480-15" :r="1+i%3*.45" fill="#fffae3">
        <animateTransform attributeName="transform" type="translate" values="0 0;18 -29;0 0" :dur="(5+i%5)+'s'" repeatCount="indefinite"/>
      </circle>
    </g>
  </g>
</template>
