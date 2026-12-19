<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { mapPersonDirectory, mapPersonResults } from './map-person-directory';
import { worldMapRadarPeople } from '../runtime/world-presence';
import type { WorldState } from './types';

const props = defineProps<{
  state: WorldState;
  resolveLocation: (locationId: string) => string | undefined;
}>();
const emit = defineEmits<{ locate: [locationId: string, personId: string]; close: [] }>();
const query = ref('');
const input = ref<HTMLInputElement>();

const radar = computed(() => worldMapRadarPeople(props.state));
const people = computed(() => mapPersonDirectory(props.state, radar.value, props.resolveLocation));
const hasQuery = computed(() => Boolean(query.value.trim()));
const browsable=ref(false);
const publicPeople=computed(()=>people.value.filter(row=>row.locationId && row.activity));
const matches = computed(() => browsable.value && !hasQuery.value ? publicPeople.value
  : mapPersonResults(props.state, radar.value, people.value, query.value));
onMounted(() => input.value?.focus({ preventScroll: true }));
</script>

<template>
  <section class="map-person-search" aria-label="人物搜索" @keydown.esc.prevent.stop="emit('close')">
    <div class="map-person-input">
      <input ref="input" v-model="query" type="search" placeholder="输入人物姓名" aria-label="搜索人物姓名">
      <button type="button" aria-label="关闭人物搜索" @click="emit('close')">关闭</button>
    </div>
    <div v-if="!hasQuery" class="people-views">
      <button type="button" :aria-pressed="!browsable" @click="browsable=false">附近与熟人</button>
      <button type="button" :aria-pressed="browsable" @click="browsable=true">公开活动 · {{ publicPeople.length }}</button>
    </div>
    <ul v-if="matches.length" class="map-person-results" aria-label="人物搜索结果">
      <li v-for="person in matches" :key="person.id">
        <button v-if="person.locationId" type="button" @click="emit('locate', person.locationId, person.id)">
          <strong>{{ person.name }}</strong>
          <small>{{ person.place }}</small>
          <small v-if="person.activity">{{ person.activity }}</small>
        </button>
        <div v-else class="map-person-busy"><strong>{{ person.name }}</strong><small>{{ person.status }}</small></div>
      </li>
    </ul>
    <p v-else role="status">{{ hasQuery ? '没有找到这个名字。' : '这里暂无推荐人物。可以输入姓名查找。' }}</p>
  </section>
</template>

<style scoped>
.people-views { display:flex; gap:5px; padding:3px 0 7px; }
.people-views button {flex:1; border:0; padding:7px 2px; border-radius:8px; background:#74838a15; color:inherit; font-size:12px}
.people-views button[aria-pressed=true] {background:#246a60;color:white}
</style>
