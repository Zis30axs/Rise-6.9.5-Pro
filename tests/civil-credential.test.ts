import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import IdentityCardPanel from '../src/frontend/IdentityCardPanel.vue';
import CivilCredentialStage from '../src/frontend/CivilCredentialStage.vue';
import { civilCredential } from '../src/frontend/civil-credential';
import { playableIdentityCard, SAKIKO_IDENTITY_CARD, SOYO_IDENTITY_CARD } from '../src/frontend/identity-card';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createInitialState } from '../src/runtime/model';

const apps: App[] = [];
function mount(app: App) {
  const root = document.createElement('div');
  apps.push(app);
  document.body.append(root);
  app.mount(root);
  return root;
}
afterEach(() => {
  apps.splice(0).forEach(app => app.unmount());
  document.body.replaceChildren();
});
async function openCard(id: string) {
  const root = mount(createApp(IdentityCardPanel, {
    model: { state: createInitialState() } as ShellModel,
    actions: {} as ShellActions,
    initialPersonId: id,
  }));
  root.querySelector<HTMLButtonElement>('[data-cred-tab="civil"]')!.click();
  await nextTick();
  return root;
}

describe('个人番号卡', () => {
  it('uses the existing birthday policy, city, serial and issuer', () => {
    expect(civilCredential(SOYO_IDENTITY_CARD)).toMatchObject({
      birthLabel: '2006年5月27日生（平成18年）', expiry: '2034.05.27', certificate: '2029.05.27',
      authority: '东京都文京区长', blocks: ['5191', '0819', '0527'], securityCode: '0527',
    });
    expect(civilCredential(SAKIKO_IDENTITY_CARD)).toMatchObject({ expiry: '2035.02.14', certificate: '2030.02.14' });
    expect(civilCredential({ ...SOYO_IDENTITY_CARD, birthDate: '未登记' })).toMatchObject({ issued: false, expiry: '—' });
    expect(civilCredential({ ...SOYO_IDENTITY_CARD, residenceAddress: '' }).issued).toBe(false);
  });

  it('never generates an issued card or replacement digits for a missing serial', () => {
    const card = playableIdentityCard(createInitialState(), 'custom');
    const root = mount(createApp(CivilCredentialStage, { card, avatar: { name: card.name, protagonistId: 'custom' } }));
    expect(root.querySelector('[data-civil-unissued]')?.textContent).toContain('暂无个人番号卡登记记录');
    expect(root.querySelector('.cv-seal, .cv-digits, .cv-code, [data-civil-inspect]')).toBeNull();
    expect(civilCredential({ ...SOYO_IDENTITY_CARD, cardSerial: '5191-****-0527-01' }).blocks).toEqual([]);
  });

  it('keeps the reverse inert until flipped and the enlarged view limited to the chosen side', async () => {
    const root = await openCard('soyo');
    const panel = root.querySelector('[data-cred-mode="civil"]')!;
    const front = panel.querySelector('.cv-obverse')!;
    const back = panel.querySelector('.cv-back')!;
    expect(front.querySelector('.cv-photo [data-map-avatar-kind="headshot"]')).not.toBeNull();
    expect(front.textContent).toContain('長崎 そよ');
    expect(front.textContent).toContain(SOYO_IDENTITY_CARD.residenceAddress);
    expect(front.querySelector('.cv-digits')).toBeNull();
    expect(back.hasAttribute('inert')).toBe(true);
    expect(panel.textContent).not.toMatch(/LLM|world_actions|MVU|worldbook|样证/i);
    panel.querySelector<HTMLButtonElement>('[data-civil-angle]')!.click();
    await nextTick();
    expect(panel.querySelector('[data-civil-angle]')!.getAttribute('aria-pressed')).toBe('true');
    panel.querySelector<HTMLButtonElement>('[data-civil-flip]')!.click();
    await nextTick();
    expect(front.getAttribute('aria-hidden')).toBe('true');
    expect(back.hasAttribute('inert')).toBe(false);
    expect(back.querySelector('.cv-digits')?.textContent).toBe('519108190527');
    panel.querySelector<HTMLButtonElement>('[data-civil-inspect]')!.click();
    await nextTick();
    const dialog = panel.querySelector<HTMLDialogElement>('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('5191 0819 0527');
    expect(dialog.textContent).not.toContain(SOYO_IDENTITY_CARD.residenceAddress);
    dialog.querySelector<HTMLButtonElement>('[aria-label="放大证件"]')!.click();
    await nextTick();
    expect(dialog.querySelector('output')?.textContent).toBe('125%');
    dialog.querySelector<HTMLButtonElement>('.cv-zoom-controls button:last-child')!.click();
    await nextTick();
    expect(dialog.querySelector('.cv-digits')).toBeNull();
    expect(dialog.textContent).toContain(SOYO_IDENTITY_CARD.residenceAddress);
  });

  it('keeps Mutsumi’s pose selector bound to her and resets to the front on a holder change', async () => {
    const root = await openCard('bang-mutsumi');
    const poses = root.querySelectorAll<HTMLButtonElement>('.cv-poses button');
    expect(poses).toHaveLength(3);
    poses[1]!.click();
    await nextTick();
    expect(root.querySelector('.cv-photo svg image')?.getAttribute('href')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('[data-civil-flip]')!.click();
    await nextTick();
    root.querySelector<HTMLButtonElement>('.sc-switch')!.click();
    await nextTick();
    const holder = Array.from(root.querySelectorAll<HTMLButtonElement>('.idcard-roster-chip'))
      .find(item => item.textContent?.includes('长崎素世'));
    holder!.click();
    await nextTick();
    expect(root.querySelector('.cv-poses')).toBeNull();
    expect(root.querySelector('.cv-obverse')!.hasAttribute('inert')).toBe(false);
    expect(root.querySelector('.cv-photo')!.getAttribute('aria-label')).toBe('长崎素世证件照');
  });
});
