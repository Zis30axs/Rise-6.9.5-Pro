<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import CivilCredentialStage from './CivilCredentialStage.vue';
import { civilArt } from './civil-credential-art';
import IdentityRosterPicker from './IdentityRosterPicker.vue';
import CredentialPersonPicker from './CredentialPersonPicker.vue';
import credentialPickerCss from './credential-person-picker.css?inline';
import StudentCredentialStage from './StudentCredentialStage.vue';
import { parcelPersonaAccent } from '../runtime/parcel-opening-state';
import { studentBadgeArt } from './student-credential-art';
import type { MapAvatarIdentity } from './map-character-avatar';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import { activeProtagonist as readActiveProtagonist } from '../runtime/protagonist-world';
import { credentialDirectory } from './credential-directory';
import {
  getIdentityCardCatalog,
  type IdentityCardMode,
  type ResidentIdentityCard
} from './identity-card';
import {
  livehousePasses,
  studentCredential
} from './credentials';
import type { ShellActions, ShellModel } from './types';
import LiveHousePassStage from './LiveHousePassStage.vue';

/**
 * 证件页：学生证、Live House 出演通行证与身份证（个人番号卡）。
 * 人物简介、关系网与人物动向在 PersonRelationsPanel（“我 · 关系”）。
 */
const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  initialPersonId?: string;
}>();

const activeProtagonist = computed<ProtagonistId>(() => readActiveProtagonist(props.model.state));
const civilCatalog = computed(() => getIdentityCardCatalog(props.model.state, activeProtagonist.value));
const directory = computed(() => credentialDirectory(props.model.state, activeProtagonist.value));
const cardCatalog = computed<ResidentIdentityCard[]>(() => cardMode.value === 'civil' ? civilCatalog.value : directory.value.people);

const selectedCardId = ref<string>(props.initialPersonId || activeProtagonist.value);
const cardMode = ref<IdentityCardMode>('student');
const studentRosterOpen = ref(false);
const studentRosterId = useId() + '-student-roster';
const studentRosterButton = ref<HTMLButtonElement>();

watch(
  () => props.initialPersonId,
  (nextId) => {
    selectedCardId.value = nextId || activeProtagonist.value;
    studentRosterOpen.value = false;
  }
);

const activeCard = computed<ResidentIdentityCard>(() => {
  const id = selectedCardId.value;
  const found = cardMode.value === 'civil'
    ? civilCatalog.value.find(row => row.id === id || row.personId === id || row.name === id)
    : directory.value.resolve(id);
  return found ?? cardCatalog.value[0]!;
});

function selectCard(cardId: string) {
  selectedCardId.value = cardId;
  if (studentRosterOpen.value) closeRoster();
}

function closeRoster() {
  studentRosterOpen.value = false;
  void nextTick(() => studentRosterButton.value?.focus({ preventScroll: true }));
}

function setCardMode(mode: IdentityCardMode) {
  if (cardMode.value !== mode) studentRosterOpen.value = false;
  cardMode.value = mode;
}

// ---------------------------------------------------------------------------
// 学生证
// ---------------------------------------------------------------------------
const student = computed(() => studentCredential(activeCard.value, props.model.state, activeProtagonist.value));
const studentAvatar = computed<MapAvatarIdentity>(() => {
  const id = activeCard.value.id;
  const protagonistId = id === 'protagonist-custom' ? 'custom' : isProtagonistId(id) ? id : undefined;
  return {
    name: activeCard.value.name,
    personId: id,
    protagonistId,
    customAvatar: protagonistId === 'custom' ? props.model.state.protagonists?.customProfile?.avatar : undefined,
  };
});

// ---------------------------------------------------------------------------
// 通行证
// ---------------------------------------------------------------------------
const passView = computed(() => livehousePasses(activeCard.value, props.model.state));
</script>

