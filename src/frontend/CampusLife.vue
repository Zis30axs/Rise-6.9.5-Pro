<script setup lang="ts">
import { computed } from 'vue';
import type { WorldState } from './types';
import { getAcademicTimetable } from '../runtime/academics';
import { universityRoomIndex } from '../runtime/university-campus';
import { universityTeachingDay, universityTerm } from '../runtime/university-term';
import { gameWeekday } from '../runtime/game-calendar';
import { worldSceneRoster } from '../runtime/world-presence';

const props = defineProps<{state: WorldState}>();
const emit = defineEmits<{write:[text:string]; schedule:[]}>();
const place = computed(() => universityRoomIndex.get(props.state.locationId));
const now = computed(() => props.state.clock.hour * 60 + props.state.clock.minute);
const today = computed(() => {
  const b = place.value?.building;
  if (!b?.major || !universityTeachingDay(props.state.clock.day)) return [];
  return getAcademicTimetable(b.major).filter(l => l.weekday === gameWeekday(props.state.clock.day) &&
    l.locationId === props.state.locationId).sort((a,b) => a.startMinute-b.startMinute);
});
const lesson = computed(() => today.value.find(l => l.endMinute > now.value));
const peer = computed(() => place.value && worldSceneRoster(props.state).find(({person,canTalk}) =>
  canTalk && (person.tags.includes('大学生') || person.protagonistId))?.person);
const prompt = computed(() => {
  const room = place.value;
  if (!room) return;
  const p = peer.value, l = lesson.value;
  if (l && now.value >= l.startMinute && !universityTerm(props.state.clock.day).exams) {
    return { label:'听听课堂讨论', text:`我翻开《${l.subjectName}》的讲义，听听大家正在讨论哪一个问题。` };
  }
  if (p && room.building.id === 'uni-dining')
    return { label:'问问能否同桌', text:`我走到${p.name}桌旁，问旁边的座位有没有人。` };
  if (p && room.building.id === 'uni-clubs')
    return { label:'加入眼前的活动', text:`我和${p.name}打了个招呼，问今天的社团活动有没有我能一起做的事。` };
  if (p && room.index === 3 && room.building.major)
    return { label:'聊聊这次作业', text:`我把笔记摊在桌上，问${p.name}这次作业打算从哪里入手。` };
});
</script>
<template>
  <section v-if="place && (lesson || prompt || place.building.id === 'uni-admin')" class="campus-life" data-campus-life>
    <p v-if="lesson"><strong>{{ lesson.subjectName }}</strong> · {{ lesson.start }}–{{ lesson.end }}<br>{{ lesson.teacher }} · {{ lesson.format }}</p>
    <button v-if="prompt" type="button" @click="emit('write',prompt.text)">{{ prompt.label }} ↗</button>
    <button v-if="place.building.id === 'uni-admin'" type="button" @click="emit('schedule')">查阅本人的课程表 ↗</button>
  </section>
</template>
<style scoped>
.campus-life { padding: .7rem 0; border-bottom: 1px solid currentColor; margin-bottom: .6rem; }
.campus-life p { line-height: 1.55; margin: 0 0 .4rem; }
.campus-life button { color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 6px; padding: .45rem .7rem; font: inherit; cursor: pointer; }
</style>
