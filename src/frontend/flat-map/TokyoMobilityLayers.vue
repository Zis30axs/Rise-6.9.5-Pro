<script setup lang="ts">
import { tokyoRailGeometry, tokyoTramStops, tokyoWalkGeometry } from '../../runtime/tokyo-mobility';

defineProps<{ day:boolean; rail:boolean; walk:boolean; scale:number }>();
const hub = (id: string) => id === 'south' || id === 'takada';
const path = (ps: readonly (readonly number[])[]) => 'M' + ps.map(p=>p.join(',')).join(' L');
</script>
<template>
  <g class="fm-mobility-layer" aria-hidden="true" pointer-events="none">
    <g v-if="!rail" data-tram-basemap>
      <path v-for="line in tokyoRailGeometry" :key="'base-casing-'+line.id" :d="path(line.points)"
            fill="none" :stroke="day?'#f8fafc':'#28374a'" stroke-width="3.7"
            vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      <path v-for="line in tokyoRailGeometry" :key="'base-'+line.id" :d="path(line.points)" :data-tram-base-line="line.id"
            fill="none" :stroke="day?'#787688':'#9e9cb4'" stroke-width="1.65"
            vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      <g v-for="stop in tokyoTramStops" :key="'base-'+stop.id" :transform="`translate(${stop.point[0]} ${stop.point[1]})`">
        <circle :data-tram-base-stop="stop.id" :r="(hub(stop.id)?4.6:2.8)/Math.max(.1,scale)"
                :fill="day?'#fff':'#29394a'" :stroke="day?'#787688':'#9e9cb4'"
                :stroke-width="hub(stop.id)?1.8:1.4" vector-effect="non-scaling-stroke"/>
        <text v-if="hub(stop.id) && scale>=.8" :x="7/scale" :y="-8/scale" :font-size="10.5/scale"
              :fill="day?'#536b7a':'#b2c3d5'" :stroke="day?'#f3f4f6':'#29394a'"
              :stroke-width="2.5/scale" paint-order="stroke" font-weight="650">{{ stop.name }}</text>
      </g>
    </g>
    <g v-else>
      <path v-for="line in tokyoRailGeometry" :key="'casing-'+line.id" :d="path(line.points)"
            fill="none" :stroke="day?'#fff':'#20303b'" stroke-width="6.5"
            vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      <path v-for="line in tokyoRailGeometry" :key="line.id" :d="path(line.points)" :data-tram-line="line.id"
            fill="none" :stroke="day?line.color:line.dark" stroke-width="3.4"
            vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      <g v-for="stop in tokyoTramStops" :key="stop.id" :transform="`translate(${stop.point[0]} ${stop.point[1]})`">
        <circle :r="(hub(stop.id)?5:3.2)/Math.max(.1,scale)"
                :fill="day?'#f7fbf7':'#263740'" :stroke="day?'#553854':'#f4bed8'"
                stroke-width="1.65" vector-effect="non-scaling-stroke"/>
        <text v-if="scale >= 2.45 || (scale >= 1.1 && hub(stop.id))"
              :x="7/scale" :y="-7/scale" :font-size="11/scale"
              :fill="day?'#654057':'#f8cee6'" :stroke="day?'#f9fbf9':'#22313b'"
              :stroke-width="2.5/scale" paint-order="stroke" font-weight="650">{{ stop.name }}</text>
      </g>
    </g>
    <g v-if="walk">
      <g v-for="foot in tokyoWalkGeometry" :key="foot.id" :data-walk-line="foot.id">
        <path v-for="(p,i) in [foot.points,...('spur' in foot && foot.spur ? [foot.spur] : [])]" :key="i" :d="path(p)"
              fill="none" :stroke="day?'#147d60':'#8ce8b9'" stroke-width="2.1" stroke-dasharray="2 5"
              vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
  </g>
</template>
