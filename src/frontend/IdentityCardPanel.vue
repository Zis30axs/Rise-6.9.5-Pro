<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import IdentityRosterPicker from './IdentityRosterPicker.vue';
import mutsumiStageAsideUrl from '../../assets/downtown-art/characters/mutsumi/uniform/neutral-aside.webp';
import mutsumiNeutralUrl from '../../assets/downtown-art/characters/mutsumi/uniform/neutral.webp';
import mutsumiShyUrl from '../../assets/downtown-art/characters/mutsumi/uniform/shy.webp';
import mutsumiSmileUrl from '../../assets/downtown-art/characters/mutsumi/uniform/smile.webp';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import { activeProtagonist as readActiveProtagonist } from '../runtime/protagonist-world';
import {
  getIdentityCardCatalog,
  resolveIdentityCardById,
  type IdentityCardMode,
  type IdentityCardSide,
  type IdentityPhotoPose,
  type ResidentIdentityCard
} from './identity-card';
import {
  ageOn,
  barcodeBars,
  livehousePasses,
  myNumberExpiry,
  studentCredential,
  wardOfAddress
} from './credentials';
import type { ShellActions, ShellModel } from './types';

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
const cardCatalog = computed<ResidentIdentityCard[]>(() =>
  getIdentityCardCatalog(props.model.state, activeProtagonist.value)
);

const selectedCardId = ref<string>(props.initialPersonId || activeProtagonist.value);
const cardMode = ref<IdentityCardMode>('student');
const photoPose = ref<IdentityPhotoPose>('standard');
const passIndex = ref<number>(0);
const studentInsertOpen = ref(false);
const studentInsertId = useId() + '-student-insert';

// ============================================================================
// 3D 卡片（ISO/IEC 7810 ID-1 比例）
// ============================================================================
const rotX = ref<number>(-6);
const rotY = ref<number>(12);
const cardScale = ref<number>(1);
const isDragging3D = ref<boolean>(false);
const thicknessLayers = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

let dragPointerId: number | null = null;
let dragStartX = 0;
let dragStartY = 0;
let dragStartRotX = 0;
let dragStartRotY = 0;
let studentGesture = false;
let studentDrag = false;
let dragBeginSide: IdentityCardSide = 'front';

const cardSide = computed<IdentityCardSide>(() => {
  const normY = (((rotY.value % 360) + 540) % 360) - 180;
  return Math.abs(normY) > 90 ? 'back' : 'front';
});

const card3DTransformStyle = computed(() => ({
  transform: `rotateX(${rotX.value.toFixed(2)}deg) rotateY(${rotY.value.toFixed(2)}deg) scale3d(${cardScale.value.toFixed(3)}, ${cardScale.value.toFixed(3)}, 1)`
}));

const hologramGlareStyle = computed(() => {
  const normY = (((rotY.value % 360) + 540) % 360) - 180;
  const glareX = 50 + normY * 0.85;
  const glareY = 50 - rotX.value * 1.4;
  const hueShift = Math.round((normY * 2.2 + rotX.value * 1.8 + 360) % 360);
  return {
    '--glare-x': `${glareX.toFixed(1)}%`,
    '--glare-y': `${glareY.toFixed(1)}%`,
    '--holo-hue': `${hueShift}deg`
  };
});

function adjustCard3DView(preset: 'front' | 'angled' | 'back') {
  if (preset !== 'back') studentInsertOpen.value = false;
  if (preset === 'front') {
    rotX.value = 0;
    rotY.value = 0;
    cardScale.value = 1;
  } else if (preset === 'angled') {
    rotX.value = -9;
    rotY.value = 20;
    cardScale.value = 1;
  } else if (preset === 'back') {
    rotX.value = 0;
    rotY.value = 180;
  }
}

function toggleFlip() {
  if (cardMode.value === 'student' && student.value.status === 'none') return;
  if (cardSide.value === 'front') {
    adjustCard3DView('back');
  } else {
    adjustCard3DView('front');
  }
}

