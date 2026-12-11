<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { homeFloorNeighbors, homeFloorRoute, homeRoom } from '../runtime/home-floor-plan';
import type { ProtagonistId } from '../runtime/dual-protagonists';

const props = defineProps<{
  roomId: string;
  busy: boolean;
  protagonist: ProtagonistId;
  activities?: { id: string; label: string; minutes: number; disabled: boolean }[];
  canCook?: boolean;
  people?: { id: string; name: string }[];
}>();
const emit = defineEmits<{ close: []; street: []; move: [roomId: string]; activity: [id: string]; cook: []; exit: [] }>();
// Authored SVGs ship with the interface, including in the asset-free browser preview.
const drawings = import.meta.glob<string>('../../integration/home-floor-plan/plans/**/*.svg',
  { eager: true, query: '?raw', import: 'default' });
const current = computed(() => homeRoom(props.roomId));
const level = ref('');
const showPeople = ref(false);
const enlarged = ref(false);
watch(() => props.roomId, () => {
  level.value = current.value?.floor.id ?? '';
  showPeople.value = false;
}, { immediate: true });
const floor = computed(() => current.value?.plan.floors.find(item => item.id === level.value));
const drawing = computed(() => {
  const filename = current.value?.plan.id + '-' + level.value + '.svg';
  return drawings['../../integration/home-floor-plan/plans/' + filename] ??
    drawings['../../integration/home-floor-plan/plans/homes/' + filename];
});
const onCurrentFloor = computed(() => level.value === current.value?.floor.id);

function linkedStairs(id: string) {
  const here = homeRoom(id);
  if (here?.room.finish !== 'stair') return [];
  return homeFloorNeighbors(id).flatMap(next => {
    const place = homeRoom(next);
    return place && place.floor.id !== here.floor.id ? [place] : [];
  });
}
const currentStairs = computed(() => linkedStairs(props.roomId));
const targets = computed(() => (floor.value?.rooms ?? []).filter(room => room.id && room.finish !== 'void').map(room => {
  const stairs = linkedStairs(room.id);
  // A two-way landing (e.g. Wakaba 1F) lets the player choose either flight on arrival.
  const destination = stairs.length === 1 ? stairs[0] : undefined;
  const id = destination?.room.id ?? room.id;
  const here = room.id === props.roomId;
  const reachable = !!homeFloorRoute(props.roomId, id, props.protagonist);
  const label = destination ? '楼梯 · 前往 ' + destination.floor.id : room.name;
  return { room, id, here, label, reachable, disabled: props.busy || id === props.roomId || !reachable };
}));

function roomStyle([x, y, w, h]: number[]) {
  const [width, height] = current.value!.plan.extent;
  // Match the negative origin and outer margins of the authored SVG viewBox.
  return { left: (x + 15) / (width + 30) * 100 + '%', top: (y + 14) / (height + 48) * 100 + '%',
    width: w / (width + 30) * 100 + '%', height: h / (height + 48) * 100 + '%' };
}
</script>

<template>
  <section v-if="current && floor" class="floor-plan">
    <div class="floor-page">
      <header class="floor-title">
        <div><small>东京 / 室内地图</small><h1>{{ current.plan.name }}</h1></div>
        <div class="floor-tools">
          <button type="button" class="floor-out" @click="emit('street')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/></svg>
            室外地图 ↗
          </button>
          <button type="button" class="floor-close" aria-label="关闭室内地图" @click="emit('close')">×</button>
        </div>
      </header>
      <nav class="floor-tabs" aria-label="楼层">
        <button v-for="f in current.plan.floors" :key="f.id" type="button" :aria-pressed="f.id === level"
          @click="level = f.id; showPeople = false">{{ f.id }} {{ f.title.replace(/^户内/, '') }}</button>
      </nav>
      <div class="floor-scroll" :class="{ enlarged }">
      <div class="floor-drawing" :style="{ aspectRatio: (current.plan.extent[0] + 30) + '/' + (current.plan.extent[1] + 48) }"
        role="group" :aria-label="current.plan.name + ' ' + floor.id + ' 平面图'">
        <div class="floor-art" aria-hidden="true" v-html="drawing"></div>
        <div v-for="target in targets" :key="target.room.id" class="floor-region"
          :data-here="target.here || undefined" :style="roomStyle(target.room.rect)">
          <button type="button" class="room-target" :data-floor-room="target.room.id" :disabled="target.disabled"
            :aria-label="target.label + (target.here ? '，当前所在' : !target.reachable ? '，私人空间' : '')"
            @click="emit('move', target.id)"><span v-if="!drawing">{{ target.room.name }}</span></button>
          <span v-if="target.here" class="floor-pin" aria-hidden="true"></span>
          <button v-if="target.here && people?.length" type="button" class="floor-person-pin"
            :aria-expanded="showPeople" :aria-label="'查看房内人物，' + people.length + '人'" @click="showPeople = !showPeople">
            {{ people.length > 1 ? people.length : people[0].name.slice(-1) }}
          </button>
        </div>
      </div>
      </div>
      <p class="floor-legend"><span><i v-if="onCurrentFloor"></i>{{ onCurrentFloor ? '你的位置' : '正在查看 ' + level }}</span><span>点击房间移动</span><button type="button" :aria-pressed="enlarged" @click="enlarged = !enlarged">{{ enlarged ? '还原图纸' : '放大图纸' }}</button></p>
      <footer>
        <div class="floor-location">
          <div aria-live="polite"><small>当前所在 · {{ current.floor.id }}</small><h2>{{ current.room.name }}</h2></div>
          <button type="button" class="floor-leave" data-floor-exit :disabled="busy" @click="emit('exit')">离开住宅 ↗</button>
        </div>
        <p class="floor-room-description">{{ current.room.detail }}</p>
        <div v-if="onCurrentFloor && (activities?.length || canCook)" class="floor-activities">
          <button v-for="activity in activities" :key="activity.id" type="button" :data-floor-activity="activity.id"
            :disabled="busy || activity.disabled" @click="emit('activity', activity.id)">
            {{ activity.label }}<small v-if="activity.minutes">{{ activity.minutes }} 分钟</small>
          </button>
          <button v-if="canCook" type="button" data-floor-cook :disabled="busy" @click="emit('cook')">下厨</button>
        </div>
        <p v-if="!onCurrentFloor" class="floor-note">你仍在 {{ current.floor.id }}，点击房间即可前往。</p>
        <div v-if="currentStairs.length > 1" class="floor-flights">
          <button v-for="stair in currentStairs" :key="stair.room.id" type="button" :disabled="busy"
            @click="emit('move', stair.room.id)">前往 {{ stair.floor.id }}</button>
        </div>
        <ul v-if="onCurrentFloor && showPeople && people?.length" class="floor-people">
          <li v-for="person in people" :key="person.id"><span>{{ person.name.slice(-1) }}</span>
            <div><strong>{{ person.name }}</strong><small>{{ current.room.name }}</small></div>
          </li>
        </ul>
      </footer>
    </div>
  </section>
</template>
