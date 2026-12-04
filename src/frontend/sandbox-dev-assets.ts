import type { SandboxAssetId } from '../runtime/sandbox-pack';

/** Source-tree preview only. The card build replaces this module, so none of these files ship in it. */
const sources: Record<SandboxAssetId, () => Promise<{ default: unknown }>> = {
  tokyo: () => import('../../assets/models/unread-city-tokyo-sandbox.glb?inline'),
  toyokawa: () => import('../../assets/models/toyokawa-executive-tower.glb?inline'),
  beijing: () => import('../../assets/beijing-sandbox/sandbox.glb?inline'),
  california: () => import('../../assets/california-sandbox/sandbox.glb?inline'),
  paris: () => import('../../assets/paris-sandbox/sandbox.glb.gz.bin?url&inline'),
  'paris-airport': () => import('../../assets/paris-sandbox/airport.glb.gz.bin?url&inline'),
  atlas: () => import('./atlas-data.json'),
  'still-paris': () => import('../../assets/paris-sandbox/stills/paris.webp?inline'),
  'still-eiffel': () => import('../../assets/paris-sandbox/stills/eiffel.webp?inline'),
  'still-arc': () => import('../../assets/paris-sandbox/stills/arc.webp?inline'),
  'still-louvre': () => import('../../assets/paris-sandbox/stills/louvre.webp?inline'),
  'still-notre-dame': () => import('../../assets/paris-sandbox/stills/notre-dame.webp?inline'),
  'still-invalides': () => import('../../assets/paris-sandbox/stills/invalides.webp?inline'),
  'still-alexandre': () => import('../../assets/paris-sandbox/stills/alexandre.webp?inline'),
  'still-cdg': () => import('../../assets/paris-sandbox/stills/cdg.webp?inline'),
  'still-cdg-airport': () => import('../../assets/paris-sandbox/stills/cdg-airport.webp?inline'),
  'still-paris-roissypole': () => import('../../assets/paris-sandbox/stills/paris-roissypole.webp?inline'),
};
export async function readSandboxSource(id: SandboxAssetId): Promise<unknown> {
  return (await sources[id]()).default;
}
