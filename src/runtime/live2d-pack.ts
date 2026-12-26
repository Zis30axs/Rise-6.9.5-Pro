import ourNotes from './ournotes-catalog.json';
/** The bootstrap exposes data access, never a source-repository plugin. */
const offlinePeople = ['soyo','anon','tomori','raana','taki','sakiko','mutsumi','uika','umiri','nyamu','poppin-kasumi','poppin-tae','poppin-rimi','poppin-saya','poppin-arisa','sumimi-mana','bang-kokoro','bang-mashiro','bang-aya','bang-himari','bang-nanami','bang-yukina','bang-rokka','toyama-asuka','bang-arale','bang-nonoka','bang-viola','toyokawa-mizuho','toyokawa-kiyoaki','toyokawa-sadaharu','mori-minami','tsuzuki-shifune'] as const;
export type Live2dPerson = typeof offlinePeople[number] | keyof typeof ourNotes.people;
export const live2dPeople: readonly Live2dPerson[] = [...new Set<Live2dPerson>([...offlinePeople, ...Object.keys(ourNotes.people) as (keyof typeof ourNotes.people)[]])];
export interface Live2dOutfit {
  id: string; person: Live2dPerson; label: string; description: string; tags: string[];
  definitionSha: string | null; bundledSoyo: boolean;
  ourNotesKey?: string; automatic?: boolean;
}
export interface Live2dPackStatus { installed: boolean; enabled: boolean; hydrating?: boolean; generation: number; pack: string; models: Live2dOutfit[] }
export interface Live2dPackApi {
  status(): Live2dPackStatus;
  restore?(): Promise<void>;
  subscribe(listener: () => void): () => void;
  install(file: File, report: (progress: string) => void): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
  remove(): Promise<void>;
  getAsset(sha: string): Promise<Blob>;
}
export const ourNotesPeople = ourNotes.people;
export const ourNotesCatalog = ourNotes.models.map(row => ({ ...row, person: row.person as Live2dPerson }));
export function withOurNotes(status: Live2dPackStatus): Live2dPackStatus {
  if (!status.installed || !status.enabled || status.hydrating) return status;
  const known = new Set(status.models.map(row => row.id));
  const remote = ourNotesCatalog.filter(row => !known.has(row.id)).map<Live2dOutfit>(row => ({
    id: row.id, person: row.person, label: row.label, description: '', tags: row.tags,
    definitionSha: null, bundledSoyo: false, ourNotesKey: row.key, automatic: row.auto,
  }));
  return {...status, models: [...status.models, ...remote]};
}
const wrappers = new WeakMap<Live2dPackApi, Live2dPackApi>();
export function live2dPack(): Live2dPackApi | undefined {
  const raw = (globalThis as typeof globalThis & {__UC_LIVE2D__?: Live2dPackApi}).__UC_LIVE2D__;
  if (!raw) return undefined;
  let api = wrappers.get(raw);
  if (!api) {
    api = {...raw, status: () => withOurNotes(raw.status())};
    wrappers.set(raw, api);
  }
  return api;
}
