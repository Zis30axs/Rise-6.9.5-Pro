<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { live2dPack, type Live2dOutfit } from '../runtime/live2d-pack';
import { downloadOurNotesModel } from './live2d-ournotes-assets';
import { chooseLive2dOutfit } from '../runtime/live2d-wardrobe';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import {
  WARDROBE_CATEGORIES, WARDROBE_DETAIL_LABELS, wardrobeCategory, wardrobeCategoryLabel,
  type WardrobeCategory, type WardrobeDetailKey,
} from '../runtime/wardrobe-state';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const api = live2dPack();
const pack = shallowRef(api?.status());
if (api) onScopeDispose(api.subscribe(() => { pack.value = { ...api.status() }; }));

const person = computed(() => activeProtagonist(props.model.state));
const name = computed(() => protagonistName(props.model.state, person.value));
const supported = computed(() => person.value === 'soyo' || person.value === 'sakiko');
const saved = computed(() => props.model.state.wardrobe?.[person.value]);
const available = computed(() => !supported.value || !pack.value?.enabled || pack.value.hydrating
  ? [] : pack.value.models.filter(row => row.person === person.value).sort((a, b) => a.label.localeCompare(b.label, 'zh-CN')));
const catalogMatch = computed(() => supported.value && saved.value?.outfitId
  ? pack.value?.models.find(row => row.person === person.value && row.id === saved.value?.outfitId)
  : undefined);
const worn = computed(() => {
  if (!available.value.length) return undefined;
  const id = person.value;
  if (id !== 'soyo' && id !== 'sakiko') return undefined;
  if (saved.value?.outfitId) return available.value.find(row => row.id === saved.value?.outfitId);
  const outfit = chooseLive2dOutfit(props.model.memoryScope, props.model.state, id, pack.value)?.outfit;
  // A display fallback with an unrelated category is not the outfit the story recorded.
  return saved.value?.category && !outfit?.tags.includes(saved.value.category) ? undefined : outfit;
});
const detailRows = computed(() => Object.entries(WARDROBE_DETAIL_LABELS).flatMap(([key, label]) => {
  const value = saved.value?.details?.[key as WardrobeDetailKey];
  return value ? [{ key, label, value }] : [];
}));
const currentCategory = computed(() => saved.value?.category ?? (worn.value ? wardrobeCategory(worn.value) : undefined));
const currentTitle = computed(() => catalogMatch.value?.label
  ?? (saved.value?.category ? wardrobeCategoryLabel(saved.value.category) : undefined)
  ?? (detailRows.value.length ? '已记下的穿搭' : worn.value?.label ?? '暂无衣着记录'));
const currentDescription = computed(() => catalogMatch.value?.description
  ?? (!saved.value?.category && !detailRows.value.length ? worn.value?.description : undefined));

const filter = ref<WardrobeCategory | 'all'>('all');
const categories = computed(() => WARDROBE_CATEGORIES
  .map(category => ({ ...category, count: available.value.filter(outfit => outfit.tags.includes(category.id)).length }))
  .filter(category => category.count));
watch([person, categories], ([newPerson, options], [oldPerson]) => {
  if (newPerson !== oldPerson || !options.some(category => category.id === filter.value)) filter.value = 'all';
});
const visible = computed(() => filter.value === 'all' ? available.value :
  available.value.filter(outfit => outfit.tags.includes(filter.value)));
const pending = ref<string>();
const wardrobeNotice = ref('');
const switching = computed(() => props.model.busy || !!props.model.switchingProtagonist || !!pending.value);
let downloadController:AbortController|undefined;
onScopeDispose(()=>downloadController?.abort());
watch(person,()=>downloadController?.abort());
const emptyLabel = computed(() => {
  if (!supported.value) return '这位主角还没有可选套装。';
  if (pack.value?.hydrating) return '正在整理衣装…';
  if (!pack.value?.installed) return '可在设置的「Live2D 素材」中安装 Live2D 衣装。';
  if (!pack.value.enabled) return '可在设置的「Live2D 素材」中启用 Live2D 衣装。';
  return '这位主角还没有可选套装。';
});
const categoryLabels = (outfit: Live2dOutfit) =>
  WARDROBE_CATEGORIES.filter(category => outfit.tags.includes(category.id)).map(category => category.label);

