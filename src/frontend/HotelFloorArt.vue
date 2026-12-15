<script setup lang="ts">
import { computed, useId } from 'vue';
import type { HomeRoom } from '../runtime/home-floor-plan';

const props = defineProps<{ plan: HomeRoom['plan']; floor: HomeRoom['floor'] }>();
const prefix = useId();
const mirrored = computed(() => props.floor.rooms.find(room => room.key === 'entry')!.rect[0] > 0);
function placement([x, y, w]: number[]) {
  return mirrored.value ? `translate(${x + w},${y}) scale(-1,1)` : `translate(${x},${y})`;
}
</script>

<template>
  <svg class="floor-art hotel-floor-art" aria-hidden="true"
    :viewBox="[-15, -14, plan.extent[0] + 30, plan.extent[1] + 48].join(' ')">
    <defs>
      <pattern :id="prefix+'-hotel-planks'" width="54" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 0h54M0 8h54M13 0v8m26 0v8" fill="none" stroke="#bdac8f" stroke-width=".45"/>
      </pattern>
      <pattern :id="prefix+'-hotel-tile'" width="11" height="11" patternUnits="userSpaceOnUse">
        <path d="M0 11V0h11" fill="none" stroke="#7a988d" stroke-width=".55"/>
      </pattern>
    </defs>
    <g v-for="space in floor.rooms" :key="space.id" :transform="placement(space.rect)"
      stroke="#8c826f" stroke-width="1" stroke-linejoin="round" fill="none">
      <rect :width="space.rect[2]" :height="space.rect[3]" stroke="#51584e" stroke-width="4"
        :fill="space.key === 'bath' ? '#dce6e2' : space.key === 'entry' ? '#dedbcf' : '#ece1cf'"/>
      <rect x="2" y="2" :width="space.rect[2]-4" :height="space.rect[3]-4" opacity=".7" stroke="none"
        :fill="space.key === 'guest' ? 'url(#'+prefix+'-hotel-planks)' : 'url(#'+prefix+'-hotel-tile)'"/>
      <g v-if="space.key === 'entry'">
        <!-- Reception desk, clerk's chair and seats facing the entrance. -->
        <rect x="43" y="9" width="21" height="17" rx="4" fill="#9caba1"/>
        <path d="M12 10h15v22h62v16H12Z" fill="#bda588"/>
        <path d="M13 44h75m-64-3h15m-7 0v-5" stroke="#756149"/>
        <rect x="22" y="33" width="20" height="4" rx="1" fill="#64685d"/>
        <circle cx="78" cy="39" r="3" fill="#ffebbf"/>
        <rect x="6" y="97" width="23" height="48" rx="4" fill="#99aca0"/>
        <path d="M12 101h16m-16 20h16m-16 20h16m-16-40v40" stroke="#667b70"/>
        <circle cx="44" cy="121" r="10" fill="#d5bb92"/>
        <path d="M66 156h24" stroke="#dedbcf" stroke-width="5"/>
        <path d="M66 156v-24a24 24 0 0 1 24 24M78 180v-15m-4 5 4-5 4 5"/>
      </g>
      <g v-else-if="space.key === 'guest'">
        <!-- Window, wardrobe, writing desk and bed. -->
        <path d="M28 0h64" stroke="#a3c9c9" stroke-width="5"/>
        <path d="M28 0h64" stroke="#fbffff" stroke-width="2"/>
        <rect x="6" y="12" width="16" height="46" rx="1" fill="#ceb597"/>
        <rect x="24" y="27" width="15" height="15" rx="3" fill="#d5c4ad"/>
        <rect x="75" y="5" width="54" height="59" rx="2" fill="#faf6e9"/>
        <rect v-for="x in [80, 104]" :key="x" :x="x" y="9" width="20" height="11" rx="3" fill="#f1eee5"/>
        <path d="M76 24h52v39H76Z" fill="#d0d7cb"/>
        <path d="M76 51h52v8H76Z" fill="#9f8979"/>
        <path d="M64 151v-16h60v16Zm30-16v16" fill="#cbb396"/>
        <path d="M0 96v24" stroke="#ebe2d3" stroke-width="5"/>
        <path d="M0 96a24 24 0 0 1 24 24H0"/>
      </g>
      <g v-else stroke="#869994">
        <rect x="7" y="7" width="62" height="27" rx="3" fill="#f8f9f0"/>
        <rect x="11" y="10" width="54" height="21" rx="9"/>
        <circle cx="55" cy="20" r="2"/>
        <path d="M42 126v-20h27v20Z" fill="#c4d7d0"/>
        <ellipse cx="55" cy="116" rx="9" ry="6" fill="#faf9f0"/>
        <path d="M0 83v22" stroke="#dce6e2" stroke-width="5"/>
        <path d="M0 83a22 22 0 0 1 22 22H0"/>
      </g>
    </g>
  </svg>
</template>
