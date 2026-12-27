<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import StudentCredentialFace from './StudentCredentialFace.vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import type { StudentCredential } from './credentials';
import { resolveMapCharacterAvatar, type MapAvatarIdentity } from './map-character-avatar';
import { studentBadgeArt, studentBadgeCharm } from './student-credential-art';
import { normalizeParcelAccent } from '../runtime/parcel-opening-state';

const props = defineProps<{
  credential: StudentCredential;
  avatar: MapAvatarIdentity;
  holderId: string;
  personaAccent?: string | null;
}>();

const back = ref(false);
const pull = ref(0);
const shine = ref('');
const dialog = ref<HTMLDialogElement>();
const closeButton = ref<HTMLButtonElement>();
const modal = ref<'insert' | 'present' | null>(null);
const dialogTitle = useId() + '-credential-dialog-title';
const enrolled = computed(() => props.credential.status === 'enrolled');
const charm = computed(() => studentBadgeCharm(props.holderId));
const isPersona = computed(() => props.avatar.protagonistId === 'custom');
const personaAvatar = computed(() => isPersona.value && !!resolveMapCharacterAvatar(props.avatar));
const accent = computed(() => isPersona.value ? normalizeParcelAccent(props.personaAccent) : null);
let press: { id: number; x: number; y: number } | undefined;
let suppressClick = false;
let opener: HTMLElement | null = null;

function switchSide() {
  back.value = !back.value;
  pull.value = 0;
}

function pointerDown(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function moving(event: PointerEvent) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (event.pointerType === 'mouse' && !reduce) {
    const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    shine.value = Math.max(0, Math.min(100, 100 * (event.clientX - left) / width)).toFixed(1) + '%';
  }
  if (!press || press.id !== event.pointerId) return;
  const dx = event.clientX - press.x, dy = event.clientY - press.y;
  if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(dy)) {
    pull.value = 0;
    return;
  }
  const target = event.currentTarget as HTMLButtonElement;
  if (!target.hasPointerCapture(event.pointerId)) target.setPointerCapture(event.pointerId);
  if (!reduce) pull.value = Math.min(58, Math.abs(dx) * .82) * (back.value ? -1 : 1);
}

function pointerDone(event: PointerEvent) {
  if (!press || press.id !== event.pointerId) return;
  const dx = Math.abs(event.clientX - press.x), dy = Math.abs(event.clientY - press.y);
  press = undefined;
  pull.value = 0;
  if (event.type === 'pointerup' && dx >= 34 && dx >= dy * 1.2) {
    suppressClick = true;
    switchSide();
  }
}

function pointerLeave(event: PointerEvent) {
  shine.value = '';
  if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) pointerDone(event);
}

function tap(event: MouseEvent) {
  if (event.detail > 0 && suppressClick) {
    suppressClick = false;
    return;
  }
  switchSide();
}

async function openDialog(kind: 'insert' | 'present', event: MouseEvent) {
  if (kind === 'present' && !enrolled.value) return;
  const d = dialog.value;
  if (!d || d.open) return;
  opener = event.currentTarget as HTMLElement;
  modal.value = kind;
  if (typeof d.showModal === 'function') d.showModal();
  else d.setAttribute('open', '');
  await nextTick();
  d.scrollTop = 0;
  closeButton.value?.focus({ preventScroll: true });
}

function closed() {
  modal.value = null;
  opener?.focus({ preventScroll: true });
  opener = null;
}

function closeDialog() {
  const d = dialog.value;
  if (!d?.open) return;
  if (typeof d.close === 'function') d.close();
  else {
    d.removeAttribute('open');
    closed();
  }
}

function backdrop(event: MouseEvent) {
  const d = dialog.value;
  if (!d || event.target !== d) return;
  const r = d.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeDialog();
}
</script>

