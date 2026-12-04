/** Optional 3D sandbox resources. The pack holds data files only; the bootstrap exposes access to them. */
export const sandboxAssetIds = [
  'tokyo', 'toyokawa', 'beijing', 'california', 'paris', 'paris-airport', 'atlas',
  'still-paris', 'still-eiffel', 'still-arc', 'still-louvre', 'still-notre-dame', 'still-invalides',
  'still-alexandre', 'still-cdg', 'still-cdg-airport', 'still-paris-roissypole',
] as const;
export type SandboxAssetId = typeof sandboxAssetIds[number];
/** `bundled` marks the source-tree preview, where the files need no installing. */
export interface SandboxPackStatus { installed: boolean; enabled: boolean; hydrating: boolean; generation: number; pack?: string; bundled?: boolean }
export interface SandboxPackApi {
  status(): SandboxPackStatus;
  restore(): Promise<void>;
  subscribe(listener: () => void): () => void;
  install(file: File, report: (progress: string) => void): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
  remove(): Promise<void>;
  getAsset(id: SandboxAssetId): Promise<Blob>;
}

function sourcePack(): SandboxPackApi {
  const key = 'unread-city.sandbox.enabled.v1';
  const read = () => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
  let enabled = read(), generation = 0;
  const listeners = new Set<() => void>();
  return {
    status: () => ({ installed: true, enabled, hydrating: false, generation, bundled: true }),
    async restore() {},
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    async install() {},
    async setEnabled(value) {
      enabled = value; generation++;
      try { localStorage.setItem(key, value ? '1' : '0'); } catch { /* The session choice still works. */ }
      for (const listener of listeners) listener();
    },
    async remove() {},
    async getAsset() { throw new Error('沙盘素材由源码目录提供'); },
  };
}
let source: SandboxPackApi | undefined;
export function sandboxPack(): SandboxPackApi | undefined {
  const installed = (globalThis as typeof globalThis & { __UC_SANDBOX__?: SandboxPackApi }).__UC_SANDBOX__;
  if (installed) return installed;
  return import.meta.env.DEV ? source ??= sourcePack() : undefined;
}
