import { describe, expect, it } from 'vitest';
import type { WorldState, StoryAction, GeneratedStory } from '../src/frontend/types';
import { academicMajors } from '../src/runtime/academics';
import { advanceBookReading } from '../src/runtime/book-reading';
import { applyStoryActions, commitStoryTurn, createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { activeProtagonist, enabledProtagonists, personState } from '../src/runtime/protagonist-world';
import { validateStoryActions } from '../src/runtime/story-actions';
import { makeStoryCheckpoint, storyCheckpoint } from '../src/runtime/story-reroll';
import { choices, discoveries, goalProjects, electives, talentTree } from '../src/runtime/talent-catalog';
import { studyExtra, validStudyExtra } from '../src/runtime/talent-effects';
import {
  awardTalent,
  available,
  earned,
  editTalents,
  parseTalents,
  profile,
  type TalentEdit,
} from '../src/runtime/talent-state';
import { talentPrompt, talentOffers, syncTalents } from '../src/runtime/talent-world';

const edit = (s: WorldState, command: TalentEdit) =>
  reduceState(s, { type: 'talent_edit', owner: activeProtagonist(s), command });
const learn = (s: WorldState, key: string) => edit(s, { operation: 'learn', key });
const math = () => reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'mathematics' });
const act = (label: string): StoryAction => ({
  type: 'activity',
  label,
  minutes: 30,
  effects: { energy: -3, morale: 1, stress: 0, health: 0, balance: 0, satiety: 0, foodEnergy: 0 },
});
const proposal: StoryAction = { type: 'talent_award', reason: '协调各社团的演出时间，解决场地冲突' };

describe('天赋树与个人存档', () => {
  it('九个专业按大学课程配置，每人只看到当前专业的五颗星', () => {
    expect(academicMajors).toHaveLength(9);
    expect(choices.size).toBe(65);
    expect(Object.keys(discoveries)).toHaveLength(6);
    for (const major of academicMajors) {
      const tree = talentTree(major.id);
      expect(tree).toHaveLength(25);
      expect(
        tree.every((n) => n.available && (!n.requires || tree.some((t) => t.key === n.requires && t.index < n.index))),
      ).toBe(true);
      expect(tree.slice(0, 5).map((n) => n.cost)).toEqual([1, 1, 1, 2, 2]);
      for (const plan of [goalProjects[major.id], electives[major.id]].filter(Boolean)) {
        expect(major.subjects.map((s) => s.id)).toContain(plan[3]);
      }
    }
    expect(talentTree().filter((n) => n.available)).toHaveLength(20);
    expect(() => learn(createNewGameState(), 'mathematics.base')).toThrow();
  });
  it('四点起步，退回前置会退还整条下游，重置保留经历与冷却', () => {
    const s = math();
    expect(available(profile(s))).toBe(4);
    expect(() => learn(s, 'mathematics.project')).toThrow();
    const built = ['mathematics.base', 'mathematics.library', 'mathematics.project'].reduce(learn, s);
    expect(available(profile(built))).toBe(0);
    expect(() => learn(built, 'listen')).toThrow();
    profile(built).used['mathematics.project'] = 1;
    profile(built).research = 1;
    const partial = edit(built, { operation: 'refund', key: 'mathematics.library' });
    expect(profile(partial).unlocked).toEqual(['mathematics.base']);
    expect(available(profile(partial))).toBe(3);
    const reset = edit(partial, { operation: 'reset' });
    expect(profile(reset)).toMatchObject({ unlocked: [], research: 1, used: { 'mathematics.project': 1 } });
    expect(() => parseTalents({ ...profile(reset), unlocked: ['subtext'] })).toThrow();
    expect(() => parseTalents({ ...profile(reset), unlocked: ['mathematics.base'] }, 'music')).toThrow();
  });
  it('专业更正只退回原专业，其他分支保留', () => {
    const s = learn(learn(math(), 'mathematics.base'), 'listen');
    const corrected = reduceState(s, { type: 'correct_academics', majorId: 'music', keepProgress: true });
    expect(profile(corrected).unlocked).toEqual(['listen']);
    expect(available(profile(corrected))).toBe(3);
  });
  it('新档五人的点数彼此独立，过期的视角不能替他人加点', () => {
    const s = learn(createNewGameState(), 'listen');
    const next = reduceState(s, { type: 'switch_protagonist', target: 'sakiko' });
    expect(profile(next).unlocked).toEqual([]);
    expect(personState(next, 'soyo').talents?.unlocked).toEqual(['listen']);
    expect(() => reduceState(next, { type: 'talent_edit', owner: 'soyo', command: { operation: 'reset' } })).toThrow();
    const full = reduceState(next, {
      type: 'add_custom_protagonist',
      profile: { name: '雾岛澄', description: '星见丘大学学生' },
    });
    expect(enabledProtagonists(full)).toHaveLength(5);
    expect(personState(parseState(full), 'custom').talents?.unlocked).toEqual([]);
  });
  it('专业实践受地点与课题进度限制，预览不消耗学习加成', () => {
    const s = ['mathematics.base', 'mathematics.library', 'mathematics.project'].reduce(learn, math());
    expect(talentOffers(s).find((t) => t.use === 'project')?.blocked).toContain('社团活动中心');
    expect(talentOffers(s).find((t) => t.use === 'independent')?.blocked).toContain('翼型试算');
    const quote = (commit = false) => studyExtra(s, 'math-calculus', 'classroom', 25, false, 'study', commit);
    expect(quote()).toBe(2);
    expect(quote(true)).toBe(2);
    expect(quote()).toBe(0);
    editTalents(s, { operation: 'reset' });
    expect(validStudyExtra('mathematics', 'math-calculus', 'classroom', 25, false, 2)).toBe(true);
  });
  it('分段阅读和一次推进的结果相同，读完五本后可继续获得增益', () => {
    const s = learn(learn(createNewGameState(), 'rhythm'), 'read');
    s.inventory.push({ itemId: 'book-paper-wing', quantity: 1, equipped: 'permanent-1' });
    const t = structuredClone(s);
    advanceBookReading(s, 0, 75);
    advanceBookReading(s, 75, 120);
    advanceBookReading(t, 0, 120);
    expect(s.bookReading).toEqual(t.bookReading);
    expect(s.bookReading?.['book-paper-wing'].minutes).toBe(135);
    for (const key of [
      'book-paper-wing',
      'book-night-train',
      'book-mygo-rain',
      'book-weekend-tokyo',
      'book-music-in-the-room',
    ]) {
      s.inventory = [{ itemId: key, quantity: 1, equipped: 'permanent-1' }];
      advanceBookReading(s, 120, 720);
    }
    syncTalents(s);
    expect(profile(s).found).toContain('reader');
    expect(profile(s).milestones.filter((x) => x === 'book')).toHaveLength(1);
  });
});

