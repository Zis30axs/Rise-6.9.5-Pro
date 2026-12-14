import type { ParcelOpeningAction, ParcelOpeningState, ParcelRecipient, ParcelStockRecipient } from '../../runtime/parcel-opening-state';
import type { StudentCredential } from '../credentials';

interface OpeningActor {
  id: ParcelRecipient;
  name: string;
  signature: string;
  accent: string;
  color: string;
  item: string;
  photo: string | null;
}

interface OpeningMajor {
  id: string;
  name: string;
  en: string;
  icon: string;
  courses: string[];
  photo: string;
}

export interface ParcelRendererOptions {
  initial: Exclude<ParcelOpeningState, { phase: 'complete' }>;
  actors: Record<ParcelStockRecipient, OpeningActor> & Partial<Record<'custom', OpeningActor>>;
  persona: { name: string; avatar: string | null; accent: string } | null;
  nativePersonaAvailable: boolean;
  majors: Record<string, OpeningMajor>;
  postcard: string;
  dates: { deliveryDate: string; deliveryTime: string; cohort: string; registrationShort: string; registrationWeekday: string; postcardDate: string };
  getCredential(): { majorId: string; credential: StudentCredential } | null;
  commit(action: ParcelOpeningAction): void;
  exit(): void;
}
export interface ParcelRenderer {
  focus(): void;
  dispose(): void;
}
export function mountParcelRenderer(root: ShadowRoot, options: ParcelRendererOptions): ParcelRenderer;
