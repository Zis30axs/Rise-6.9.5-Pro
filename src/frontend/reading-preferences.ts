import { ref, watch, type InjectionKey, type Ref } from 'vue';
import { live2dIdentity, live2dNames } from '../runtime/live2d-identity';
import { allResidentCast } from '../runtime/npc-cast';
import { dialogueInks } from './dialogue-inks';

export type ReadingPreferences = {
  markdown: boolean;
  transparency: number;
  ink: string;
  voices: Record<string, string>;
};
export const readingKey: InjectionKey<Ref<ReadingPreferences>> = Symbol('reading-preferences');
const storageKey = 'unread-city.reader.appearance.v1';
const validColor = (value: unknown): value is string => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);

export function readingDefaults(): ReadingPreferences {
  return { markdown: true, transparency: 2, ink: '', voices: Object.create(null) };
}

// Use exact, known speaker names. Some worldbook triggers refer to places or groups.
const aliases = new Map<string, string>([
  ['小祥', '丰川祥子'], ['小睦', '若叶睦'], ['長崎そよ', '长崎素世'],
  ['emma', '樱羽艾玛'], ['protagonist-emma', '樱羽艾玛'],
  ['renako', '甘织玲奈子'], ['protagonist-renako', '甘织玲奈子'],
  ['清告', '丰川清告'], ['toyokawa-kiyoaki', '丰川清告'], ['祥子爸爸', '丰川清告'],
  ['祥子的父亲', '丰川清告'], ['弦巻こころ', '弦卷心'], ['kokoro', '弦卷心'],
  ['純田まな', '纯田真奈'], ['戸山明日香', '户山明日香'], ['月島まりな', '月岛麻里奈'],
]);
const nonNames = new Set(['江户川乐器店', '丰川集团', '丰川财阀', '丰川本家']);
for (const person of allResidentCast) {
  for (const key of [person.id, ...person.aliases]) {
    if (!nonNames.has(key)) aliases.set(key.toLowerCase(), person.name);
  }
}

export function speakerKey(label: string, viewpoint = '') {
  const name = label.trim() === '我' ? viewpoint.trim() : label.trim();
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
