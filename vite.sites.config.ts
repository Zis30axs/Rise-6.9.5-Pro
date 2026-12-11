import { defineConfig, mergeConfig, type Plugin } from 'vite';
import base from './vite.config';
import { loadNetworkArt } from './scripts/network_visual_assets.mjs';
const transparent='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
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
      if (/\.(?:webp|png|jpe?g|avif|gif|mp3|mp4|ogg|m4a|webm|wav|zip|glb|vrm)(?:\?|$)/i.test(id)) return 'export default '+JSON.stringify(/\.(?:webp|png|jpe?g|avif|gif)(?:\?|$)/i.test(id)?transparent:'');
    },
  }, {
    name:'unread-city-sites-trim-inline-media',enforce:'post',apply:'build',
    generateBundle(_options,bundle) {
      for (const item of Object.values(bundle)) {
        if(item.type!=='chunk') continue;
        item.code=item.code.replace(/data:((?:image|audio|video)\/[\w.+-]+|application\/(?:octet-stream|zip));base64,[A-Za-z0-9+/=]+/g,
          (data:string,mime:string) => mime==='image/svg+xml' && data.length<12000 ? data : mime.startsWith('image/') ? transparent : '');
      }
    },
  }] satisfies Plugin[],
},base));
