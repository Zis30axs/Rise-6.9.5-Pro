/** Public scenery only. The model sees these captions and keys, never files, images or device data. */
export const networkPhotoLabels = {
  'classroom-day': '白天的教室', 'classroom-dusk': '夕照中的教室', livehouse: '演出场地',
  'park-day': '白天的公园', 'park-dusk': '傍晚的公园', 'street-dusk': '黄昏的街道',
  'street-night': '夜里的街灯', 'commercial-day': '白天的商业街', aquarium: '水族馆',
} as const;
export type NetworkPhotoId = keyof typeof networkPhotoLabels;
export function networkPhoto(value: unknown): NetworkPhotoId | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string' || !Object.hasOwn(networkPhotoLabels,value)) throw Error('没有这张配图。');
  return value as NetworkPhotoId;
}
