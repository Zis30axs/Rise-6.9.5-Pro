<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, useId, watch } from 'vue';
import { homeRoom } from '../runtime/home-floor-plan';
import type { WorldState } from './types';
import { corridorFrame, corridorLayout } from './travel-art/corridor';
import type { IndoorWalk } from './travel-art/indoor';
import type { Corridor } from './travel-art/campus';
import { schoolArt } from './travel-art/cast';
import IndoorFigure from './IndoorFigure.vue';
import CorridorBackdrop from './CorridorBackdrop.vue';

const props = defineProps<{ walk: IndoorWalk; corridor: Corridor; state?: WorldState; elapsed: number }>();
const svg = ref<SVGSVGElement>();
const uid = 'uc-hall-' + useId();
const layout = computed(() => corridorLayout(props.walk));
const frame = computed(() => corridorFrame(props.walk, layout.value, props.elapsed / 100));
const uniforms = computed(() => schoolArt(props.corridor.school, props.corridor.students, props.corridor.minutes));
const classmates = computed(() => {
  const { length, rise, stairs, leftward } = layout.value;
  const t = leftward ? 1 - frame.value.x / length : frame.value.x / length;
  return uniforms.value.slice(0, 2).map((figure, i) => {
    // The classmates stay on separate stretches of level floor. Nobody
    // walks through the stairs, and the hero keeps the foreground lane.
    const right = i === 1, endX = right ? length + 145 : -145;
    const moving = right === leftward;
    const travel = moving ? Math.min(1, t / .78) : 1;
    const stride = Math.sin(travel * Math.PI * (stairs ? 13 : 9));
    const x = endX + (right ? 1 : -1) * (travel - 1) * (stairs ? 307 : 290);
    const y = (right ? -rise : 0) - 28;
    return { id: figure.id, x, y, lift: -3.1 * stride * stride, flip: right && travel !== 1,
      pose: travel === 1 ? 'front' : 'side', src: travel === 1 ? figure.front : figure.side };
  });
});
const sheet = computed(() => frame.value.plan.sheet);
const plan = computed(() => homeRoom(props.walk.rooms[0])!.plan);
const floor = computed(() => plan.value.floors.find(f => f.id === sheet.value.level)!);
const line = computed(() => sheet.value.points.map(p => p.x + ',' + p.y).join(' '));
const ratio = ref(1.6);
const camera = computed(() => {
  const span = Math.min(1450, Math.max(454, ratio.value * 720));
  const depth = span / ratio.value;
  const { x, facing, cameraY } = frame.value;
  const lead = Math.sin(x / layout.value.length * Math.PI) * 31 * facing;
  return [x + lead - span / 2, cameraY - depth * (ratio.value < .9 ? .646 : .704), span, depth].join(' ');
});
let observer: ResizeObserver | undefined;
function seek() {
  svg.value?.pauseAnimations?.();
  svg.value?.setCurrentTime?.(frame.value.phase);
}
onMounted(() => {
  const resize = () => {
    const rect = svg.value?.getBoundingClientRect();
    if (rect?.width && rect.height) ratio.value = rect.width / rect.height;
  };
  resize();
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(resize);
    observer.observe(svg.value!);
  }
  seek();
});
watch(() => frame.value.phase, seek, { flush: 'post' });
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <section class="campus-corridor" :data-walking="sheet.level" :data-campus="corridor.school"
    :data-threshold="walk.edge" :data-light="corridor.phase">
    <svg ref="svg" class="corridor-panorama" :data-traveler="walk.actor" :data-level="sheet.level"
      :data-front="frame.front" :viewBox="camera" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <CorridorBackdrop :layout="layout" :corridor="corridor" :uid="uid"/>
      <g v-for="student in classmates" :key="student.id" :data-student="student.id" :data-view="student.pose"
        :transform="'translate('+student.x+' '+student.y+')'" opacity=".93">
        <ellipse rx="41" ry="6" :fill="'url(#'+uid+'-shade)'"/>
        <image :href="student.src" x="-152" y="-396" width="304" height="400"
          :transform="'translate(0 '+student.lift+') scale('+(student.flip ? -.413 : .413)+' .413)'"/>
      </g>
      <g data-floor-traveler :transform="'translate(' + frame.x + ' ' + frame.y + ')'">
        <ellipse rx="67" ry="9" :fill="'url(#'+uid+'-shade)'"/>
        <ellipse rx="34" ry="2.4" fill="#2e334c" opacity=".27"/>
        <IndoorFigure :actor="walk.actor" :height="237" :phase="frame.phase" :state="state"
          :arrived="frame.front" :facing="frame.facing"/>
      </g>
      <g v-if="layout.stairs" :transform="'translate('+layout.left+' 0)'" data-flight-rail>
        <path d="M-12 11L320 -179v210h-332Z" fill="#2b495a" opacity=".14"/>
        <path d="M-16 -53 L324 -247" stroke="#273c46" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M-16 -56 L324 -250" stroke="#eec99f" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g v-for="i in 5" :key="i" :transform="'translate('+((i-1)*77)+' '+(-(i-1)*44)+')'">
          <path d="M0 -61V9" stroke="#354955" stroke-width="5"/><path d="M-2 -61V9" stroke="#e8d9b9" stroke-width="1"/>
        </g>
      </g>
    </svg>
    <div class="corridor-hud">
      <div class="corridor-mast">
        <div class="corridor-identity">
          <span>{{ corridor.name }}</span>
          <strong>{{ corridor.building }}</strong>
        </div>
        <div class="floor-move-controls"><slot/></div>
      </div>
      <div class="corridor-caption">
        <div class="corridor-label">
          <span>{{ layout.leftward ? layout.rightLevel : layout.leftLevel }} · {{ corridor.from }}</span>
          <strong><svg width="24" height="13" viewBox="0 0 30 13" aria-hidden="true"><path d="M1 7H28L21 1M28 7L21 12" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
            {{ layout.leftward ? layout.leftLevel : layout.rightLevel }} · {{ corridor.to }}</strong>
        </div>
        <div class="corridor-locator">
          <b>{{ sheet.level }}</b>
          <svg :viewBox="[-5,-5,plan.extent[0]+10,plan.extent[1]+10].join(' ')" aria-hidden="true">
            <g v-for="room in floor.rooms" :key="room.key">
              <rect v-if="room.id" :x="room.rect[0]" :y="room.rect[1]" :width="room.rect[2]" :height="room.rect[3]"
                :fill="walk.rooms.includes(room.id) ? '#aadbd842' : '#ecf0fc16'" stroke="#f7f4e4af" stroke-width="2.5"/>
            </g>
            <polyline :points="line" stroke="#f0f7ff" stroke-width="5" stroke-linecap="round" fill="none" stroke-dasharray="3 10"/>
            <polyline :points="line" stroke="#fee2a5" stroke-width="6" fill="none" stroke-linejoin="round"
              :stroke-dasharray="frame.plan.walked + ' ' + (frame.plan.distance + 1)"/>
            <circle :cx="frame.plan.point.x" :cy="frame.plan.point.y" r="12" stroke="#163841" stroke-width="4" fill="#ffdf91"/>
          </svg>
        </div>
        <div class="corridor-track" role="progressbar" aria-label="室内移动" aria-valuemin="0" aria-valuemax="100"
          :aria-valuenow="Math.round(elapsed)" data-interaction-progress>
          <i :style="{ width: elapsed + '%' }"></i>
        </div>
      </div>
    </div>
  </section>
</template>
