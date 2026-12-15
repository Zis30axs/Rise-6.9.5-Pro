<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { WorldState } from './types';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import {
  MODIFIER_TARGET_LABELS, SPIRIT_CATALOG, TRAIT_CATALOG,
  type StrategyModifier,
} from '../runtime/strategy';
import { gameCalendar } from '../runtime/game-calendar';
import { REGULAR_TRAINING_ID } from '../runtime/neighborhood-gym';
import { resolveProtagonistPhonePose } from './protagonist-phone-art';
import { resolveSakikoOutfit } from './sakiko-art-policy';
import { resolveSakikoIndoorPortrait } from './sakiko-indoor-art';
import { resolveSakikoUniformPortrait } from './sakiko-uniform-art';

const props = defineProps<{ state: WorldState }>();
const who = computed(() => activeProtagonist(props.state));
const heroName = computed(() => protagonistName(props.state, who.value));
const pose = computed(() => {
  if (who.value === 'sakiko') {
    const art = resolveSakikoOutfit('auto', props.state.locationId) === 'home'
      ? resolveSakikoIndoorPortrait('平静')
      : resolveSakikoUniformPortrait('平静');
    return { src: art.src, width: art.width, height: art.height };
  }
  return resolveProtagonistPhonePose(who.value, { locationId: props.state.locationId });
});
const failed = ref(false);
watch(() => pose.value?.src, () => { failed.value = false; });

const profile = computed(() => props.state.protagonists?.strategy?.people[who.value]);
const traits = computed(() => (profile.value?.traits ?? []).flatMap(id => {
  const item = TRAIT_CATALOG.find(row => row.id === id);
  return item ? [item] : [];
}));
const spirits = computed(() => (profile.value?.spirits ?? []).flatMap(instance => {
  const item = SPIRIT_CATALOG.find(row => row.id === instance.id);
  return item ? [{ ...item, expiresAt: instance.expiresAt }] : [];
}));
const modifierTitle: Readonly<Record<StrategyModifier['target'], string>> = MODIFIER_TARGET_LABELS;
function modifierText(item: StrategyModifier): string {
  const value = item.operation === 'multiply' ? `× ${item.amount}` : `${item.amount >= 0 ? '+' : ''}${item.amount}`;
  return `${modifierTitle[item.target]} ${value}`;
}
</script>

<template>
  <section class="uc-status-hero tno-status-hero" aria-label="人物肖像与成长" data-testid="strategy-status-hero">
    <div class="tno-scanline-overlay" aria-hidden="true"></div>

    <!-- Left: TNO Framed Leader Portrait & Designation Plate -->
    <div class="uc-hero-portrait-col">
      <div class="uc-hero-portrait">
        <span class="tno-corner tno-corner-tl" aria-hidden="true"></span>
        <span class="tno-corner tno-corner-tr" aria-hidden="true"></span>
        <span class="tno-corner tno-corner-bl" aria-hidden="true"></span>
        <span class="tno-corner tno-corner-br" aria-hidden="true"></span>
        <img v-if="pose && !failed" :src="pose.src" :alt="`${heroName}的肖像`" draggable="false" @error="failed = true" />
        <div v-else class="uc-hero-placeholder" aria-hidden="true">{{ heroName.slice(-2) }}</div>
        <div class="tno-portrait-plate">
          <small>LEADER // 当前视角</small>
          <strong>{{ heroName }}</strong>
        </div>
      </div>
    </div>

    <div class="uc-hero-details">
      <div class="uc-hero-heading">
        <div class="tno-title-block">
          <small class="tno-kicker">PERSONAL DOSSIER // 人物状态与成长</small>
          <h2>{{ heroName }}</h2>
        </div>
        <div class="tno-heading-badges">
          <span class="tno-metric-chip">已点亮 {{ state.talents?.unlocked.length ?? 0 }} 项天赋</span>
          <span class="uc-hero-control" :class="{ auto: profile?.controller === 'auto' }">
            <i class="tno-led" aria-hidden="true"></i>
            {{ profile?.controller === 'auto' ? '已暂停操作' : '手动操作' }}
          </span>
        </div>
      </div>

      <!-- TNO National Spirits & Leader Traits Rack -->
      <details class="uc-hero-traits" :open="traits.length > 0 || spirits.length > 0">
        <summary>
          <span>领导者特质与个人精神</span>
          <span class="tno-count-pill">{{ traits.length + spirits.length }}</span>
        </summary>
        <div v-if="traits.length || spirits.length" class="uc-hero-trait-items">
          <article v-for="trait in traits" :key="trait.id" class="tno-spirit-badge trait">
            <div class="tno-spirit-icon" aria-hidden="true">★</div>
            <div class="tno-spirit-info">
              <strong>{{ trait.title }} <ins>特质</ins></strong>
              <small v-for="(modifier, index) in trait.modifiers" :key="index">{{ modifierText(modifier) }}</small>
            </div>
          </article>
          <article v-for="spirit in spirits" :key="spirit.id" class="tno-spirit-badge spirit">
            <div class="tno-spirit-icon" aria-hidden="true">❖</div>
            <div class="tno-spirit-info">
              <strong>{{ spirit.title }} <ins>精神</ins></strong>
              <small v-for="(modifier, index) in spirit.modifiers" :key="index">{{ modifierText(modifier) }}</small>
              <small v-if="spirit.id === REGULAR_TRAINING_ID && spirit.expiresAt !== null">
                至 {{ gameCalendar(Math.floor(spirit.expiresAt / 1440) + 1).iso }} 失效
              </small>
            </div>
          </article>
        </div>
        <p v-else>目前没有已记录的领导者特质。</p>
      </details>
    </div>
  </section>
</template>
