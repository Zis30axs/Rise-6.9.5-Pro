<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { isProtagonistId } from '../runtime/dual-protagonists';
import type { ResidentIdentityCard } from './identity-card';

const props = defineProps<{ cardCatalog: readonly ResidentIdentityCard[]; activeId: string }>();
const emit = defineEmits<{ select: [id: string]; close: [] }>();

const tabs = [
  { value: 'all', label: '全部' },
  { value: 'leads', label: '主角' },
  { value: 'others', label: '其他人物' },
] as const;
const group = ref<(typeof tabs)[number]['value']>('all');
const query = ref('');
const field = ref<HTMLInputElement>();
const results = ref<HTMLElement>();
const pageSize = 8;
const isLead = (id: string) => id === 'protagonist-custom' || isProtagonistId(id);
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const indexed = computed(() => props.cardCatalog.map(card => ({
  card, lead: isLead(card.id),
  keywords: normalize([card.name, card.nativeName, card.romanizedName, card.schoolOrAffiliation,
    card.gradeOrTitle, card.stageProfile?.bandName].filter(Boolean).join('|')),
})));
const matches = computed(() => {
  const tokens = query.value.trim().split(/\s+/).filter(Boolean).map(normalize);
  return indexed.value.filter(row => (group.value === 'all' || row.lead === (group.value === 'leads')) &&
    tokens.every(token => row.keywords.includes(token)));
});
const page = ref(Math.floor(Math.max(0, props.cardCatalog.findIndex(row => row.id === props.activeId)) / pageSize));
const pages = computed(() => Math.max(1, Math.ceil(matches.value.length / pageSize)));
const slice = computed(() => matches.value.slice(page.value * pageSize, (page.value + 1) * pageSize));
watch([group, query], () => { page.value = 0; });
watch(pages, count => { page.value = Math.min(page.value, count - 1); });
watch([group, query, page], () => { if (results.value) results.value.scrollTop = 0; }, { flush: 'post' });
onMounted(async () => {
  // The surrounding disclosure becomes visible in this same update.
  await nextTick();
  field.value?.focus({ preventScroll: true });
});

async function focusResult(index: number) {
  if (index < 0 || index >= matches.value.length) return;
  page.value = Math.floor(index / pageSize);
  await nextTick();
  results.value?.querySelectorAll<HTMLButtonElement>('button')[index % pageSize]?.focus();
}
function onSearchKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || !matches.value.length) return;
  const first = page.value * pageSize;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    void focusResult(event.key === 'ArrowDown' ? first : first + slice.value.length - 1);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const target = slice.value[0];
    if (target) emit('select', target.card.id);
  }
}
function onResultKey(event: KeyboardEvent, index: number) {
  const pos = page.value * pageSize + index;
  let to: number;
  switch (event.key) {
    case 'ArrowDown': case 'ArrowRight': to = pos + 1; break;
    case 'ArrowUp': case 'ArrowLeft': to = pos - 1; break;
    case 'Home': to = 0; break;
    case 'End': to = matches.value.length - 1; break;
    default: return;
  }
  event.preventDefault();
  void focusResult(Math.min(matches.value.length - 1, Math.max(0, to)));
}
function onEscape(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.key !== 'Escape') return;
  event.stopPropagation();
  event.preventDefault();
  emit('close');
}
function clearSearch() {
  query.value = '';
  field.value?.focus({ preventScroll: true });
}
</script>

<template>
  <section class="cred-directory" aria-label="选择证件人物" @keydown="onEscape">
    <label class="cred-directory-search">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>
      <input ref="field" v-model="query" type="search" aria-label="搜索人物" placeholder="搜索姓名、学校或身份"
             autocomplete="off" enterkeyhint="go" @keydown="onSearchKey">
    </label>
    <div class="cred-directory-tabs" role="group" aria-label="人物筛选">
      <button v-for="tab in tabs" :key="tab.value" type="button"
              :aria-pressed="group === tab.value" @click="group = tab.value">{{ tab.label }}</button>
    </div>
    <nav v-if="slice.length" ref="results" class="cred-directory-results" aria-label="切换人物">
      <button v-for="({ card, lead }, index) in slice" :key="card.id" type="button" :aria-label="card.name"
              :aria-pressed="card.id === activeId" :data-credential-person="card.id"
              @keydown="onResultKey($event, index)" @click="emit('select', card.id)">
        <span class="cred-directory-name">{{ card.name }}</span>
        <span class="cred-directory-meta" aria-hidden="true">
          {{ card.id === activeId ? '✓ 已选' : lead ? '主角' : '人物' }}
        </span>
      </button>
    </nav>
    <div v-else class="cred-directory-empty">
      没有符合条件的人物
      <button v-if="query" type="button" @click="clearSearch">清空搜索</button>
    </div>
    <footer class="cred-directory-footer">
      <span role="status">共 {{ matches.length }} 人<span v-if="pages > 1"> · {{ page + 1 }}/{{ pages }} 页</span></span>
      <div v-if="pages > 1" class="cred-directory-pages">
        <button type="button" aria-label="上一页人物" :disabled="page === 0" @click="page--">‹</button>
        <button type="button" aria-label="下一页人物" :disabled="page >= pages - 1" @click="page++">›</button>
      </div>
    </footer>
  </section>
</template>
