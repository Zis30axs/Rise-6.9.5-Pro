<script setup lang="ts">
import { computed } from 'vue';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME, homeFloorNeighbors } from '../runtime/home-floor-plan';

const props = defineProps<{ roomId: string; busy: boolean; bedroomAllowed: boolean }>();
const emit = defineEmits<{ close: []; move: [roomId: string]; exit: [] }>();
const rooms = [
  { id: SOYO_FOYER, label: '玄关', x: 75, y: 215, w: 95, h: 95, lx: 122, ly: 267 },
  { id: SOYO_HOME, label: '客餐厅', x: 170, y: 54, w: 244, h: 256, lx: 292, ly: 204 },
  { id: SOYO_BEDROOM, label: '素世的卧室', x: 466, y: 54, w: 182, h: 159, lx: 557, ly: 155 },
];
const neighbors = computed(() => homeFloorNeighbors(props.roomId));
const canMove = (id: string) => !props.busy && neighbors.value.includes(id) &&
  (id !== SOYO_BEDROOM || props.bedroomAllowed);
const labels = computed(() => rooms.filter(room => neighbors.value.includes(room.id)));
</script>

<template>
  <section class="floor-plan">
    <header class="floor-title">
      <div><small>室内平面</small><h1>长崎家</h1></div>
      <button type="button" aria-label="关闭室内地图" @click="emit('close')">×</button>
    </header>
    <div class="drawing">
      <svg viewBox="28 4 660 338" role="img" aria-label="长崎家复式户型：一楼是玄关与客餐厅，楼梯通往二楼卧室">
        <g class="rooms">
          <rect v-for="room in rooms" :key="room.id" :class="{ here: room.id === roomId }"
            :x="room.x" :y="room.y" :width="room.w" :height="room.h" />
        </g>
        <g class="furniture">
          <path d="M195 57h193m-193 6h193M192 110h53v62h-53z M198 114h41v53h-41z M302 69h97v28h-97z M299 220h54v45h-54z M310 215v-7h32v7m-32 54v7h32v-7 M380 228h34m-34 8h34m-34 8h34m-34 8h34m-34 8h34m-34 8h34m-34 8h34m-34 8h34 M380 226v59m17-5v-50 m-4 5 4-5 4 5 M479 72h58v65h-58z M484 75h47v17h-47z M586 66h48v28h-48z M83 225h48v19H83z"/>
        </g>
        <g class="walls">
          <path d="M75 274v-59h95V54h244v256H75v-11 M170 215v19m0 28v48 M466 184V54h182v159H466v-5" />
        </g>
        <path class="door" d="M75 299h25a25 25 0 0 0-25-25 M170 262h28a28 28 0 0 0-28-28 M466 208h24a24 24 0 0 0-24-24" />
        <path class="stairs" d="M406 256h39v-60h21" />
        <text x="75" y="126" class="floor-label">1F</text>
        <text x="466" y="41" class="floor-label">2F</text>
        <text v-for="room in rooms" :key="room.id" :x="room.lx" :y="room.ly" text-anchor="middle">{{ room.label }}</text>
        <circle v-for="room in rooms.filter(room => room.id === roomId)" :key="room.id"
          class="position" :cx="room.lx" :cy="room.ly+20" r="5" />
      </svg>
      <button v-for="room in rooms.filter(room => canMove(room.id))" :key="room.id"
        class="room-target" type="button" :aria-label="'前往' + room.label"
        :style="{ left: (room.x-28)/6.6+'%', top: (room.y-4)/3.38+'%', width: room.w/6.6+'%', height: room.h/3.38+'%' }"
        @click="emit('move', room.id)" />
    </div>
    <footer class="floor-actions">
      <span class="current"><i/> {{ rooms.find(room => room.id === roomId)?.label }}</span>
      <button v-for="room in labels" :key="room.id" type="button" :data-floor-room="room.id"
        :disabled="!canMove(room.id)" @click="emit('move', room.id)">{{ room.label }}{{ room.id === SOYO_BEDROOM && !bedroomAllowed ? ' · 私人' : ' ↗' }}</button>
      <button v-if="roomId === SOYO_FOYER" type="button" data-floor-exit :disabled="busy" @click="emit('exit')">出门 ↗</button>
    </footer>
  </section>
</template>
