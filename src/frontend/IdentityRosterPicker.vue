<script setup lang="ts">
import { computed, ref } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import type { ResidentIdentityCard } from './identity-card';

const props = defineProps<{
  cardCatalog: ResidentIdentityCard[];
  activeId: string;
  activeProtagonist: ProtagonistId;
}>();
const emit = defineEmits<{ select: [cardId: string] }>();

const cardOwner = (id: string): ProtagonistId | undefined =>
  id === 'protagonist-custom' ? 'custom' : isProtagonistId(id) ? id : undefined;
const viewerCardId = computed(() => props.activeProtagonist === 'custom' ? 'protagonist-custom' : props.activeProtagonist);
const rosterSearchQuery = ref<string>('');
const rosterCategoryFilter = ref<'all' | 'protagonist' | 'family' | 'watanare' | 'band' | 'town'>('all');
const showRosterDrawer = ref<boolean>(false);

const filteredCardCatalog = computed<ResidentIdentityCard[]>(() => {
  const q = rosterSearchQuery.value.trim().toLowerCase();
  return props.cardCatalog.filter((item) => {
    if (q) {
      const match =
        item.name.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.gradeOrTitle.toLowerCase().includes(q) ||
        item.schoolOrAffiliation.toLowerCase().includes(q) ||
        item.municipality.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (rosterCategoryFilter.value === 'all') return true;
    if (rosterCategoryFilter.value === 'protagonist') return Boolean(cardOwner(item.id));
    if (rosterCategoryFilter.value === 'family') {
      return /母|父|妹|弟|家/.test(item.familySummary) || /遥奈|美代子|长崎夫人|真琴/.test(item.name);
    }
    if (rosterCategoryFilter.value === 'watanare') {
      return item.id.startsWith('watanare-') || item.id.startsWith('wata-') || /真唯|紫阳花|纱月|香穗|玲奈子|星来/.test(item.name);
    }
    if (rosterCategoryFilter.value === 'band') {
      return item.id.startsWith('bang-') || item.id.startsWith('poppin-') || item.id === 'sumimi-mana' || Boolean(item.stageProfile) || /素世|祥子|睦|初华|海铃|喵梦|若麦|灯|立希|爱音|乐奈/.test(item.name);
    }
    return !cardOwner(item.id) && !item.id.startsWith('watanare-') && !item.id.startsWith('bang-') && !item.id.startsWith('poppin-') && item.id !== 'sumimi-mana';
  });
});

const currentCardIndex = computed(() => props.cardCatalog.findIndex((c) => c.id === props.activeId));

function step(delta: number) {
  const len = props.cardCatalog.length;
  if (len <= 1) return;
  const idx = currentCardIndex.value;
  const next = idx < 0 ? 0 : (idx + delta + len) % len;
  emit('select', props.cardCatalog[next]!.id);
}
const selectPrevCard = () => step(-1);
const selectNextCard = () => step(1);
const selectCard = (cardId: string) => emit('select', cardId);
function chooseCardFromDrawer(cardId: string) {
  showRosterDrawer.value = false;
  emit('select', cardId);
}

function onRosterWheel(event: WheelEvent) {
  const el = event.currentTarget as HTMLElement | null;
  if (!el || el.scrollWidth <= el.clientWidth) return;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
    event.preventDefault();
    el.scrollLeft += event.deltaY;
  }
}
</script>

