import roomDay from '../../../assets/backgrounds/classroom-day.webp?inline';
import roomDusk from '../../../assets/backgrounds/classroom-dusk.webp?inline';
import stage from '../../../assets/backgrounds/livehouse.webp?inline';
import parkDay from '../../../assets/backgrounds/park-day.webp?inline';
import parkDusk from '../../../assets/backgrounds/park-dusk.webp?inline';
import streetDusk from '../../../assets/backgrounds/street-dusk.webp?inline';
import streetNight from '../../../assets/backgrounds/street-night.webp?inline';
import shops from '../../../assets/backgrounds/commercial-day.webp?inline';
import aquarium from '../../../assets/backgrounds/aquarium-day.webp?inline';
import { dishPhotoLabels } from '../../runtime/dining';
import { diningPicture } from '../dining-art';
import type {NetworkPhotoId} from '../../runtime/network-media';
import type {NetworkAccount} from '../../runtime/network-identities';
import {art} from './art';
import {phoneModels} from '../phone-spatial-model';

export const networkPhotos: Record<NetworkPhotoId,string> = {
  'classroom-day':roomDay,'classroom-dusk':roomDusk,livehouse:stage,'park-day':parkDay,'park-dusk':parkDusk,
  'street-dusk':streetDusk,'street-night':streetNight,'commercial-day':shops,aquarium,
};
const covers=Object.values(networkPhotos);
// Never load the whole menu for a profile cover or an ordinary Xitter visit.
for (const id of Object.keys(dishPhotoLabels)) {
  Object.defineProperty(networkPhotos, id, { get: () => diningPicture(id.slice(5)) });
}
export function profileCover(a:NetworkAccount) {
  if(a.personId && art.wallpapers[a.personId]) return art.wallpapers[a.personId];
  const device=a.personId==='majo-emma'?'emma':a.personId==='watanare-renako'?'renako':null;
  if(device)return 'data:image/svg+xml,'+encodeURIComponent(phoneModels[device].art);
  let seed=2166136261; for(const c of a.id) seed=Math.imul(seed^c.charCodeAt(0),16777619);
  return covers[(seed>>>0)%covers.length];
}
