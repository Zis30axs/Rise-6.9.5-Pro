import type { Plugin } from 'vite';
import { loadNetworkArt } from './scripts/network_visual_assets.mjs';

/** Embed the locally sourced network avatars and wallpapers. */
export function unreadCityOfflinePackPlugin(): Plugin {
  return {
    name: 'unread-city-offline-pack',
    enforce: 'pre',
    resolveId(id) { if(id==='virtual:handset-network-art') return '\0'+id; },
    async load(id) {
      if(id==='\0virtual:handset-network-art') {
        const {avatars,wallpapers}=await loadNetworkArt(process.cwd());
        return 'export default '+JSON.stringify({avatars,wallpapers});
      }
      return null;
    },
  };
}
