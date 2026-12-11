<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { academicMajors, getAcademicMajor } from '../runtime/academics';
import { enrollmentMajor, enrollmentStyles } from './academic-enrollment';
import { activeProtagonist, protagonistNames } from '../runtime/protagonist-world';
import AcademicTimetable from './AcademicTimetable.vue';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const dialog = ref<HTMLElement>();
const majorId = ref('');
const attempted = ref(false);
const major = computed(() => getAcademicMajor(majorId.value));
const preview = computed(() => enrollmentMajor(majorId.value));
const ownerName = computed(() => protagonistNames[activeProtagonist(props.model.state)]);
// Optional enrollment art is embedded by Vite; missing images retain a vector placeholder.
const covers = import.meta.glob('../../assets/story-cg/university-enrollment/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const cover = computed(() => covers['../../assets/story-cg/university-enrollment/' + majorId.value + '.webp']);
const detailsOpen = ref(false);
const infoPanel = ref<HTMLElement>();
function selectAndReveal(id: string) {
  selectMajor(id);
  detailsOpen.value = false;
  if (typeof window !== 'undefined' && dialog.value && dialog.value.clientWidth < 680) {
    void nextTick(() => infoPanel.value?.scrollIntoView?.({ block:'start', behavior:'smooth' }));
  }
}

function selectMajor(id: string) {
  if (props.model.busy || majorId.value === id) return;
  majorId.value = id;
  attempted.value = false;
}
function confirm() {
  if (props.model.busy || props.model.switchingProtagonist || !major.value) return;
  attempted.value = true;
  props.actions.dispatch({ type: 'choose_academics', majorId: majorId.value });
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); props.actions.exit(); return; }
  if (event.key !== 'Tab' || !dialog.value) return;
  const controls = [...dialog.value.querySelectorAll<HTMLElement>('button:not(:disabled), summary')].filter(node => node.getClientRects().length);
  if (!controls.length) { event.preventDefault(); return; }
  const active = (dialog.value.getRootNode() as Document | ShadowRoot).activeElement;
  const index = controls.indexOf(active as HTMLElement);
  if ((event.shiftKey && index <= 0) || (!event.shiftKey && (index < 0 || index === controls.length - 1))) {
    event.preventDefault(); controls[event.shiftKey ? controls.length - 1 : 0].focus();
  }
  event.stopPropagation();
}
onMounted(async () => {
  await nextTick();
  dialog.value?.querySelector<HTMLButtonElement>('[data-academic-major]')?.focus({ preventScroll: true });
});
</script>

