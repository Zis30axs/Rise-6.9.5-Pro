import { defineConfig, mergeConfig, type Plugin } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import base from './vite.config';
import { loadNetworkArt } from './scripts/network_visual_assets.mjs';
const transparent='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
// Opening assets are small and must remain present even before a Lite ZIP is installed.
const openingDirectories = ['assets/parcel-opening', 'assets/story-cg/academic-selection'];
const openingMedia = new Set(openingDirectories.flatMap(dir => readdirSync(join(process.cwd(), dir))
  .filter(file => file.endsWith('.webp')).map(file => 'data:image/webp;base64,' + readFileSync(join(process.cwd(), dir, file)).toString('base64'))));
const isOpeningAsset = /(?:[/\\])assets(?:[/\\])(?:parcel-opening|story-cg[/\\]academic-selection|map-avatars[/\\]soyo)\b/;
const soyoPortrait = 'data:image/webp;base64,' + readFileSync(join(process.cwd(), 'assets/map-avatars/soyo.webp')).toString('base64');
openingMedia.add(soyoPortrait);
export default defineConfig(mergeConfig({
  plugins:[{
    name:'unread-city-sites-suppress-heavy-media',enforce:'pre',apply:'build',
    async load(id:string) {
      if (id==='\0virtual:handset-network-art') {
        const {avatars,wallpapers}=await loadNetworkArt(process.cwd());
        return 'export default '+JSON.stringify({
          avatars:Object.fromEntries(Object.entries(avatars).map(([key,value])=>[key,value.startsWith('data:image/svg')?value:transparent])),
          wallpapers:Object.fromEntries(Object.keys(wallpapers).map(key=>[key,transparent])),
        });
      }
      if (isOpeningAsset.test(id)) return null;
      if (/\.(?:webp|png|jpe?g|avif|gif|mp3|mp4|ogg|m4a|webm|wav|zip|glb|vrm)(?:\?|$)/i.test(id)) return 'export default '+JSON.stringify(/\.(?:webp|png|jpe?g|avif|gif)(?:\?|$)/i.test(id)?transparent:'');
    },
  }, {
    name:'unread-city-sites-trim-inline-media',enforce:'post',apply:'build',
    generateBundle(_options,bundle) {
      for (const item of Object.values(bundle)) {
        if(item.type!=='chunk') continue;
        item.code=item.code.replace(/data:((?:image|audio|video)\/[\w.+-]+|application\/(?:octet-stream|zip));base64,[A-Za-z0-9+/=]+/g,
          (data:string,mime:string) => openingMedia.has(data) || mime==='image/svg+xml' && data.length<12000 ? data : mime.startsWith('image/') ? transparent : '');
      }
    },
  }] satisfies Plugin[],
},base));
