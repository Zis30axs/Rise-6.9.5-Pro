/** The bootstrap exposes data access, never a source-repository plugin. */
export const live2dPeople = ['soyo','anon','tomori','raana','taki','sakiko','mutsumi','uika','umiri','nyamu','poppin-kasumi','poppin-tae','poppin-rimi','poppin-saya','poppin-arisa','sumimi-mana','bang-kokoro','bang-mashiro','bang-aya','bang-himari','bang-nanami','bang-yukina','bang-rokka','toyama-asuka','bang-arale','bang-nonoka','bang-viola','toyokawa-mizuho','toyokawa-kiyoaki','toyokawa-sadaharu','mori-minami','tsuzuki-shifune'] as const;
export type Live2dPerson = typeof live2dPeople[number];
export interface Live2dOutfit {
  id: string; person: Live2dPerson; label: string; description: string; tags: string[];
  definitionSha: string | null; bundledSoyo: boolean;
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
export function live2dPack(): Live2dPackApi | undefined {
  return (globalThis as typeof globalThis & {__UC_LIVE2D__?: Live2dPackApi}).__UC_LIVE2D__;
}
