import { parseState, reduceState } from './model';
import { activeParcelOpening, isParcelRecipient, normalizeParcelAccent, type ParcelOpeningAction, type ParcelOpeningState } from './parcel-opening-state';
import { normalizeCustomProtagonistProfile, type CustomProtagonistProfile } from './custom-protagonist-profile';
import type { WorldState } from '../frontend/types';

/** Isolated local commands (not part of the story/LLM WorldAction protocol). */
export function reduceParcelOpening(previous: WorldState, action: ParcelOpeningAction, nativePersona?: CustomProtagonistProfile | null): WorldState {
  const before = parseState(previous);
  const parcel = activeParcelOpening(before);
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
        const profile = normalizeCustomProtagonistProfile(nativePersona);
        const accent = normalizeParcelAccent(action.accent);
        if (!profile || profile.name !== action.expectedName || (profile.avatar ?? null) !== action.expectedAvatar)
          throw new Error('酒馆当前的 Persona 已改变。请重新进入，再确认收件人。');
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
    case 'ordinary-registration':
      return set(before, { ...parcel, phase: 'complete' });
  }
  throw new Error('现在无法完成这一步，请重新查看包裹。');
}
