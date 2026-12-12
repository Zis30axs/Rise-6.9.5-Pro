import { campusPortraitIds, isCampusPortraitId } from './campus-portrait-ids';

export const TSUKINOMORI_STUDENT_TYPE = 'tsukinomori-student';
export const TSUKINOMORI_GATE_ID = 'tsukinomori-gate';
export const TSUKINOMORI_STUDENT_LABEL = '月之森学生';

const generalPortraitIds = ['deepseek', 'xiaoyang', 'claude'] as const;
export const tsukinomoriPortraitIds = ['tsukinomori-short', 'tsukinomori-ponytail', 'tsukinomori-medium'] as const;
export const streetNpcTypes = ['busin', 'elder', 'teene', 'woman'] as const;
export type StreetNpcType = typeof streetNpcTypes[number];
export type AppearanceNpcType = typeof TSUKINOMORI_STUDENT_TYPE | StreetNpcType;
export function isStreetNpcType(value: unknown): value is StreetNpcType {
  return streetNpcTypes.includes(value as StreetNpcType);
}
export function isAppearanceNpcType(value: unknown): value is AppearanceNpcType {
  return value === TSUKINOMORI_STUDENT_TYPE || isStreetNpcType(value);
}

export const npcPortraitIds = [...generalPortraitIds, ...tsukinomoriPortraitIds, ...streetNpcTypes, ...campusPortraitIds] as const;
export type NpcCharacterModelId = typeof npcPortraitIds[number];

/** Appearance is derived from the saved identity, never from render order or a new random seed. */
export function characterForPerson(id: string, npcType?: AppearanceNpcType): NpcCharacterModelId {
  if (isCampusPortraitId(id)) return id;
  if (isStreetNpcType(npcType)) return npcType;
  let hash = 2166136261;
  for (const character of id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const portraits = npcType === TSUKINOMORI_STUDENT_TYPE ? tsukinomoriPortraitIds : generalPortraitIds;
  return portraits[(hash >>> 0) % portraits.length]!;
}
