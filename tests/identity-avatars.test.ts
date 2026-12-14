import { afterEach, describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import IdentityCardPanel from '../src/frontend/IdentityCardPanel.vue';
import PersonRelationsPanel from '../src/frontend/PersonRelationsPanel.vue';
import MapCharacterAvatar from '../src/frontend/MapCharacterAvatar.vue';
import { resolveMapCharacterAvatar } from '../src/frontend/map-character-avatar';
import { parcelPortraits } from '../src/frontend/parcel-opening/media';
import { resolveUikaExpressionPortrait } from '../src/frontend/uika-art';
import { resolveUmiriExpressionPortrait } from '../src/frontend/umiri-art';
import { resolveNyamuExpressionPortrait } from '../src/frontend/nyamu-art';
import { createInitialState } from '../src/runtime/model';
import { FRESHMAN_REGISTRATION_DAY } from '../src/runtime/game-calendar';
import type { ShellActions, ShellModel } from '../src/frontend/types';

const people = [
  { id: 'bang-uika', name: '三角初华', portrait: resolveUikaExpressionPortrait },
  { id: 'bang-umiri', name: '八幡海铃', portrait: resolveUmiriExpressionPortrait },
  { id: 'bang-nyamu', name: '祐天寺若麦', portrait: resolveNyamuExpressionPortrait },
];
const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
function mount(app: App): HTMLElement {
  const root = document.createElement('div');
  document.body.append(root);
  apps.push(app);
  app.mount(root);
  return root;
}

describe('identity and map avatar routing', () => {
  it.each([
    { id: 'soyo', resident: 'protagonist-soyo', name: '长崎素世' },
    { id: 'sakiko', resident: 'protagonist-sakiko', name: '丰川祥子' },
    { id: 'emma', resident: 'majo-emma', name: '樱羽艾玛' },
    { id: 'renako', resident: 'watanare-renako', name: '甘织玲奈子' },
  ] as const)('$id shares its offline photo across identities and contact names', ({ id, resident, name }) => {
    const src = parcelPortraits[id];
    expect(statSync(`assets/parcel-opening/${id}.webp`).size).toBeLessThan(30_000);
    expect(resolveMapCharacterAvatar({ name, protagonistId: id })).toMatchObject({ kind: 'headshot', src });
    expect(resolveMapCharacterAvatar({ name })?.src).toBe(src);
    const fallback = resolveMapCharacterAvatar({ name, protagonistId: id }, true);
    expect(fallback?.src).toBeTruthy();
    expect(fallback?.src).not.toBe(src);
    for (const personId of [id, resident, `protagonist-${id}`]) {
      const contact = { personId, name: id === 'soyo' ? '丰川祥子' : '长崎素世' };
      expect(resolveMapCharacterAvatar(contact)?.src).toBe(src);
      expect(resolveMapCharacterAvatar(contact, true)?.src).toBe(fallback?.src);
    }
  });

  it('keeps a same-name Persona separate from all four photos', () => {
    expect(new Set(Object.values(parcelPortraits)).size).toBe(4);
    const persona = { name: '长崎素世', personId: 'protagonist-custom' };
    const customAvatar = 'User%20Avatars/player.png';
    expect(resolveMapCharacterAvatar({ ...persona, customAvatar })?.src).toBe(customAvatar);
    expect(resolveMapCharacterAvatar(persona)).toBeNull();
  });

  it.each(people)('$id keeps its own crop and fallback after contact renaming', ({ id, name, portrait }) => {
    const expected = resolveMapCharacterAvatar({ personId: id, name });
    expect(expected?.kind).toBe('headshot');
    for (const renamed of ['我的朋友', '长崎素世', '若叶睦']) {
      expect(resolveMapCharacterAvatar({ personId: id, name: renamed })).toEqual(expected);
      const fallback = resolveMapCharacterAvatar({ personId: id, name: renamed }, true);
      expect(fallback?.kind).toBe('sprite');
      expect(fallback?.src === portrait(id, 'neutral')?.src).toBe(true);
    }
    expect(resolveMapCharacterAvatar({ name })).toEqual(expected);
  });

  it.each(people)('$id falls back to its own art then initials, and recovers on identity change', async ({ id, name, portrait }) => {
    const props = reactive({ personId: id, name });
    const root = mount(createApp({ render: () => h(MapCharacterAvatar, props) }));
    expect(root.querySelector('[data-map-avatar-kind="headshot"]')).not.toBeNull();
    root.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(root.querySelector('[data-map-avatar-kind="sprite"]')).not.toBeNull();
    expect(root.querySelector('img')!.getAttribute('src') === portrait(id, 'neutral')!.src).toBe(true);
    root.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toContain(name.slice(-2));
    props.personId = id === 'bang-uika' ? 'bang-umiri' : 'bang-uika';
    await nextTick();
    expect(root.querySelector('[data-map-avatar-kind="headshot"]')).not.toBeNull();
  });

  it('uses initials for an unknown person instead of another face', () => {
    const root = mount(createApp(MapCharacterAvatar, { personId: 'custom-person', name: '林知夏' }));
    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toBe('知夏');
  });

  it.each(['sakiko', 'emma', 'renako'] as const)('preserves %s identity-photo sprite fallback', async id => {
    const root = mount(createApp(IdentityCardPanel, {
      model: { state: createInitialState() } as ShellModel,
      actions: { dispatch() {} } as unknown as ShellActions,
      initialPersonId: id,
    }));
    const photo = root.querySelector('[data-student-card] .cred-photo .idcard-avatar')!;
    photo.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(photo.getAttribute('data-map-avatar-kind')).toBe('sprite');
    const fallback = resolveMapCharacterAvatar({ personId: id, protagonistId: id, name: id }, true);
    expect(photo.querySelector('img')!.getAttribute('src') === fallback?.src).toBe(true);
  });

  it('keeps the cat insert off the official face and gates the visible side', async () => {
    const state = createInitialState();
    state.clock.day = FRESHMAN_REGISTRATION_DAY + 1;
    const root = mount(createApp(IdentityCardPanel, {
      model: { state } as ShellModel,
      actions: { dispatch() {} } as unknown as ShellActions,
      initialPersonId: 'soyo',
    }));
    const flip = root.querySelector<HTMLButtonElement>('[data-student-flip]')!;
    const front = root.querySelector<HTMLElement>('.sc-face-front')!;
    const back = root.querySelector<HTMLElement>('.sc-face-back')!;
    expect(front.textContent).toContain('长崎素世');
    expect(front.querySelector('.cred-photo .idcard-avatar')).not.toBeNull();
    expect(front.textContent).not.toContain('样证');
    expect(front.querySelector('[aria-label*="橘白猫"]')).toBeNull();
    expect(back.hasAttribute('inert')).toBe(true);
    flip.click();
    await nextTick();
    expect(front.getAttribute('aria-hidden')).toBe('true');
    expect(back.hasAttribute('inert')).toBe(false);
    expect(back.textContent).toContain('图书馆');
    expect(back.querySelector('[data-student-insert]')).toBeNull();
    const pocket = root.querySelector<HTMLButtonElement>('[data-student-pocket]')!;
    pocket.click();
    await nextTick();
    expect(root.querySelector<HTMLDialogElement>('.sc-dialog')!.open).toBe(true);
    expect(root.querySelector('[data-student-insert] img')!.getAttribute('alt')).toContain('橘白猫');
    expect(front.querySelector('[data-student-insert]')).toBeNull();

  });

  it('does not display an issued number or campus pass on the registration day', () => {
    const state = createInitialState();
    state.clock.day = FRESHMAN_REGISTRATION_DAY;
    const root = mount(createApp(IdentityCardPanel, {
      model: { state } as ShellModel,
      actions: { dispatch() {} } as unknown as ShellActions,
      initialPersonId: 'soyo',
    }));
    expect(root.querySelector('[data-student-card]')!.textContent).toContain('报到后发放');
    expect(root.querySelector('[data-student-card] .cred-barcode')).toBeNull();
    expect(root.querySelector('[data-student-card-back] .cred-chip-list')).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('.sc-action-primary')!.disabled).toBe(true);
  });

  it('renders three distinct correct portraits in the real relationship mesh', async () => {
    const root = mount(createApp(PersonRelationsPanel, {
      model: { state: createInitialState() } as ShellModel,
      actions: { dispatch() {} } as unknown as ShellActions,
      initialPersonId: 'bang-mutsumi',
    }));
    expect(root.querySelector('.atlas-book')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.atlas-mesh-toggle')!.click();
    await nextTick();
    const sources = people.map(({ id, name }) => {
      const img = root.querySelector(`[data-mesh-node="${id}"] img`)!;
      expect(img.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
      expect(img.getAttribute('src')).toBe(resolveMapCharacterAvatar({ personId: id, name })!.src);
      return img.getAttribute('src');
    });
    expect(new Set(sources).size).toBe(3);
    const uika = root.querySelector('[data-mesh-node="bang-uika"]')!;
    uika.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(uika.querySelector('[data-map-avatar-kind="sprite"]')).not.toBeNull();
    uika.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(uika.querySelector('img')).toBeNull();
    expect(uika.querySelector('.cms-avatar-initials')?.textContent).toBe('初华');
    expect(root.querySelector('[data-mesh-node="bang-umiri"] [data-map-avatar-kind="headshot"]')).not.toBeNull();
  });
});
