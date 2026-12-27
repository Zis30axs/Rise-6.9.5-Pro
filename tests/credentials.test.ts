import { civilCredential } from '../src/frontend/civil-credential';
import { credentialDirectory } from '../src/frontend/credential-directory';
import { allResidentCast } from '../src/runtime/npc-cast';
import { describe, expect, it } from 'vitest';
import type { WorldState } from '../src/frontend/types';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { FRESHMAN_REGISTRATION_DAY, gameDayFromISO } from '../src/runtime/game-calendar';
import {
  buildContactIdentityCard,
  playableIdentityCard,
  resolveIdentityCardById,
  RENAKO_IDENTITY_CARD,
  SAKIKO_IDENTITY_CARD,
  SOYO_IDENTITY_CARD
} from '../src/frontend/identity-card';
import {
  facultyNameForMajor,
  livehousePasses,
  myNumberExpiry,
  studentCredential,
  wardOfAddress
} from '../src/frontend/credentials';

function onDay(state: WorldState, day: number): WorldState {
  return { ...state, clock: { ...state.clock, day } };
}

function soyoWithMajor(majorId: string): WorldState {
  let s = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'soyo' });
  s = reduceState(s, { type: 'choose_academics', majorId });
  return s;
}

describe('星见丘大学学生证', () => {
  const soyo = SOYO_IDENTITY_CARD;

  it('报到日前未启用，不发学号', () => {
    const s = onDay(enableProtagonists(createInitialState()), FRESHMAN_REGISTRATION_DAY - 1);
    const card = studentCredential(soyo, s, 'soyo');
    expect(card.status).toBe('awaiting');
    expect(card.studentNo).toBeNull();
    expect(card.statusLabel).toBe('待报到');
  });

  it('报到当天仍未启用', () => {
    const s = onDay(enableProtagonists(createInitialState()), FRESHMAN_REGISTRATION_DAY);
    expect(studentCredential(soyo, s, 'soyo').status).toBe('registration-day');
  });

  it('报到后在读，学部和专业取自存档', () => {
    const s = onDay(soyoWithMajor('law'), FRESHMAN_REGISTRATION_DAY + 1);
    const card = studentCredential(soyo, s, 'soyo');
    expect(card.status).toBe('enrolled');
    expect(card.faculty).toBe('法学部');
    expect(card.studentNo).toMatch(/^25\d{2}-\d{4}$/);
  });

  it('没选专业就不填学部', () => {
    const s = onDay(enableProtagonists(createInitialState()), FRESHMAN_REGISTRATION_DAY + 1);
    expect(studentCredential(soyo, s, 'soyo').faculty).toBeNull();
  });

  it('不在星见丘大学的人物没有学生证', () => {
    const s = onDay(createInitialState(), FRESHMAN_REGISTRATION_DAY + 1);
    const mother = buildContactIdentityCard({ id: 'nagasaki-mother', name: '长崎夫人', sourcePersonId: 'nagasaki-mother' });
    expect(studentCredential(mother, s, 'soyo').status).toBe('none');
  });

  it.each([
    ['poppin-kasumi', '大三', '音乐学部'], ['poppin-tae', '大三', '音乐学部'],
    ['toyama-asuka', '大二', '心理学部'], ['oc-amd', '大四', '计算机学部'],
    ['oc-kaiser', '博二', '设计学部'], ['oc-austria', '硕二', '音乐学部'],
  ])('按世界书读取 %s 的实际学年，老生不冒用新生凭据', (id, grade, faculty) => {
    const state = onDay(createInitialState(), 1);
    const identity = resolveIdentityCardById(id, state);
    const card = studentCredential(identity, state, 'soyo');
    expect(card).toMatchObject({ grade, faculty, status: 'enrolled', cohort: null, issueDate: null, validUntil: null });
    if (id === 'poppin-tae') expect(card.studentNo).toMatch(/^2306-\d{4}$/);
    else expect(card.studentNo).toBe(identity.studentNo);
  });

  it('稳定人物 ID 优先于通讯录昵称/称呼；专业允许存档清空', () => {
    const state = createInitialState();
    const contact = buildContactIdentityCard({ id: 'phone-31', sourcePersonId: 'toyama-asuka', name: '我的朋友', tag: '高一同学' });
    const row = state.npcProfessions!.people['toyama-asuka']!;
    row.majorId = 'law';
    expect(studentCredential(contact, state, 'soyo')).toMatchObject({ grade: '大二', faculty: '法学部' });
    row.majorId = null;
    expect(studentCredential(contact, state, 'soyo').faculty).toBeNull();
  });

  it.each(['oc-eliza', 'oc-gpt', 'oc-eagle', 'bang-marina', 'majo-honoka', 'hs-haneoka-ritsuko'])(
    '不给教职工、校董、社会人或已毕业者 %s 补写大学学籍', id => {
      const state = createInitialState();
      const card = studentCredential(buildContactIdentityCard({ id, name: id }), state, 'soyo');
      expect(card).toMatchObject({ status: 'none', grade: null, cohort: null, studentNo: null, access: [] });
    });

  it('二阶堂希罗、月代雪与橘雪莉按星见丘大学新生学籍与专业发证，迎新学姐亦有正式学号', () => {
    const beforeReg = onDay(createInitialState(), FRESHMAN_REGISTRATION_DAY - 1);
    const enrolled = onDay(createInitialState(), FRESHMAN_REGISTRATION_DAY + 1);
    const hiroBefore = studentCredential(resolveIdentityCardById('majo-hiro', beforeReg), beforeReg, 'emma');
    expect(hiroBefore).toMatchObject({ status: 'awaiting', schoolName: '星见丘大学', grade: '大一', faculty: '法学部', studentNo: null });
    const hiroAfter = studentCredential(resolveIdentityCardById('majo-hiro', enrolled), enrolled, 'emma');
    expect(hiroAfter).toMatchObject({ status: 'enrolled', schoolName: '星见丘大学', grade: '大一', faculty: '法学部' });
    expect(hiroAfter.studentNo).toMatch(/^2507-\d{4}$/);
    const yukiAfter = studentCredential(resolveIdentityCardById('majo-yuki', enrolled), enrolled, 'emma');
    expect(yukiAfter).toMatchObject({ status: 'enrolled', schoolName: '星见丘大学', grade: '大一', faculty: '汉语言学部' });
    expect(yukiAfter.studentNo).toMatch(/^2502-\d{4}$/);
    const sherryAfter = studentCredential(resolveIdentityCardById('majo-sherry', enrolled), enrolled, 'emma');
    expect(sherryAfter).toMatchObject({ status: 'enrolled', schoolName: '星见丘大学', grade: '大一', faculty: '法学部' });
    expect(studentCredential(resolveIdentityCardById('uni-mentor-ito', beforeReg), beforeReg, 'soyo').studentNo).toMatch(/^2401-\d{4}$/);
    expect(studentCredential(resolveIdentityCardById('uni-mentor-mori', beforeReg), beforeReg, 'soyo').studentNo).toMatch(/^2302-\d{4}$/);
  });

  it('在读高中生签发对应女高学生证；未记载具体年级的写高等部，毕业后不再发在读证', () => {
    const state = createInitialState();
    function school(id: string, day = 1) {
      return studentCredential(resolveIdentityCardById(id, onDay(state, day)), onDay(state, day), 'soyo');
    }
    const rana = school('bang-rana');
    expect(rana).toMatchObject({
      status: 'enrolled',
      schoolKind: 'high-school',
      schoolName: '花咲川女子学园',
      grade: '高三',
      cohort: '2023级',
      validUntil: '2026.03.31',
    });
    expect(rana.studentNo).toMatch(/^HNS-23-\d{4}$/);
    const haruna = school('watanare-haruna');
    expect(haruna).toMatchObject({
      status: 'enrolled',
      schoolKind: 'high-school',
      schoolName: '月之森女子学园',
      grade: '高一',
      cohort: '2025级',
      faculty: '高等部 · 羽毛球部部员',
      validUntil: '2028.03.31',
    });
    expect(haruna.studentNo).toMatch(/^TSK-25-\d{4}$/);
    expect(school('watanare-seira', gameDayFromISO('2026-04-01'))).toMatchObject({
      status: 'enrolled',
      schoolName: '月之森女子学园',
      grade: '高二',
      cohort: '2025级',
    });
    const graduatedRana = school('bang-rana', gameDayFromISO('2026-04-01'));
    expect(graduatedRana).toMatchObject({ status: 'none', grade: null, studentNo: null });
    expect(graduatedRana.statusNote).not.toContain('高三');
    const ayano = school('hs-haneoka-ayano');
    expect(ayano).toMatchObject({
      status: 'enrolled',
      schoolKind: 'high-school',
      schoolName: '羽丘女子学园',
      grade: '高等部',
      cohort: null,
      faculty: '高等部 · 天文部部员',
    });
    expect(ayano.studentNo).toMatch(/^HNO-\d{6}$/);
  });

  it('无登记的 Persona 和临时联系人不能借用现主角或文字标签的学籍', () => {
    const state = soyoWithMajor('law');
    const persona = playableIdentityCard(state, 'custom');
    const visitor = buildContactIdentityCard({ id: 'visitor', name: '路过的人', tag: '星见丘大学大一' });
    for (const card of [persona, visitor])
      expect(studentCredential(card, state, 'soyo')).toMatchObject({ status: 'none', grade: null, faculty: null, studentNo: null });
    const withCustom = reduceState(state, { type: 'add_custom_protagonist', profile: { name: '第五主角', description: '新生' } });
    expect(studentCredential(playableIdentityCard(withCustom, 'custom'), withCustom, 'custom'))
      .toMatchObject({ status: 'awaiting', schoolName: '星见丘大学', grade: '大一', faculty: null, studentNo: null });
    expect(studentCredential(SOYO_IDENTITY_CARD, state, 'soyo')).toMatchObject({ grade: '大一', faculty: '法学部', status: 'awaiting' });
    expect(studentCredential(SAKIKO_IDENTITY_CARD, state, 'soyo')).toMatchObject({ grade: '大一', faculty: null });
  });

  it('学部名与世界书一致', () => {
    expect(facultyNameForMajor('music')).toBe('音乐学部');
    expect(facultyNameForMajor('law')).toBe('法学部');
  });
});