<template>
  <div class="academic-setup-overlay">
    <section ref="dialog" class="academic-setup enrollment" role="dialog" aria-modal="true" aria-labelledby="academic-setup-title" aria-describedby="academic-setup-description" data-academic-setup @keydown="keydown">
      <header class="academic-setup-heading enrollment-heading">
        <div class="enrollment-masthead"><svg viewBox="0 0 40 44" width="34" height="38" fill="none" aria-hidden="true"><path d="M20 2 37 8v14c0 9-9 16-17 20C12 38 3 31 3 22V8z" stroke="currentColor" stroke-width="1.5"/><path d="m20 9 2.5 8 8 2.5-8 2.5L20 30l-2.5-8-8-2.5 8-2.5z" fill="currentColor"/><path d="M10 31h20" stroke="currentColor"/></svg><div><strong>星见丘大学</strong><small>HOSHIMIGAOKA UNIVERSITY</small></div></div>
        <div class="enrollment-identity"><small>入学登记</small><strong>{{ ownerName }}</strong></div>
        <h1 id="academic-setup-title">选择你的学部</h1>
        <p id="academic-setup-description">从这里开始你的大学生活。</p>
      </header>
      <div class="academic-setup-scroll enrollment-scroll">
        <fieldset class="academic-choices enrollment-choices">
          <legend>九大学部</legend>
          <div class="academic-major-grid enrollment-grid">
            <button v-for="item in academicMajors" :key="item.id" type="button" :style="{'--faculty-accent':enrollmentStyles[item.id].accent}" :data-academic-major="item.id" :aria-pressed="majorId === item.id" :disabled="model.busy || model.switchingProtagonist" @click="selectAndReveal(item.id)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="enrollmentStyles[item.id].icon"/></svg>
              <strong>{{ item.name }}</strong><span class="enrollment-selection-dot" aria-hidden="true"></span>
            </button>
          </div>
        </fieldset>
        <div ref="infoPanel" class="enrollment-preview" :style="{'--faculty-accent':preview?.style.accent ?? '#d1c49c'}">
          <template v-if="preview && major">
            <div class="enrollment-cover" :data-enrollment-cover="major.id">
              <svg class="enrollment-cover-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="preview.style.icon"/></svg>
              <img v-if="cover" :key="cover" :src="cover" alt="" class="enrollment-cover-image" @error="($event.currentTarget as HTMLImageElement).style.display='none'" />
              <div class="enrollment-cover-caption"><small>{{ preview.style.english }}</small><h2>{{ preview.building.name }}</h2></div>
            </div>
            <div class="enrollment-copy">
              <p class="enrollment-tagline">{{ preview.style.tagline }}</p>
              <section class="academic-curriculum-preview enrollment-courses" aria-label="专业课程预览">
                <h3>主修课程</h3>
                <div class="enrollment-subjects"><span v-for="item in major.subjects" :key="item.id" :data-academic-preview-subject="item.id">{{ item.name }}</span></div>
              </section>
              <section class="enrollment-features"><h3>专属体验</h3><div class="enrollment-feature"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10 17h4"/></svg><div><strong>{{ preview.app?.label }} App</strong><p>{{ preview.style.tools }}</p></div></div><div class="enrollment-feature"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 10h6"/></svg><div><strong>{{ preview.building.rooms[2]?.[0] }}</strong><p>{{ preview.building.rooms[3]?.[0] }} · {{ preview.building.teacher }}老师</p></div></div></section>
              <section class="enrollment-jobs" v-if="preview.jobs.length"><h3>专业兼职</h3><article v-for="job in preview.jobs" :key="job.id" class="enrollment-job" :data-enrollment-job="job.id"><div><strong>{{ job.label }}</strong><small v-if="job.requirement">{{ job.requirement }}</small></div><div><b>¥{{ job.payout?.toLocaleString('en-US') }}</b><small>{{ job.minutes }} 分钟 / 次</small></div></article></section>
              <details class="enrollment-details" :key="major.id" :open="detailsOpen" @toggle="detailsOpen=($event.currentTarget as HTMLDetailsElement).open">
                <summary>课程培养目标与每周课表</summary>
                <div class="academic-subject-grid"><article v-for="item in major.subjects" :key="item.id" class="academic-preview-subject"><h3>{{ item.name }}</h3><p>{{ item.description }}</p><ol><li v-for="(goal,index) in item.stageGoals" :key="goal"><span>{{ item.stageTargets[index] }} 点</span>{{ goal }}</li></ol></article></div>
                <AcademicTimetable :major-id="major.id" :day="model.state.clock.day" preview />
                <p class="academic-rule">学习点按时长和当日学习效率结算。图书馆与书店也支持跨专业学习。</p>
              </details>
            </div>
          </template>
          <div v-else class="enrollment-empty">
            <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="36"/><path d="m50 20 6 24 24 6-24 6-6 24-6-24-24-6 24-6z"/><path d="M50 5v9M50 86v9M5 50h9M86 50h9"/></svg>
            <h2>大学生活，由你选择</h2><p>选择一个学部，探索主修课程、校园设施与未来的兼职机会。</p>
          </div>
          <p v-if="attempted && model.notice" class="academic-setup-error" role="alert" data-academic-setup-error>{{ model.notice }}<span>已保留你的选择，可以重试。</span></p>
        </div>
      </div>
      <footer class="academic-setup-footer enrollment-footer">
        <button type="button" class="academic-exit" @click="actions.exit()">退出酒馆</button>
        <div class="enrollment-footer-selection"><small>当前选择</small><strong>{{ preview?.building.name ?? '尚未选择' }}</strong></div>
        <button type="button" class="academic-confirm" data-academic-confirm :disabled="model.busy || model.switchingProtagonist || !major" @click="confirm">{{ attempted && model.notice ? '重试保存并开始' : '确认入学' }} <span aria-hidden="true">→</span></button>
      </footer>
    </section>
  </div>
</template>
