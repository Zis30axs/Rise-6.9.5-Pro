<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import RelationshipMap from './RelationshipMap.vue';
import { affinityColor, relationshipNetwork, meshForPerson } from './relationship-network';
import { characterForPerson } from './character-appearance';
import IdentityRosterPicker from './IdentityRosterPicker.vue';
import { identityStrategyDossier } from './identity-strategy';
import mutsumiNeutralUrl from '../../assets/downtown-art/characters/mutsumi/uniform/neutral.webp';
import sakikoNeutralUrl from '../../assets/downtown-art/characters/sakiko/uniform/neutral.webp';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import { activeProtagonist as readActiveProtagonist } from '../runtime/protagonist-world';
import { isProtagonistPerson, npcBagContext, npcBagOwner } from '../runtime/npc-world';
import { campusIndividuals } from '../runtime/campus-originals';
import { residentCurrentLocationId, worldSceneRoster } from '../runtime/world-presence';
import { resolveLocationName } from './identity-card';
import type { ShellActions, ShellModel } from './types';

/**
 * 人物关系页：人物档案、关系网与动向。证件（学生证、通行证、身份证）在 IdentityCardPanel。
 */
const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  initialPersonId?: string;
}>();

const emit = defineEmits<{
  fillComposer: [text: string];
  closePanel: [];
  openSocialPanel: [];
}>();

const activeProtagonist = computed<ProtagonistId>(() => readActiveProtagonist(props.model.state));
const network = computed(() => relationshipNetwork(props.model.state, activeProtagonist.value));
const cardCatalog = computed(() => Array.from(network.value.people.values()));
const rosterOpen = ref(false);
const roster = ref<HTMLElement>();
const profile = ref<HTMLDetailsElement>();
async function toggleRoster() {
  rosterOpen.value = !rosterOpen.value;
  if (rosterOpen.value) {
    await nextTick();
    roster.value?.querySelector('input')?.focus();
  }
}
const selectedCardId = ref<string>(props.initialPersonId || activeProtagonist.value);
const showStandingFigure = ref<boolean>(false);
const actionFeedback = ref<string>('');

watch(
  () => props.initialPersonId,
  (nextId) => {
    selectedCardId.value = nextId || activeProtagonist.value;
    actionFeedback.value = '';
  }
);

const activeCard = computed(() => network.value.people.get(network.value.canonical(selectedCardId.value))
  ?? cardCatalog.value.find(card => card.name === selectedCardId.value) ?? cardCatalog.value[0]);
const viewerId = computed(() => network.value.viewer);
const registered = computed(() => props.model.state.contacts.some(c =>
  network.value.canonical(c.sourcePersonId || c.id) === activeCard.value.id));
const protagonistBond = computed(() => meshForPerson(network.value, viewerId.value).nodes.find(n => n.id === activeCard.value.id));

const isAtAnchorZone = computed<boolean>(
  () => props.model.state.locationId === activeCard.value.anchorZoneId
);

const currentLocationLabel = computed(() => {
  const state = props.model.state, personId = activeCard.value.personId;
  if (!campusIndividuals.has(personId)) return resolveLocationName(state.locationId);
  if (!registered.value && !worldSceneRoster(state).some(r => r.person.id === personId)) return null;
  const place = residentCurrentLocationId(state, personId);
  return place ? resolveLocationName(place) : null;
});

/** What this person is carrying now; playable protagonists keep their own inventory elsewhere. */
const heldItems = computed(() => {
  const card = activeCard.value;
  if (isProtagonistId(card.id) || isProtagonistPerson(card.personId)) return [];
  const contact = props.model.state.contacts.find(row =>
    row.id === card.id || row.id === card.personId || row.sourcePersonId === card.personId);
  const owner = contact ? npcBagOwner(contact) : card.personId;
  return owner ? npcBagContext(props.model.state, [owner])[0]?.items ?? [] : [];
});