function adjustCardZoom(delta: number) {
  cardScale.value = Math.min(1.18, Math.max(0.84, Number((cardScale.value + delta).toFixed(2))));
}

function onCardPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('button')) return;
  const el = event.currentTarget as HTMLElement;
  if (dragPointerId !== null) return;
  studentGesture = cardMode.value === 'student';
  if (studentGesture && (student.value.status === 'none' || !target?.closest('.mode-student'))) return;
  studentDrag = false;
  dragBeginSide = cardSide.value;
  dragPointerId = event.pointerId;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
  dragStartRotX = rotX.value;
  dragStartRotY = rotY.value;
  // Student IDs wait for a horizontal gesture so vertical swipes still scroll the panel.
  if (!studentGesture) {
    isDragging3D.value = true;
    el.setPointerCapture(event.pointerId);
  }
}

function onCardPointerMove(event: PointerEvent) {
  if (event.pointerId !== dragPointerId) return;
  const dx = event.clientX - dragStartX;
  const dy = event.clientY - dragStartY;
  if (studentGesture) {
    if (!studentDrag) {
      if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
      studentDrag = true;
      isDragging3D.value = true;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const delta = Math.min(74, Math.abs(dx) * 0.78);
      rotY.value = dragBeginSide === 'front' ? delta : 180 - delta;
    }
    return;
  }
  if (!isDragging3D.value) return;
  rotY.value = dragStartRotY + dx * 0.55;
  rotX.value = Math.max(-42, Math.min(42, dragStartRotX - dy * 0.42));
}

function onCardPointerUp(event: PointerEvent) {
  if (event.pointerId !== dragPointerId) return;
  isDragging3D.value = false;
  dragPointerId = null;
  if (!studentGesture) return;
  studentGesture = false;
  const dx = Math.abs(event.clientX - dragStartX), dy = Math.abs(event.clientY - dragStartY);
  const flip = event.type === 'pointerup' && (studentDrag ? dx >= 36 : dx <= 8 && dy <= 8);
  if (!flip && !studentDrag) return;
  const next = flip ? (dragBeginSide === 'front' ? 'back' : 'front') : dragBeginSide;
  rotX.value = 0;
  rotY.value = next === 'back' ? 180 : 0;
  if (next === 'front') studentInsertOpen.value = false;
}

function onCardPointerLeave(event: PointerEvent) {
  if (studentGesture && !studentDrag) onCardPointerUp(event);
}

function onCardWheel(event: WheelEvent) {
  const target = event.target as HTMLElement | null;
  if (!target?.closest('.jp-mynumber-rig')) return;
  const delta = event.deltaY < 0 ? 0.04 : -0.04;
  const next = Math.min(1.18, Math.max(0.84, Number((cardScale.value + delta).toFixed(2))));
  if (next === cardScale.value) return;
  event.preventDefault();
  cardScale.value = next;
}

watch(
  () => props.initialPersonId,
  (nextId) => {
    selectedCardId.value = nextId || activeProtagonist.value;
    adjustCard3DView('front');
  }
);

const activeCard = computed<ResidentIdentityCard>(() =>
  resolveIdentityCardById(selectedCardId.value, props.model.state, activeProtagonist.value)
);

const isMutsumiCard = computed<boolean>(() => activeCard.value.id === 'bang-mutsumi');

watch(activeCard, () => {
  photoPose.value = 'standard';
  passIndex.value = 0;
});
watch(() => activeCard.value.id, () => {
  if (cardMode.value === 'student') adjustCard3DView('front');
});

function selectCard(cardId: string) {
  selectedCardId.value = cardId;
}

function setCardMode(mode: IdentityCardMode) {
  cardMode.value = mode;
  adjustCard3DView('front');
}

const mutsumiExpressionSpriteUrl = computed<string>(() => {
  if (photoPose.value === 'smile') return mutsumiSmileUrl;
  if (photoPose.value === 'shy') return mutsumiShyUrl;
  if (photoPose.value === 'stage') return mutsumiStageAsideUrl;
  return mutsumiNeutralUrl;
});