describe('Live House 出演者通行证', () => {
  it('按乐队登记发放', () => {
    const s = enableProtagonists(createInitialState());
    const soyo = livehousePasses(SOYO_IDENTITY_CARD, s);
    expect(soyo.passes.map(p => p.bandName)).toEqual(['MyGO!!!!!']);
    const sakiko = livehousePasses(SAKIKO_IDENTITY_CARD, s);
    expect(sakiko.passes.map(p => p.bandName)).toEqual(['Ave Mujica']);
    expect(sakiko.passes[0]!.passNo).toMatch(/^LH-\d{6}$/);
  });

  it('不在乐队里的人没有通行证', () => {
    const s = enableProtagonists(createInitialState());
    expect(livehousePasses(RENAKO_IDENTITY_CARD, s).passes).toEqual([]);
  });
});

describe('个人番号卡', () => {
  it('未满十八岁交付按第五次生日，电子证明书一律第五次生日', () => {
    expect(myNumberExpiry('2007.05.27', '2025.04.01', 5)).toBe('2029.05.27');
    expect(myNumberExpiry('2007.02.14', '2025.04.01', 10)).toBe('2035.02.14');
  });

  it('交付机关取住址所在的区', () => {
    expect(wardOfAddress(SAKIKO_IDENTITY_CARD.residenceAddress)).toBe('文京区');
    expect(wardOfAddress(RENAKO_IDENTITY_CARD.residenceAddress)).toBe('丰岛区');
    expect(wardOfAddress('住址未登记')).toBeNull();
  });
});

