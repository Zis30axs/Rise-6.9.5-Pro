<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { academicMajors, getAcademicMajor } from '../runtime/academics';
import AcademicTimetable from './AcademicTimetable.vue';
import { enrollmentPreview, presentationFor } from './academic-enrollment';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const dialog = ref<HTMLElement>();
const majorId = ref('');
const attempted = ref(false);
const showCurriculum = ref(false);
const failedArt = ref<Record<string, boolean>>({});
// Optional enrollment-specific art is embedded by the same offline build as other CGs.
const artFiles = import.meta.glob<string>('../../assets/story-cg/academic-selection/*.webp', { eager: true, query: '?inline', import: 'default' });
const preview = computed(() => enrollmentPreview(majorId.value, props.model.state.clock));
const art = computed(() => {
  if (!majorId.value || failedArt.value[majorId.value]) return '';
  return artFiles['../../assets/story-cg/academic-selection/' + majorId.value + '.webp'] || '';
});
const major = computed(() => getAcademicMajor(majorId.value));
const ownerName = computed(() => protagonistName(props.model.state, activeProtagonist(props.model.state)));
function selectMajor(id: string) {
  if (props.model.busy || majorId.value === id) return;
  majorId.value = id;
  attempted.value = false;
  showCurriculum.value = false;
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
        <div><small>星见丘大学 · 入学登记</small><h1 id="academic-setup-title">选择你的学部</h1><p id="academic-setup-description">从这里开始{{ ownerName }}的大学生活。</p></div>
        <div class="enrollment-owner"><span>入学者</span><strong>{{ ownerName }}</strong></div>
      </header>
      <div class="academic-setup-scroll enrollment-body">
        <fieldset class="academic-choices enrollment-picker">
          <legend>学部一览 <small>9 个学部</small></legend>
          <div class="academic-major-grid enrollment-grid">
            <button v-for="item in academicMajors" :key="item.id" type="button" :data-academic-major="item.id"
              :aria-pressed="majorId === item.id" :disabled="model.busy || !!model.switchingProtagonist" :style="{'--faculty-accent':presentationFor(item.id).accent}" @click="selectMajor(item.id)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="presentationFor(item.id).icon"/></svg>
              <strong>{{ item.name }}</strong><span class="enrollment-selected" aria-hidden="true">{{ majorId === item.id ? '✓' : '' }}</span>
            </button>
          </div>
          <p class="enrollment-picker-note">各学部拥有独立课程、教学空间和专业兼职。</p>
        </fieldset>
        <section v-if="preview" class="enrollment-detail" :style="{'--faculty-accent':preview.presentation.accent}" :aria-label="preview.faculty.name">
          <div class="enrollment-hero" :data-major-art="majorId">
            <img v-if="art" :src="art" alt="" @error="failedArt[majorId] = true" />
            <svg v-else class="enrollment-hero-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="preview.presentation.icon"/></svg>
            <div class="enrollment-hero-copy"><small>{{ preview.presentation.en }}</small><h2>{{ preview.faculty.name }}</h2><p>{{ preview.presentation.line }}</p></div>
          </div>
          <div class="enrollment-detail-body">
            <section class="enrollment-section"><h3>主修课程</h3>
              <div class="enrollment-courses"><span v-for="subject in preview.major.subjects" :key="subject.id" :data-academic-preview-subject="subject.id">{{ subject.name }}</span></div>
            </section>
            <section class="enrollment-section enrollment-features"><div><h3>专业手机应用</h3><strong>{{ preview.major.name }} App</strong><p>{{ preview.presentation.tools }}</p></div>
              <div><h3>特色设施</h3><strong>{{ preview.faculty.rooms[2]?.[0] }}</strong><p>{{ preview.faculty.rooms[2]?.[2] }} · {{ preview.faculty.rooms[3]?.[0] }}</p></div>
            </section>
            <section v-if="preview.jobs.length" class="enrollment-section"><h3>职业发展 · 专业兼职</h3>
              <article v-for="job in preview.jobs" :key="job.id" class="enrollment-job"><div><strong>{{ job.label }}</strong><p>{{ job.place }}<template v-if="job.requirement"> · {{ job.requirement }}</template></p></div>
                <div class="enrollment-job-pay"><strong>¥{{ job.payout.toLocaleString('zh-CN') }}</strong><small>{{ job.minutes }} 分钟</small></div></article>
            </section>
            <button type="button" class="enrollment-disclosure" :aria-expanded="showCurriculum" @click="showCurriculum = !showCurriculum">课程详情与每周课表 <span aria-hidden="true">{{ showCurriculum ? '−' : '+' }}</span></button>
            <div v-if="showCurriculum" class="enrollment-expanded">
              <div class="academic-subject-grid"><article v-for="item in preview.major.subjects" :key="item.id" class="academic-preview-subject"><h3>{{ item.name }}</h3><p>{{ item.description }}</p><ol><li v-for="(goal,index) in item.stageGoals" :key="goal"><span>{{ item.stageTargets[index] }} 点</span>{{ goal }}</li></ol></article></div>
              <AcademicTimetable :major-id="preview.major.id" :day="model.state.clock.day" preview />
              <p class="academic-rule">学习点按每日学习效率结算，次日恢复。图书馆和书店可进行跨专业学习。</p>
            </div>
          </div>
        </section>
        <section v-else class="enrollment-empty" aria-live="polite">
          <svg viewBox="0 0 80 80" width="78" height="78" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M40 8 7 27l33 19 33-19L40 8ZM21 35v21c11 11 27 11 38 0V35M73 27v27"/><circle cx="40" cy="40" r="36" stroke-dasharray="2 5" opacity=".25"/></svg>
          <h2>大学生活，由你选择</h2><p>选择一个学部，了解课程、校园空间与未来的工作机会。</p>
        </section>
        <p v-if="attempted && model.notice" class="academic-setup-error enrollment-error" role="alert" data-academic-setup-error>{{ model.notice }}<span>已保留你的选择，可以重试。</span></p>
      </div>
      <footer class="academic-setup-footer enrollment-footer">
        <button type="button" class="academic-exit" @click="actions.exit()">退出酒馆</button>
        <span class="enrollment-footer-selection" aria-live="polite">{{ major ? '已选择 · ' + major.name + '学部' : '尚未选择学部' }}</span>
        <button type="button" class="academic-confirm" data-academic-confirm :disabled="model.busy || model.switchingProtagonist || !major" @click="confirm">{{ attempted && model.notice ? '重试保存并开始' : major ? '确认入学 · ' + major.name : '选择学部后继续' }} <span aria-hidden="true">→</span></button>
      </footer>
    </section>
  </div>
</template>