<template>
  <div class="idcard-roster-picker">
    <!-- Character Selection & Directory Toolbar -->
    <div class="idcard-picker-toolbar">
      <div class="idcard-picker-controls">
        <!-- Prev / Next Card Stepper -->
        <div class="idcard-nav-stepper">
          <button
            type="button"
            class="idcard-stepper-btn"
            title="上一位"
            aria-label="上一位"
            @click="selectPrevCard"
          >
            ‹
          </button>
          <span class="idcard-stepper-counter">
            {{ currentCardIndex >= 0 ? currentCardIndex + 1 : 1 }} / {{ cardCatalog.length }}
          </span>
          <button
            type="button"
            class="idcard-stepper-btn"
            title="下一位"
            aria-label="下一位"
            @click="selectNextCard"
          >
            ›
          </button>
        </div>

        <!-- Quick Search Bar -->
        <div class="idcard-search-box">
          <input
            v-model="rosterSearchQuery"
            type="search"
            class="idcard-search-input"
            placeholder="搜索姓名、身份或学校"
            aria-label="搜索人物"
          />
          <button
            v-if="rosterSearchQuery"
            type="button"
            class="idcard-search-clear"
            title="清空搜索"
            @click="rosterSearchQuery = ''"
          >
            ✕
          </button>
        </div>

        <!-- Open Full Roster Modal / Drawer -->
        <button
          type="button"
          class="idcard-drawer-toggle-btn"
          :class="{ active: showRosterDrawer }"
          @click="showRosterDrawer = !showRosterDrawer"
        >
          全部人物 · {{ cardCatalog.length }}
        </button>
      </div>

      <!-- Quick Category Filter Chips -->
      <div class="idcard-category-tabs" role="tablist">
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'all' }"
          @click="rosterCategoryFilter = 'all'"
        >
          全部
        </button>
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'protagonist' }"
          @click="rosterCategoryFilter = 'protagonist'"
        >
          核心主角
        </button>
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'family' }"
          @click="rosterCategoryFilter = 'family'"
        >
          至亲家属
        </button>
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'watanare' }"
          @click="rosterCategoryFilter = 'watanare'"
        >
          芦谷同伴
        </button>
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'band' }"
          @click="rosterCategoryFilter = 'band'"
        >
          乐团成员
        </button>
        <button
          type="button"
          class="idcard-cat-tab"
          :class="{ active: rosterCategoryFilter === 'town' }"
          @click="rosterCategoryFilter = 'town'"
        >
          都会在册
        </button>
      </div>
    </div>

    <!-- Character Roster Quick Horizontal Chips -->
    <nav class="idcard-roster-bar" aria-label="切换人物" @wheel="onRosterWheel">
      <button
        v-for="item in filteredCardCatalog"
        :key="item.id"
        type="button"
        class="idcard-roster-chip"
        :class="{
          active: item.id === activeId
        }"
        @click="selectCard(item.id)"
      >
        <span class="idcard-roster-dot" :class="{ mutsumi: item.id === 'bang-mutsumi' }"></span>
        <span class="idcard-roster-name">{{ item.name }}</span>
        <span v-if="item.id === viewerCardId" class="idcard-roster-badge self">当前视角</span>
      </button>
      <span v-if="!filteredCardCatalog.length" class="idcard-roster-empty">
        没有符合条件的人物
      </span>
    </nav>

    <!-- Full Roster Grid Drawer / Modal -->
    <div v-if="showRosterDrawer" class="idcard-roster-drawer" role="dialog" aria-modal="true" aria-label="全部人物">
      <div class="idcard-drawer-backdrop" @click="showRosterDrawer = false"></div>
      <div class="idcard-drawer-content">
        <div class="idcard-drawer-header">
          <div class="idcard-drawer-title-group">
            <h5>全部人物</h5>
            <span class="idcard-drawer-subtitle">共 {{ cardCatalog.length }} 人 · 点选查看</span>
          </div>
          <button type="button" class="idcard-drawer-close-btn" @click="showRosterDrawer = false">关闭</button>
        </div>
        <div class="idcard-drawer-grid">
          <article
            v-for="item in filteredCardCatalog"
            :key="item.id"
            class="idcard-drawer-card"
            :class="{ active: item.id === activeId, self: item.id === viewerCardId }"
            @click="chooseCardFromDrawer(item.id)"
          >
            <div class="idcard-drawer-avatar-wrap">
              <MapCharacterAvatar class="idcard-avatar" :person-id="item.id" :protagonist-id="cardOwner(item.id)" :name="item.name" />
            </div>
            <div class="idcard-drawer-info">
              <div class="idcard-drawer-card-top">
                <span class="idcard-drawer-name">{{ item.name }}</span>
                <span v-if="item.id === viewerCardId" class="idcard-drawer-badge self">当前视角</span>
                <span v-else class="idcard-drawer-badge">{{ item.categoryBadge.split('·')[0].trim() }}</span>
              </div>
              <div class="idcard-drawer-native">{{ item.nativeName }}</div>
              <div class="idcard-drawer-role">{{ item.gradeOrTitle }}</div>
              <div class="idcard-drawer-meta">
                <span>{{ item.schoolOrAffiliation.split('·')[0].trim() }}</span>
                <span>{{ item.municipality.split('·')[0].replace('东京都', '').replace('住民基本台帐', '').trim() }}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>

  </div>
</template>
