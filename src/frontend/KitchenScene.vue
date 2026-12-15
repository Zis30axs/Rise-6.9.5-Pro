<script setup lang="ts">
import { computed, useId } from 'vue';
import type { WeatherId } from '../runtime/weather';
import KitchenIngredient from './KitchenIngredient.vue';

const props = defineProps<{
  hour: number; weather: WeatherId; time: string; open: boolean; simmer: boolean;
  reading: boolean; stock: { id: string }[];
}>();
const id = useId();
const paint = (key: string) => 'url(#' + id + key + ')';
const night = computed(() => props.hour < 6 || props.hour >= 19);
const dusk = computed(() => props.hour >= 17 && props.hour < 19);
const wet = computed(() => props.weather === 'rain' || props.weather === 'storm');
const overcast = computed(() => wet.value || props.weather === 'snow' || props.weather === 'cloudy');
const sky = computed(() => night.value ? ['#142543', '#32446e', '#af7976']
  : overcast.value ? ['#4c768c', '#aac6d0', '#f9e1c4']
  : dusk.value ? ['#646fa6', '#ffa18e', '#ffe592'] : ['#389ed1', '#99dcf9', '#fff7d2']);
const skyline = [90, 96, 125, 70, 49, 99, 67, 58, 126, 71, 60, 46, 74, 124, 108, 90, 79];
const leaves = [[-65,-43,-51],[-42,-83,-28],[0,-75,3],[36,-95,21],[59,-58,41],[76,-32,67],[-38,-47,-15],[24,-37,20]];
</script>

