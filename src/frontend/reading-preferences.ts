import { ref, watch, type InjectionKey, type Ref } from 'vue';
import { live2dIdentity, live2dNames } from '../runtime/live2d-identity';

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

export function speakerKey(label: string, viewpoint = '') {
  const name = (label === '我' ? viewpoint : label).trim();
  if (!name || /^(?:旁白|叙述|narrator|你的行动)$/i.test(name)) return '';
  const id = live2dIdentity(name);
  return id ? live2dNames[id] : name;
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
        if (name && name.length <= 80 && validColor(color)) options.voices[name] = color;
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