<template>
  <section class="sc-stage" :class="{ 'sc-persona-accent': accent }"
           :style="accent ? { '--sc-persona-accent': accent } : undefined" data-cred-mode="student"
           :aria-label="credential.status === 'none' ? '学生证' : credential.schoolName + '学生证'">
    <div v-if="credential.status === 'none'" class="sc-no-record" data-student-card>
      <MapCharacterAvatar v-if="personaAvatar" class="sc-persona-thumb" v-bind="avatar" />
      <img v-else :src="studentBadgeArt.crest" alt="" draggable="false">
      <strong>暂无在读学生证</strong>
      <p>{{ credential.holderName }} · {{ credential.statusNote }}</p>
    </div>
    <template v-else>
      <div class="sc-display">
        <div class="sc-rig" :class="{ 'sc-rig-back': back, 'sc-pulling': pull !== 0 }"
             :style="{ '--sc-y': (back ? 180 : 0) + 'deg', '--sc-pull': pull + 'deg', '--sc-shine': shine || '67%' }">
          <div class="sc-lace" aria-hidden="true"></div>
          <div class="sc-plate">
            <div class="sc-face sc-face-front" :inert="back ? true : undefined" :aria-hidden="back ? true : undefined">
              <img class="sc-sleeve" :src="studentBadgeArt.sleeve" alt="" draggable="false">
              <StudentCredentialFace :credential="credential" :avatar="avatar" />
              <div class="sc-glint" aria-hidden="true"></div>
            </div>
            <div class="sc-face sc-face-back" :inert="!back ? true : undefined" :aria-hidden="!back ? true : undefined">
              <img class="sc-sleeve" :src="studentBadgeArt.sleeve" alt="" draggable="false">
              <StudentCredentialFace reverse :credential="credential" :avatar="avatar" />
              <div class="sc-glint" aria-hidden="true"></div>
            </div>
          </div>
          <button type="button" class="sc-hit" :aria-label="back ? '翻回证件正面' : '翻到证件背面'"
                  :aria-pressed="back" @click="tap" @pointerdown="pointerDown" @pointermove="moving"
                  @pointerup="pointerDone" @pointercancel="pointerDone" @lostpointercapture="pointerDone" @pointerleave="pointerLeave" />
          <img class="sc-clasp" :src="studentBadgeArt.clasp" alt="" draggable="false">
          <button type="button" class="sc-charm" aria-label="打开卡套夹页" aria-haspopup="dialog" @click="openDialog('insert', $event)">
            <img :src="charm" alt="" draggable="false">
          </button>
        </div>
      </div>

      <div class="sc-bottom">
        <p class="sc-guide" aria-live="polite">{{ back ? '校园通行与持证须知' : '点一下证件，翻看背面' }}</p>
        <div class="sc-actions">
          <button type="button" class="sc-action" data-student-flip :aria-pressed="back" @click="switchSide">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6C2 7 1 9 1 12s4 6 10 6m2-12c6 0 10 2 10 6 0 2-1 3-3 4M8 15l3 3-3 3M16 9l-3-3 3-3"/><rect x="8" y="9.5" width="8" height="5" rx="1.2"/></svg>
            {{ back ? '看正面' : '翻面' }}
          </button>
          <button type="button" class="sc-action" data-student-pocket aria-haspopup="dialog" @click="openDialog('insert', $event)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5V3h11a2 2 0 0 1 2 2v12h-2"/><rect x="3" y="7" width="14" height="14" rx="2"/><path d="m4 17 4-4 3 3 3-4 3 3"/><circle cx="13" cy="11" r=".75"/></svg>
            夹页
          </button>
          <button type="button" class="sc-action sc-action-primary" :disabled="!enrolled" aria-haspopup="dialog" @click="openDialog('present', $event)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V4h4M3 16v4h4m14-4v4h-4m4-12V4h-4"/><rect x="6" y="8" width="12" height="8" rx="1.5"/><path d="M9 11v2m3-2h3m-3 2h2"/></svg>
            {{ enrolled ? '出示证件' : '待启用' }}
          </button>
        </div>
        <p class="sc-footnote">{{ credential.officeLabel.replace(' ', ' · ') }}</p>
      </div>
    </template>

    <dialog ref="dialog" class="sc-dialog" data-shell-native-dialog :class="{ 'sc-dialog-present': modal === 'present' }"
            :aria-labelledby="dialogTitle" aria-modal="true" @close="closed" @cancel.prevent="closeDialog"
            @keydown.esc.stop.prevent="closeDialog" @click="backdrop">
      <div class="sc-dialog-heading">
        <h5 :id="dialogTitle">{{ modal === 'present' ? '出示学生证' : '卡套夹页' }}</h5>
        <button ref="closeButton" type="button" class="sc-dialog-close" aria-label="关闭" @click="closeDialog">×</button>
      </div>
      <StudentCredentialFace v-if="modal === 'present'" :credential="credential" :avatar="avatar" />
      <figure v-else-if="modal === 'insert'" class="sc-polaroid" data-student-insert>
        <img :src="studentBadgeArt.cat" alt="一张橘白猫的插画小照" draggable="false">
      </figure>
    </dialog>
  </section>
</template>