// ---------------------------------------------------------------------------
// 学生证
// ---------------------------------------------------------------------------
const student = computed(() => studentCredential(activeCard.value, props.model.state, activeProtagonist.value));
const studentBars = computed(() => {
  const bars = student.value.studentNo ? barcodeBars(student.value.studentNo) : [];
  let x = 0;
  return bars.map((w, i) => {
    const rect = { x, w, on: i % 2 === 0 };
    x += w + 1;
    return rect;
  }).filter(r => r.on);
});
const studentBarsWidth = computed(() => {
  const last = studentBars.value[studentBars.value.length - 1];
  return last ? last.x + last.w : 1;
});

// ---------------------------------------------------------------------------
// 通行证
// ---------------------------------------------------------------------------
const passView = computed(() => livehousePasses(activeCard.value, props.model.state));
const activePass = computed(() => passView.value.passes[Math.min(passIndex.value, passView.value.passes.length - 1)] ?? null);

// ---------------------------------------------------------------------------
// 身份证（个人番号卡）
// ---------------------------------------------------------------------------
function dateCn(value: string | null): string {
  if (!value) return '—';
  const parts = value.split('.');
  if (parts.length !== 3) return value;
  return `${Number(parts[0])}年${Number(parts[1])}月${Number(parts[2])}日`;
}

const civilBirthLabel = computed<string>(() => {
  const parts = activeCard.value.birthDate.split('.');
  if (parts.length !== 3) return activeCard.value.birthDate;
  const year = Number(parts[0]);
  const era = year >= 1989 ? `平成${year - 1988}年` : year >= 1926 ? `昭和${year - 1925}年` : '';
  return `${year}年${Number(parts[1])}月${Number(parts[2])}日生${era ? `（${era}）` : ''}`;
});

const civilWard = computed<string | null>(() => wardOfAddress(activeCard.value.residenceAddress));
const civilIssuer = computed<string>(() => civilWard.value ? `东京都${civilWard.value}长` : '住所地区市町村长');
const civilSeal = computed<string>(() => civilWard.value ? `${civilWard.value}长之印` : '区市町村长印');
const civilExpiry = computed<string | null>(() => {
  const age = ageOn(activeCard.value.birthDate, activeCard.value.issueDate);
  return myNumberExpiry(activeCard.value.birthDate, activeCard.value.issueDate, age !== null && age < 18 ? 5 : 10);
});
const civilCertExpiry = computed<string | null>(() =>
  myNumberExpiry(activeCard.value.birthDate, activeCard.value.issueDate, 5)
);

/** 12 位个人番号按 4-4-4 分组显示在背面 */
const myNumberDigits = computed<string[]>(() => {
  const raw = activeCard.value.cardSerial.replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
  return [raw.slice(0, 4), raw.slice(4, 8), raw.slice(8, 12)];
});

const securityFourDigits = computed<string>(() => {
  const raw = activeCard.value.cardSerial.replace(/\D/g, '');
  return raw.slice(-6, -2) || '0114';
});

const modeTitle = computed(() => (cardMode.value === 'student' ? '学生证' : cardMode.value === 'pass' ? '出演通行证' : '身份证'));
</script>

