import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { spatialPhoneLease } from '../src/frontend/phone-spatial';
import type { PhoneLease } from '../src/frontend/phone-runtime';

// Vitest stubs ?inline CSS, so jsdom computed styles cannot test hit regions.
// Assert the real CSS rules here, while Playwright checks computed style and native touch scrolling.
const caseCss = readFileSync('src/frontend/phone-spatial.css', 'utf8');
const normalFaceCss = caseCss.match(/\.uc-phone-front,\.uc-phone-back\s*\{([^}]*)\}/)?.[1] ?? '';
const rearFaceCss = caseCss.match(/\.phone-slot\[data-uc-spatial-phone\]\[data-phone-back-facing=true\] \.uc-phone-back\s*\{([^}]*)\}/)?.[1] ?? '';
let running: PhoneLease | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({matches: true}));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => {
  running?.release(); running = undefined;
  document.body.replaceChildren();
  vi.useRealTimers(); vi.unstubAllGlobals();
});
function setup(width = 390, height = 844) {
  const anchor = document.createElement('div');
  document.body.append(anchor);
  anchor.getBoundingClientRect = () => ({
    width, height, left: 0, top: 0, right: width, bottom: height,
    x: 0, y: 0, toJSON() {},
  });
  const panel = anchor; panel.className = 'phone-slot';
  const frame = document.createElement('section'); frame.dataset.handsetScreen=''; panel.append(frame);
  const source = {release: vi.fn(), focus: vi.fn(), sync: vi.fn()};
  running = spatialPhoneLease(source, window, anchor, 'emma');
  return {anchor, panel, frame, doc: frame, source};
}
function touch(doc: EventTarget, kind: string, coords: [number, number][]) {
  const event = new Event(kind, {bubbles: true, cancelable: true});
  Object.defineProperty(event, 'touches', {
    value: coords.map(([screenX, screenY], identifier) => ({identifier, screenX, screenY})),
  });
  doc.dispatchEvent(event);
  return event;
}

describe('3D phone native swipe hit testing', () => {
  it('keeps BOTH visual faces transparent while facing forward', () => {
    const {panel, frame} = setup();
    const front = panel.querySelector<HTMLElement>('.uc-phone-front')!;
    const back = panel.querySelector<HTMLElement>('.uc-phone-back')!;
    expect(panel.dataset.phoneBackFacing).toBe('false');
    expect(front).toBeTruthy(); expect(back).toBeTruthy();
    expect(normalFaceCss).toMatch(/pointer-events\s*:\s*none/);
    expect(normalFaceCss).toMatch(/touch-action\s*:\s*auto/);
    expect(frame.inert).toBe(false);
  });
  it('does not consume ordinary vertical OR horizontal app swipes', () => {
    const {doc, panel} = setup();
    expect(touch(doc, 'touchstart', [[180, 620]]).defaultPrevented).toBe(false);
    expect(touch(doc, 'touchmove', [[180, 510]]).defaultPrevented).toBe(false);
    touch(doc, 'touchend', []);
    expect(touch(doc, 'touchstart', [[290, 300]]).defaultPrevented).toBe(false);
    expect(touch(doc, 'touchmove', [[125, 300]]).defaultPrevented).toBe(false);
    touch(doc, 'touchend', []);
    expect(panel.dataset.phoneYaw).toBe('0.00');
  });
  it('enables dragging only on the visible rear face and restores it on front', () => {
    const {anchor, panel, frame} = setup();
    const back = panel.querySelector<HTMLElement>('.uc-phone-back')!;
    anchor.dispatchEvent(new CustomEvent('unread-city-phone-view', {detail:'back'}));
    expect(panel.dataset.phoneBackFacing).toBe('true');
    expect(back).toBeTruthy();
    expect(rearFaceCss).toMatch(/pointer-events\s*:\s*auto/);
    expect(rearFaceCss).toMatch(/touch-action\s*:\s*none/);
    expect(frame.inert).toBe(true);
    anchor.dispatchEvent(new CustomEvent('unread-city-phone-view', {detail:'front'}));
    expect(panel.dataset.phoneBackFacing).toBe('false');
    expect(normalFaceCss).toMatch(/pointer-events\s*:\s*none/);
    expect(frame.inert).toBe(false);
  });
  it('leaves stage pinch and drag with the app, not the phone case', () => {
    const {frame}=setup(), stage=document.createElement('div');stage.dataset.phoneGestureIgnore='';frame.append(stage);
    expect(touch(stage,'touchstart',[[80,120],[120,140]]).defaultPrevented).toBe(false);
    expect(touch(stage,'touchmove',[[60,100],[140,160]]).defaultPrevented).toBe(false);
  });
  it('keeps long-hold rotation and pinch while cleaning up its data attribute', () => {
    const {panel, doc} = setup();
    touch(doc,'touchstart',[[100,100]]);
    vi.advanceTimersByTime(460);
    expect(touch(doc,'touchmove',[[160,105]]).defaultPrevented).toBe(true);
    touch(doc,'touchend',[]);
    expect(touch(doc,'touchstart',[[100,100],[200,100]]).defaultPrevented).toBe(true);
    expect(touch(doc,'touchmove',[[85,100],[215,100]]).defaultPrevented).toBe(true);
    touch(doc,'touchend',[]);
    running!.release(); running = undefined;
    expect(panel.hasAttribute('data-phone-back-facing')).toBe(false);
  });
});


it.each([[304, 400, 288, 386], [374, 676, 358, 662]])(
  'lays out a %ipx wide mobile phone without shrinking its text or discarding the rotatable case',
  (width, height, readableWidth, readableHeight) => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('prefers-reduced-motion') }));
    const { anchor, panel, frame } = setup(width, height);
    expect(panel.dataset.phoneReadable).toBe('true');
    expect(frame.style.width).toBe(readableWidth + 'px');
    expect(frame.style.height).toBe(readableHeight + 'px');
    expect(frame.style.transform).toBe('none');
    for (const side of ['back', 'front'] as const)
      anchor.dispatchEvent(new CustomEvent('unread-city-phone-view', { detail: side }));
    expect(panel.dataset.phoneReadable).toBe('true');
    expect(panel.dataset.phoneBackFacing).toBe('false');
    expect(frame.inert).toBe(false);
    running!.release(); running = undefined;
    expect(panel.dataset.phoneReadable).toBeUndefined();
  },
);
