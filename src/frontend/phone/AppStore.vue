<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import type {OptionalApp} from '../../runtime/handset-store';
import type {DeviceState} from '../../runtime/protagonist-world';
import {catalog, catalogIds, type CatalogId, type StoreTab} from './store-catalog';
import cover from '../../../assets/app-store/ikebukuro-dusk.webp?inline';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';

const props = defineProps<{
  device?: DeviceState; date: string; ownerName: string; avatar?: string;
  busy: boolean; notice: string; tab: StoreTab;
}>();
const emit = defineEmits<{
  open: [id: CatalogId]; manage: [id: OptionalApp, operation: 'install' | 'uninstall'];
  'update:tab': [tab: StoreTab];
}>();
const tabs = [
  {id:'today', text:'Today', glyph:'today'}, {id:'games', text:'游戏', glyph:'games'},
  {id:'apps', text:'App', glyph:'layers'}, {id:'search', text:'搜索', glyph:'search'},
] as const;
const query = ref(''), installedOnly = ref(false);
const confirmRemove = ref<OptionalApp | null>(null), scroller = ref<HTMLElement>();
const installed = (id: CatalogId) => id === 'chatgpt' || !!props.device?.[id];
const list = computed(() => {
  if (props.tab === 'today') return catalogIds.filter(id => id !== 'tiktok');
  if (props.tab === 'apps') return catalogIds.filter(id => !installedOnly.value || installed(id));
  const term = query.value.trim().toLowerCase();
  return catalogIds.filter(id => [catalog[id].name, catalog[id].subtitle, catalog[id].keywords].join(' ').toLowerCase().includes(term));
});
function visit(tab: StoreTab) {
  if (tab !== 'apps') installedOnly.value = false;
  confirmRemove.value = null;
  emit('update:tab', tab);
}
function account() { installedOnly.value = true; visit('apps'); }
function activate(id: CatalogId) {
  if (installed(id)) { emit('open', id); return; }
  if (!props.busy && id !== 'chatgpt') emit('manage', id, 'install');
}
function uninstall() {
  if (confirmRemove.value && !props.busy) emit('manage', confirmRemove.value, 'uninstall');
  confirmRemove.value = null;
}
function back() {
  if (confirmRemove.value) { confirmRemove.value = null; return true; }
  if (props.tab !== 'today') { visit('today'); return true; }
  return false;
}
defineExpose({back});
watch(() => props.tab, () => { if (scroller.value) scroller.value.scrollTop = 0; });
</script>

<template>
  <section class="as-root" aria-label="App Store">
    <div ref="scroller" class="as-scroll" :inert="!!confirmRemove">
      <header class="as-heading">
        <div><small v-if="tab==='today'">{{date}}</small><h1>{{tabs.find(item=>item.id===tab)?.text}}</h1></div>
        <button class="as-profile" type="button" :aria-label="ownerName+'的已安装应用'" @click="account"><Avatar :src="avatar" :name="ownerName"/></button>
      </header>
      <article v-if="tab==='today'" class="as-feature">
        <div class="as-art" :style="{backgroundImage:'url('+cover+')'}">
          <div><small>今日推荐</small><h2>收集下课后的东京</h2></div>
        </div>
        <div class="as-feature-foot">
          <img :src="catalog.tiktok.icon" alt=""><div class="as-copy"><strong>TikTok</strong><small>{{catalog.tiktok.subtitle}}</small></div>
          <button class="as-get" :disabled="busy" :aria-label="'TikTok，'+(installed('tiktok')?'打开':'获取')" @click="activate('tiktok')">{{installed('tiktok')?'打开':'获取'}}</button>
        </div>
      </article>
      <section v-if="tab==='games'" class="as-empty"><Glyph name="games"/><h2>暂无上架游戏</h2><button class="as-get" @click="visit('apps')">浏览 App</button></section>
      <template v-else>
        <h2 v-if="tab==='today'" class="as-section-title">为你推荐</h2>
        <div v-if="tab==='apps'" class="as-filters" aria-label="应用筛选">
          <button :aria-pressed="!installedOnly" @click="installedOnly=false">全部应用</button>
          <button :aria-pressed="installedOnly" @click="installedOnly=true">已安装</button>
        </div>
        <label v-if="tab==='search'" class="as-search"><Glyph name="search"/><input v-model="query" type="search" aria-label="搜索应用" placeholder="搜索应用、音乐、照片"></label>
        <div class="as-list">
          <article v-for="id in list" :key="id" class="as-row">
            <img :src="catalog[id].icon" :class="{'as-gpt':id==='chatgpt'}" alt="">
            <div class="as-copy"><strong>{{catalog[id].name}}</strong><small>{{catalog[id].subtitle}}</small></div>
            <button class="as-get" :aria-label="catalog[id].name+'，'+(installed(id)?'打开':'获取')" :disabled="busy" @click="activate(id)">{{installed(id)?'打开':'获取'}}</button>
            <button v-if="tab==='apps' && installedOnly && id!=='chatgpt'" class="as-remove" :disabled="busy" :aria-label="'卸载'+catalog[id].name" @click="confirmRemove=id">卸载</button>
          </article>
        </div>
        <p v-if="!list.length" class="as-empty">没有找到匹配的应用</p>
      </template>
      <p v-if="notice" role="status" class="as-feedback">{{notice}}</p>
    </div>
    <nav class="as-tabs" :inert="!!confirmRemove" aria-label="应用商店导航">
      <button v-for="item in tabs" :key="item.id" :aria-current="tab===item.id?'page':undefined" @click="visit(item.id)"><Glyph :name="item.glyph"/>{{item.text}}</button>
    </nav>
    <div v-if="confirmRemove" class="as-scrim">
      <section class="as-dialog" role="alertdialog" aria-modal="true" aria-label="卸载应用">
        <h2>卸载{{catalog[confirmRemove].name}}？</h2>
        <p>{{confirmRemove==='snapbook'?'这部手机里拍立记保存的照片和备注也会删除。':confirmRemove==='tiktok'?'这部手机里的点赞记录也会删除。':'可以随时在 App Store 重新获取。'}}</p>
        <div><button @click="confirmRemove=null">取消</button><button class="as-remove" :disabled="busy" @click="uninstall">确认卸载</button></div>
      </section>
    </div>
  </section>
</template>
