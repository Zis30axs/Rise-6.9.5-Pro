import { describe, expect, it } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { studentCredential } from '../src/frontend/credentials';
import { playableIdentityCard } from '../src/frontend/identity-card';
import { createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { activeParcelOpening, parcelPersonaAccent, parcelRecipients } from '../src/runtime/parcel-opening-state';
import { reduceParcelOpening } from '../src/runtime/parcel-opening';
import { activeProtagonist, personState } from '../src/runtime/protagonist-world';
import type { WorldState } from '../src/frontend/types';
import { studentSignaturePaths, studentSignatureText } from '../src/frontend/student-signature';
import { paletteFromAvatarPixels } from '../src/frontend/parcel-opening/persona-palette';

const fresh = () => createNewGameState({ parcelOpening: true });
const reload = (state: WorldState) => parseState(JSON.parse(JSON.stringify(state)));

describe('once-only game opening', () => {
  it('leaves both legacy saves and separate fresh chats alone', () => {
    const legacy = reload(createNewGameState());
    expect(activeParcelOpening(legacy)).toBeNull();
    expect(() => reduceParcelOpening(legacy, { type: 'arrive' })).toThrow();
    const desk = reload(reduceParcelOpening(fresh(), { type: 'arrive' }));
    expect(activeParcelOpening(desk)?.phase).toBe('arrived');
    expect(activeParcelOpening(fresh())?.phase).toBe('pending');
  });

  it.each(parcelRecipients)('selects %s through the real runtime', recipient => {
    const beginning = reload(fresh());
    const opened = reload(reduceParcelOpening(beginning, { type: 'open', recipient }));
    const expected = reduceState(beginning, { type: 'switch_protagonist', target: recipient });
    expect(activeProtagonist(opened)).toBe(recipient);
    expect(opened.locationId).toBe(expected.locationId);
    expect(opened.story).toEqual(expected.story);
    expect(opened.phone).toEqual(expected.phone);
    expect(opened.clock).toEqual(beginning.clock);
    expect(activeParcelOpening(opened)).toEqual({ phase: 'registration', recipient });
    expect(() => reduceParcelOpening(opened, { type: 'open', recipient })).toThrow();
    expect(() => reduceParcelOpening(opened, { type: 'enroll', majorId: 'invented' })).toThrow();

    const issued = reload(reduceParcelOpening(opened, { type: 'enroll', majorId: 'music' }));
    const enrolled = reduceState(opened, { type: 'choose_academics', majorId: 'music' });
    expect(issued.academics).toEqual(enrolled.academics);
    expect(issued.clock).toEqual(beginning.clock);
    expect(activeParcelOpening(issued)?.phase).toBe('collection');
    expect(studentCredential(playableIdentityCard(issued, recipient), issued, recipient))
      .toMatchObject({ faculty: '音乐学部', studentNo: null, status: 'awaiting' });

    const done = reload(reduceParcelOpening(issued, { type: 'collect' }));
    const other = parcelRecipients.find(id => id !== recipient)!;
    const later = reload(reduceState(done, { type: 'switch_protagonist', target: other }));
    expect(activeParcelOpening(later)).toBeNull();
    expect(later.academics).toBeNull();
    expect(personState(later, recipient).academics?.majorId).toBe('music');
    expect(later.protagonists?.parcelOpening).toEqual({ phase: 'complete', recipient });
  });

  it('imports the verified native Persona and persists its chosen ink in the same chat', () => {
    const before = fresh();
    const profile = { name: '纸舟 & 雨', avatar: 'User%20Avatars/parcel-qa.webp', description: '一段原样记录。' };
    const action = { type: 'open', recipient: 'custom', expectedName: profile.name, expectedAvatar: profile.avatar, accent: '#386D8F' } as const;
    expect(() => reduceParcelOpening(before, action)).toThrow();
    expect(() => reduceParcelOpening(before, action, { ...profile, name: '身份已切换' })).toThrow();
    expect(() => reduceParcelOpening(before, { ...action, accent: 'url(other)' }, profile)).toThrow();
    expect(before.protagonists?.customProfile).toBeUndefined();
    const opened = reload(reduceParcelOpening(before, action, profile));
    expect(activeProtagonist(opened)).toBe('custom');
    expect(opened.protagonists?.customProfile).toEqual(profile);
    expect(parcelPersonaAccent(opened)).toBe('#386d8f');
    expect(activeParcelOpening(opened)).toEqual({ phase: 'registration', recipient: 'custom', accent: '#386d8f' });
    const issued = reload(reduceParcelOpening(opened, { type: 'enroll', majorId: 'design' }));
    expect(studentCredential(playableIdentityCard(issued, 'custom'), issued, 'custom'))
      .toMatchObject({ holderName: profile.name, faculty: '设计学部', status: 'awaiting', studentNo: null });
    const complete = reload(reduceParcelOpening(issued, { type: 'collect' }));
    const other = reload(reduceState(complete, { type: 'switch_protagonist', target: 'soyo' }));
    expect(parcelPersonaAccent(other)).toBe('#386d8f');
    expect(activeParcelOpening(other)).toBeNull();
    expect(other.academics).toBeNull();
    expect(personState(other, 'custom').academics?.majorId).toBe('design');
  });

  it('uses approved native autographs and samples only visible avatar pixels', () => {
    for (const [owner, native] of [
      ['soyo', '\u9577\u5d0e\u305d\u3088'], ['sakiko', '\u8c4a\u5ddd\u7965\u5b50'],
      ['emma', '\u685c\u7fbd\u30a8\u30de'], ['renako', '\u7518\u7e54\u308c\u306a\u5b50'],
    ]) {
      expect(studentSignatureText(owner, '')).toBe(native);
      expect(studentSignaturePaths(native).map(segment => segment.d.startsWith('M')))
        .toEqual(Array.from(native, () => true));
    }
    expect(studentSignatureText('custom', '原样署名')).toBe('原样署名');
    expect(studentSignaturePaths('原样署名')).toEqual([]);
    expect(paletteFromAvatarPixels(new Uint8ClampedArray([200, 201, 202, 0, 22, 200, 124, 255, 22, 200, 124, 255])))
      .toEqual(['#16c87c']);
  });

  it('falls back to ordinary enrollment without assigning a major or rearming the animation', () => {
    const signed = reduceParcelOpening(fresh(), { type: 'open', recipient: 'emma' });
    const skipped = reload(reduceParcelOpening(signed, { type: 'ordinary-registration' }));
    expect(activeProtagonist(skipped)).toBe('emma');
    expect(activeParcelOpening(skipped)).toBeNull();
    expect(skipped.academics).toBeNull();
    expect(reduceState(skipped, { type: 'choose_academics', majorId: 'law' }).academics?.majorId).toBe('law');
  });

  it('refuses a stale opening write, including when both viewers created a fresh state', () => {
    const host = createDemoHost(undefined, { parcelOpening: true });
    const a = host.createBridge(), b = host.createBridge();
    const first = a.load(), second = b.load();
    a.save(reduceParcelOpening(first, { type: 'open', recipient: 'renako' }), { parcelOpening: true });
    expect(() => b.save(reduceParcelOpening(second, { type: 'open', recipient: 'sakiko' }), { parcelOpening: true })).toThrow();
    expect(activeProtagonist(b.load())).toBe('renako');
  });
});