describe('证件目录不等于通讯录', () => {
  it('初始空联系人也能跨视角看同一份全员名册；没有证件仍为空，不影响联系人和存档', () => {
    let state = enableProtagonists(createInitialState());
    state.contacts = [];
    const before = JSON.stringify(state);
    const a = credentialDirectory(state, 'soyo');
    for (const row of allResidentCast) expect(a.resolve(row.id)?.name, row.id).toBe(row.name);
    expect(a.resolve('toyokawa-kiyoaki')?.name).toBe('丰川清告');
    expect(a.resolve('protagonist-custom')).toBeUndefined();
    expect(a.resolve('oc-dropout')).toBeUndefined();
    expect(new Set(a.people.map(p => p.id)).size).toBe(a.people.length);
    expect(livehousePasses(a.resolve('poppin-tae')!, state).passes.map(b => b.bandName)).toEqual(['Poppin’Party']);
    expect(livehousePasses(a.resolve('toyama-asuka')!, state).passes).toEqual([]);
    expect(state.contacts).toEqual([]);
    expect(JSON.stringify(state)).toBe(before);
    state = reduceState(state, { type: 'switch_protagonist', target: 'sakiko' });
    const b = credentialDirectory(state, 'sakiko');
    for (const row of allResidentCast) expect(b.resolve(row.id)?.id).toEqual(a.resolve(row.id)?.id);
  });
  it('已登记的同名临时人物不能借用主角的学生证、乐队或头像 ID', () => {
    const state = createInitialState();
    state.contacts = [{ ...state.contacts[0]!, id: 'stranger', sourcePersonId: 'new-person', name: '长崎素世' }];
    const row = credentialDirectory(state, 'soyo').resolve('stranger')!;
    expect(row.id).toBe('new-person');
    expect(studentCredential(row, state, 'soyo').status).toBe('none');
    expect(livehousePasses(row, state).passes).toEqual([]);
  });
});

describe('public civil credential directory', () => {
  it('finds unacquainted residents without inventing an issued card', () => {
    const state = { ...enableProtagonists(createInitialState()), contacts: [] };
    const directory = credentialDirectory(state, 'soyo');
    const kasumi = directory.resolve('户山香澄')!;
    const mutsumi = directory.resolve('若叶睦')!;
    expect(kasumi.personId).toBe('poppin-kasumi');
    expect(civilCredential(directory.civilCard(kasumi)).issued).toBe(false);
    expect(civilCredential(directory.civilCard(mutsumi)).issued).toBe(true);
    expect(civilCredential(directory.civilCard(directory.resolve('soyo')!)).issued).toBe(true);
    expect(credentialDirectory(state, 'sakiko').resolve('户山香澄')?.id).toBe(kasumi.id);
    expect(state.contacts).toEqual([]);
  });
});
