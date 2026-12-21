import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mountShell, type ShellHandle } from '../src/frontend/lifecycle';
import { createTavernBridge } from '../src/runtime/bridge';
import { createNewGameState } from '../src/runtime/model';
import { reduceParcelOpening } from '../src/runtime/parcel-opening';

let shell: ShellHandle | undefined;
afterEach(() => {
  shell?.dispose(); shell = undefined;
  Reflect.deleteProperty(document.defaultView!, 'SillyTavern');
  document.body.replaceChildren(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

function mountInTavern() {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const helper = document.createElement('iframe');
  helper.hidden = true; document.body.append(helper);
  const owner = helper.contentWindow!;
  Object.assign(owner.parent, { SillyTavern: { getContext: () => ({
    chatId: 'talent-test', characterId: 0, characters: [{ avatar: 'unread-city-lite-tauri.png' }], mainApi: 'openai',
  }) } });
  let game = createNewGameState({ parcelOpening: true });
  game = reduceParcelOpening(game, { type: 'arrive' });
  game = reduceParcelOpening(game, { type: 'open', recipient: 'soyo' });
  game = reduceParcelOpening(game, { type: 'enroll', majorId: 'mathematics' });
  game = reduceParcelOpening(game, { type: 'collect' });
  let variables = { unread_city: game };
  const generate = vi.fn();
  Object.assign(owner, {
    getVariables: () => structuredClone(variables),
    replaceVariables: (v: typeof variables) => { variables = structuredClone(v); },
    eventOn: vi.fn(), eventRemoveListener: vi.fn(), tavern_events: { CHAT_CHANGED: 'chat_changed' },
    generate, stopGenerationById: vi.fn(),
  });
  const onExit = vi.fn();
  const bridge = createTavernBridge(owner)!;
  expect(bridge).not.toBeNull();
  shell = mountShell(window, owner, bridge, onExit);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  async function click(selector: string) {
    const button = root.querySelector<HTMLButtonElement>(selector)!;
    expect(button, selector).not.toBeNull();
    expect(!!button.closest('[inert]'), selector).toBe(false);
    expect(button.disabled, selector).toBe(false);
    button.click(); await nextTick();
  }
  return { root, click, onExit, generate, saved: () => variables.unread_city };
}

it('routes the dialog stylesheet through the shell CSS entry rather than a Vue CSS sidecar', async () => {
  const { root, click } = mountInTavern();
  await click('[data-nav-item="talents"]');
  // Vitest stubs CSS imports. Verify the only CSS entry that the ShadowRoot
  // receives; verify_lite_release.py also checks the script inside both PNGs.
  const entry = readFileSync('src/frontend/shell.css', 'utf8');
  expect(entry).toContain("@import './talent-tree-native.css';");
  const css = readFileSync('src/frontend/talent-tree-native.css', 'utf8');
  const rule = (selector: string) => css.split(selector).at(1)?.split('}')[0].replace(/\s/g, '') ?? '';
  const panel = rule('[data-talent-native]');
  expect(panel).toContain('position:absolute');
  expect(panel).toContain('z-index:12000');
  expect(panel).toContain('pointer-events:auto');
  expect(rule('.tn-body')).toContain('overflow:auto');
  expect(rule('.tn-star')).toContain('position:absolute');
  expect(root.querySelector('[data-talent-native] iframe, [data-talent-native] canvas')).toBeNull();
});

it('opens via the dock and profile; saves through the helper and restores the originating controls', async () => {
  const { root, click, onExit, generate, saved } = mountInTavern();
  const nav = '[data-nav-item="talents"]';
  await click(nav);
  expect(root.querySelector(nav)?.closest('[inert], [aria-hidden="true"]')).toBeNull();
  expect(root.querySelector(nav)?.getAttribute('aria-pressed')).toBe('true');
  expect(root.querySelector('[data-reading-layer]')?.hasAttribute('inert')).toBe(true);
  expect(root.querySelectorAll('.tn-branches button')).toHaveLength(5);
  expect(root.activeElement).toBe(root.querySelector('.tn-close'));
  await click('[data-talent-node="mathematics.project"]');
  expect(root.querySelector('.tn-actions')?.textContent).toContain('前置');
  await click('[data-talent-node="mathematics.base"]');
  await click('[data-talent-learn]');
  expect(saved().talents?.unlocked).toEqual(['mathematics.base']);
  await click('.tn-close');
  expect(root.activeElement).toBe(root.querySelector(nav));
  expect(!!root.querySelector(nav)?.closest('[inert]')).toBe(false);
  await click('[data-nav-item="me"]');
  await click('[data-me-talents]');
  expect(root.querySelector('.tn-wallet b')?.textContent).toBe('3');
  await click('.tn-actions button');
  expect(root.querySelector('.tn-body')?.hasAttribute('inert')).toBe(true);
  await click('.tn-confirm button:not(.tn-primary)');
  expect(root.querySelector('.tn-body')?.hasAttribute('inert')).toBe(false);
  expect(saved().talents?.unlocked).toEqual(['mathematics.base']);
  await click('.tn-actions button');
  await click('.tn-confirm .tn-primary');
  expect(root.querySelector('.tn-body')?.hasAttribute('inert')).toBe(false);
  expect(saved().talents?.unlocked).toEqual([]);
  await click('.tn-close');
  expect(root.activeElement).toBe(root.querySelector('[data-me-talents]'));
  expect(onExit).not.toHaveBeenCalled();
  expect(generate).not.toHaveBeenCalled();
});

it('keeps the same dock while switching from talents to story and back to an open profile', async () => {
  const { root, click, generate } = mountInTavern();
  const story = '[data-nav-item="story"]';
  const talents = '[data-nav-item="talents"]';
  const me = '[data-nav-item="me"]';
  const dock = root.querySelector('.tool-dock');
  const reader = root.querySelector('[data-reading-layer]');
  await click(talents);
  expect(root.querySelectorAll('.tool-dock')).toHaveLength(1);
  expect(root.querySelector('.tool-dock')).toBe(dock);
  const items = Array.from(dock!.querySelectorAll('[data-nav-item]'), item => item.getAttribute('data-nav-item'));
  expect(items).toEqual(['story', 'saves', 'map', 'phone', 'talents', 'inventory', 'me']);
  expect(reader?.hasAttribute('inert')).toBe(true);
  await click(story);
  expect(root.querySelector('[data-talent-native]')).toBeNull();
  expect(root.querySelector('[data-reading-layer]')).toBe(reader);
  expect(reader?.hasAttribute('inert')).toBe(false);
  expect(root.querySelector(story)?.getAttribute('aria-pressed')).toBe('true');
  await click(talents);
  await click(me);
  expect(root.querySelector('[data-talent-native]')).toBeNull();
  await click('[data-me-talents]');
  await click(me);
  expect(root.querySelector(me)?.getAttribute('aria-pressed')).toBe('true');
  expect(root.querySelector('[data-talent-native]')).toBeNull();
  await click(talents);
  await click(talents);
  expect(root.querySelector(me)?.getAttribute('aria-pressed')).toBe('true');
  expect(root.querySelector('[data-talent-native]')).toBeNull();
  expect(generate).not.toHaveBeenCalled();
});
