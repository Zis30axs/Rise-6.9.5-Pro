import { describe, expect, it } from 'vitest';
import book from '../src/worldbook/poppin-party.json';
import { createInitialState, parseState } from '../src/runtime/model';
import { residentById, residentGroupForNpc, residentPresence } from '../src/runtime/npc-cast';
import { getInteriorPeople } from '../src/runtime/scene-context';
import { initialNpcProfessions } from '../src/runtime/npc-professions';
import { characterBirthdays } from '../src/runtime/japan-calendar-events';
import { facultySlots } from '../src/runtime/university-term';
import { buildContactIdentityCard } from '../src/frontend/identity-card';
import { poppinLineup } from '../src/runtime/poppin-party';
import { resolveNetworkAccount } from '../src/runtime/network-identities';
import { bandLeaderName } from '../src/runtime/livehouse';
import { resolveMajoExpressionPortrait, resolveMajoSpeaker } from '../src/frontend/majo-art';
import { resolveMapCharacterAvatar } from '../src/frontend/map-character-avatar';
import { art } from '../src/frontend/phone/art';
import { meshForPerson, relationshipNetwork } from '../src/frontend/relationship-network';
import { scoredBonds } from '../src/frontend/relationship-facts';
import { atlasPlates } from '../src/frontend/relationship-constellations';

const members = poppinLineup.map(row => row.id);
const six = book.entries.filter(row => row.extensions.personId);

