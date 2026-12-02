import { describe, expect, it } from 'vitest';
import type { WorldState } from '../src/frontend/types';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { FRESHMAN_REGISTRATION_DAY } from '../src/runtime/game-calendar';
import {
  buildContactIdentityCard,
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
