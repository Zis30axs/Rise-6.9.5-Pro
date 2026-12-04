import type { Page } from '@playwright/test';

const stills = ['paris', 'eiffel', 'arc', 'louvre', 'notre-dame', 'invalides', 'alexandre', 'cdg', 'cdg-airport', 'paris-roissypole'];
const files: Record<string, string> = {
  tokyo: '/assets/models/unread-city-tokyo-sandbox.glb',
  toyokawa: '/assets/models/toyokawa-executive-tower.glb',
  beijing: '/assets/beijing-sandbox/sandbox.glb',
  california: '/assets/california-sandbox/sandbox.glb',
  paris: '/assets/paris-sandbox/sandbox.glb.gz.bin',
  'paris-airport': '/assets/paris-sandbox/airport.glb.gz.bin',
  atlas: '/src/frontend/atlas-data.json',
  ...Object.fromEntries(stills.map(name => [`still-${name}`, `/assets/paris-sandbox/stills/${name}.webp`])),
};

/** Stands in for an installed and enabled sandbox pack, and opens the map in its 3D view. */
export async function enableSandbox(page: Page) {
  await page.addInitScript(sources => {
    try { localStorage.setItem('unread-city.map.view.v1', '3d'); } catch { /* Opaque frames have no storage. */ }
    const pack = {
      status: () => ({ installed: true, enabled: true, hydrating: false, generation: 1, pack: 'fixture' }),
      subscribe: () => () => {},
      restore: async () => {}, install: async () => {}, setEnabled: async () => {}, remove: async () => {},
      getAsset: async (id: string) => (await fetch(self.origin + sources[id])).blob(),
    };
    // A packaged card may assign its own empty pack; the fixture stays in place.
    Object.defineProperty(globalThis, '__UC_SANDBOX__', { configurable: true, get: () => pack, set() {} });
  }, files);
}