<template>
  <svg viewBox="0 0 1000 600" class="cook-scene" aria-hidden="true" :data-fridge-open="open" :data-hot="simmer"
    :data-reading="reading" :data-light="night ? 'night' : dusk ? 'dusk' : 'day'" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient :id="id+'sky'" x2="0" y2="1">
        <stop :stop-color="sky[0]"/><stop offset=".63" :stop-color="sky[1]"/><stop offset="1" :stop-color="sky[2]"/>
      </linearGradient>
      <linearGradient :id="id+'teal'" x1=".3" x2=".6" y2="1">
        <stop stop-color="#183f47"/><stop offset=".18" stop-color="#39716d"/><stop offset=".7" stop-color="#255755"/><stop offset="1" stop-color="#183a3b"/>
      </linearGradient>
      <linearGradient :id="id+'wood'" x1=".2" x2=".3" y2="1">
        <stop stop-color="#75492c"/><stop offset=".15" stop-color="#c2814c"/><stop offset=".61" stop-color="#ebad6a"/><stop offset="1" stop-color="#c07b42"/>
      </linearGradient>
      <linearGradient :id="id+'counter'" x1="0" x2=".16" y2="1">
        <stop stop-color="#a26d42"/><stop offset=".21" stop-color="#e1a664"/><stop offset=".76" stop-color="#ffd78b"/><stop offset="1" stop-color="#ffdf9d"/>
      </linearGradient>
      <linearGradient :id="id+'cold'" x2=".15" y2="1">
        <stop stop-color="#e5fcf2"/><stop offset=".55" stop-color="#b1d9dc"/><stop offset="1" stop-color="#537e88"/>
      </linearGradient>
      <linearGradient :id="id+'fridge'" x1="0" x2=".95" y2=".36">
        <stop stop-color="#8e907b"/><stop offset=".07" stop-color="#d5c7a6"/><stop offset=".38" stop-color="#f0e4bf"/><stop offset=".94" stop-color="#fff4ca"/><stop offset="1" stop-color="#c3aa80"/>
      </linearGradient>
      <linearGradient :id="id+'metal'" x2=".96" y2=".1">
        <stop stop-color="#503a2c"/><stop offset=".16" stop-color="#ad7147"/><stop offset=".32" stop-color="#fff1a6"/><stop offset=".42" stop-color="#f4b96e"/><stop offset=".75" stop-color="#bc7345"/><stop offset=".96" stop-color="#ffe4a1"/>
      </linearGradient>
      <linearGradient :id="id+'enamel'" x1=".02" x2="1" y2=".18">
        <stop stop-color="#792d20"/><stop offset=".18" stop-color="#d44127"/><stop offset=".48" stop-color="#f7733b"/><stop offset=".73" stop-color="#dd4725"/><stop offset="1" stop-color="#762621"/>
      </linearGradient>
      <linearGradient :id="id+'tiles'" x2=".3" y2="1">
        <stop stop-color="#4c827b"/><stop offset=".44" stop-color="#8eb7a0"/><stop offset="1" stop-color="#b7c9a9"/>
      </linearGradient>
      <linearGradient :id="id+'light'" x1=".25" x2=".1" y2="1">
        <stop stop-color="#ffdf8f" stop-opacity=".72"/><stop offset="1" stop-color="#ffe7a4" stop-opacity="0"/>
      </linearGradient>
      <radialGradient :id="id+'shine'"><stop stop-color="#fff2ae" stop-opacity=".87"/><stop offset="1" stop-color="#ffce64" stop-opacity="0"/></radialGradient>
      <radialGradient :id="id+'burner'"><stop stop-color="#fffac6"/><stop offset=".72" stop-color="#ff772c"/><stop offset="1" stop-color="#fa5632" stop-opacity="0"/></radialGradient>
      <pattern :id="id+'grout'" patternUnits="userSpaceOnUse" width="124" height="86">
        <path d="M0 0H124M0 43H124M0 1V43M62 43V87" stroke="#deefd7" stroke-width="3" opacity=".63" fill="none"/>
        <path d="M5 5H119M-7 48H57M67 48H130" stroke="#f8f5d7" stroke-width="2" opacity=".37" fill="none"/>
      </pattern>
      <pattern :id="id+'cloth'" width="36" height="36" patternUnits="userSpaceOnUse">
        <rect width="36" height="36" fill="#ffefc9"/><path d="M18 0V36M0 18H36" stroke="#cf5743" stroke-width="12" opacity=".52"/>
        <path d="M4 0V36M0 4H36" stroke="#b64539" stroke-width="2.5" opacity=".5"/>
      </pattern>
      <pattern :id="id+'windows'" width="23" height="20" patternUnits="userSpaceOnUse">
        <path d="M3 3h6v5H3zM13 3h7v5h-7zM4 13h6v5H4z" :fill="night ? '#ffce82' : '#f7c691'" :opacity="night ? .8 : .43"/>
      </pattern>
      <clipPath :id="id+'view'"><path d="M366-35H761V292H366Z"/></clipPath>
      <g :id="id+'herb'">
        <g v-for="([x,y,a],i) in leaves" :key="i">
          <path :d="'M0 0 Q'+x*.65+' '+(y*.9)+' '+x+' '+y" fill="none" stroke="#425f3a" stroke-width="3"/>
          <g :transform="'translate('+x+' '+y+') rotate('+a+')'">
            <path d="M0 8Q-26-2-9-32L4-44Q27-13 0 8Z" :fill="['#598247','#7c9a44','#3b704e','#93af4c'][i%4]" stroke="#335d40" stroke-width="2"/>
            <path d="M0 6 3-31M1-5l10-13" stroke="#dbe06a" stroke-width="2" opacity=".67" fill="none"/>
          </g>
        </g>
        <path d="M-45-14H45L34 45Q0 57-35 45Z" fill="#c15c38" stroke="#81432c" stroke-width="3"/>
        <rect x="-49" y="-16" width="98" height="16" rx="4" fill="#ed995e" stroke="#88492e" stroke-width="3"/>
        <path d="M-25 9l5 27" stroke="#ffb571" stroke-width="7"/>
      </g>
      <g :id="id+'jar'">
        <path d="M-18-56Q-25-52-24-38V-7Q-24 2 0 1T24-7V-40Q24-53 18-56Z" fill="#e8ecce" fill-opacity=".56" stroke="#584335" stroke-width="2.5"/>
        <path d="M-20-38Q-4-42 20-36V-7Q0 0-20-7Z" fill="currentColor"/>
        <rect x="-16" y="-30" width="32" height="17" rx="3" fill="#fff1bf"/>
        <path d="M-9-21H9" stroke="#775539" stroke-width="2"/>
        <rect x="-22" y="-62" width="44" height="10" rx="3" :fill="paint('wood')" stroke="#754432" stroke-width="2"/>
        <path d="M-18-46v18" stroke="white" stroke-width="4" opacity=".68"/>
      </g>
    </defs>

    <!-- The illustration has vertical bleed for the tall desktop view. The three objects stay at the same horizontal anchors. -->
    <rect y="-900" width="1000" height="1600" fill="#243e3b"/>
    <rect y="-180" width="1000" height="560" :fill="paint('tiles')"/>
    <rect y="-180" width="1000" height="560" :fill="paint('grout')"/>
    <path d="M0-32H1000V109L0 210Z" fill="#233d3f" opacity=".23"/>
    <path d="M363-44H760V300H363Z" fill="#70503e" stroke="#583628" stroke-width="25"/>
    <g :clip-path="paint('view')">
      <rect x="359" y="-35" width="408" height="319" :fill="paint('sky')"/>
      <g v-if="!overcast">
        <circle :cx="dusk ? 599 : 661" :cy="dusk ? 161 : 63" r="88" :fill="paint('shine')"/>
        <circle :cx="dusk ? 599 : 661" :cy="dusk ? 161 : 63" :r="night ? 15 : 24" fill="#ffffd7"/>
        <g v-if="night" fill="#fff7bb">
          <circle v-for="n in 21" :key="n" :cx="366 + n*47%384" :cy="n*79%146" :r="n%2 + .8"/>
        </g>
      </g>
      <path d="M320 97H527Q511 83 489 87Q482 70 458 78Q445 55 430 68Q407 64 402 85L320 82Zm300 27h180V98q-19 9-46 6t-51 10l-19-2-25 5Z" fill="#fff4df" :opacity="night ? .08 : .68"/>
      <path d="M355 182 421 148 476 161 505 140 594 169 670 130 760 151V290H359Z" :fill="night ? '#464061' : '#ac888f'" opacity=".62"/>
      <g v-for="(height, i) in skyline" :key="i" :transform="'translate('+(359+i*25)+' '+(270-height)+')'">
        <rect width="27" :height="height" :fill="night ? ['#393655','#504362','#23344c'][i%3] : ['#b68988','#c69277','#946f77'][i%3]"/>
        <rect v-if="i%3 === 0" x="8" y="-8" width="14" height="10" :fill="night ? '#4c475f' : '#a48582'"/>
        <rect width="25" :height="height" :fill="paint('windows')"/>
      </g>
      <path d="M340 256H790M352 251H770" stroke="#393d47" stroke-width="6"/>
      <path d="M402 255v40M541 255v40m142-40v40" stroke="#444049" stroke-width="15"/>
      <path d="M359 160Q566 224 784 170M367 174Q584 240 776 184M458 140v112m203-111v111M442 147h28M645 147h30" fill="none" stroke="#343747" stroke-width="2.5"/>
      <g class="cook-train">
        <g v-for="n in 3" :key="n" :transform="'translate('+(n*99+118)+' 222)'">
          <rect width="96" height="28" rx="5" :fill="night ? '#758395' : '#fff6ce'"/>
          <rect y="19" width="96" height="5" fill="#d45839"/>
          <rect v-for="w in 7" :key="w" :x="w*12-6" y="4" width="9" height="10" rx="1" :fill="night ? '#ffe09d' : '#617486'"/>
        </g>
      </g>
      <g v-if="wet || weather === 'snow'" class="cook-rain" stroke="#eefbff" stroke-linecap="round">
        <path v-for="n in 112" :key="n" :d="'M'+(380+n*83%421)+' '+(n*61%380-95)+(weather === 'snow' ? 'v1' : 'l-5 14')" :stroke-width="weather === 'snow' ? 4.5 : 1.8" :opacity=".35+n%5*.12"/>
      </g>
      <path d="M402-30H468L370 270H352ZM480-35H508L399 292H371ZM694-35H745L627 292H578Z" fill="white" opacity=".13"/>
    </g>
    <g fill="none" stroke="#d49259">
      <path d="M363-42H764V296H363Z" stroke-width="14"/>
      <path d="M522-32v328m14-328v330" stroke-width="9"/>
      <path d="M368-30V287H757M529-30V293" stroke="#fff3be" stroke-width="4"/>
    </g>
    <path d="M341 289H782L798 312H322Z" fill="#ffdf90"/>
    <path d="M322 311H798V328H322Z" :fill="paint('wood')" stroke="#784324" stroke-width="3"/>
    <path d="M323 330H797l-16 22H339Z" fill="#3b4c3f" opacity=".33"/>
    <g stroke="#5c3727" stroke-width="4">
      <path d="M0-500H1000V-115H0Z" :fill="paint('teal')"/>
      <rect v-for="n in 4" :key="n" :x="(n-1)*250+6" y="-455" width="239" height="327" rx="7" stroke="#112e31" fill="#31655f"/>
      <path d="M0-120H1000v24H0Z" :fill="paint('wood')"/>
      <path d="M0-86H343V61H0ZM778-86H1000V62H778Z" :fill="paint('teal')"/>
      <path d="M-12-84H174V57H-12ZM180-84H336V57H180ZM782-84H995V56H782Z" fill="none" stroke="#173d3c"/>
      <path d="M0 52H345V70H0ZM778 54H1000V72H778Z" :fill="paint('wood')"/>
      <path d="M0 71H344M779 73H1000" stroke="#fff19c" stroke-width="5"/>
      <path d="M120 30h38m38 0h39m629 0h48M216-152h67m433 0h67" stroke="#e9b872" stroke-width="7"/>
    </g>
    <path d="M235 74H345l43 180H220ZM778 75H999v182H740Z" :fill="paint('light')"/>
    <g class="cook-lamp">
      <path d="M645-150V3" stroke="#43342e" stroke-width="7"/>
      <path d="M633-5H657V19H633Z" fill="#6e4930"/>
      <path d="M624 11Q584 25 582 67H707Q703 20 662 12Z" fill="#1d5351" stroke="#1b393e" stroke-width="5"/>
      <path d="M590 52q9-23 28-30" stroke="#e5eabe" stroke-width="5" fill="none" opacity=".55"/>
      <ellipse cx="645" cy="68" rx="64" ry="10" fill="#ffeda8" stroke="#b87743" stroke-width="4"/>
      <ellipse cx="645" cy="77" rx="23" ry="9" fill="#fffcd0"/>
      <ellipse cx="645" cy="82" rx="139" ry="98" :fill="paint('shine')"/>
    </g>
    <g transform="translate(808 182)">
      <use :href="'#'+id+'jar'" transform="translate(11 -2)" color="#bb4628"/>
      <use :href="'#'+id+'jar'" transform="translate(70 -2) scale(.93 1.35)" color="#edb658"/>
      <use :href="'#'+id+'jar'" transform="translate(136 -2) scale(1.1 1.07)" color="#866037"/>
      <path d="M-31 0H196V16H-31Z" :fill="paint('wood')" stroke="#78452b" stroke-width="4"/>
      <path d="M-23 17h219v13H-23Z" fill="#223e37" opacity=".26"/>
    </g>
    <g transform="translate(258 133)">
      <path d="M-22 0H93" stroke="#613f31" stroke-width="10"/>
      <path d="M-22-3H93" stroke="#e8b463" stroke-width="4"/>
      <path d="M22 12q-2-21 6-19t2 21v95M70 13Q62-6 73-6t2 19v91" stroke="#61442c" stroke-width="6" fill="none"/>
      <path d="M20 88h19l6 52H14Z" fill="#c68142" stroke="#754128" stroke-width="3"/>
      <path d="M23 99l-1 29m9-29 2 29" stroke="#764623" stroke-width="3"/>
      <ellipse cx="72" cy="119" rx="18" ry="25" :fill="paint('metal')" stroke="#5c402d" stroke-width="3"/>
    </g>
    <use :href="'#'+id+'herb'" transform="translate(421 272) scale(.6)"/>
    <g fill="#e5f0d4" stroke="#67604a" stroke-width="2.8" transform="translate(708 258)">
      <path d="M-30 12Q-54-17-55 0T-34 31M-20 5Q0-10 27 7L52-4 60 1 27 28Q14 48-24 34Z"/>
      <path d="M-32 9Q-36 34-20 37H20Q33 29 29 10Z" fill="#fff3d0"/>
      <path d="M-26 10Q2-10 26 10Z" fill="#4a8277"/><circle cy="1" r="5" fill="#a07936"/>
      <path d="M-25 22Q0 29 26 22" stroke="#588876" fill="none"/>
    </g>
    <rect y="-300" width="1000" height="780" :fill="night ? '#162849' : '#ce7645'" :opacity="night ? .22 : dusk ? .09 : .02"/>
    <path v-if="!night && !overcast" d="M356 244 516 258 335 484H143Zm189 16 207-3-147 232H367Z" fill="#fff09f" opacity=".19"/>
    <rect y="487" width="1000" height="1020" :fill="paint('teal')"/>
    <g v-for="(x,i) in [239,682,842]" :key="x" :transform="'translate('+x+' 512)'">
      <rect width="154" height="300" rx="4" :fill="paint('teal')" stroke="#143b3b" stroke-width="5"/>
      <rect x="14" y="19" width="126" height="262" rx="2" fill="none" stroke="#7a9e79" stroke-width="4" opacity=".42"/>
      <rect x="46" y="35" width="62" height="10" rx="5" :fill="paint('metal')" stroke="#4a3b30" stroke-width="2.4"/>
      <rect v-if="i === 2" x="15" y="38" width="117" height="159" rx="8" :fill="paint('cloth')" transform="skewX(-3)" stroke="#9c6d43" stroke-width="3"/>
    </g>
    <g transform="translate(399 509)">
      <rect width="277" height="303" rx="6" fill="#122e32" stroke="#252c30" stroke-width="6"/>
      <rect x="5" y="6" width="267" height="52" rx="4" fill="#2f4544"/>
      <circle v-for="x in [34,243]" :key="x" :cx="x" cy="33" r="16" :fill="paint('metal')" stroke="#1c2928" stroke-width="4"/>
      <rect x="89" y="15" width="100" height="34" rx="5" fill="#142729"/>
      <text x="139" y="40" text-anchor="middle" font-family="monospace" font-size="23" letter-spacing="3" fill="#f7b25d">{{ time }}</text>
      <path d="M28 77h221" stroke="#172522" stroke-width="17"/>
      <path d="M28 72h221" stroke="#bba283" stroke-width="12"/>
      <rect x="31" y="103" width="213" height="158" rx="13" fill="#0e2025" stroke="#4b5e5e" stroke-width="5"/>
      <path d="M37 191H238M37 215H238" stroke="#274044" stroke-width="5"/>
      <path d="M113 107H150L81 256H45ZM163 107H178L108 256H94Z" fill="#d4cc9b" opacity=".12"/>
    </g>
    <path d="M0 821H1000v56H0Z" fill="#172d2f"/>
    <path d="M0 876H1000V1510H0Z" :fill="paint('wood')"/>
    <g fill="none" stroke="#6c402d" opacity=".42" stroke-width="3">
      <path d="M0 935H1000M0 1020H1000M0 1112H1000M0 1212H1000M0 1350H1000"/>
      <path d="M144 879 83 935M662 879l19 56M472 936l-8 83M841 936l63 83M267 1020l-41 92"/>
    </g>
    <path d="M194 368H1000V489H219Z" :fill="paint('counter')" stroke="#814526" stroke-width="3"/>
    <path d="M230 394H1000M223 438H1000M223 465H1000M382 369l-42 119M775 369l26 119" fill="none" stroke="#b67d4a" stroke-width="2" opacity=".27"/>
    <path d="M219 485H1000V508H219Z" :fill="paint('wood')" stroke="#744328" stroke-width="3"/>
    <path d="M230 491h770" stroke="#ffeca5" stroke-width="4"/>
    <path d="M229 512H1000v18H229Z" opacity=".25" fill="#26271e"/>
    <use :href="'#'+id+'herb'" transform="translate(969 350) scale(.94)"/>
    <g transform="translate(311 386)">
      <ellipse cx="7" cy="7" rx="63" ry="14" fill="#76432d" opacity=".47"/>
      <rect x="-37" y="-75" width="72" height="78" rx="8" :fill="paint('teal')" stroke="#403830" stroke-width="4"/>
      <ellipse cy="-73" rx="36" ry="8" :fill="paint('metal')"/>
      <rect x="-35" y="-33" width="69" height="19" fill="#f9dd94"/>
      <path d="M-9-24q18-3 23 5M-9-24q16-21 23 5" fill="#5d8848" stroke="#38684b" stroke-width="2"/>
    </g>
    <g transform="translate(369 423)">
      <use :href="'#'+id+'jar'" color="#8f542c"/>
      <use :href="'#'+id+'jar'" transform="translate(-51 16) scale(.8 .72)" color="#fff1c4"/>
    </g>
    <g transform="translate(537 418)">
      <path d="M-127-44H126L151 45H-151Z" fill="#2c3938" stroke="#70564a" stroke-width="6"/>
      <path d="M-147 48h294" stroke="#544431" stroke-width="5"/>
      <path d="M-116-34-138 36H139" fill="none" stroke="#697573" stroke-width="3"/>
      <ellipse rx="96" ry="31" fill="#111f23" stroke="#b8ab92" stroke-width="2"/>
      <ellipse class="cook-flame" rx="122" ry="40" :fill="paint('burner')"/>
      <ellipse class="cook-flame" rx="86" ry="24" stroke="#ffdc70" stroke-width="8" fill="none" stroke-dasharray="8 10"/>
      <path d="M-87-63H-134Q-150-46-123-38H-84ZM87-63H134Q150-46 123-38H84Z" :fill="paint('enamel')" stroke="#602e22" stroke-width="5"/>
      <path d="M-89-72Q-90 0-70 7Q-9 28 70 7Q90 0 89-72Z" :fill="paint('enamel')" stroke="#672d25" stroke-width="5"/>
      <path d="M-69-44Q-6-30 69-44M-73-51l5 37" stroke="#ffaf63" stroke-width="7" opacity=".71" fill="none"/>
      <path d="M-70-3Q0 17 70-3" stroke="#7c3121" stroke-width="4" fill="none"/>
      <ellipse cy="-72" rx="93" ry="17" fill="#381d1e" stroke="#ff9d50" stroke-width="6"/>
      <g class="cook-lid">
        <path d="M-93-77Q-76-112 0-111Q77-111 93-77Q73-53 0-59Q-71-53-93-77Z" :fill="paint('enamel')" stroke="#642e21" stroke-width="4"/>
        <path d="M-89-76Q-7-54 90-76M-54-95q10-6 28-7" stroke="#ffbb76" stroke-width="5" fill="none"/>
        <ellipse cy="-109" rx="22" ry="7" fill="#8a3921"/>
        <path d="M-15-109-23-125Q-21-134 0-134T23-125L15-109Z" :fill="paint('metal')" stroke="#533422" stroke-width="4"/>
      </g>
      <g v-if="simmer" class="cook-steam" fill="none" stroke="#fff9da" stroke-width="9">
        <path d="M-81-81Q-97-108-80-138T-89-204"/>
        <path d="M72-83Q99-103 82-148T92-208"/>
        <path d="M-14-143Q-31-163-17-193T-11-254"/>
      </g>
    </g>
    <ellipse cx="829" cy="441" rx="137" ry="20" fill="#8e5035" opacity=".38"/>
    <path d="M730 444 777 294H892L921 446Z" fill="#815138" stroke="#633823" stroke-width="8"/>
    <g class="cook-book">
      <path d="M732 318Q785 314 832 333Q889 308 930 319L957 437Q892 425 832 450Q768 426 700 437Z" fill="#9d4832" stroke="#663321" stroke-width="6"/>
      <path d="M739 310Q782 302 832 323Q880 303 924 310L948 426Q895 415 832 439Q778 416 710 425Z" fill="#ffedc8" stroke="#b47a4f" stroke-width="4"/>
      <path d="M744 303Q787 294 831 320L831 430Q783 407 717 417Z" fill="#fffae0"/>
      <path d="M831 320Q874 296 921 303L941 417Q886 406 831 430Z" fill="#f3e1b6"/>
      <path d="m831 320 1 112" stroke="#b79765" stroke-width="4"/>
      <path d="M868 307l11 53 8-10 9 7-9-54Z" fill="#ce482b"/>
      <path d="M746 324q27-4 67 6" stroke="#bf5532" stroke-width="6" fill="none"/>
      <ellipse cx="779" cy="363" rx="27" ry="16" fill="#c8d7a9" stroke="#6d7550" stroke-width="3"/>
      <path d="M757 369Q760 341 782 345T799 371Z" fill="#e8a740" stroke="#b37d3a" stroke-width="3"/>
      <g stroke="#907658" stroke-width="3.8" fill="none">
        <path d="M737 390q36-4 70 4m-70 6 60 4M847 337l13-4m-12 17 13-4M850 367l62-6m-59 19 65-6m-65 18 57-4m-56 15 33-4"/>
      </g>
      <path d="M701 434Q783 434 829 447Q886 433 958 434" stroke="#bc7945" stroke-width="11" fill="none"/>
    </g>
    <path d="M0 120Q3 81 40 81H224Q253 85 259 113L271 802H0Z" fill="#573c31" opacity=".55"/>
    <rect x="4" y="84" width="249" height="717" rx="26" fill="#403c35" stroke="#524233" stroke-width="5"/>
    <rect x="14" y="96" width="229" height="386" rx="19" :fill="paint('cold')" stroke="#fdf2ca" stroke-width="8"/>
    <g v-if="open">
      <path d="M31 115H226V468H31Z" fill="#cdf1eb" stroke="#41787c" stroke-width="6"/>
      <path d="M32 116H226L209 136H48Z" fill="#87b0ac"/>
      <rect x="76" y="118" width="104" height="8" rx="4" fill="white"/>
      <path v-for="n in 3" :key="n" :d="'M24 '+(n*99+132)+'h209l-8 10H32Z'" fill="#fffbea" stroke="#6c9897" stroke-width="3"/>
      <KitchenIngredient v-for="(item,i) in stock" :key="item.id" :x="31+i%3*64" :y="155+Math.floor(i/3)*99" width="68" height="80" :ingredient="item.id"/>
      <path d="M22 431H235L227 470H30Z" fill="#6ca1ac" stroke="#578691" stroke-width="3"/>
      <path d="M100 445h55" stroke="#caf3f4" stroke-width="6"/>
    </g>
    <g class="cook-door">
      <rect x="4" y="83" width="249" height="405" rx="21" :fill="paint('fridge')" stroke="#494539" stroke-width="5"/>
      <path d="M235 102V471" stroke="#fff4c7" stroke-width="7" opacity=".75"/>
      <path d="M18 220V450L217 126H131Z" fill="#fffbd0" opacity=".23"/>
      <rect x="204" y="263" width="25" height="162" rx="12" fill="#715238" opacity=".6"/>
      <rect x="208" y="256" width="20" height="163" rx="9" :fill="paint('metal')" stroke="#70523b" stroke-width="3"/>
      <g transform="translate(48 172) rotate(-9)">
        <rect x="4" y="6" width="99" height="112" fill="#815b37" opacity=".3"/>
        <rect width="99" height="112" fill="#fff9dd"/>
        <path d="M7 7H92V90H7Z" fill="#81c4cc"/>
        <path d="M7 71 42 37 68 59 92 45V90H7Z" fill="#43736a"/>
        <path d="M7 85 62 61 92 76V90H7Z" fill="#abc56a"/>
        <circle cx="72" cy="31" r="12" fill="#fff5bc"/>
        <circle cx="43" cy="4" r="12" fill="#dc5835" stroke="#af432d" stroke-width="4"/>
      </g>
      <g transform="translate(174 198) rotate(12)" fill="#f7ac53" stroke="#855136" stroke-width="3">
        <path d="M-17-2-21-23-5-13H7L22-23 19-4Q28 18 0 20T-17-2Z"/>
        <path d="M-10-1v4M10-1v4M-4 8l4 3 4-3" fill="none"/>
      </g>
      <path d="M36 385 135 396 125 466 25 455Z" fill="#fff3aa"/>
      <path d="M66 380l44 8-3 13-44-5Z" fill="#d39460" opacity=".8"/>
      <path d="M46 411l70 9m-72 4 45 5m-47 9 55 6" stroke="#978453" stroke-width="3"/>
    </g>
    <rect x="4" y="493" width="249" height="303" rx="19" :fill="paint('fridge')" stroke="#4d4738" stroke-width="5"/>
    <path d="M5 632H250" stroke="#565143" stroke-width="7"/>
    <rect v-for="y in [509,648]" :key="y" x="28" :y="y" width="204" height="21" rx="8" fill="#927d63"/>
    <path d="M25 785H227" stroke="#b39a73" stroke-width="5"/>
    <path d="M8 105Q15 88 61 90H223" stroke="#fff4c9" stroke-width="6" fill="none" opacity=".8"/>
    <path v-if="night" d="M-10 514H1010V1600H-10Z" fill="#0f2234" opacity=".22"/>
  </svg>
</template>
