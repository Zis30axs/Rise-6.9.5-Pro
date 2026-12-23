<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { universityRoomIndex } from '../runtime/university-campus';
import { homeFloorNeighbors, homeFloorRoute, homeRoom } from '../runtime/home-floor-plan';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import { cityOfLocation } from '../runtime/city';
import { hotelForRoom } from '../runtime/hotels';
import { activeHotelStay } from '../runtime/lodging';
import { hostedHomeVisit } from '../runtime/world-presence';
import type { WorldState } from './types';
import HotelFloorArt from './HotelFloorArt.vue';
import IndoorWalker from './IndoorWalker.vue';
import CampusCorridor from './CampusCorridor.vue';
import { highSchoolAt } from '../runtime/high-schools';
import { doorways, indoorFrame, staircase, type IndoorWalk } from './travel-art/indoor';

const props = defineProps<{
  roomId: string;
  busy: boolean;
  protagonist: ProtagonistId;
  state?: WorldState;
  walk?: IndoorWalk;
  elapsed?: number;
  activities?: { id: string; label: string; minutes: number; disabled: boolean }[];
  canCook?: boolean;
  people?: { id: string; name: string }[];
}>();
const emit = defineEmits<{ close: []; street: []; move: [roomId: string]; activity: [id: string]; cook: []; exit: [] }>();
// Authored SVGs ship with the interface, including in the asset-free browser preview.
const drawings = import.meta.glob<string>('../../integration/home-floor-plan/plans/**/*.svg',
  { eager: true, query: '?raw', import: 'default' });
const current = computed(() => homeRoom(props.roomId));
const hotel = computed(() => hotelForRoom(props.roomId));
const stay = computed(() => hotel.value && props.state ? activeHotelStay(props.state, hotel.value.id) : null);
const visit = computed(() => props.state && hostedHomeVisit(props.state));
const selected = ref('');
const frame = computed(() => props.walk && indoorFrame(props.walk, (props.elapsed ?? 0) / 100));
const level = computed(() => frame.value?.sheet.level ?? selected.value);
const destination = computed(() => props.walk && homeRoom(props.walk.rooms.at(-1)));
const prefix = useId() + '-sheet-';
const showPeople = ref(false);
const enlarged = ref(false);
watch(() => props.roomId, () => {
  selected.value = current.value?.floor.id ?? '';
  showPeople.value = false;
}, { immediate: true });
const floor = computed(() => current.value?.plan.floors.find(item => item.id === level.value));
const drawing = computed(() => {
  const address = current.value?.plan.id;
  const template = address === 'residential-viola' ? 'family'
    : address && ['residential-rokka','residential-arale','residential-nonoka'].includes(address) ? 'studio' : address;
  const filename = template + '-' + level.value + '.svg';
  const svg = drawings['../../integration/home-floor-plan/plans/' + filename] ??
    drawings['../../integration/home-floor-plan/plans/homes/' + filename];
  // A replay and the map beneath it may display the same authored sheet.
  return props.walk ? svg?.replace(/(\bid="|url\(#)([\w-]+)/g, '$1' + prefix + '$2') : svg;
});
const openings = computed(() => {
  const sheet = floor.value;
  if (!sheet) return [];
  return sheet.doors.flatMap(([a, b]) => {
    const one = sheet.rooms.find(r => r.key === a), two = sheet.rooms.find(r => r.key === b);
    return one && two ? doorways(one, two, current.value!.plan.id) : [];
  });
});
const stairs = computed(() => floor.value?.rooms.filter(room => current.value!.plan.stairs.some(pair =>
  pair.includes(room.key)) && room.finish !== 'stair').map(staircase) ?? []);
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
  const reachable = !!homeFloorRoute(props.roomId, id, props.protagonist, stay.value?.hotelId, visit.value);
  const reason = !reachable ? visit.value?.get(id) : null;
  const label = destination ? '楼梯 · 前往 ' + destination.floor.id
    : stay.value && id === hotel.value?.roomId ? stay.value.roomNumber + ' 客房' : room.name;
  return { room, id, here, label, reachable, reason, disabled: props.busy || id === props.roomId || !reachable };
}));

const visitNotice = computed(() => [...new Set(targets.value.map(target => target.reason).filter(Boolean))].join(' '));