describe('天赋与叙事的边界', () => {
  it('只传递已生效的角色事实，数值节点和文风不进入叙事上下文', () => {
    const s = learn(createNewGameState(), 'listen');
    expect(talentPrompt(s)).toEqual({});
    expect(talentPrompt(learn(s, 'subtext'))).toEqual({ talents: ['弦外之音：长崎素世交谈时更善于抓住重点。'] });
    for (const input of [
      [{ ...proposal, amount: 3 }],
      [{ ...proposal, key: 'listen' }],
      [proposal, proposal],
      [{ type: 'talent_edit', owner: 'soyo', command: { operation: 'learn', key: 'listen' } }],
    ]) {
      expect(() => validateStoryActions(input, s)).toThrow();
    }
  });
  it('没有行动不发点，重复事件和不足三天的请求不发点，总点数封顶', () => {
    const s = createNewGameState(),
      p = profile(s);
    awardTalent(s, 'a', '完成一件复杂的事', []);
    awardTalent(s, 'cancel', '取消了一次社团排练', [
      { type: 'social_agenda', decision: 'cancel', reason: '临时有事', invitationId: 'i', triggerId: 't' },
    ]);
    awardTalent(s, 'daily', '去卫生间洗手', [{ type: 'interact', interactionId: 'wash-hands' }]);
    expect(earned(p)).toBe(4);
    awardTalent(s, 'b', '办好一次社团联演', [act('联演')]);
    s.clock.day += 2;
    awardTalent(s, 'c', '完成一项研究课题', [act('独立课题')]);
    expect(earned(p)).toBe(5);
    s.clock.day++;
    awardTalent(s, 'd', '成功举办周年联演', [act('联演')]);
    awardTalent(s, 'mixed', '联演后参加庆功活动', [act('联演'), act('庆功')]);
    awardTalent(s, 'b', '完成一项研究课题', [act('独立课题')]);
    awardTalent(s, 'e', '办好一次社团联演。', [act('其他')]);
    expect(earned(p)).toBe(5);
    awardTalent(s, 'f', '完成一项研究课题', [act('独立课题')]);
    expect(earned(p)).toBe(6);
    for (let i = 1; i <= 10; i++) {
      s.clock.day += 3;
      awardTalent(s, 'next-' + i, '完成合作项目第' + i + '期', [act('项目' + i)]);
    }
    expect(earned(p)).toBe(12);
    expect(p.awards).toHaveLength(8);
    expect(parseTalents(p)).toEqual(p);
  });
  it('预演无奖励，提交一次后可用同一回合的检查点重写', () => {
    const s = createNewGameState(),
      input = '我协调几个社团的演出时间。';
    const reply: GeneratedStory = {
      text: '最后一支乐队确认了空出的时间。',
      phoneMessages: [],
      worldActions: [act('协调联演场地'), proposal],
    };
    const turn = { userId: 'talent-u', assistantId: 'talent-a' };
    expect(profile(applyStoryActions(s, reply.worldActions!)).awards).toHaveLength(0);
    const after = commitStoryTurn(s, input, reply, turn);
    expect(earned(profile(after))).toBe(5);
    expect(profile(commitStoryTurn(after, input, reply, turn)).awards).toHaveLength(1);
    const checkpoint = storyCheckpoint(makeStoryCheckpoint(s, after, input, turn, []), after);
    expect(checkpoint?.before.talents?.awards).toEqual([]);
    expect(
      profile(commitStoryTurn(checkpoint!.before, input, { ...reply, worldActions: [act('协调联演场地')] }, turn))
        .awards,
    ).toEqual([]);
  });
});