<template>
  <section class="idcard-panel cred-panel" :class="{ 'sc-shell': cardMode !== 'pass', 'lh-shell': cardMode === 'pass', 'civil-shell': cardMode === 'civil' }" aria-label="学生证与通行证">
    <div v-if="cardMode === 'student'" class="sc-scene" aria-hidden="true">
      <img class="sc-scene-lights" :src="studentBadgeArt.lights" alt="" draggable="false">
      <img class="sc-scene-skyline" :src="studentBadgeArt.skyline" alt="" draggable="false">
    </div>
    <div v-if="cardMode === 'student'" class="sc-grain" aria-hidden="true"></div>
    <header class="idcard-header">
      <component :is="'style'" v-if="cardMode !== 'civil'">{{ credentialPickerCss }}</component>
      <div :class="[cardMode === 'pass' ? 'idcard-header-top' : 'sc-mast', { 'cred-directory-bar': cardMode !== 'civil' }]">
        <div v-if="cardMode !== 'pass'" class="sc-mast-title">
          <img :src="cardMode === 'student' ? studentBadgeArt.crest : civilArt().emblem" alt="" draggable="false">
          <span class="sc-brand">未读之城</span>
          <h4>{{ cardMode === 'student' ? '学生证' : '身份证' }}</h4>
        </div>
        <div v-else class="idcard-title-group">
          <span class="idcard-eyebrow">LIVE HOUSE · 出演通行证</span>
          <h4 class="idcard-main-title">{{ activeCard.name }}</h4>
        </div>
        <button v-if="cardMode === 'civil'" ref="studentRosterButton" type="button" class="sc-switch"
                :aria-expanded="studentRosterOpen" :aria-controls="studentRosterId"
                @click="studentRosterOpen = !studentRosterOpen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="14" height="16" rx="2.5"/><path d="M8 2h10q3 0 3 3v12M7 17q3-4 6 0"/><circle cx="10" cy="11" r="2.25"/></svg>
          切换视角
        </button>
        <button v-else ref="studentRosterButton" type="button" class="cred-person-trigger"
                :aria-label="'选人，当前：' + activeCard.name" :aria-controls="studentRosterId" :aria-expanded="studentRosterOpen"
                @click="studentRosterOpen = !studentRosterOpen">
          <small>选人</small><strong>{{ activeCard.name }}</strong>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
        </button>
      </div>

      <nav class="cred-seg" role="tablist" aria-label="证件种类">
        <button type="button" role="tab" data-cred-tab="student" :aria-selected="cardMode === 'student'" :class="{ on: cardMode === 'student' }" @click="setCardMode('student')">学生证</button>
        <button type="button" role="tab" data-cred-tab="pass" :aria-selected="cardMode === 'pass'" :class="{ on: cardMode === 'pass' }" @click="setCardMode('pass')">
          通行证<i v-if="passView.passes.length" class="cred-seg-count">{{ passView.passes.length }}</i>
        </button>
        <button type="button" role="tab" data-cred-tab="civil" :aria-selected="cardMode === 'civil'" :class="{ on: cardMode === 'civil' }" @click="setCardMode('civil')">身份证</button>
      </nav>

      <div v-show="studentRosterOpen" :id="studentRosterId" :class="{ 'sc-student-roster': cardMode === 'civil' }">
        <IdentityRosterPicker v-if="cardMode === 'civil'"
          :card-catalog="cardCatalog" :active-id="activeCard.id" :active-protagonist="activeProtagonist"
          @select="selectCard"
        />
        <CredentialPersonPicker v-else-if="studentRosterOpen" :card-catalog="cardCatalog" :active-id="activeCard.id"
                                @select="selectCard" @close="closeRoster" />
      </div>
    </header>

    <StudentCredentialStage v-if="cardMode === 'student'" :key="activeCard.id"
                            :holder-id="activeCard.id" :credential="student" :avatar="studentAvatar"
                            :persona-accent="parcelPersonaAccent(model.state)" />
    <LiveHousePassStage v-else-if="cardMode === 'pass'" :key="activeCard.id" :view="passView" :avatar="studentAvatar" />
    <CivilCredentialStage v-else :key="'civil-' + activeCard.id" :card="activeCard" :avatar="studentAvatar" />
  </section>
</template>
