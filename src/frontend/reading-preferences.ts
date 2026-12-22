import { speakerLabel } from '../runtime/speaker-label';
import { ref, watch, type InjectionKey, type Ref } from 'vue';
import { live2dIdentity, live2dNames } from '../runtime/live2d-identity';
import { allResidentCast } from '../runtime/npc-cast';
import { dialogueInks } from './dialogue-inks';
import bandMembers from '../worldbook/band-vocalists.json';

export const typeModes = {
  standard: '标准', literary: '文学', youth: '青春', mixed: '混合', custom: '自定义',
} as const;
export const typeFaces = { system: '系统黑体', serif: '思源宋体', screen: '霞鹜文楷 · 屏幕阅读版', pen: '霞鹜文楷', local: '本地字体' };
type TypeFace = keyof typeof typeFaces;
type TypeMode = keyof typeof typeModes;
const presets: Record<Exclude<TypeMode, 'custom'>, [TypeFace, TypeFace]> = {
  standard: ['system', 'system'], literary: ['serif', 'serif'], youth: ['screen', 'screen'], mixed: ['serif', 'screen'],
};
export function readingFaces(p: ReadingPreferences): [TypeFace, TypeFace] {
  return p.mode === 'custom' ? [p.narration, p.dialogue] : presets[p.mode];
}
export function readingStyle(p: ReadingPreferences) {
  const [narration, dialogue] = readingFaces(p);
  return {
    '--paper-alpha': (100 - p.transparency) / 100,
    '--rs-narration': 'var(--rs-' + narration + ')',
    '--rs-dialogue': 'var(--rs-' + dialogue + ')',
    // Static faces typically expose regular and browser-synthesized bold only.
    '--rs-stroke': p.weight === 500 || p.weight === 700 ? '.018em' : '0px',
    '--rs-weight': String(p.weight), '--rs-tracking': p.tracking / 100 + 'em', '--rs-leading': String(p.leading / 100),
  };
}
export type ReadingPreferences = {
  mode: TypeMode;
  narration: TypeFace;
  dialogue: TypeFace;
  weight: number;
  tracking: number;
  leading: number;
  markdown: boolean;
  transparency: number;
  ink: string;
  voices: Record<string, string>;
};
export const readingKey: InjectionKey<Ref<ReadingPreferences>> = Symbol('reading-preferences');
const storageKey = 'unread-city.reader.appearance.v1';
const validColor = (value: unknown): value is string => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);

export function readingDefaults(): ReadingPreferences {
  return { mode: 'mixed', narration: 'serif', dialogue: 'screen', weight: 400, tracking: 4, leading: 170,
    markdown: true, transparency: 2, ink: '', voices: Object.create(null) };
}

// Use exact, known speaker names. Some worldbook triggers refer to places or groups.
const aliases = new Map<string, string>([
  ['小祥', '丰川祥子'], ['小睦', '若叶睦'],
  ['emma', '樱羽艾玛'], ['protagonist-emma', '樱羽艾玛'],
  ['renako', '甘织玲奈子'], ['protagonist-renako', '甘织玲奈子'],
  ['清告', '丰川清告'], ['toyokawa-kiyoaki', '丰川清告'], ['祥子爸爸', '丰川清告'],
  ['祥子的父亲', '丰川清告'],
]);
for (const { name, keys, extensions } of bandMembers.entries) {
  for (const key of [extensions.personId, ...keys]) aliases.set(key.toLowerCase(), name);
}
const nonNames = new Set(['江户川乐器店', '丰川集团', '丰川财阀', '丰川本家']);
for (const person of allResidentCast) {
  for (const key of [person.id, ...person.aliases]) {
    if (!nonNames.has(key)) aliases.set(key.toLowerCase(), person.name);
  }
}

export function speakerKey(label: string, viewpoint = '') {
  const name = speakerLabel(label.trim() === '我' ? viewpoint : label);
  if (!name || /^(?:旁白|叙述|narrator|你的行动)$/i.test(name)) return '';
  const id = live2dIdentity(name);
  return id ? live2dNames[id] : aliases.get(name.toLowerCase()) ?? name;
}

// Keep defaults out of localStorage. A user override can always be cleared.
export function dialogueInk(prefs: ReadingPreferences, key: string): string {
  if (!key) return '';
  return prefs.voices[key] || prefs.ink || dialogueInks.get(key) || '';
}

export function decodeReadingPreferences(raw: string | null): ReadingPreferences {
  const options = readingDefaults();
  if (!raw) return options;
  try {
    const saved = JSON.parse(raw);
    if (typeof saved?.mode === 'string' && Object.hasOwn(typeModes, saved.mode)) options.mode = saved.mode;
    for (const key of ['narration', 'dialogue'] as const) {
      if (typeof saved?.[key] === 'string' && Object.hasOwn(typeFaces, saved[key])) options[key] = saved[key] as TypeFace;
    }
    if ([400, 500, 600, 700].includes(saved?.weight)) options.weight = saved.weight;
    if (Number.isFinite(saved?.tracking)) options.tracking = Math.max(0, Math.min(16, Math.round(saved.tracking)));
    if (Number.isFinite(saved?.leading)) options.leading = Math.max(130, Math.min(240, Math.round(saved.leading)));
    if (typeof saved?.markdown === 'boolean') options.markdown = saved.markdown;
    if (Number.isFinite(saved?.transparency)) options.transparency = Math.max(0, Math.min(100, Math.round(saved.transparency)));
    if (validColor(saved?.ink)) options.ink = saved.ink;
    if (saved?.voices && typeof saved.voices === 'object' && !Array.isArray(saved.voices)) {
      for (const [name, color] of Object.entries(saved.voices)) {
        if (!name || name.length > 80 || !validColor(color)) continue;
        const key = speakerKey(name);
        if (key && (key === name || !options.voices[key])) options.voices[key] = color;
      }
    }
  } catch { /* A damaged display preference must never interrupt the story. */ }
  return options;
}

export function useReadingPreferences() {
  let saved: string | null = null;
  try { saved = globalThis.localStorage?.getItem(storageKey) ?? null; } catch { /* Embedded host. */ }
  const preferences = ref(decodeReadingPreferences(saved));
  const sessionOnly = ref(false);
  watch(preferences, value => {
    try {
      globalThis.localStorage.setItem(storageKey, JSON.stringify(value));
      sessionOnly.value = false;
    } catch { sessionOnly.value = true; }
  }, { deep: true });
  return { preferences, sessionOnly };
}