function roomStyle([x, y, w, h]: number[]) {
  const [width, height] = current.value!.plan.extent;
  // Match the negative origin and outer margins of the authored SVG viewBox.
  return { left: (x + 15) / (width + 30) * 100 + '%', top: (y + 14) / (height + 48) * 100 + '%',
    width: w / (width + 30) * 100 + '%', height: h / (height + 48) * 100 + '%' };
}
</script>

<template>
  <CampusCorridor v-if="current && walk?.corridor" :walk="walk" :corridor="walk.corridor" :state="state" :elapsed="elapsed ?? 0">
    <slot name="controls" />
  </CampusCorridor>
  <section v-else-if="current && floor" class="floor-plan" :data-walking="walk ? level : undefined">
    <div class="floor-page">
      <header class="floor-title">
        <div><small>{{ cityOfLocation(roomId).name }} / 室内地图</small><h1>{{ current.plan.name }}</h1></div>
        <div v-if="walk" class="floor-tools floor-move-controls"><slot name="controls"/></div>
        <div v-else class="floor-tools">
          <button type="button" class="floor-out" @click="emit('street')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/></svg>
            室外地图 ↗
          </button>
          <button type="button" class="floor-close" aria-label="关闭室内地图" @click="emit('close')">×</button>
        </div>
      </header>
      <nav class="floor-tabs" aria-label="楼层">
        <button v-for="f in current.plan.floors" :key="f.id" type="button" :aria-pressed="f.id === level"
          :disabled="!!walk" @click="selected = f.id; showPeople = false">{{ f.id }} {{ f.title.replace(/^户内/, '') }}</button>
      </nav>
      <div class="floor-scroll" :class="{ enlarged }">
      <div class="floor-drawing" :style="{ aspectRatio: (current.plan.extent[0] + 30) + '/' + (current.plan.extent[1] + 48) }"
        role="group" :aria-label="current.plan.name + ' ' + floor.id + ' 平面图'">
        <HotelFloorArt v-if="hotel" :plan="current.plan" :floor="floor"/>
        <svg v-else-if="!drawing" class="floor-art university-floor-art" :viewBox="[-15,-14,current.plan.extent[0]+30,current.plan.extent[1]+48].join(' ')" aria-hidden="true">
          <g v-for="(space, i) in floor.rooms" :key="space.id" :transform="'translate('+space.rect[0]+','+space.rect[1]+')'">
            <rect :width="space.rect[2]" :height="space.rect[3]" fill="#eae4d5" stroke="#5e665b" stroke-width="3"/>
            <path d="M12,0h32" stroke="#94b9b8" stroke-width="4"/>
            <svg x="8" y="8" :width="space.rect[2]-16" :height="space.rect[3]-16" viewBox="0 0 140 100" preserveAspectRatio="none"
              v-if="space.id === 'uni-gym' || space.id === 'faculty-music-studio' || space.id === 'faculty-law-studio' || space.id === 'study-room' || space.id.startsWith('uni-library-') || space.id.endsWith('-seminar')">
              <g v-if="space.id === 'uni-gym'" stroke="#f7f4e5" fill="#9baea3"><rect x="5" y="6" width="130" height="88"/><path d="M70 6v88M5 26h23v48H5m130-48h-23v48h23" fill="none"/><circle cx="70" cy="50" r="13"/></g>
              <g v-else-if="space.id === 'faculty-music-studio'" fill="#9a8c78"><path d="M6 6h32q13 2 10 12t-22 9v10H6Z"/><rect x="7" y="29" width="19" height="5" fill="#f9f5e7"/><path d="M65 24l8-4 4 8-8 4Zm26 12 9-1 1 9-9 1Zm-50 9 7-6 6 7-7 6Z"/></g>
              <g v-else-if="space.id === 'study-room' || space.id.startsWith('uni-library-')" stroke="#aca188" fill="#d2c6ae"><rect v-for="n in 5" :key="n" :x="5+n*20" y="12" width="8" height="52"/></g>
              <g v-else-if="space.id === 'faculty-law-studio'" fill="#bca98d" stroke="#92816c"><path d="M36 6h68v9H36Z M10 32h26v9H10Z M104 32h26v9h-26Z M22 64h96v5H22Z M22 80h96v5H22Z"/></g>
              <g v-else fill="#c8b99f" stroke="#a9987e"><ellipse cx="70" cy="35" rx="34" ry="16"/><path d="M45 12h13m20 0h13M45 57h13m20 0h13" fill="none" stroke-width="4"/></g>
            </svg>
            <g v-else-if="i === 0" fill="#d2c6ae" stroke="#a49781"><rect v-for="n in 6" :key="n" :x="9+(n%3)*space.rect[2]/4" :y="14+Math.floor((n-1)/3)*17" :width="space.rect[2]/7" height="8" rx="2"/></g>
          </g>
          <g v-for="(door, i) in openings" :key="'door'+i" :transform="'translate('+door.x+' '+door.y+') rotate('+(door.horizontal ? 0 : 90)+')'">
            <path d="M-10 0h20" stroke="#eae4d5" stroke-width="5"/>
            <path d="M-10 0v-17q17 0 20 17" fill="none" stroke="#aca594" stroke-width="1"/>
          </g>
          <g v-for="(landing, i) in stairs" :key="'flight'+i" fill="#eae4d5" stroke="#92978a" :transform="'translate('+(landing.x-12)+' '+(landing.y-13)+')'">
            <rect width="24" height="26"/><path v-for="n in 5" :key="n" :d="'M0,'+(n*4.4)+'h24'"/>
          </g>
        </svg>
        <div v-else class="floor-art" aria-hidden="true" v-html="drawing"></div>
        <div v-for="target in targets" :key="target.room.id" class="floor-region"
          :data-here="!walk && target.here || undefined" :style="roomStyle(target.room.rect)">
          <button type="button" class="room-target" :data-floor-room="target.room.id" :disabled="target.disabled"
            :aria-label="target.label + (target.here ? '，当前所在' : target.reason ? '，' + target.reason : !target.reachable ? (hotel ? '，请先办理入住' : '，私人空间') : '')"
            @click="emit('move', target.id)">
            <span v-if="hotel" class="hotel-room-label">
              <svg v-if="!target.reachable" viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.6">
                <rect x="3" y="7" width="10" height="8" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>
              </svg>
              {{ target.label }}
            </span>
            <span v-else-if="!drawing">{{ target.room.name }}</span>
          </button>
          <span v-if="!walk && target.here" class="floor-pin" aria-hidden="true"></span>
          <button v-if="!walk && target.here && people?.length" type="button" class="floor-person-pin"
            :aria-expanded="showPeople" :aria-label="'查看房内人物，' + people.length + '人'" @click="showPeople = !showPeople">
            {{ people.length > 1 ? people.length : people[0].name.slice(-1) }}
          </button>
        </div>
        <IndoorWalker v-if="frame && walk" :walk="walk" :frame="frame" :extent="current.plan.extent" :state="state"/>
      </div>
      </div>
      <div v-if="walk && destination" class="floor-move-summary">
        <div role="progressbar" aria-label="室内移动" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(elapsed ?? 0)" data-interaction-progress>
          <i :style="{width: (elapsed ?? 0)+'%'}"></i>
        </div>
        <span>{{ walk.edge === 'entry' ? '门口' : current.room.name }}</span>
        <svg viewBox="0 0 30 12" width="30" height="12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 6h26l-6-5m6 5-6 5"/></svg>
        <strong>{{ destination.floor.id }} · {{ walk.edge === 'exit' ? '门口' : destination.room.name }}</strong>
      </div>
      <p v-else class="floor-legend"><span><i v-if="onCurrentFloor"></i>{{ onCurrentFloor ? '你的位置' : '正在查看 ' + level }}</span><span>点击房间移动</span><button type="button" :aria-pressed="enlarged" @click="enlarged = !enlarged">{{ enlarged ? '还原图纸' : '放大图纸' }}</button></p>
      <footer v-if="!walk">
        <p v-if="visitNotice" class="floor-note" role="status">{{ visitNotice }}</p>
        <div class="floor-location">
          <div aria-live="polite"><small>当前所在 · {{ current.floor.id }}</small><h2>{{ current.room.name }}</h2></div>
          <button type="button" class="floor-leave" data-floor-exit :disabled="busy" @click="emit('exit')">{{ hotel ? '走出旅馆' : highSchoolAt(roomId) ? '返回校门' : universityRoomIndex.has(roomId) ? '走出大楼' : '离开住宅' }} ↗</button>
        </div>
        <slot v-if="onCurrentFloor"></slot>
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
