import { dishPhotoLabels } from './dining';

/** Public scenery only. The model sees these captions and keys, never files, images or device data. */
export const sceneryPhotoLabels = {
  'classroom-day': '白天的教室', 'classroom-dusk': '夕照中的教室', livehouse: '演出场地',
  'park-day': '白天的公园', 'park-dusk': '傍晚的公园', 'street-dusk': '黄昏的街道',
  'street-night': '夜里的街灯', 'commercial-day': '白天的商业街', aquarium: '水族馆',
} as const;
export const networkPhotoLabels = Object.assign({}, sceneryPhotoLabels, dishPhotoLabels);
export type NetworkPhotoId = keyof typeof networkPhotoLabels;
export function networkPhoto(value: unknown): NetworkPhotoId | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string' || !Object.hasOwn(networkPhotoLabels,value)) throw Error('没有这张配图。');
  return value as NetworkPhotoId;
}

/** Optional public search keywords generated alongside a post. Invalid metadata is ignored. */
export function networkImageSearch(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f<>]/u.test(value)) return;
  const query = value.trim().replace(/\s+/gu, ' ');
  if (!query || query.length > 100 || /(?:[a-z][a-z0-9+.-]*:\/\/|www\.|(?:data|javascript|blob|file):|@)/iu.test(query)) return;
  return query;
}
