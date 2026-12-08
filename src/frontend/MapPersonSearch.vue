<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { mapPersonDirectory, mapPersonMatches } from './map-person-directory';
import { worldMapRadarPeople } from '../runtime/world-presence';
import type { WorldState } from './types';

const props = defineProps<{
  state: WorldState;
  resolveLocation: (locationId: string) => string | undefined;
}>();
const emit = defineEmits<{ locate: [locationId: string]; close: [] }>();
const query = ref('');
const input = ref<HTMLInputElement>();

const people = computed(() => mapPersonDirectory(props.state, worldMapRadarPeople(props.state), props.resolveLocation));
const matches = computed(() => people.value.filter(person => mapPersonMatches(person, query.value)));
onMounted(() => input.value?.focus({ preventScroll: true }));
</script>

<template>
  <section class="map-person-search" aria-label="人物搜索" @keydown.esc.prevent.stop="emit('close')">
    <div class="map-person-input">
      <input ref="input" v-model="query" type="search" placeholder="输入人物姓名" aria-label="搜索人物姓名">
      <button type="button" aria-label="关闭人物搜索" @click="emit('close')">关闭</button>
    </div>
    <ul v-if="matches.length" class="map-person-results" aria-label="人物搜索结果">
      <li v-for="person in matches" :key="person.id">
        <button v-if="person.locationId" type="button" @click="emit('locate', person.locationId)">
          <strong>{{ person.name }}</strong>
          <small>{{ person.place }}</small>
        </button>
        <div v-else class="map-person-busy"><strong>{{ person.name }}</strong><small>繁忙中</small></div>
      </li>
    </ul>
    <p v-else role="status">{{ people.length ? '没有找到这个名字。' : '此刻没有可定位的人物。' }}</p>
  </section>
</template>
