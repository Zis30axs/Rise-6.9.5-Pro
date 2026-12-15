<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ ingredient: string }>();
const kind = computed(() => props.ingredient.replace(/^ingredient-/, ''));
const packets: Record<string, string> = { flour: '#b48c68', sugar: '#e18a86', breadcrumb: '#e6b35a', noodles: '#be5d40' };
</script>

<template>
  <svg class="cook-ingredient-art" viewBox="0 0 64 64" aria-hidden="true" stroke="#74492e" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="32" cy="54" rx="24" ry="5" fill="#975421" opacity=".13" stroke="none"/>
    <g v-if="kind === 'egg'">
      <path d="M11 37C11 10 28 1 37 24S28 56 19 51Q11 47 11 37Z" fill="#e19453"/>
      <path d="M28 36Q34 12 46 17T57 43C53 62 23 56 28 36Z" fill="#ffd495"/>
      <path d="M35 33q3-10 9-10M18 27l3-6" stroke="#ffedc3" stroke-width="4" fill="none"/>
    </g>
    <g v-else-if="kind === 'vegetable'" fill="#7db353" stroke="#365f42">
      <path d="M31 54Q2 50 7 29Q3 17 20 14Q26 5 38 13Q56 8 57 27Q58 54 31 54Z"/>
      <path d="M10 24Q38 27 36 52Q20 60 10 40Z" fill="#b5d776"/>
      <path d="M24 53Q29 26 54 23Q62 56 24 53Z" fill="#96c66c"/>
      <path d="M20 33l10 15M48 32 32 49m-16-9 10 3m19-2-8 3" stroke="#f1eea9" fill="none" stroke-width="3"/>
    </g>
    <g v-else-if="kind === 'mushroom'">
      <path d="M23 31Q24 45 19 48Q17 55 33 55T43 47L41 30Z" fill="#ffe6b9"/>
      <path d="M9 33Q11 8 32 8Q53 9 55 32Q46 41 9 33Z" fill="#aa6042"/>
      <path d="M17 24Q23 15 29 15" fill="none" stroke="#eaaf76" stroke-width="4"/>
      <path d="M32 40v7M39 41l1 5" stroke="#e7b066"/>
    </g>
    <g v-else-if="kind === 'milk'">
      <path d="M13 22 25 8H45L52 21V50L41 56H13Z" fill="#fcf7db"/>
      <path d="M13 22h27V55H13Z" fill="#acd5d9"/><path d="M40 22 45 9 52 21v29l-12 6Z" fill="#699fae"/>
      <path d="M26 27Q14 44 26 45Q40 44 26 27Z" fill="#fff9e3" stroke="none"/>
      <path d="M25 8h20" stroke="#436380" stroke-width="5"/>
    </g>
    <g v-else-if="kind === 'rice'">
      <path d="M8 35Q11 24 18 22Q18 9 32 15Q44 7 49 22Q56 22 57 36Z" fill="#fff9e7"/>
      <path d="m19 28 3-3m8-2 4-2m8 4 2 2" stroke="#ceaf80" stroke-width="3"/>
      <path d="M6 32H58Q54 52 42 52V56H22V52Q12 52 6 32Z" fill="#71989d"/>
      <path d="M12 39Q33 43 52 39" fill="none" stroke="#e9f4e7" stroke-width="3"/>
    </g>
    <g v-else-if="kind === 'bread'">
      <path d="M12 50V29Q4 17 17 11Q37 3 53 14Q61 22 52 31V49L43 55Z" fill="#db893e"/>
      <path d="M10 53V31Q0 21 13 15Q26 8 44 18Q52 24 45 32V54Z" fill="#efb467"/>
      <path d="M15 49V29Q7 21 18 20Q29 14 41 21Q46 26 40 28V49Z" fill="#fff1c7" stroke="none"/>
    </g>
    <g v-else-if="kind === 'salmon'">
      <path d="M5 36 38 15 57 25 59 42 29 55 6 48Z" fill="#637271"/>
      <path d="M5 36 38 13 57 23 58 34 27 48 5 42Z" fill="#fc9161"/>
      <path d="m14 30 17 12m-8-18 17 13m-7-19 16 13" stroke="#ffddbb" stroke-width="3.8"/>
    </g>
    <g v-else-if="kind === 'meat'">
      <path d="M6 36Q8 18 23 18T40 9Q53 6 58 24Q64 40 38 50T6 36Z" fill="#e07960"/>
      <path d="M12 37Q19 40 30 30T51 19M21 24l7 7m4 10 1-11" stroke="#ffdfc3" stroke-width="4" fill="none"/>
    </g>
    <g v-else-if="kind === 'chicken'">
      <path d="M37 36 49 44Q59 41 58 50Q58 54 53 54Q48 62 43 52L31 41Z" fill="#fff4d3"/>
      <path d="M39 19Q55 30 37 44Q30 51 16 42Q4 36 9 21T39 19Z" fill="#efa077"/>
      <path d="M15 23Q19 15 26 17" stroke="#ffe1b7" stroke-width="5" fill="none"/>
    </g>
    <g v-else-if="kind === 'soy'">
      <path d="M25 14H39V22Q49 27 48 35V51Q30 60 16 51V34Q16 27 25 22Z" fill="#734031"/>
      <path d="M17 34H47V48H17Z" fill="#f9dc99"/><path d="M23 7H41V16H23Z" fill="#e56048"/>
      <path d="M21 30l4-4" stroke="#f0ba88" stroke-width="3"/>
    </g>
    <g v-else-if="kind === 'scallion'" transform="rotate(35 32 32)">
      <path d="M21 8v25m12-28v28M46 8l-4 28" stroke="#468145" stroke-width="8"/>
      <path d="m21 24 3 33M33 23v33m9-29-1 27" stroke="#a1b354" stroke-width="8"/>
      <path d="m23 42 1 15m9-16v15m8-15v13" stroke="#fff0be" stroke-width="6"/>
      <path d="M19 34h26v6H19z" fill="#d98243"/>
    </g>
    <g v-else-if="kind === 'onion'">
      <path d="M28 11 33 5 37 15Q55 25 54 39C54 62 10 61 10 39Q10 25 26 16Z" fill="#e99942"/>
      <path d="M31 16Q16 41 31 52M35 19Q44 41 36 51" fill="none" stroke="#ffce72" stroke-width="3.6"/>
    </g>
    <g v-else-if="kind === 'potato'">
      <path d="M7 39Q2 19 22 18Q41 5 53 20Q62 32 48 45Q15 65 7 39Z" fill="#e5ac5c"/>
      <path d="M17 32l3-2M34 23l4-1m2 16 4-2m-20 6 2 1" stroke="#a76936" stroke-width="3"/>
    </g>
    <g v-else-if="kind === 'seaweed'" stroke="#213d36" fill="#3e6050">
      <path d="M5 25 40 9 58 37 26 55Z"/><path d="M11 16H52V49H11Z" fill="#335746"/>
      <path d="M16 24h20m3 0h6m-25 8h23M14 41h13m4 0h14" stroke="#638761" stroke-width="3"/>
    </g>
    <g v-else-if="kind === 'cheese'">
      <path d="M6 29 43 11 57 30V50L7 53Z" fill="#ffbf45"/><path d="M6 29 43 11 57 30Z" fill="#fff18f"/>
      <g stroke="none" fill="#db862d"><circle cx="17" cy="41" r="5"/><circle cx="31" cy="34" r="3"/><circle cx="45" cy="43" r="5"/></g>
    </g>
    <g v-else-if="kind === 'miso'">
      <path d="M8 23H56L51 53H13Z" fill="#b66532"/><path d="M17 30H47V46H17Z" fill="#ffd193"/>
      <path d="M7 15Q30 11 57 15V23H7Z" fill="#c14528"/>
      <circle cx="32" cy="38" r="5" fill="#ad592b"/>
    </g>
    <g v-else-if="packets[kind]">
      <path d="M12 8H52L50 16 53 46 56 54H8L11 46 14 16Z" :fill="packets[kind]"/>
      <path d="M14 18H49L51 43H12Z" fill="#fff3cd"/>
      <path v-if="kind === 'noodles'" d="M17 26q4-6 10 0t10 0 9 0M17 34q4-6 10 0t10 0 9 0" fill="none" stroke="#d59a34" stroke-width="3"/>
      <path v-else d="M19 37q1-8 8-9 5-9 11-1 5 1 7 10Z" :fill="kind === 'breadcrumb' ? '#efbd7b' : '#fffdf3'" stroke="#daa773"/>
    </g>
    <g v-else>
      <path d="M7 27 22 15H56L57 39 43 50H7Z" :fill="kind === 'butter' ? '#ffdc56' : kind === 'curry' ? '#85432c' : '#d19852'"/>
      <path d="M7 27 22 15H56L42 27Z" :fill="kind === 'butter' ? '#fff2a2' : kind === 'curry' ? '#c26734' : '#ffda79'"/>
      <path d="M42 27V49M25 48V28L39 16" fill="none"/>
    </g>
  </svg>
</template>