describe('Poppin’Party、户山姐妹和 sumimi', () => {
  it('香澄常去流星堂，双方名片和排练日常不预设交往或半同居', () => {
    const pair = scoredBonds.filter(row => row.a === 'poppin-kasumi' && row.b === 'poppin-arisa');
    expect(pair).toEqual([expect.objectContaining({ label: '流星堂常客 · 日常贴贴', affinity: 92 })]);
    const family = (id: string) => six.find(row => row.extensions.personId === id)?.extensions.directory?.family;
    expect(family('poppin-kasumi')).toBe('与父母和妹妹户山明日香同住');
    expect(family('poppin-arisa')).toBe('与祖母生活在流星堂');
    for (const entry of book.entries.filter(row => ['Poppin’Party', '户山香澄', '市谷有咲', '户山明日香'].includes(row.name))) {
      expect(entry.content + (entry.extensions.publicProfile ?? '')).not.toMatch(/公开交往|半同居/);
    }
  });

  it('六人各用自己的立绘、账号和头像，名字与乐队不会串到其他人', () => {
    expect(six).toHaveLength(6);
    for (const entry of six) {
      const id = entry.extensions.personId!;
      expect(residentById(id)?.name).toBe(entry.name);
      expect(resolveNetworkAccount(entry.name)?.personId).toBe(id);
      expect(art.avatars[id]).toBeTruthy();
      for (const alias of entry.keys) expect(resolveMajoSpeaker(alias)).toBe(id);
      const neutral = resolveMajoExpressionPortrait(id, 'neutral')!;
      expect(neutral.src).toBeTruthy();
      expect(resolveMajoExpressionPortrait(entry.name, 'sad')).toMatchObject({ personId: id, src: neutral.src, exact: false });
      const renamed = { name: '长崎素世', personId: id };
      expect(resolveMapCharacterAvatar(renamed)).toMatchObject({ kind: 'headshot' });
      expect(resolveMapCharacterAvatar(renamed, true)?.src).toBe(neutral.src);
    }
    expect(resolveMajoSpeaker('亚里沙')).toBe('majo-arisa');
    expect(resolveMajoSpeaker('有咲')).toBe('poppin-arisa');
    expect(resolveNetworkAccount("Poppin'Party")?.id).toBe('band:poppin-party');
    expect(resolveNetworkAccount('sumimi')?.id).toBe('band:sumimi');
  });

  it('花园多惠下班后参加五人合练，开门前和离开后不滞留', () => {
    const at = (hour: number, minute: number) => ({ day: 3, hour, minute }); // 周六
    const here = (hour: number, minute: number) => getInteriorPeople('circle-studio', [], at(hour, minute)).map(p => p.id);
    expect(residentPresence('poppin-tae', at(19, 29))?.locationId).toBe('edogawa-music');
    expect(here(20, 14)).toEqual([]);
    expect(here(20, 15)).toEqual(members);
    expect(here(21, 44)).toEqual(members);
    expect(here(21, 45)).toEqual([]);
    expect(getInteriorPeople('circle-studio', [], { day: 1, hour: 20, minute: 30 })).toEqual([]);
    expect(residentGroupForNpc('poppin-tae')?.memberIds).toEqual(members);
    expect(residentGroupForNpc('toyama-asuka')).toBeNull();
  });

  it('真奈与初华同年出生、同届上音乐课，保留 sumimi 的偶像工作', () => {
    const mana = residentById('sumimi-mana')!;
    const uika = residentById('bang-uika')!;
    const lesson = facultySlots('music').find(slot => slot.weekday === 2)!;
    const clock = { day: 6, hour: Math.floor(lesson.startMinute / 60), minute: lesson.startMinute % 60 };
    for (const person of [mana, uika]) {
      expect(person).toMatchObject({ campusYear: 1, majorId: 'music' });
      expect(residentPresence(person.id, clock)?.locationId).toBe(lesson.locationId);
    }
    expect(initialNpcProfessions().people[mana.id]).toMatchObject({
      majorId: 'music', careerId: 'idol', qualification: 'student',
    });
    const card = buildContactIdentityCard({ id: mana.id, name: mana.name });
    const partner = buildContactIdentityCard({ id: uika.id, name: uika.name });
    expect(card.birthDate).toBe(partner.birthDate.slice(0, 4) + '.10.02');
    expect(card.studentNo).toMatch(/^UNR-/);
    expect(characterBirthdays.filter(row => row.personId === mana.id)).toEqual([
      { personId: mana.id, name: mana.name, month: 10, date: 2 },
    ]);
  });

  it('周日见面的两人都在咖啡厅，初华原有的群聊不受影响', () => {
    const ids = getInteriorPeople('circle-cafe', [], { day: 4, hour: 14, minute: 10 }).map(person => person.id);
    expect(ids).toEqual(expect.arrayContaining(['bang-uika', 'sumimi-mana']));
    expect(residentGroupForNpc('bang-uika')?.id).toBe('ave-mujica');
    expect(residentGroupForNpc('sumimi-mana')?.memberIds).toEqual(['bang-uika', 'sumimi-mana']);
  });

  it('名册和关系星图共用五名成员，不授予陌生人好友关系', () => {
    const state = createInitialState();
    const band = state.livehouse!.bands.find(b => b.established === 'poppin-party')!;
    expect(bandLeaderName(band)).toBe('户山香澄');
    expect(band.members.map(row => row.personId)).toEqual(members);
    expect(band.members[0]!.roles).toEqual(['vocal', 'guitar']);
    const net = relationshipNetwork(state, 'soyo');
    expect(meshForPerson(net,'poppin-kasumi','family').nodes.map(n => n.id)).toContain('toyama-asuka');
    expect(net.members.mujica?.has('poppin-arisa')).toBe(false);
    expect(atlasPlates(net).find(p => p.id === 'poppin-party')?.ids.sort()).toEqual([...members].sort());
    expect(net.atlas.known.has('poppin-kasumi')).toBe(false);
    expect(parseState(state).livehouse).toEqual(state.livehouse);
  });

  it('原有两个团的名册只补一次新团，原来保存的分工和关系不变', () => {
    const old = createInitialState();
    old.livehouse!.establishedBandsVersion = 1;
    old.livehouse!.bands = old.livehouse!.bands.filter(b => b.established !== 'poppin-party');
    old.livehouse!.profiles = old.livehouse!.profiles.filter(p => !p.personId.startsWith('poppin-'));
    const next = parseState(structuredClone(old));
    expect(next.livehouse!.bands.slice(0,2)).toEqual(old.livehouse!.bands);
    expect(next.livehouse!.bands).toHaveLength(3);
    expect(parseState(next).livehouse).toEqual(next.livehouse);
  });
});
