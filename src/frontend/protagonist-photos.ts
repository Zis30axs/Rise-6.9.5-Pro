import soyo from '../../assets/parcel-opening/soyo.webp?inline';
import sakiko from '../../assets/parcel-opening/sakiko.webp?inline';
import emma from '../../assets/parcel-opening/emma.webp?inline';
import renako from '../../assets/parcel-opening/renako.webp?inline';
import { protagonistPersonId, type ProtagonistId } from '../runtime/dual-protagonists';

// Shared by the first-screen parcel, credentials, character icons and handset.
// Keep each photo below Lite's 30,000-byte externalization threshold.
export const protagonistPhotos = { soyo, sakiko, emma, renako } satisfies Record<Exclude<ProtagonistId, 'custom'>, string>;

// A single person can be addressed by viewpoint, contact, resident or map ID.
type PhotoId = keyof typeof protagonistPhotos;
const photoIds = new Map<string, PhotoId>([['wata-renako', 'renako']]);
for (const id of Object.keys(protagonistPhotos) as PhotoId[]) {
  photoIds.set(id, id);
  photoIds.set(`protagonist-${id}`, id);
  const resident = protagonistPersonId(id);
  if (resident) photoIds.set(resident, id);
}
export const protagonistPhotoId = (key: string) => photoIds.get(key);
export const protagonistAvatars = Object.fromEntries(
  Array.from(photoIds, ([key, id]) => [key, protagonistPhotos[id]] as const),
);
