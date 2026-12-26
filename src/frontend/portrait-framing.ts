import { computed, inject, provide, shallowReactive, type ComputedRef, type InjectionKey } from 'vue';

export interface PortraitFrame { x: number; y: number; zoom: number }
const storageKey = 'unread-city.portrait-framing.v1';
const halfBody = { x: 0, y: 0, zoom: 1.85 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Distances are fractions of the individual stage, including in a two-person scene. */
export function limitPortraitFrame({ x, y, zoom }: PortraitFrame): PortraitFrame {
  return { x: clamp(x, -.42, .42), y: clamp(y, -.32, .42), zoom: clamp(zoom, .8, 2.8) };
}

// Keep the head near its original level when zooming in on a full-height asset.
export function portraitTop({ zoom, y }: PortraitFrame) {
  return y - .1 * (zoom - 1);
}

function loadFrames(storage: string) {
  const frames = new Map<string, PortraitFrame>();
  try {
    for (const [key, frame] of JSON.parse(localStorage.getItem(storage) ?? '[]')) {
      if (typeof key === 'string' && frame && [frame.x, frame.y, frame.zoom].every(Number.isFinite)) {
        frames.set(key, limitPortraitFrame(frame));
      }
    }
  } catch { /* Local preferences may be unavailable. */ }
  return frames;
}

interface PortraitViews {
  key(speaker: string): string;
  frames: Map<string, PortraitFrame>;
  save(): void;
}
const viewsKey: InjectionKey<PortraitViews> = Symbol('portrait-views');
interface ActorView {
  id: ComputedRef<string>;
  frame: ComputedRef<PortraitFrame | undefined>;
  change(frame?: PortraitFrame): void;
  save(): void;
}
export const actorViewKey: InjectionKey<ActorView> = Symbol('portrait-view');

export function providePortraitViews(key: PortraitViews['key'], storage = storageKey) {
  const frames = shallowReactive(loadFrames(storage));
  function save() {
    try { localStorage.setItem(storage, JSON.stringify([...frames])); }
    catch { /* Continue using the session's framing in private mode. */ }
  }
  provide(viewsKey, { key, frames, save });
  return () => { frames.clear(); save(); };
}

/** One framing owner per actor, shared with the bundled model and all static fallback slots. */
export function provideActorView(speaker: () => string) {
  const views = inject(viewsKey, undefined);
  const id = computed(() => views?.key(speaker()) ?? '');
  const frame = computed(() => id.value ? views?.frames.get(id.value) ?? halfBody : undefined);
  provide(actorViewKey, {
    id, frame,
    change(next) {
      if (!id.value || !views) return;
      if (next) views.frames.set(id.value, limitPortraitFrame(next));
      else views.frames.delete(id.value);
    },
    save() { views?.save(); },
  });
  return frame;
}
