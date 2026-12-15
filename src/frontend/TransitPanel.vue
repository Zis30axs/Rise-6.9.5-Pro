<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getTransitRoutes, transitVehicles, type TransitStop } from '../runtime/transit';
import { getNovelTravelQuote, getNovelWalkQuote } from '../runtime/model';
import type { ShellModel } from './types';
import { formatGameNumber } from './format-game-number';

const props = defineProps<{ model: ShellModel; stop: TransitStop | null; approachStop?: TransitStop | null }>();
const emit = defineEmits<{ ride: [vehicleId: 'btr82a' | 'zbd04a', stopId: string]; approach: [] }>();
const selectedVehicle = ref<'btr82a' | 'zbd04a'>(props.stop?.id === 'downtown' ? 'zbd04a' : 'btr82a');
watch(() => props.stop?.id, id => { if (id === 'downtown') selectedVehicle.value = 'zbd04a'; });
const routes = computed(() => props.stop ? getTransitRoutes(props.stop.id, selectedVehicle.value) : []);
const vehicleName = computed(() => transitVehicles.find(vehicle => vehicle.id === selectedVehicle.value)?.label ?? '都营巴士');
const approach = computed(() => props.stop ? null : props.approachStop
  ? getNovelWalkQuote(props.model.state, props.approachStop.locationId)
  : getNovelTravelQuote(props.model.state, 'bus-stop'));
</script>

<template>
  <section class="transit-panel" aria-label="东京城市交通" data-transit-panel>
    <header><small>城市接驳</small><h2>{{ stop ? stop.label : '从公交站出发' }}</h2><p>搭乘都营巴士或东京Metro线路，在高田、杂司谷、池袋与目白之间出行。</p></header>
    <template v-if="stop">
      <fieldset class="transit-vehicle-picker"><legend>选择车辆</legend><button v-for="vehicle in transitVehicles" :key="vehicle.id" :data-transit-vehicle="vehicle.id" :aria-pressed="selectedVehicle === vehicle.id" :disabled="model.busy" @click="selectedVehicle = vehicle.id">{{ vehicle.label }}</button></fieldset>
      <div class="transit-routes"><button v-for="route in routes" :key="route.stop.id" :data-transit-target="route.stop.id" :disabled="model.busy || model.state.player.balance < route.fare" @click="emit('ride', selectedVehicle, route.stop.id)"><span><strong>{{ route.stop.id === 'home' ? '回家 · 居住区' : route.stop.label }}</strong><small>{{ vehicleName }} · {{ route.minutes }} 分钟 · ¥{{ route.fare }}</small></span><span>{{ model.state.player.balance < route.fare ? '余额不足' : '乘车 ↗' }}</span></button></div>
      <p class="transit-note">确认乘车后扣除车费并推进车程，到站后可以继续在附近活动。部分线路跨区直达；住宅、店铺和步道从附近站点下车后步行。</p>
    </template>
    <template v-else-if="approach">
      <p class="transit-empty">{{ approachStop ? '先步行到车站，再选择班次。' : '按已知路线前往高田接驳站，精力不足仍可出发。' }}</p>
      <button class="transit-approach" data-transit-approach :disabled="model.busy || !!approach.blockedReason" @click="emit('approach')">前往{{ approachStop?.label ?? '高田接驳站' }} <small>{{ approach.minutes }} 分钟 · 精力 −{{ formatGameNumber(approach.energyCost) }}<template v-if="approach.fare"> · 车费 ¥{{ approach.fare }}</template></small></button>
      <p v-if="approach.blockedReason" class="transit-empty">{{ approach.blockedReason }}</p>
    </template>
    <footer><span>余额 ¥{{ model.state.player.balance.toFixed(2) }}</span><span>乘车不会自动发送对话</span></footer>
  </section>
</template>
