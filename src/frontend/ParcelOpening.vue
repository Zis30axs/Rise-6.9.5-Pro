<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { academicMajors } from '../runtime/academics';
import { FRESHMAN_REGISTRATION_DAY, gameCalendar } from '../runtime/game-calendar';
import { activeProtagonist, protagonistNames } from '../runtime/protagonist-world';
import { DEFAULT_PERSONA_ACCENT, isParcelRecipient, parcelPersonaAccent, parcelRecipients, type ParcelOpeningAction } from '../runtime/parcel-opening-state';
import type { EnrollmentDesk } from '../runtime/parcel-opening';
import { normalizeCustomProtagonistProfile } from '../runtime/custom-protagonist-profile';
import { universityBuildings } from '../runtime/university-campus';
import { presentationFor } from './academic-enrollment';
import { studentCredential } from './credentials';
import { playableIdentityCard } from './identity-card';
import { parcelFacultyArt, parcelPortraits, postcard } from './parcel-opening/media';
import { personaInkColors } from './parcel-opening/persona-palette';
import { studentSignatureText } from './student-signature';
import { mountParcelRenderer, type ParcelRenderer, type ParcelRendererOptions } from './parcel-opening/renderer';
import styles from './parcel-opening/opening.css?inline';
import markup from './parcel-opening/markup.html?raw';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; desk: EnrollmentDesk }>();
// Capture the owner at mount. A delayed click must never register a different student.
const desk = props.desk;
const host = ref<HTMLDivElement>();
const recovery = ref<HTMLButtonElement>();
const fallback = ref(false);
const fallbackError = ref('');
let renderer: ParcelRenderer | undefined;

const visualIdentity = {
  soyo: { accent: '#8c4527', color: '#f5c18e', item: '茶杯' },
  sakiko: { accent: '#37588b', color: '#a2cbe7', item: '弯月' },
  emma: { accent: '#7e5926', color: '#edce80', item: '樱花' },
  renako: { accent: '#894461', color: '#f5afc7', item: '信封' },
};
function avatarUrl(path: string | undefined, doc: Document): string | null {
  if (!path) return null;
  try {
    const url = new URL(path, doc.baseURI);
    return url.origin === doc.location.origin && /^https?:$/.test(url.protocol) ? url.href : null;
  } catch { return null; }
}
const compactDate = (iso: string) => iso.replaceAll('-', '.');
const pad = (value: number) => String(value).padStart(2, '0');
function commit(action: ParcelOpeningAction) {
  const save = props.actions.commitParcelOpening;
  if (!save) throw new Error('暂时无法保存，请重新进入。');
  if (desk.kind === 'parcel') save(action);
  else {
    const owner = desk.initial.recipient;
    if (action.type === 'enroll') save({ type: 'enroll-personal', owner, majorId: action.majorId });
    else if (action.type === 'collect') save({ type: 'collect-personal', owner });
    else throw new Error('请核对当前登记人的姓名。');
  }
}

async function recover() {
  if (props.desk.initial.phase === 'collection') {
    try { commit({ type: 'collect' }); }
    catch (error) { fallbackError.value = error instanceof Error ? error.message : '暂时无法保存，请重试。'; }
    return;
  }
  fallbackError.value = '';
  fallback.value = false;
  await nextTick();
  await mountDesk();
}

