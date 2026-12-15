<script setup lang="ts">
import { computed, useId } from 'vue';
import type { CookTier } from '../runtime/cooking';

const props = defineProps<{ recipe: string; tier?: CookTier }>();
const id = useId();
const paint = (name: string) => 'url(#' + id + name + ')';
const isBowl = computed(() => ['miso-soup', 'scallion-egg-drop-soup', 'vegetable-noodle-soup', 'butter-salmon-rice', 'chicken-egg-rice'].includes(props.recipe));
const isRice = computed(() => ['butter-salmon-rice', 'chicken-egg-rice'].includes(props.recipe));
const bowlColor = computed(() => props.recipe === 'miso-soup' ? '#a03f23' : isRice.value ? '#375c6a' : '#4d876e');
const riceGrains = [[58, 50], [78, 49], [83, 57], [57, 69], [100, 65], [73, 80], [93, 82], [113, 76], [122, 56], [51, 59], [129, 67], [99, 43]];
</script>

<template>
  <svg class="cook-dish" :data-dish-art="recipe" :data-quality="tier" viewBox="0 0 180 130" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient :id="id+'ceramic'" x2=".12" y2="1">
        <stop stop-color="#fffefa"/><stop offset=".62" stop-color="#fcf0da"/><stop offset="1" stop-color="#dad8ca"/>
      </linearGradient>
      <linearGradient :id="id+'rim'" x2=".96" y2=".18">
        <stop stop-color="#311b14" stop-opacity=".56"/><stop offset=".25" stop-color="#fff" stop-opacity=".13"/>
        <stop offset=".6" stop-color="#ffa777" stop-opacity=".06"/><stop offset="1" stop-color="#311614" stop-opacity=".66"/>
      </linearGradient>
      <linearGradient :id="id+'custard'" x2=".22" y2="1">
        <stop stop-color="#ffd67a"/><stop offset=".32" stop-color="#ffedab"/><stop offset="1" stop-color="#ec962e"/>
      </linearGradient>
      <linearGradient :id="id+'sauce'" x2=".28" y2="1">
        <stop stop-color="#ea9444"/><stop offset=".42" stop-color="#bf5c23"/><stop offset="1" stop-color="#8c321e"/>
      </linearGradient>
      <g :id="id+'mushroom'">
        <path d="M-11 0Q-10-10 0-10Q11-10 12 0L5 2L7 8Q1 12-4 9L-4 3Z" fill="#ffe4ba" stroke="#8b5133" stroke-width="1.8"/>
        <path d="M-10 0Q-9-8 0-9Q9-9 11 0L7 1Q0-4-6 1Z" fill="#a66540"/>
        <path d="M-3-6Q0-8 4-6" stroke="#e3a56a" stroke-width="2" fill="none"/>
      </g>
    </defs>
    <ellipse cx="91" cy="105" rx="67" ry="14" fill="#7d4a18" opacity=".14"/>
    <g v-if="isBowl">
      <path d="M58 101v11c5 12 59 12 64 0v-11Z" :fill="bowlColor" stroke="#56392b" stroke-width="2"/>
      <path d="M17 53Q23 111 90 113Q156 112 163 53Z" :fill="bowlColor" stroke="#4d3932" stroke-width="2.4"/>
      <path d="M17 53Q23 111 90 113Q156 112 163 53Z" :fill="paint('rim')"/>
      <path d="M28 76Q89 120 152 76M34 87Q91 123 146 87" fill="none" stroke="#f9df9c" stroke-width="2.5" opacity=".8"/>
      <ellipse cx="90" cy="53" rx="73" ry="33" :fill="paint('ceramic')" stroke="#654338" stroke-width="2.3"/>
      <ellipse cx="90" cy="55" rx="67" ry="27" :fill="isRice ? '#fff8dd' : recipe === 'miso-soup' ? '#db8942' : '#ecb052'" stroke="#be7734" stroke-width="2"/>
    </g>
    <g v-else-if="recipe !== 'cheese-chicken-gratin'">
      <ellipse cx="90" cy="82" rx="80" ry="36" fill="#dfded1" stroke="#86705b" stroke-width="2"/>
      <ellipse cx="90" cy="77" rx="81" ry="36" :fill="paint('ceramic')" stroke="#8c7864" stroke-width="2"/>
      <ellipse cx="90" cy="77" rx="69" ry="29" fill="#e9d8ba" stroke="#78989b" stroke-width="2.5"/>
      <ellipse cx="90" cy="79" rx="63" ry="25" fill="#fff6df"/>
    </g>
    <g v-if="recipe === 'miso-soup' || recipe === 'mushroom-soy-tofu'" :transform="recipe === 'miso-soup' ? '' : 'translate(0 19)'">
      <ellipse v-if="recipe !== 'miso-soup'" cx="90" cy="58" rx="62" ry="24" :fill="paint('sauce')"/>
      <path d="M33 57Q38 66 55 65M107 39Q126 37 139 48M98 75l12-3" stroke="#ffd78c" stroke-width="4" fill="none"/>
      <g v-for="(p, i) in [[56,39],[99,37],[78,57],[123,56]]" :key="i" :transform="'translate('+p.join(' ')+') rotate('+(i%2 ? 14 : -17)+')'">
        <path d="M-14-4 5-9 15-2 14 9-4 14-14 8Z" fill="#eab474" stroke="#a36931" stroke-width="1.6"/>
        <path d="M-13-3 4-8 14-2-4 4Z" fill="#fffbe5"/><path d="M-13-2-4 5-4 13-13 7Z" fill="#ffe2af"/>
      </g>
      <g v-if="recipe !== 'miso-soup'">
        <use :href="'#'+id+'mushroom'" transform="translate(56 61) rotate(-35) scale(1.35)"/>
        <use :href="'#'+id+'mushroom'" transform="translate(114 41) rotate(25) scale(1.4)"/>
      </g>
      <path d="m62 49 8-11 7 4-8 11zm32 4 12-4 2 8-10 6zM47 55l-6-4 5-6 6 3z" fill="#435a35"/>
    </g>
    <g v-else-if="recipe === 'seaweed-rice-ball'">
      <g v-for="(p, i) in [[105,50,14],[63,62,-11]]" :key="i" :transform="'translate('+p[0]+' '+p[1]+') rotate('+p[2]+')'">
        <path d="M-36 13-13-28Q-4-44 10-33Q22-29 35 12Q41 32 27 33L-24 34Q-45 34-36 13Z" fill="#ead9b6" stroke="#957451" stroke-width="2.8"/>
        <path d="M-36 17-11-28Q-4-38 6-29L28 13Q32 24 18 27L-26 29Q-40 30-36 17Z" fill="#fffdf1"/>
        <path d="M-21 6l4-5M4-19l2 4M13-2l5 3m-28-13-4 4" fill="none" stroke="#dbcca7" stroke-width="3"/>
        <path d="M-14 4 12 2 14 34-14 35Z" fill="#223c36" stroke="#273530" stroke-width="1.5"/>
        <path d="M-10 9h16M-7 17l9-1M8 24l-13 1" stroke="#607759" stroke-width="2.4"/>
      </g>
    </g>
    <g v-else-if="recipe === 'scallion-egg-drop-soup'">
      <path d="M39 53Q37 44 57 48T80 44T111 42T139 55Q127 63 115 58T86 64T59 64T42 60Z" fill="#ffde74"/>
      <path d="M37 50q5-8 16-3t27-6q11-8 20-1t23 0M50 62q4-5 14 0t22-3q7-8 19-1t28-2m-52 16 22-2" fill="none" stroke="#fff2ae" stroke-width="7"/>
    </g>
    <g v-else-if="recipe === 'butter-toast' || recipe === 'potato-cheese-toast'" transform="rotate(-9 90 63)">
      <path d="M41 42Q23 28 58 20L119 19Q148 17 146 37L140 48 145 81Q145 90 131 92L56 95Q42 95 42 84Z" fill="#af5b2a" stroke="#7b4222" stroke-width="2.5"/>
      <path d="M43 39Q22 22 55 14L119 12Q153 16 143 34L136 44 142 75Q143 83 127 84L53 88Q41 87 42 76Z" fill="#ed9c4c" stroke="#a06129" stroke-width="2"/>
      <path d="M52 38Q36 24 57 22L120 21Q141 22 129 36L128 47 133 74 52 78Z" fill="#ffda86"/>
      <g v-if="recipe === 'potato-cheese-toast'">
        <path d="M52 34q5-10 17-5t20-4t19 3t23 4l-8 11 5 31q-14-5-15 11l-7-1-3-9q-21-5-29 5l-21-5Z" fill="#fff2a0"/>
        <path d="M68 43l8-6 13 9-3 8-18 2Zm35 11 9-9 10 6-3 13-9 4ZM79 65l14-6 7 9-18 3Z" fill="#efaa4f"/>
        <path d="m58 59 6 3m35-22 4 2m13 28 5-2" stroke="#c77830" stroke-width="4"/>
      </g>
      <g v-else>
        <path d="m66 54 14-13 28 8-2 12-29 4z" fill="#c87736" opacity=".5"/>
        <path d="m69 38 10-9 30 5v14L99 58l-30-6Z" fill="#ffcb45" stroke="#cc832c" stroke-width="1.9"/>
        <path d="m69 38 10-9 30 5-10 10Z" fill="#fff7be"/>
        <path d="M69 39l30 6v11l-30-4Z" fill="#ffe479"/>
      </g>
      <path d="M60 29h3M112 29h5M63 66l4 2M118 63l-4 4M56 51h3" stroke="#b56c2f" stroke-width="3"/>
    </g>
    <g v-else-if="recipe === 'egg-roll'">
      <g v-for="n in 3" :key="n" :transform="'translate('+(146-n*30)+' '+(32+n*10)+') rotate(-10)'">
        <path d="M-33 19Q-42-3-12-25Q0-33 24-25Q44-18 29 6L8 26Z" :fill="paint('custard')" stroke="#a85c1c" stroke-width="2.4"/>
        <path d="M-34 2Q-31-8-11-7T10 7T-1 28L-23 28Q-35 25-34 2Z" fill="#ffdf78" stroke="#ab6a22" stroke-width="2.3"/>
        <path d="M-27 10Q-19-1-6 5T-5 18T-22 16T-11 11" fill="none" stroke="#f0a537" stroke-width="4"/>
        <path d="M6-20l12 1M-11-15h5" stroke="#db8a2a" stroke-width="5"/>
      </g>
    </g>
    <g v-else-if="recipe === 'milk-pudding'">
      <ellipse cx="90" cy="85" rx="50" ry="14" fill="#bc572a" opacity=".7"/>
      <path d="M59 32Q88 19 120 32L135 81C135 103 44 103 45 81Z" :fill="paint('custard')" stroke="#a76435" stroke-width="2.4"/>
      <path d="M59 32Q76 17 120 32L123 46Q116 42 110 56Q107 64 104 51L90 48Q80 45 78 56T69 50T55 48Z" fill="#b55326"/>
      <ellipse cx="90" cy="32" rx="31" ry="11" :fill="paint('sauce')"/>
      <path d="M66 31q8-7 21-6M60 60l-4 16" stroke="#fff0bc" stroke-width="5" fill="none"/>
    </g>
    <g v-else-if="recipe === 'vegetable-noodle-soup' || recipe === 'cream-mushroom-pasta'" :transform="recipe === 'cream-mushroom-pasta' ? 'translate(0 12)' : ''">
      <ellipse cx="90" cy="55" rx="55" ry="26" fill="#d09147"/>
      <g v-for="i in 5" :key="i" :transform="'rotate('+(i * 15-45)+' 90 55)'">
        <path d="M45 67Q55 20 96 43T135 49Q114 77 74 52T62 72" stroke="#bc7a34" stroke-width="10" fill="none"/>
        <path d="M45 67Q55 20 96 43T135 49Q114 77 74 52T62 72" :stroke="recipe === 'cream-mushroom-pasta' ? '#ffedbe' : '#ffdb77'" stroke-width="6" fill="none"/>
      </g>
      <g v-if="recipe === 'cream-mushroom-pasta'">
        <use :href="'#'+id+'mushroom'" transform="translate(110 39) rotate(30) scale(1.55)"/>
        <use :href="'#'+id+'mushroom'" transform="translate(72 50) rotate(-32) scale(1.4)"/>
        <use :href="'#'+id+'mushroom'" transform="translate(110 67) rotate(15)"/>
      </g>
      <g v-else>
        <path d="M82 50Q42 48 36 22Q51 8 64 20T82 50ZM103 58Q105 21 121 19Q133 11 145 31Q145 48 103 58Z" fill="#699f45" stroke="#407341" stroke-width="2"/>
        <path d="M80 48 51 25M105 56l27-25" stroke="#b8d968" stroke-width="5"/>
      </g>
    </g>
    <g v-else-if="recipe === 'cheese-chicken-gratin'">
      <path d="M20 49h140l-9 41q-3 21-25 21H54q-24-2-27-21Z" fill="#da5744" stroke="#893d39" stroke-width="2.6"/>
      <path d="M29 60H7V47h20m122 0h22v13h-22" fill="#e25c4b" stroke="#863d32" stroke-width="3"/>
      <rect x="17" y="23" width="146" height="59" rx="26" fill="#fff6e9" stroke="#b04f3d" stroke-width="3"/>
      <rect x="24" y="28" width="132" height="48" rx="21" :fill="paint('custard')" stroke="#ce8b42" stroke-width="2"/>
      <path d="M36 53Q37 42 56 40T77 44T107 39T142 51Q136 69 117 63T77 64T36 53" fill="#ffe499"/>
      <path d="M40 55l10-8 9 7-7 8Zm60-10 14-7 6 10-9 6ZM76 61l9-9 8 7-8 7Z" fill="#da8233"/>
      <path d="m34 89 11 9M63 39l6 2m61 16 4 2" fill="none" stroke="#fff0ac" stroke-width="5"/>
    </g>
    <g v-else-if="recipe === 'hamburg'">
      <ellipse cx="79" cy="72" rx="50" ry="25" fill="#84311e"/>
      <path d="M30 67Q25 29 76 25Q119 22 127 59Q130 81 82 85T30 67Z" :fill="paint('sauce')" stroke="#612518" stroke-width="3"/>
      <path d="m58 40 34 29m-51-14 18 16M81 35l32 24m-48 5 29-24M47 54l14-11m31 26 16-13" stroke="#7c301d" stroke-width="5" fill="none"/>
      <path d="M38 51q10-16 30-17m32 42 11-5" stroke="#f8be80" stroke-width="4" fill="none"/>
      <path d="M140 71Q114 58 125 37Q151 47 140 71Q154 46 166 55Q164 81 140 71Z" fill="#73944d" stroke="#42643c" stroke-width="2"/>
      <circle cx="133" cy="80" r="12" fill="#de4d33" stroke="#ad351e" stroke-width="2"/>
      <path d="M127 76l3-2" stroke="#ffd390" stroke-width="4"/>
    </g>
    <g v-else>
      <path d="M34 62Q37 24 70 23Q93 10 111 27Q140 28 145 63Q127 88 82 84T34 62Z"
        :fill="recipe === 'egg-fried-rice' ? '#efbb54' : '#fff6da'" stroke="#c09962" stroke-width="2"/>
      <path d="M44 48Q56 23 82 30T126 36L99 28 89 22 62 28Z" fill="#fffdf2"/>
      <path v-for="([x,y],i) in riceGrains" :key="i" :d="'M'+x+' '+y+'l6 -3'" stroke="#d6ae70" stroke-width="3.5"/>
      <g v-if="recipe === 'egg-fried-rice' || recipe === 'chicken-egg-rice'">
        <path d="M46 62q-9-14 6-23t28-7q10-10 22-4t25 13q16 19-8 25t-30 3t-22 4Z" fill="#ffda77"/>
        <path v-for="([x,y],i) in riceGrains.slice(1,9)" :key="i" :d="'M'+x+' '+(y-16)+'l8 -3 6 5-4 7-10-1Z'"
          :fill="recipe === 'chicken-egg-rice' ? '#d98c45' : ['#f7a62f','#fff1bb','#e67534'][i%3]" stroke="#c28b37" stroke-width="1"/>
        <path d="M52 55q15-12 28 0t26 2m-8-20 10 4" stroke="#fff1ad" stroke-width="4" fill="none"/>
      </g>
      <g v-if="recipe === 'butter-salmon-rice'" transform="rotate(-10 90 52)">
        <path d="M33 51 77 25Q87 17 105 23L149 49 146 63Q141 73 99 66L37 63Z" fill="#624a3e" stroke="#774432" stroke-width="2"/>
        <path d="M33 47 72 20Q89 10 105 20L147 43Q150 54 126 56L39 54Z" fill="#ee7948" stroke="#aa4c30" stroke-width="3"/>
        <path d="m55 35 14 15m3-25 18 25m0-30 19 29m0-22 19 23" stroke="#ffb99a" stroke-width="5"/>
        <path d="M76 24 90 14l21 5-4 13-14 5-15-4Z" fill="#ffe79a" stroke="#e2a93e" stroke-width="2"/>
      </g>
      <g v-if="recipe === 'curry-rice'">
        <path d="M35 75Q37 60 61 67T85 52Q100 33 122 40Q148 52 151 77Q132 102 80 99T35 75Z" :fill="paint('sauce')" stroke="#a64c23" stroke-width="2"/>
        <path d="m109 47 13 6-4 15-18-3-2-11ZM66 81l9-10 13 5-1 11-14 1ZM121 81l11-8 8 10-12 5Z" fill="#f49a35" stroke="#ad551f" stroke-width="2"/>
        <path d="m93 79 10-10 13 8-4 11-15 1ZM48 76l11-5 5 7-6 7Z" fill="#823325"/>
        <path d="M49 86q9 9 25 7m56-35 8 6" stroke="#ffbd5d" stroke-width="3.5" fill="none"/>
      </g>
    </g>
    <g v-if="['egg-fried-rice','scallion-egg-drop-soup','vegetable-noodle-soup','chicken-egg-rice'].includes(recipe)" fill="none" stroke="#498243" stroke-width="4">
      <ellipse v-for="([x,y], i) in [[49,49],[85,36],[113,50],[68,65],[99,57],[122,63]]" :key="i" :cx="x" :cy="y" rx="4" ry="3"/>
    </g>
    <path v-if="tier === 'perfect'" d="M21 11q1 15 13 16-12 1-13 16-1-15-13-16 12-1 13-16Zm127-2q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12Zm16 71q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11Z" fill="#ffbf4a" stroke="#fbf6ce" stroke-width="2.5"/>
  </svg>
</template>
