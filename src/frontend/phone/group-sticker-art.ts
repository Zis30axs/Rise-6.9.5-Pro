/** Local assets shipped with the embedded phone; no external image requests. */
import mygo_anon_01 from '../../../assets/stickers/mygo-chat/mygo-anon-01.webp?inline';
import mygo_anon_02 from '../../../assets/stickers/mygo-chat/mygo-anon-02.webp?inline';
import mygo_anon_03 from '../../../assets/stickers/mygo-chat/mygo-anon-03.webp?inline';
import mygo_anon_04 from '../../../assets/stickers/mygo-chat/mygo-anon-04.webp?inline';
import mygo_taki_01 from '../../../assets/stickers/mygo-chat/mygo-taki-01.webp?inline';
import mygo_taki_02 from '../../../assets/stickers/mygo-chat/mygo-taki-02.webp?inline';
import mygo_taki_03 from '../../../assets/stickers/mygo-chat/mygo-taki-03.webp?inline';
import mygo_taki_04 from '../../../assets/stickers/mygo-chat/mygo-taki-04.webp?inline';
import mygo_rana_01 from '../../../assets/stickers/mygo-chat/mygo-rana-01.webp?inline';
import mygo_rana_02 from '../../../assets/stickers/mygo-chat/mygo-rana-02.webp?inline';
import mygo_rana_03 from '../../../assets/stickers/mygo-chat/mygo-rana-03.webp?inline';
import mygo_rana_04 from '../../../assets/stickers/mygo-chat/mygo-rana-04.webp?inline';
import mygo_soyo_01 from '../../../assets/stickers/mygo-chat/mygo-soyo-01.webp?inline';
import mygo_soyo_02 from '../../../assets/stickers/mygo-chat/mygo-soyo-02.webp?inline';
import mygo_soyo_03 from '../../../assets/stickers/mygo-chat/mygo-soyo-03.webp?inline';
import mygo_soyo_04 from '../../../assets/stickers/mygo-chat/mygo-soyo-04.webp?inline';
import mygo_tomori_01 from '../../../assets/stickers/mygo-chat/mygo-tomori-01.webp?inline';
import mygo_tomori_02 from '../../../assets/stickers/mygo-chat/mygo-tomori-02.webp?inline';
import mygo_tomori_03 from '../../../assets/stickers/mygo-chat/mygo-tomori-03.webp?inline';
import mygo_tomori_04 from '../../../assets/stickers/mygo-chat/mygo-tomori-04.webp?inline';

const sources = new Map<string, string>([
  ['mygo-anon-01', mygo_anon_01],
  ['mygo-anon-02', mygo_anon_02],
  ['mygo-anon-03', mygo_anon_03],
  ['mygo-anon-04', mygo_anon_04],
  ['mygo-taki-01', mygo_taki_01],
  ['mygo-taki-02', mygo_taki_02],
  ['mygo-taki-03', mygo_taki_03],
  ['mygo-taki-04', mygo_taki_04],
  ['mygo-rana-01', mygo_rana_01],
  ['mygo-rana-02', mygo_rana_02],
  ['mygo-rana-03', mygo_rana_03],
  ['mygo-rana-04', mygo_rana_04],
  ['mygo-soyo-01', mygo_soyo_01],
  ['mygo-soyo-02', mygo_soyo_02],
  ['mygo-soyo-03', mygo_soyo_03],
  ['mygo-soyo-04', mygo_soyo_04],
  ['mygo-tomori-01', mygo_tomori_01],
  ['mygo-tomori-02', mygo_tomori_02],
  ['mygo-tomori-03', mygo_tomori_03],
  ['mygo-tomori-04', mygo_tomori_04],
]);
// Vite inlines the converted WebPs into the same offline pipeline as the classic pack.
const extra = import.meta.glob<string>('../../../assets/stickers/mygo-chat/*/*.webp', {
  eager: true,
  import: 'default',
  query: '?inline',
});
for (const [path, url] of Object.entries(extra)) {
  const name = path.slice(path.lastIndexOf('/') + 1, -'.webp'.length);
  sources.set(name, url);
}
export const groupStickerSource = (id?: string) => id ? sources.get(id) : undefined;
