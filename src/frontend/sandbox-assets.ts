import { sandboxPack, type SandboxAssetId } from '../runtime/sandbox-pack';
import { abandonSandbox } from './flat-map/preference';

/** Set by the standalone Tokyo viewer, which embeds its own copy of the files. */
declare const __UC_SANDBOX_SOURCES__: boolean | undefined;
const embedded = () => import.meta.env.DEV || (typeof __UC_SANDBOX_SOURCES__ !== 'undefined' && __UC_SANDBOX_SOURCES__ === true);
const packInstalled = () => !!sandboxPack() && !sandboxPack()!.status().bundled;

const urls = new Map<SandboxAssetId, Promise<string>>();
let generation = -1;
/** Blob URLs belong to one enabled pack. Replacing or removing it drops them together. */
function currentUrls() {
  const next = sandboxPack()?.status().generation ?? -1;
  if (next !== generation) {
    generation = next;
    for (const url of urls.values()) void url.then(value => { if (value.startsWith('blob:')) URL.revokeObjectURL(value); }, () => {});
    urls.clear();
  }
  return urls;
}
async function sourceFile(id: SandboxAssetId): Promise<unknown> {
  return (await import('./sandbox-dev-assets')).readSandboxSource(id);
}
async function locate(id: SandboxAssetId): Promise<string> {
  if (!packInstalled() && embedded()) return String(await sourceFile(id));
  const pack = sandboxPack();
  if (!pack) throw new Error('立体地图素材未安装');
  return URL.createObjectURL(await pack.getAsset(id));
}

/** A local data: or blob: address. A missing or damaged file returns the player to the flat map. */
export function sandboxAsset(id: SandboxAssetId): Promise<string> {
  const cache = currentUrls();
  let url = cache.get(id);
  if (!url) {
    url = locate(id).catch(error => { cache.delete(id); abandonSandbox(); throw error; });
    cache.set(id, url);
  }
  return url;
}

export let atlasData: unknown;
/** The world outlines must be ready before WorldMap is evaluated. */
export async function loadAtlasData(): Promise<void> {
  if (atlasData) return;
  if (!packInstalled() && embedded()) { atlasData = await sourceFile('atlas'); return; }
  const pack = sandboxPack();
  if (!pack) throw new Error('立体地图素材未安装');
  atlasData = JSON.parse(await (await pack.getAsset('atlas')).text());
}
