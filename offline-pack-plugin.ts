import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { loadNetworkArt } from './scripts/network_visual_assets.mjs';

/** Embed one approved local ZIP as a data URL. The card never fetches it. */
export function unreadCityOfflinePackPlugin(): Plugin {
  const query = '?offline-pack';
  return {
    name: 'unread-city-offline-pack',
    enforce: 'pre',
    resolveId(id) { if(id==='virtual:handset-network-art') return '\0'+id; },
    async load(id) {
      if(id==='\0virtual:handset-network-art') {
        const {avatars,wallpapers}=await loadNetworkArt(process.cwd());
        return 'export default '+JSON.stringify({avatars,wallpapers});
      }
      if (!id.includes(query)) return null;
      const filename = id.slice(0, id.indexOf(query));
      const normalized = filename.replaceAll('\\', '/');
      if (!normalized.endsWith('assets/circle-livehouse/packs/unread-city-circle-sandbox.zip')) {
        throw new Error('未登记的离线资源包：' + id);
      }
      const encoded = readFileSync(filename).toString('base64');
      return `export default ${JSON.stringify('data:application/zip;base64,' + encoded)};`;
    },
  };
}