async function mountDesk() {
  const node = host.value, initial = props.desk.initial;
  if (!node) return;
  try {
    if (!props.actions.commitParcelOpening) throw new Error('No parcel command handler');
    const root = node.shadowRoot ?? node.attachShadow({ mode: 'open', delegatesFocus: true });
    const doc = node.ownerDocument, style = doc.createElement('style'), template = doc.createElement('template');
    style.textContent = styles;
    template.innerHTML = markup; // Static local markup. No story or user content.
    root.append(style, template.content.cloneNode(true));
    const { clock } = props.model.state;
    const date = gameCalendar(clock.day), registration = gameCalendar(FRESHMAN_REGISTRATION_DAY);
    const actors = Object.fromEntries(parcelRecipients.map(id => [id, {
      id, name: protagonistNames[id], signature: studentSignatureText(id, protagonistNames[id]),
      photo: parcelPortraits[id], ...visualIdentity[id],
    }])) as ParcelRendererOptions['actors'];
    // Resume a saved Persona without consulting whichever Persona is now active in Tavern.
    let profile = normalizeCustomProtagonistProfile(props.model.state.protagonists?.customProfile);
    if (!profile && initial.recipient === null) {
      try { profile = normalizeCustomProtagonistProfile(props.actions.readPersona?.()); }
      catch { /* Non-Tavern previews and missing Persona selection don't block the four roles. */ }
    }
    const personaAccent = parcelPersonaAccent(props.model.state) ?? DEFAULT_PERSONA_ACCENT;
    const displayCustomName = profile?.name ?? '自定义主角';
    actors.custom = { id: 'custom', name: displayCustomName, signature: displayCustomName,
      photo: avatarUrl(profile?.avatar, doc), item: '八角星', ...personaInkColors(personaAccent) };
    const persona = profile
      ? { name: profile.name, description: profile.description, avatar: profile.avatar ?? null, accent: personaAccent, manual: false }
      : { name: '', description: '', avatar: null, accent: personaAccent, manual: true };
    const majors = Object.fromEntries(academicMajors.map(item => {
      const { en, icon } = presentationFor(item.id);
      const faculty = universityBuildings.find(building => building.major === item.id);
      return [item.id, { id: item.id, name: faculty?.name ?? item.name, en, icon,
        courses: item.subjects.map(subject => subject.name), photo: parcelFacultyArt(item.id) }];
    }));
    renderer = mountParcelRenderer(root, {
      actors, majors, postcard, initial, persona, nativePersonaAvailable: !!props.actions.readPersona,
      dates: {
        deliveryDate: compactDate(date.iso), deliveryTime: `${pad(clock.hour)} : ${pad(clock.minute)}`,
        cohort: String(registration.year), registrationShort: `${pad(registration.month)}.${pad(registration.date)}`,
        registrationWeekday: registration.weekdayLabel,
        postcardDate: `${pad(date.month)} / ${pad(date.date)}  ${['MON','TUE','WED','THU','FRI','SAT','SUN'][date.weekday - 1]}`,
      },
      getCredential() {
        const state = props.model.state, owner = activeProtagonist(state), majorId = state.academics?.majorId;
        return isParcelRecipient(owner) && majorId
          ? { majorId, credential: studentCredential(playableIdentityCard(state, owner), state, owner) } : null;
      },
      commit, exit: () => props.actions.exit(),
    });
  } catch (error) {
    console.warn('[UnreadCity] parcel presentation', error);
    node.shadowRoot?.replaceChildren();
    fallback.value = true;
    await nextTick();
    recovery.value?.focus();
  }
}

onMounted(mountDesk);
onBeforeUnmount(() => renderer?.dispose());
</script>

<template>
  <div v-show="!fallback" ref="host" class="parcel-opening-host" data-parcel-opening :data-enrollment-mode="desk.kind" tabindex="-1"></div>
  <section v-if="fallback" class="parcel-opening-host parcel-opening-recovery" role="dialog" aria-modal="true"
    aria-label="新生登记" @keydown.escape.stop.prevent="actions.exit()">
    <div>
      <h1>新生登记</h1>
      <p v-if="props.desk.initial.phase === 'collection'">入学登记已保存，稍后可在「我」里查看学生证。</p>
      <p v-else>暂时无法打开入学材料，请重试。</p>
      <p v-if="fallbackError" role="alert">{{ fallbackError }}</p>
      <button ref="recovery" type="button" @click="recover">{{ props.desk.initial.phase === 'collection' ? '收好学生证' : '重新打开入学材料' }}</button>
      <button type="button" @click="actions.exit()">返回酒馆</button>
    </div>
  </section>
</template>