const standingPreviewUrl = computed<string | null>(() => {
  if (activeCard.value.id === 'bang-mutsumi') return mutsumiNeutralUrl;
  if (activeCard.value.id === 'sakiko') return sakikoNeutralUrl;
  return null;
});

function selectCard(cardId: string) {
  selectedCardId.value = cardId;
  actionFeedback.value = '';
}

async function openProfile(id: string) {
  selectCard(id);
  await nextTick();
  if (!profile.value) return;
  profile.value.open = true;
  profile.value.querySelector('summary')?.focus({ preventScroll: true });
  profile.value.scrollIntoView?.({ block: 'nearest' });
}

watch(() => activeCard.value.id, () => {
  actionFeedback.value = '';
  showStandingFigure.value = false;
});

function registerCardToContacts() {
  const card = activeCard.value;
  if (registered.value) {
    actionFeedback.value = `${card.name}已在当前人际档案中登记。`;
    return;
  }
  props.actions.dispatch({
    type: 'save_contact',
    id: isProtagonistId(card.id) ? 'protagonist-' + card.id : card.id,
    name: card.name,
    portraitId: characterForPerson(card.personId),
    sourcePersonId: null,
    summary: (card.bioParagraphs[0] || card.gradeOrTitle).slice(0, 500)
  });
  actionFeedback.value = `已将「${card.name}」正式收录至当前人际通讯录。`;
}

function travelToAnchorLocation() {
  const targetZone = activeCard.value.anchorZoneId;
  if (props.model.state.locationId === targetZone) {
    actionFeedback.value = `当前已在${activeCard.value.anchorZoneLabel}。`;
    return;
  }
  props.actions.dispatch({
    type: 'novel_travel',
    locationId: targetZone
  });
  actionFeedback.value = `已动身前往${activeCard.value.anchorZoneLabel}。`;
}

function composeGreetingToCardHolder() {
  const card = activeCard.value;
  if (card.id === 'bang-mutsumi') {
    const prompt =
      activeProtagonist.value === 'sakiko'
        ? '我在图书馆东侧的花坛旁找到正在照料绿植的若叶睦，轻声唤了她的名字。'
        : '我在图书馆东侧的花坛边走近若叶睦，温和地向她打招呼，问她今天在种什么。';
    emit('fillComposer', prompt);
    emit('closePanel');
    return;
  }
  emit('fillComposer', `我走近${card.name}，主动向对方打招呼。`);
  emit('closePanel');
}

function composeSmsToCardHolder() {
  const card = activeCard.value;
  if (card.id === 'bang-mutsumi') {
    const smsPrompt =
      activeProtagonist.value === 'sakiko'
        ? '给若叶睦发短信：睦，今天排练前有空吗？我们在图书馆东侧见一面。'
        : '给若叶睦发短信：小睦，现在在图书馆那边吗？我有话想找你聊聊。';
    emit('fillComposer', smsPrompt);
    emit('closePanel');
    return;
  }
  emit('fillComposer', `给${card.name}发短信：今天有空见一面吗？`);
  emit('closePanel');
}

const strategyDossier = computed(() => identityStrategyDossier(activeCard.value.id, activeCard.value.personId, props.model.state, activeCard.value));
const strategyTime = (at: number) => '第 ' + (Math.floor(at / 1440) + 1) + ' 天 ' + String(Math.floor(at % 1440 / 60)).padStart(2, '0') + ':' + String(at % 60).padStart(2, '0');
const strategyKindLabel = (kind: string) => kind === 'decision' ? '执行决议' : '民族精神到期';
</script>

