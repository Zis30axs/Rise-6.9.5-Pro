<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { canVisitHomeRoom, homeRoom } from '../runtime/home-floor-plan';
import type { ProtagonistId } from '../runtime/dual-protagonists';

const props = defineProps<{ roomId: string; busy: boolean; protagonist: ProtagonistId }>();
const emit = defineEmits<{ close: []; street: []; move: [roomId: string]; exit: [] }>();
const drawings = import.meta.glob<string>('../../integration/home-floor-plan/plans/{wakaba,chihaya,nagasaki,amaori}-*.svg',
  { eager: true, query: '?inline', import: 'default' });
const current = computed(() => homeRoom(props.roomId));
const level = ref('');
watch(current, room => { level.value = room?.floor.id ?? ''; }, { immediate: true });
const floor = computed(() => current.value?.plan.floors.find(item => item.id === level.value));
const drawing = computed(() => drawings['../../integration/home-floor-plan/plans/' + current.value?.plan.id + '-' + level.value + '.svg']);
const canMove = (id: string) => !props.busy && id !== props.roomId && canVisitHomeRoom(id, props.protagonist);

function roomStyle([x, y, w, h]: number[]) {
  const [width, height] = current.value!.plan.extent;
  // All drawings include a 15-unit side margin, 14 above, and 34 below.
  return { left: (x+15)/(width+30)*100+'%', top: (y+14)/(height+48)*100+'%',
    width: w/(width+30)*100+'%', height: h/(height+48)*100+'%' };
}
</script>

<template>
  <section v-if="current && floor" class="floor-plan">
    <header class="floor-title">
      <div><small>室内地图</small><h1>{{ current.plan.name }}</h1></div>
      <div class="floor-controls">
        <button type="button" @click="emit('street')">室外地图</button>
        <button type="button" aria-label="关闭室内地图" @click="emit('close')">×</button>
      </div>
    </header>
    <nav class="floor-controls" aria-label="楼层">
      <button v-for="f in current.plan.floors" :key="f.id" type="button" :aria-pressed="f.id === level" @click="level = f.id">{{ f.id }} · {{ f.title }}</button>
    </nav>
    <div class="floor-drawing">
      <img :src="drawing" :alt="current.plan.name + ' ' + floor.id + ' 平面图'" draggable="false">
      <button v-for="room in floor.rooms" :key="room.key" type="button" class="room-target"
        :data-here="room.id === roomId || undefined" :disabled="!canMove(room.id)"
        :aria-label="room.name + (room.id === roomId ? '，当前位置' : canVisitHomeRoom(room.id, protagonist) ? '' : '，私人空间')"
        :style="roomStyle(room.rect)" @click="emit('move', room.id)" />
    </div>
    <footer>
      <p class="floor-current">当前位置 · {{ current.floor.id }} {{ current.room.name }}</p>
      <div class="floor-controls">
        <button v-for="room in floor.rooms" :key="room.key" type="button" :data-floor-room="room.id"
          :disabled="!canMove(room.id)" @click="emit('move', room.id)">
          {{ room.name }}{{ !canVisitHomeRoom(room.id, protagonist) ? ' · 私人' : '' }}
        </button>
        <button v-if="current.room.key === 'entry'" type="button" data-floor-exit :disabled="busy" @click="emit('exit')">出门 ↗</button>
      </div>
    </footer>
  </section>
</template>
