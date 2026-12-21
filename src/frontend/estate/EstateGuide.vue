<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { estate, estatePin, estatePins, estateRooms, estateZone, estateZones, estatePath, estateRoute, fountainId } from '../../runtime/tsurumaki-estate';
import { nobushi } from '../../runtime/shikine';
import { formatGameNumber } from '../format-game-number';

const props = defineProps<{
  here: string; selected: string; hour: number; minute: number; busy: boolean;
  trip?: { minutes: number; energy: number; fare: number; blocked: string; via: string[] };
}>();
const emit = defineEmits<{ choose: [id: string]; depart: []; close: []; activity: [id: string] }>();
const back = ref<HTMLButtonElement>();
onMounted(() => back.value?.focus({ preventScroll: true }));
const stop = computed(() => estatePin.get(props.selected)!);
const zone = computed(() => estateZone(props.selected)!);
const local = computed(() => estatePins.filter(p => p.zone === zone.value.key));
const task = computed(() => estateRooms.find(r => r.id === props.selected)?.interactions[0]);
const origin = computed(() => estatePin.has(props.here) ? props.here : estate.id);
const itinerary = computed(() => estatePath(origin.value, props.selected) ?? []);
const routeText = computed(() => itinerary.value.map(id => estatePin.get(id)?.short).join(' › '));
const travelMode = computed(() => props.trip?.via.length ? '转程' : (props.here === nobushi.id && props.selected === estate.id) || props.trip?.fare ? '乘车' : '步行');
const pad = (n: number) => String(n).padStart(2, '0');
const minutes = (id:string) => estateRoute(origin.value,id)?.minutes ?? 0;
const eta = computed(() => {
 const arrival = props.hour*60 + props.minute + (props.trip?.minutes ?? 0);
 return (arrival >= 1440 ? '次日 ' : '') + pad(Math.floor(arrival / 60) % 24) + ':' + pad(arrival % 60);
});
const hereName = computed(() => estatePin.get(props.here)?.short);
function select(id: string) { if (!props.busy) emit('choose', id); }
</script>
<template>
 <section class="estate-guide" aria-label="弦卷家游园" :data-zone="zone.key" @keydown.esc.stop.prevent="emit('close')">
  <header class="eg-head">
   <button ref="back" type="button" @click="emit('close')">‹ 式根岛地图</button>
   <strong>弦卷家</strong><time>{{ pad(hour) }}:{{ pad(minute) }}</time>
  </header>
  <div class="eg-page">
   <div class="eg-book">
    <section class="eg-stops">
     <div class="eg-index"><b>游园手册</b><span>6 区　30 处</span></div>
     <nav class="eg-zones" aria-label="选择园区">
      <button v-for="z in estateZones" :key="z.key" type="button" :aria-pressed="z.key === zone.key" :disabled="busy"
              @click="select(estateZone(here)?.key === z.key ? here : z.hub)">{{ z.name }}</button>
     </nav>
     <nav class="eg-places" :aria-label="zone.name">
      <button v-for="(p,i) in local" :key="p.id" type="button" :aria-pressed="selected === p.id" :disabled="busy" @click="select(p.id)">
       <i>{{ pad(i+1) }}</i><b>{{ p.short }}</b>
       <span v-if="here === p.id" class="eg-current">当前</span>
       <span v-else-if="!hereName">{{ p.id === estate.id ? '入口' : '入园后 ' + minutes(p.id) + ' 分钟' }}</span>
       <span v-else>{{ minutes(p.id) }} 分钟</span>
      </button>
     </nav>
    </section>
    <section class="eg-entry" aria-live="polite">
     <div class="eg-index"><b>{{ zone.name }}</b><span>{{ selected === here ? '当前位置' : '目的地' }}</span></div>
     <h3>{{ stop.short }}</h3>
     <p>{{ stop.desc }}</p>
     <div v-if="task" class="eg-task"><b>{{ selected === here ? '此处' : '到达后' }}</b>{{ task.label }} · {{ task.minutes }} 分钟</div>
     <div v-else class="eg-task"><b>接驳巴士</b>野伏港 · 换乘高速船返回竹芝</div>
     <div class="eg-route" v-if="selected !== here">
      <div v-if="trip?.via.length">途经 {{ trip.via.join(' › ') }}</div>
      <div v-if="itinerary.length">{{ hereName ? '' : '入园后　' }}{{ routeText }}</div>
      <div v-if="trip && !trip.blocked" class="eg-cost">{{ eta }} 抵达　精力 −{{ formatGameNumber(trip.energy) }}　{{ trip.fare ? '¥' + trip.fare : '免费' }}</div>
      <div v-else>{{ trip?.blocked || '请先到正门' }}</div>
     </div>
     <div class="eg-foot">
      <button v-if="selected !== estate.id" type="button" :disabled="busy" @click="select(estate.id)">正门</button>
      <button v-if="hereName && selected !== here && here !== estate.id" type="button" :disabled="busy" @click="select(here)">当前位置</button>
      <button v-else-if="selected === here && here === estate.id" type="button" @click="emit('close')">返回地图</button>
      <button v-if="here === selected && task" class="eg-go" type="button" :disabled="busy" @click="emit('activity',task.id)">{{ task.label }}</button>
      <button v-else-if="here === selected" class="eg-go" type="button" :disabled="busy" @click="select(fountainId)">去喷泉庭院 ›</button>
      <button v-else class="eg-go" type="button" :disabled="busy || !trip || !!trip.blocked" @click="emit('depart')">
       {{ !trip || trip.blocked ? '暂不可达' : travelMode + '前往 · ' + trip.minutes + ' 分钟' }}
      </button>
     </div>
    </section>
   </div>
  </div>
 </section>
</template>