<template>
  <section class="idcard-panel person-panel" aria-label="人物关系">
    <RelationshipMap :network="network" :center="activeCard.id" @select="selectCard" @profile="openProfile">
      <template #search>
        <button type="button" class="rel-tool" aria-label="搜索或切换人物" :aria-expanded="rosterOpen" @click="toggleRoster">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
        </button>
      </template>
      <template #directory>
        <div v-show="rosterOpen" ref="roster" class="rel-roster">
          <IdentityRosterPicker :card-catalog="cardCatalog" :active-id="activeCard.id" :active-protagonist="activeProtagonist"
            @select="id => { selectCard(id); rosterOpen=false; }" />
        </div>
      </template>
    </RelationshipMap>
    <details ref="profile" class="rel-profile" :key="activeCard.id">
      <summary>{{ activeCard.name }}的人物档案</summary>
      <p v-if="currentLocationLabel" class="rel-location">当前位置 · {{ currentLocationLabel }}</p>
    <!-- 人物档案：简介、特点与立绘 -->
    <section class="person-profile">
      <div class="person-profile-photo">
        <MapCharacterAvatar class="idcard-avatar" :person-id="activeCard.id" :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined" :name="activeCard.name" />
      </div>
      <div class="person-profile-body">
        <p v-if="activeCard.familySummary" class="person-profile-family">{{ activeCard.familySummary }}</p>
        <p v-for="(para, idx) in activeCard.bioParagraphs" :key="idx">{{ para }}</p>
        <p v-if="activeCard.quote && !activeCard.bioParagraphs.includes(activeCard.quote)" class="person-profile-quote">{{ activeCard.quote }}</p>
        <div class="idcard-trait-list">
          <span v-for="trait in activeCard.traits" :key="trait" class="idcard-trait-chip">{{ trait }}</span>
        </div>
        <div v-if="heldItems.length" class="person-held-items" data-person-held-items>
          <h6>随身物品</h6>
          <ul>
            <li v-for="item in heldItems" :key="item.itemId">{{ item.name }} <small>× {{ item.quantity }}{{ item.unit }}</small></li>
          </ul>
        </div>
        <button
          v-if="standingPreviewUrl"
          type="button"
          class="idcard-standing-toggle"
          @click="showStandingFigure = !showStandingFigure"
        >
          {{ showStandingFigure ? '收起立绘' : '查看立绘' }}
        </button>
      </div>
    </section>
    <div v-if="standingPreviewUrl && showStandingFigure" class="idcard-standing-drawer">
      <div class="idcard-standing-visual">
        <img :src="standingPreviewUrl" :alt="`${activeCard.name}立绘`" />
      </div>
    </div>

      <div v-if="activeCard.id !== viewerId" class="rel-viewpoint">
        <strong>与{{ network.people.get(viewerId)?.name }}的关系</strong>
        <p v-if="protagonistBond">{{ protagonistBond.roleLabel }} <b :style="{color:affinityColor(protagonistBond.affinity)}">{{ protagonistBond.statusTag }}</b></p>
        <p v-else>尚无交往记录</p>
        <p v-if="protagonistBond?.note">{{ protagonistBond.note }}</p>
      </div>
    </details>

    <!-- 全知档案：放在关系网之后，默认收起 -->
    <details class="idcard-strategy-section" data-omniscient-dossier>
      <summary class="idcard-strategy-summary"><div><h5>全知档案 · 特质与行动</h5><small>真实世界状态，不改变人物自身认知</small></div><b>全知模式</b></summary>
      <div v-if="strategyDossier.owner" class="idcard-strategy-grid">
        <article><h6>领导者特质</h6><p v-for="x in strategyDossier.traits" :key="x">{{ x }}</p><p v-if="!strategyDossier.traits.length">暂无</p></article>
        <article><h6>民族精神</h6><p v-for="x in strategyDossier.spirits" :key="x.title">{{ x.title }} · {{ x.expiresAt===null?'持续':strategyTime(x.expiresAt)+' 到期' }}</p><p v-if="!strategyDossier.spirits.length">暂无</p></article>
      </div>
      <div v-else-if="strategyDossier.npcTraits.length" class="idcard-npc-traits-block">
          <div class="idcard-npc-traits-head">
            <span class="idcard-npc-traits-title">人物特质 · 顾问禀赋</span>
            <div class="idcard-npc-advisor-pills">
              <span v-for="place in strategyDossier.advisorPlacements" :key="`${place.bandId}:${place.seat}`" class="idcard-npc-advisor-pill is-active">
                顾问生效中 · {{ place.bandName }} · {{ place.seatLabel }}
              </span>
              <span v-if="!strategyDossier.advisorPlacements.length" class="idcard-npc-advisor-pill">
                未任用 · 可于乐队内阁任命
              </span>
            </div>
          </div>
          <div class="idcard-npc-traits-grid">
            <article v-for="item in strategyDossier.npcTraits" :key="item.id" class="idcard-npc-trait-card">
              <div class="idcard-npc-trait-top">
                <span class="idcard-npc-trait-icon" aria-hidden="true">{{ item.icon }}</span>
                <div class="idcard-npc-trait-titles">
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.category }}<template v-if="item.recommendedSeat"> · 推荐 {{ item.recommendedSeat }}</template></small>
                </div>
              </div>
              <p class="idcard-npc-trait-summary">{{ item.summary }}</p>
              <div v-if="item.modifiers.length" class="idcard-npc-trait-mods">
                <span v-for="mod in item.modifiers" :key="mod" class="idcard-npc-trait-mod">{{ mod }}</span>
              </div>
            </article>
          </div>
      </div>
      <p v-else>暂无已记录的个人特质。</p>
      <article class="idcard-strategy-block"><h6>组织与职位</h6><p v-for="x in strategyDossier.organizations" :key="x.id">{{ x.kind }} · {{ x.title }} · {{ x.detail }}</p><p v-if="!strategyDossier.organizations.length">暂无组织记录</p></article>
      <article class="idcard-strategy-block"><h6>真实行动记录</h6><p v-for="x in strategyDossier.history" :key="x.id">{{ strategyTime(x.at) }} · {{ strategyKindLabel(x.kind) }} · {{ x.subject }} {{ x.note??'' }}</p><p v-for="x in strategyDossier.activity" :key="x.id">{{ strategyTime(x.at) }} · {{ x.title }} · {{ x.detail }}</p><p v-for="x in strategyDossier.beats" :key="x.id+'-'+x.text">Otherside · {{ x.text }}</p><p v-if="!strategyDossier.history.length&&!strategyDossier.activity.length&&!strategyDossier.beats.length">暂无行动记录</p></article>
    </details>

    <!-- Action Bar: Register Contact, Travel to Library, Compose Greeting/SMS -->
    <footer class="idcard-action-footer">
      <p v-if="actionFeedback" class="idcard-feedback-banner" role="status">
        {{ actionFeedback }}
      </p>
      <div class="idcard-action-buttons">
        <button
          v-if="activeCard.id !== viewerId"
          type="button"
          class="idcard-action-btn primary"
          :disabled="registered"
          @click="registerCardToContacts"
        >
          {{ registered ? '✓ 已收录至人际名录' : '＋ 收录至人际名录' }}
        </button>

        <button
          type="button"
          class="idcard-action-btn"
          v-if="activeCard.anchorZoneId"
          :disabled="isAtAnchorZone"
          @click="travelToAnchorLocation"
        >
          {{ isAtAnchorZone ? `当前已在${activeCard.anchorZoneLabel}` : `前往常驻地 · ${activeCard.anchorZoneLabel}` }}
        </button>

        <button
          v-if="activeCard.id !== viewerId"
          type="button"
          class="idcard-action-btn"
          @click="composeGreetingToCardHolder"
        >
          当面搭话
        </button>

        <button
          v-if="activeCard.id !== viewerId"
          type="button"
          class="idcard-action-btn"
          @click="composeSmsToCardHolder"
        >
          发送短信
        </button>
      </div>
    </footer>
  </section>
</template>