<template>
  <section class="idcard-panel cred-panel" aria-label="学生证与通行证">
    <header class="idcard-header">
      <div class="idcard-header-top">
        <div class="idcard-title-group">
          <span class="idcard-eyebrow">证件 · {{ modeTitle }}</span>
          <h4 class="idcard-main-title">
            {{ activeCard.name }}
            <span class="idcard-native-name">{{ activeCard.nativeName }}</span>
          </h4>
        </div>
        <button
          type="button"
          class="idcard-flip-btn"
          :aria-pressed="cardSide === 'back'"
          :disabled="cardMode === 'student' && student.status === 'none'"
          @click="toggleFlip"
        >
          {{ cardSide === 'front' ? '看背面' : '看正面' }}
        </button>
      </div>

      <nav class="cred-seg" role="tablist" aria-label="证件种类">
        <button type="button" role="tab" data-cred-tab="student" :aria-selected="cardMode === 'student'" :class="{ on: cardMode === 'student' }" @click="setCardMode('student')">学生证</button>
        <button type="button" role="tab" data-cred-tab="pass" :aria-selected="cardMode === 'pass'" :class="{ on: cardMode === 'pass' }" @click="setCardMode('pass')">
          通行证<i v-if="passView.passes.length" class="cred-seg-count">{{ passView.passes.length }}</i>
        </button>
        <button type="button" role="tab" data-cred-tab="civil" :aria-selected="cardMode === 'civil'" :class="{ on: cardMode === 'civil' }" @click="setCardMode('civil')">身份证</button>
      </nav>

      <IdentityRosterPicker
        :card-catalog="cardCatalog"
        :active-id="activeCard.id"
        :active-protagonist="activeProtagonist"
        @select="selectCard"
      />
    </header>

    <div
      class="idcard-3d-viewport"
      :class="{ 'is-dragging': isDragging3D, 'is-student-stage': cardMode === 'student' }"
      data-idcard-3d-stage
      @pointerdown="onCardPointerDown"
      @pointermove="onCardPointerMove"
      @pointerup="onCardPointerUp"
      @pointercancel="onCardPointerUp"
      @lostpointercapture="onCardPointerUp"
      @pointerleave="onCardPointerLeave"
      @wheel="onCardWheel"
    >
      <div class="idcard-3d-toolbar" aria-label="证件视角">
        <div v-if="isMutsumiCard && cardMode !== 'pass'" class="idcard-toolbar-poses" role="group" aria-label="证件照神态">
          <span class="idcard-pose-label">证件照</span>
          <button type="button" class="idcard-3d-ctrl-btn" :class="{ active: photoPose === 'standard' }" @click.stop="photoPose = 'standard'">正装</button>
          <button type="button" class="idcard-3d-ctrl-btn" :class="{ active: photoPose === 'smile' }" @click.stop="photoPose = 'smile'">浅笑</button>
          <button type="button" class="idcard-3d-ctrl-btn" :class="{ active: photoPose === 'shy' }" @click.stop="photoPose = 'shy'">微赧</button>
        </div>
        <span v-else-if="cardMode !== 'student' || student.status !== 'none'" class="idcard-3d-hint">{{ cardMode === 'student' ? '点按证件翻面' : '拖动卡片可以翻看' }}</span>

        <div v-if="cardMode !== 'student' || student.status !== 'none'" class="idcard-3d-controls">
          <button type="button" class="idcard-3d-ctrl-btn" title="正面平视" @click.stop="adjustCard3DView('front')">平视</button>
          <button type="button" class="idcard-3d-ctrl-btn" title="斜着看" @click.stop="adjustCard3DView('angled')">斜看</button>
          <button type="button" class="idcard-3d-ctrl-btn icon-only" aria-label="缩小证件" title="缩小" @click.stop="adjustCardZoom(-0.08)">−</button>
          <button type="button" class="idcard-3d-ctrl-btn icon-only" aria-label="放大证件" title="放大" @click.stop="adjustCardZoom(0.08)">＋</button>
        </div>
      </div>

      <div v-if="cardMode === 'pass' && passView.passes.length > 1" class="cred-pass-switch" role="group" aria-label="所属乐队">
        <button
          v-for="(item, idx) in passView.passes"
          :key="item.bandId"
          type="button"
          class="idcard-3d-ctrl-btn"
          :class="{ active: activePass?.bandId === item.bandId }"
          @click.stop="passIndex = idx"
        >
          {{ item.bandName }}
        </button>
      </div>

      <div class="idcard-3d-scene">
        <article
          class="jp-mynumber-rig"
          :class="[`mode-${cardMode}`, { 'is-dragging': isDragging3D, 'is-empty': cardMode === 'student' && student.status === 'none' }]"
          :style="[card3DTransformStyle, hologramGlareStyle]"
          :data-cred-mode="cardMode"
        >
          <div
            v-for="zOffset in thicknessLayers"
            :key="zOffset"
            class="jp-card-thickness-layer"
            :style="{ transform: `translateZ(${zOffset}px)` }"
            aria-hidden="true"
          ></div>

          <!-- ======================= 正面 ======================= -->
          <div class="jp-card-face jp-card-front"
               :aria-hidden="cardMode === 'student' && cardSide === 'back' ? true : undefined"
               :inert="cardMode === 'student' && cardSide === 'back' ? true : undefined">
            <div v-if="cardMode === 'civil'" class="jp-guilloche-pattern" aria-hidden="true"></div>
            <div class="jp-3d-glare" aria-hidden="true"></div>

            <!-- 学生证 -->
            <div v-if="cardMode === 'student'" class="cred-face cred-student" :class="`is-${student.status}`" data-student-card>
              <template v-if="student.status !== 'none'">
                <span class="cred-stu-sleeve-slot" aria-hidden="true"></span>
                <div class="cred-stu-band">
                  <svg class="cred-crest" viewBox="0 0 40 40" aria-hidden="true">
                    <circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" stroke-width="1.4" />
                    <circle cx="20" cy="20" r="15.5" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.7" />
                    <path d="M7 27 Q14 19 20 23 Q27 17 33 27 Z" fill="currentColor" opacity="0.85" />
                    <path d="M20 8.5 L21.6 13.2 L26.5 13.3 L22.6 16.2 L24 20.9 L20 18.1 L16 20.9 L17.4 16.2 L13.5 13.3 L18.4 13.2 Z" fill="currentColor" />
                  </svg>
                  <div class="cred-stu-school">
                    <strong>星见丘大学</strong>
                    <small>HOSHIMIGAOKA UNIVERSITY</small>
                  </div>
                  <span class="cred-stu-kind">学生证</span>
                </div>
                <div class="cred-stu-body">
                  <svg class="cred-stu-campus" viewBox="0 0 500 132" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
                    <path d="M0 128h500M20 125V89l48-28h63l32 28v36m-55 0V96m-77 7h121m-24-35h44m-5 57V59l39-17h103l23 17v66M180 83h148m-116 42V90h19v35m29 0V90h19v35m60 0V92l37-26h70l33 25v33m-126-24h110m-25 0v25m-39-25v25M227 42V26l33-21 32 21v16m-41-5v-8h18v8"
                          fill="none" stroke="currentColor" stroke-width="1.5"/>
                  </svg>
                  <div class="cred-photo">
                    <svg v-if="isMutsumiCard && photoPose !== 'standard'" class="jp-portrait-svg" viewBox="0 0 256 256" preserveAspectRatio="xMidYMin slice" role="img" :aria-label="`${activeCard.name}证件照`">
                      <image :href="mutsumiExpressionSpriteUrl" x="-200.53" y="-6.68" width="668.44" height="1170.07" />
                    </svg>
                    <MapCharacterAvatar v-else class="idcard-avatar" :person-id="activeCard.id" :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined" :name="activeCard.name" />
                  </div>
                  <dl class="cred-stu-fields">
                    <div class="cred-stu-name">
                      <dt>姓名</dt>
                      <dd><strong>{{ student.holderName }}</strong><small v-if="student.nativeName && student.nativeName !== student.holderName">{{ student.nativeName }}</small></dd>
                    </div>
                    <div>
                      <dt>学部</dt>
                      <dd :class="{ muted: !student.faculty }">{{ student.faculty ? `${student.faculty} · ${student.major ?? ''}`.replace(/ · $/, '') : '专业待定' }}</dd>
                    </div>
                    <div>
                      <dt>年级</dt>
                      <dd>{{ student.grade }} · {{ student.cohort }}</dd>
                    </div>
                    <div>
                      <dt>学号</dt>
                      <dd class="mono" :class="{ muted: !student.studentNo }">{{ student.studentNo ?? '报到后发放' }}</dd>
                    </div>
                  </dl>
                </div>
                <div class="cred-stu-foot">
                  <svg v-if="student.studentNo" class="cred-barcode" :viewBox="`0 0 ${studentBarsWidth} 10`" preserveAspectRatio="none" aria-hidden="true">
                    <rect v-for="(bar, idx) in studentBars" :key="idx" :x="bar.x" y="0" :width="bar.w" height="10" />
                  </svg>
                  <span v-if="student.status === 'enrolled'" class="cred-stu-valid mono">有效期至 {{ student.validUntil }}</span>
                  <span v-else class="cred-stu-valid">报到后启用</span>
                  <span class="cred-stu-status">{{ student.statusLabel }}</span>
                </div>
              </template>
              <div v-else class="cred-empty">
                <strong>没有星见丘大学的学生证</strong>
                <p>{{ activeCard.name }}没有星见丘大学的学籍记录。</p>
                <small>{{ activeCard.gradeOrTitle }}</small>
              </div>
            </div>

            <!-- Live House 出演通行证 -->
            <div v-else-if="cardMode === 'pass'" class="cred-face cred-pass" data-livehouse-pass>
              <template v-if="activePass">
                <span class="cred-pass-slot" aria-hidden="true"></span>
                <div class="cred-pass-top">
                  <span class="cred-pass-venue">LIVE HOUSE</span>
                  <span class="cred-pass-kind">出演者通行证</span>
                </div>
                <div class="cred-pass-body">
                  <div class="cred-photo cred-pass-photo">
                    <MapCharacterAvatar class="idcard-avatar" :person-id="activeCard.id" :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined" :name="activeCard.name" />
                  </div>
                  <div class="cred-pass-main">
                    <strong class="cred-pass-band">{{ activePass.bandName }}</strong>
                    <span class="cred-pass-name">{{ activeCard.name }}</span>
                    <span class="cred-pass-role">{{ activePass.role }}<template v-if="activePass.isLeader"> · 队长</template></span>
                  </div>
                </div>
                <div class="cred-pass-foot">
                  <span>登记 {{ activePass.joinedOn }}</span>
                  <span class="mono">{{ activePass.passNo }}</span>
                </div>
              </template>
              <div v-else class="cred-empty dark">
                <strong>没有出演通行证</strong>
                <p>在 Live House 登记乐队，或接受乐队邀请入队后，凭登记记录发放。</p>
                <small v-if="passView.former.length">曾在 {{ passView.former.map(f => f.bandName).join('、') }}，退团后已失效。</small>
              </div>
            </div>

            <!-- 身份证（个人番号卡） -->
            <div v-else class="jp-front-layout">
              <div class="jp-top-row">
                <div class="jp-name-box">
                  <span class="jp-box-tag">姓名</span>
                  <div class="jp-name-content">
                    <span class="jp-romaji-furigana">{{ activeCard.romanizedName }}</span>
                    <strong class="jp-kanji-name">{{ activeCard.nativeName }}</strong>
                  </div>
                </div>
                <div class="jp-card-title-badge">
                  <div class="jp-card-title-text">
                    <span>个人番号</span>
                    <span>卡</span>
                  </div>
                </div>
              </div>

              <div class="jp-address-row">
                <span class="jp-box-tag">住所</span>
                <div class="jp-address-content">
                  <p class="jp-address-main">{{ activeCard.residenceAddress }}</p>
                </div>
              </div>

              <div class="jp-main-lower">
                <div class="jp-photo-col">
                  <div class="jp-photo-frame">
                    <svg v-if="isMutsumiCard && photoPose !== 'standard'" class="jp-portrait-svg" viewBox="0 0 256 256" preserveAspectRatio="xMidYMin slice" role="img" :aria-label="`${activeCard.name}证件照`">
                      <image :href="mutsumiExpressionSpriteUrl" x="-200.53" y="-6.68" width="668.44" height="1170.07" />
                    </svg>
                    <MapCharacterAvatar
                      v-else
                      class="idcard-avatar jp-portrait-img"
                      :person-id="activeCard.id"
                      :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined"
                      :name="activeCard.name"
                      role="img"
                      aria-hidden="false"
                      :aria-label="`${activeCard.name}证件照`"
                    />
                  </div>
                  <span class="jp-photo-sec-code">{{ securityFourDigits }}</span>
                </div>

                <div class="jp-center-col">
                  <div class="jp-birth-sex-row">
                    <span class="jp-birth-text">{{ civilBirthLabel }}</span>
                    <div class="jp-sex-box">
                      <span class="jp-box-tag-sm">性别</span>
                      <strong>{{ activeCard.gender }}</strong>
                    </div>
                  </div>

                  <div class="jp-mayor-row">
                    <div class="jp-mayor-info">
                      <span class="jp-issue-date">{{ dateCn(activeCard.issueDate) }}交付</span>
                      <strong class="jp-mayor-title">{{ civilIssuer }}</strong>
                    </div>
                    <div class="jp-hanko-seal" aria-label="交付机关公印">
                      <span>{{ civilSeal.slice(0, 3) }}</span>
                      <span>{{ civilSeal.slice(3) }}</span>
                    </div>
                  </div>

                  <div class="jp-validity-ribbon">
                    <span class="jp-validity-date">{{ dateCn(civilExpiry) }}前有效</span>
                    <span class="jp-validity-label">有效期限</span>
                  </div>

                  <div class="jp-cert-slot">
                    <span class="jp-cert-label">电子证明书<br />有效期限</span>
                    <span class="jp-cert-val">{{ dateCn(civilCertExpiry) }}</span>
                  </div>
                </div>

                <div class="jp-ghost-col" aria-hidden="true">
                  <div class="jp-ghost-photo">
                    <MapCharacterAvatar class="idcard-avatar" :person-id="activeCard.id" :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined" :name="activeCard.name" />
                  </div>
                  <span class="jp-jlis-micro">J-LIS</span>
                </div>
              </div>

              <div class="jp-bottom-strip">
                <span class="jp-bottom-ministry">个人番号卡 · {{ civilWard ? `东京都${civilWard}` : '东京都' }}</span>
                <span class="jp-bottom-sign">本人签名 <strong>{{ activeCard.signatureText }}</strong></span>
              </div>
            </div>
          </div>

          <!-- ======================= 背面 ======================= -->
          <div class="jp-card-face jp-card-back"
               :aria-hidden="cardMode === 'student' && cardSide === 'front' ? true : undefined"
               :inert="cardMode === 'student' && cardSide === 'front' ? true : undefined">
            <div v-if="cardMode === 'civil'" class="jp-back-pattern" aria-hidden="true"></div>
            <div class="jp-3d-glare" aria-hidden="true"></div>

            <div v-if="cardMode === 'student'" class="cred-face cred-stu-back" data-student-card-back>
              <template v-if="student.status !== 'none'">
                <span class="cred-stu-sleeve-slot" aria-hidden="true"></span>
                <div class="cred-stu-back-band">
                  <strong>星见丘大学</strong><span>持证须知</span>
                </div>
                <div class="cred-stu-back-body">
                  <div class="cred-stu-back-notes">
                    <p>{{ student.statusNote }}</p>
                    <template v-if="student.status === 'enrolled'">
                      <h6>校内通行</h6>
                      <ul class="cred-chip-list">
                        <li v-for="place in student.access" :key="place">{{ place }}</li>
                      </ul>
                    </template>
                  </div>
                  <div class="cred-stu-pocket" :class="{ 'is-open': studentInsertOpen }">
                    <div :id="studentInsertId" class="cred-stu-insert" :aria-hidden="!studentInsertOpen">
                      <svg v-if="studentInsertOpen" viewBox="0 0 100 82" role="img" aria-label="一张橘白猫的插画小照">
                        <path fill="#c7d9db" d="M0 0h100v82H0z"/>
                        <circle cx="68" cy="23" r="17" fill="#f8e8bb"/>
                        <path d="M0 69q25-17 53-6t47-3v22H0Z" fill="#9cbaac"/>
                        <path d="M28 38q-4-16 1-22 11 4 17 13 6-1 11 0 8-9 17-12 4 7 1 21 5 8 2 18-4 14-26 15-25-2-28-16-2-8 5-17Z" fill="#ce946a" stroke="#875a45" stroke-width="1.5"/>
                        <path d="m30 24 11 8-11 5Zm42 0-11 8 11 5Z" fill="#dfa596"/>
                        <path d="M24 52q16 1 27-11 10 12 26 11-2 17-26 19-24-1-27-19Z" fill="#f8e8c8"/>
                        <path d="M33 46q4 5 9 0m17 0q4 5 9 0m-22 8 5 2 4-2m-4 2v4m0 0q-4 4-8 0m8 0q4 4 8 0m6 0 12 4m-13-8 14 1m-41 3-13 4m14-8-14 1" stroke="#654c43" stroke-width="1.2" stroke-linecap="round" fill="none"/>
                        <path d="M45 30l3 9m5-9-1 10m7-9-4 8" fill="none" stroke="#a37056" stroke-width="1.5" stroke-linecap="round"/>
                      </svg>
                      <span v-else aria-hidden="true">✦</span>
                    </div>
                    <button type="button" class="cred-stu-pocket-button" :aria-expanded="studentInsertOpen" :aria-controls="studentInsertId" @click.stop="studentInsertOpen = !studentInsertOpen">
                      {{ studentInsertOpen ? '收起小照' : '翻开夹页' }}
                    </button>
                  </div>
                </div>
                <div class="cred-stu-back-foot">
                  <span>星见丘大学 学生课</span>
                  <span class="mono">{{ student.status === 'enrolled' ? '发证 ' + student.issueDate : '报到时发证' }}</span>
                </div>
              </template>
            </div>

            <div v-else-if="cardMode === 'pass'" class="cred-face cred-pass-back">
              <template v-if="activePass">
                <div class="cred-pass-back-body">
                  <section>
                    <h6>乐队成员</h6>
                    <p>{{ activePass.memberNames.join('、') }}</p>
                    <small>队长：{{ activePass.leaderName }}</small>
                  </section>
                  <section>
                    <h6>可出入</h6>
                    <ul class="cred-chip-list dark">
                      <li>舞台与后台</li>
                      <li>舞台试音排练</li>
                      <li v-if="activePass.isLeader">演出档期预约</li>
                    </ul>
                  </section>
                  <section>
                    <h6>下一场演出</h6>
                    <p v-if="activePass.nextShow">{{ activePass.nextShow.title }} · {{ activePass.nextShow.when }}</p>
                    <p v-else class="muted">暂无预约演出</p>
                  </section>
                </div>
                <div class="cred-pass-back-foot">
                  <span>Live House 演出现场</span>
                  <span>凭乐队登记发放，退团即失效</span>
                </div>
              </template>
              <div v-else class="cred-empty dark">
                <strong>Live House 演出现场</strong>
                <p>出演者通行证凭乐队登记记录发放。</p>
              </div>
            </div>

            <div v-else class="jp-back-layout">
              <div class="jp-back-top">
                <div class="jp-back-chip-area">
                  <div class="jp-gold-ic-chip" aria-label="IC芯片">
                    <span></span><span></span><span></span><span></span>
                    <span></span><span></span><span></span><span></span>
                  </div>
                </div>

                <div class="jp-back-number-area">
                  <div class="jp-mynumber-header">
                    <span class="jp-mynumber-title">个人番号</span>
                    <span class="jp-mynumber-sub">INDIVIDUAL NUMBER</span>
                  </div>
                  <div class="jp-mynumber-digits" aria-label="12位个人番号">
                    <span v-for="(block, idx) in myNumberDigits" :key="idx" class="jp-digit-group">{{ block }}</span>
                  </div>
                  <div class="jp-back-holder-line">
                    <span>姓名 <strong>{{ activeCard.nativeName }}</strong></span>
                    <span>{{ civilBirthLabel.split('（')[0] }}</span>
                  </div>
                </div>
              </div>

              <div class="jp-tsuiki-box">
                <div class="jp-tsuiki-label">追<br />记<br />栏</div>
                <ul class="jp-tsuiki-list">
                  <li class="jp-tsuiki-empty">无追记事项</li>
                </ul>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
