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
const matches = computed(() => mapPersonResults(props.state, radar.value, people.value, query.value));
onMounted(() => input.value?.focus({ preventScroll: true }));
</script>

<template>
  <section class="map-person-search" aria-label="人物搜索" @keydown.esc.prevent.stop="emit('close')">
    <div class="map-person-input">
      <input ref="input" v-model="query" type="search" placeholder="输入人物姓名" aria-label="搜索人物姓名">
      <button type="button" aria-label="关闭人物搜索" @click="emit('close')">关闭</button>
    </div>
    <small v-if="!hasQuery && matches.length">附近与已认识的人 · 输入姓名可查找其他人</small>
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