async function wear(outfit: Live2dOutfit) {
  if (switching.value || worn.value?.id === outfit.id || !available.value.some(row => row.id === outfit.id)) return;
  if (outfit.ourNotesKey) {
    const current=person.value;pending.value=outfit.id;wardrobeNotice.value='正在下载衣装…';
    const controller=downloadController=new AbortController();
    try {await downloadOurNotesModel(outfit.ourNotesKey,controller.signal,(n,total)=>{wardrobeNotice.value=`正在下载衣装 ${n}/${total}`;});
      if(controller.signal.aborted||person.value!==current||!available.value.some(row=>row.id===outfit.id))return;
      wardrobeNotice.value='';
    } catch(error){wardrobeNotice.value=controller.signal.aborted?'下载已取消':(error instanceof Error?error.message:'衣装下载失败');return;}
    finally{pending.value=undefined;downloadController=undefined;}
  }
  props.actions.dispatch({ type: 'wardrobe_choose', outfitId: outfit.id });
}
</script>

<template>
  <section class="uc-wardrobe" data-wardrobe-panel aria-label="衣柜">
    <header class="uc-wardrobe-heading">
      <div><h2>衣柜</h2><p>{{ name }}</p></div>
      <span v-if="available.length" class="uc-wardrobe-count">{{ available.length }} 套衣装</span>
    </header>

    <article class="uc-wardrobe-current" data-wardrobe-current :data-category="currentCategory">
      <div class="uc-wardrobe-current-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32"><path d="M13.4 10a2.6 2.6 0 1 1 4.7 1.5c-.8 1-2.1 1.4-2.1 3.1v1l10.3 6.2a1.2 1.2 0 0 1-.6 2.2H6.3a1.2 1.2 0 0 1-.6-2.2L16 15.6" /></svg>
      </div>
      <div class="uc-wardrobe-current-copy">
        <p class="uc-wardrobe-kicker">当前穿着</p>
        <h3>{{ currentTitle }}</h3>
        <p v-if="currentDescription" class="uc-wardrobe-description">{{ currentDescription }}</p>
      </div>
      <details v-if="detailRows.length" class="uc-wardrobe-details">
        <summary>衣着细节</summary>
        <dl>
          <div v-for="row in detailRows" :key="row.key">
            <dt>{{ row.label }}</dt><dd>{{ row.value }}</dd>
          </div>
        </dl>
      </details>
    </article>

    <div class="uc-wardrobe-shelf">
      <h3>可选衣装</h3>
      <p v-if="wardrobeNotice" role="status">{{ wardrobeNotice }} <button v-if="pending" type="button" @click="downloadController?.abort()">取消</button></p>
      <template v-if="available.length">
        <div v-if="categories.length" class="uc-wardrobe-filters" role="group" aria-label="筛选衣装">
          <button type="button" :aria-pressed="filter === 'all'" data-wardrobe-filter="all" @click="filter = 'all'">全部 <small>{{ available.length }}</small></button>
          <button v-for="category in categories" :key="category.id" type="button" :aria-pressed="filter === category.id" :data-wardrobe-filter="category.id" @click="filter = category.id">{{ category.label }} <small>{{ category.count }}</small></button>
        </div>
        <div class="uc-wardrobe-options">
          <article v-for="outfit in visible" :key="outfit.id" class="uc-wardrobe-item" :data-wardrobe-outfit="outfit.id"
            :class="{ 'is-worn': worn?.id === outfit.id }" :data-category="wardrobeCategory(outfit)">
            <div class="uc-wardrobe-item-tags">
              <span v-for="label in categoryLabels(outfit)" :key="label">{{ label }}</span>
            </div>
            <h4>{{ outfit.label }}</h4>
            <small v-if="outfit.ourNotesKey">Our Notes · 首次使用时下载</small>
            <p v-if="outfit.description" class="uc-wardrobe-description">{{ outfit.description }}</p>
            <div class="uc-wardrobe-item-action">
              <span v-if="worn?.id === outfit.id" class="uc-wardrobe-worn">当前款式</span>
              <button v-else type="button" :disabled="switching" :aria-label="outfit.label + '，换上这套'" @click="wear(outfit)">换上这套</button>
            </div>
          </article>
        </div>
      </template>
      <p v-else class="uc-wardrobe-empty" data-wardrobe-empty>{{ emptyLabel }}</p>
    </div>
  </section>
</template>
