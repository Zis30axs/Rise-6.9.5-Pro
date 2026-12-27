import { parseState, reduceState } from './model';
import { activeParcelOpening, DEFAULT_PERSONA_ACCENT, isParcelRecipient, normalizeParcelAccent, parcelPersonaAccent,
  type ParcelOpeningAction, type ParcelOpeningState, type ParcelRecipient } from './parcel-opening-state';
import { activeProtagonist } from './protagonist-world';
import { normalizeCustomProtagonistProfile, type CustomProtagonistProfile } from './custom-protagonist-profile';
import type { WorldState } from '../frontend/types';

export type EnrollmentDesk =
  | { kind: 'parcel'; initial: NonNullable<ReturnType<typeof activeParcelOpening>> }
  | { kind: 'personal'; initial: Extract<ParcelOpeningState, { phase: 'registration' | 'collection' }> };

export type EnrollmentAction = ParcelOpeningAction
  | { type: 'enroll-personal'; owner: ParcelRecipient; majorId: string }
  | { type: 'collect-personal'; owner: ParcelRecipient };

/** This is a view of the active student's own record, never another delivery. */
export function activeEnrollmentDesk(state: WorldState): EnrollmentDesk | null {
  const parcel = activeParcelOpening(state);
  if (parcel) return { kind: 'parcel', initial: parcel };
  if (state.academics && !state.academics.studentCardPending) return null;
  const recipient = activeProtagonist(state);
  const phase = state.academics ? 'collection' : 'registration';
  return { kind: 'personal', initial: recipient === 'custom'
    ? { phase, recipient, accent: parcelPersonaAccent(state) ?? DEFAULT_PERSONA_ACCENT }
    : { phase, recipient } };
}

/** Isolated local commands (not part of the story/LLM WorldAction protocol). */
export function reduceParcelOpening(previous: WorldState, action: EnrollmentAction, nativePersona?: CustomProtagonistProfile | null): WorldState {
  const before = parseState(previous);
  const parcel = activeParcelOpening(before);
  if (action.type === 'enroll-personal' || action.type === 'collect-personal') {
    if (parcel || action.owner !== activeProtagonist(before)) throw new Error('请核对当前登记人的姓名。');
    if (action.type === 'enroll-personal' && !before.academics) {
      const next = reduceState(before, { type: 'choose_academics', majorId: action.majorId });
      next.academics!.studentCardPending = true;
      return next;
    }
    if (action.type === 'collect-personal' && before.academics?.studentCardPending) {
      delete before.academics.studentCardPending;
      return before;
    }
    throw new Error('登记情况已经改变，请重新进入。');
  }
  if (!parcel) throw new Error('这只包裹已经收好了。');
  function set(next: WorldState, marker: ParcelOpeningState): WorldState {
    return { ...next, protagonists: { ...next.protagonists!, parcelOpening: marker } };
  }
  switch (action.type) {
    case 'arrive':
      if (parcel.phase === 'pending') return set(before, { phase: 'arrived', recipient: null });
      break;
    case 'open':
      if ((parcel.phase !== 'pending' && parcel.phase !== 'arrived') || !isParcelRecipient(action.recipient)) break;
      if (action.recipient === 'custom') {
        const accent = normalizeParcelAccent(action.accent);
        const profile = action.manualCustom
          ? normalizeCustomProtagonistProfile({ name: action.expectedName, description: action.customDescription ?? '', ...(action.expectedAvatar ? { avatar: action.expectedAvatar } : {}) })
          : normalizeCustomProtagonistProfile(nativePersona);
        if (!profile || (!action.manualCustom && (profile.name !== action.expectedName || (profile.avatar ?? null) !== action.expectedAvatar)))
          throw new Error(action.manualCustom ? '请先填写有效的自定义主角姓名。' : '酒馆当前的 Persona 已改变。请重新进入，再确认收件人。');
        if (!accent) throw new Error('请选择有效的署名颜色。');
        const next = reduceState(before, { type: 'add_custom_protagonist', profile });
        return set(next, { phase: 'registration', recipient: 'custom', accent });
      } else {
        const next = reduceState(before, { type: 'switch_protagonist', target: action.recipient });
        return set(next, { phase: 'registration', recipient: action.recipient });
      }
    case 'enroll':
      if (parcel.phase === 'registration') {
        const next = reduceState(before, { type: 'choose_academics', majorId: action.majorId });
        return set(next, { ...parcel, phase: 'collection' });
      }
      break;
    case 'collect':
      if (parcel.phase === 'collection') return set(before, { ...parcel, phase: 'complete' });
      break;
  }
  throw new Error('现在无法完成这一步，请重新查看包裹。');
}
