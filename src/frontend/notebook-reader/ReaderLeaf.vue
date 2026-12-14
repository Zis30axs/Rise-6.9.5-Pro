<script setup lang="ts">
import { computed, ref } from 'vue';
import { fontStyleCssVars } from '../../runtime/notebook-scrapbook';
import ReaderGlyph from './ReaderGlyph.vue';
import LeafPrint from './LeafPrint.vue';
import type { ReadingPage } from './pages';

const props = defineProps<{
  page: ReadingPage; name: string; owner: string; ordinal: number; total: number;
  float?: boolean; playing?: boolean; quiet?: boolean; canModify?: boolean; canPrev?: boolean; canNext?: boolean;
}>();
const emit = defineEmits<{
  star: []; annotate: []; turn: [delta: number]; list: [];
  toggleFilm: []; sound: []; artifacts: []; signature: [];
}>();
const content = computed(() => props.page.content);
const date = computed(() => props.page.date);
const sun = computed(() => /雨后/.test(content.value.weather) ? 'sunCloud' : /雨|雪/.test(content.value.weather) ? 'rain' : /晴|阳/.test(content.value.weather) ? 'sun' : 'cloud');
const useInk = computed(() => fontStyleCssVars(content.value.fontStyle, content.value.inkColor));
const sigs: Record<string,string> = { soyo:'素世', sakiko:'祥子', emma:'艾玛', renako:'玲奈子' };
const signature = computed(() => sigs[props.owner] ?? props.name);
const glyphs: Record<string,string[]> = {soyo:['〰','◦','〰','°'],sakiko:['♪','♫','♬','♩'],emma:['✈','·','·','⋆'],renako:['✤','✤','✤','✤']};
const marks = computed(() => glyphs[props.owner] ?? ['·','✧','·','⋆']);
const sparks = ref(0);
const starSparks = ref(0);
function star() {
  if (!props.page.starred && !props.quiet) starSparks.value++;
  emit('star');
}
let lastRibbonDrag = 0;
let pull: { id: number; y: number; target: HTMLElement } | undefined;
function ribbonStart(ev: PointerEvent) {
  if (ev.button !== 0 || !ev.isPrimary) return;
  const target = ev.currentTarget as HTMLElement;
  pull = { id: ev.pointerId, y: ev.clientY, target };
  try { target.setPointerCapture(ev.pointerId); } catch { /* Detached or synthetic pointer. */ }
}
function ribbonDrag(ev: PointerEvent) {
  if (ev.pointerId !== pull?.id || props.quiet) return;
  pull.target.style.setProperty('--nr-pull',`${Math.max(-4, Math.min(21, (ev.clientY-pull.y)*.36))}px`);
  pull.target.style.setProperty('--nr-stretch',String(Math.max(.92,Math.min(1.36,1+(ev.clientY-pull.y)/180))));
}
function ribbonEnd(ev: PointerEvent, cancelled = false) {
  if (ev.pointerId !== pull?.id) return;
  const { target, y } = pull; pull = undefined;
  target.style.removeProperty('--nr-pull'); target.style.removeProperty('--nr-stretch');
  if (Math.abs(ev.clientY-y) < 10) return;
  lastRibbonDrag = performance.now()+400;
  if (!cancelled && ev.clientY-y >= 24) star();
}
function ribbonClick(ev: MouseEvent) { if (!ev.detail || performance.now() > lastRibbonDrag) star(); }
</script>
<template>
  <div class="nr-leaf-content" :class="{ 'nr-preview-leaf': float }" :style="useInk">
    <button v-if="!float && canModify" type="button" class="nr-ribbon" :aria-label="page.starred ? '取消收藏' : '收藏这页'" :aria-pressed="page.starred"
      @pointerdown.stop="ribbonStart" @pointermove.stop="ribbonDrag" @pointerup.stop="ribbonEnd($event)" @pointercancel.stop="ribbonEnd($event, true)" @click.stop="ribbonClick">
      <ReaderGlyph name="star" /><span v-if="page.starred && starSparks && !quiet" :key="starSparks" class="nr-starburst" aria-hidden="true"><i v-for="n in 9" :key="n" :style="{ '--j': n }">✦</i></span>
    </button>
    <div class="nr-date">
      <template v-if="date">
        <b class="nr-date-numbers">{{ String(date.month).padStart(2,'0') }}<i>/</i>{{ String(date.day).padStart(2,'0') }}</b>
        <span class="nr-date-stamp"><span>星期{{ '日一二三四五六'[date.weekday] }}</span><small>{{ date.year }}</small></span>
      </template>
      <span v-else class="nr-real-date">{{ content.date || '手账' }}</span>
      <span v-if="content.weather" class="nr-weather"><ReaderGlyph :name="sun" />{{ content.weather }}</span>
    </div>
    <LeafPrint :page="page" :float="float" :playing="playing" :quiet="quiet" @toggle-film="emit('toggleFilm')" @sound="emit('sound')" />
    <div class="nr-entry" :class="`nr-paper-${page.paperStyle}`">
      <h3 v-if="page.title" class="nr-entry-title" :data-title-mark="content.titleMark">{{ page.title }}</h3>
      <p v-if="page.body" class="nr-writing">{{ page.body }}</p>
      <p v-if="!page.title && !page.body" class="nr-blank">这一页还空着。</p>
      <p v-if="page.annotation" class="nr-postscript">{{ page.annotation }}</p>
    </div>
    <div class="nr-sign-line">
      <button v-if="!float && canModify" type="button" class="nr-note" aria-haspopup="dialog" @click="emit('annotate')"><ReaderGlyph name="pen" />{{ page.annotation ? '修改旁注' : '写旁注' }}</button>
      <span v-else class="nr-spacer" />
      <button v-if="!float && page.items.length" type="button" class="nr-items" aria-haspopup="dialog" @click="emit('artifacts')"><ReaderGlyph name="clip" />夹页 <b>{{ page.items.length }}</b></button>
      <button v-if="!float" type="button" class="nr-signature" :aria-label="`${name}的签名`" @click="sparks++; emit('signature')">
        {{ signature }}<ReaderGlyph :name="owner" />
        <span v-if="sparks && !quiet" :key="sparks" class="nr-doodle" :data-owner="owner" aria-hidden="true"><i v-for="(m,n) in marks" :key="n" :style="{ '--i':n }">{{ m }}</i></span>
      </button>
      <span v-else class="nr-signature">{{ signature }}<ReaderGlyph :name="owner" /></span>
    </div>
    <footer class="nr-footer">
      <button type="button" class="nr-page-prev" :disabled="!canPrev" @click="emit('turn',-1)"><ReaderGlyph name="prev" />上一页</button>
      <button type="button" class="nr-mobile nr-index-btn" @click="emit('list')"><ReaderGlyph name="list" />目录</button>
      <span class="nr-counter">{{ String(ordinal+1).padStart(2,'0') }} / {{ String(total).padStart(2,'0') }}<i aria-hidden="true"><b v-for="n in Math.min(5,total)" :key="n" :class="{ 'there': n === Math.min(5, Math.round(ordinal/Math.max(1,total-1)*4)+1) }" /></i></span>
      <button type="button" class="nr-page-next" :disabled="!canNext" @click="emit('turn',1)">下一页<ReaderGlyph name="next" /></button>
    </footer>
  </div>
</template>
