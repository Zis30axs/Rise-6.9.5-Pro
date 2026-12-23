import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { worldScenePeople, worldSceneRoster } from '../src/runtime/world-presence';
import { applySocialInvitationReply, parseSocialInvitations, protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { phoneReplyContext, parsePhoneReplyWithScene } from '../src/runtime/phone-reply';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { kitchenAt } from '../src/runtime/cooking';
import { residentById } from '../src/runtime/npc-cast';
import type { StoryAction, WorldState } from '../src/frontend/types';

const world = () => parseState(enableProtagonists(createInitialState()));
const outcome = (state: WorldState, text: string, actions: StoryAction[], key: string) =>
  commitStoryTurn(state, text, { text, phoneMessages: [], worldActions: actions },
    { userId: key + '-user', assistantId: key + '-assistant' });
const spend = (label: string, amountYen: number): StoryAction => ({
  type: 'activity', label, minutes: 1,
  effects: { energy: 0, morale: 0, stress: 0, health: 0,
    balance: -amountYen, satiety: 0, foodEnergy: 0 },
});
const makeMeet = () => {
  const state = world();
  state.locationId = 'promenade';
  state.scene = { x: -2, z: 15, yaw: 0, areaId: 'promenade', seed: 'natural-actions-test', encounterId: null };
  const parsed = parseState(state);
  const person = worldSceneRoster(parsed).find(row => !row.person.protagonistId)?.person!;
  expect(person).toBeDefined();
  return { state: parsed, person };
};

describe('自然输入与面板操作共用真实状态', () => {
  it('玲奈子说回家先到自家门口，再单独开门', () => {
    const switched = reduceState(world(), { type: 'switch_protagonist', target: 'renako' });
    expect(switched.locationId).toBe('home');
    const door = outcome(switched, '玲奈子走到家门口。', [{ type: 'go_home' }], 'renako-go-home');
    expect(door.interior).toBeNull();
    const home = reduceState(door,{type:'enter_interior',roomId:'amaori-family-home'});
    expect(protagonistHomeRooms.renako).toBe('amaori-family-home');
    expect(home.locationId).toBe('amaori-family-home');
    expect(home.interior?.roomId).toBe('amaori-family-home');
    expect(parseState(JSON.parse(JSON.stringify(home)))).toEqual(home);
  });

  it('每位主角各自有住所，不把回家误解成共同的 home 区域', () => {
    expect(protagonistHomeRooms).toEqual({
      soyo: 'soyo-house', sakiko: 'toyokawa-house',
      emma: 'emma-yuki-home', renako: 'amaori-family-home', custom: 'majo-studio',
    });
  });

  it('自由文本日常活动的精力、精神、压力和健康由 LLM 行动字段经 MVU 实际结算', () => {
    const before = world();
    const action: StoryAction = {
      type: 'activity', label: '整理房间里的杂物', minutes: 30,
      effects: { energy: -6, morale: 2, stress: -3, health: 1, balance: 0, satiety: 0, foodEnergy: 0 },
    };
    const after = outcome(before, '整理房间。', [action], 'narrative-effects');
    expect(after.player.energy).toBe(before.player.energy - 6);
    expect(after.player.morale).toBe(before.player.morale + 2);
    expect(after.player.stress).toBe(before.player.stress - 3);
    expect(after.player.health).toBe(before.player.health + 1);
    expect((after.clock.day - before.clock.day) * 1440 + (after.clock.hour - before.clock.hour) * 60 +
      after.clock.minute - before.clock.minute).toBe(30);
    expect(after.journal.some(row => row.text.includes('整理房间里的杂物'))).toBe(true);
    expect(parseState(JSON.parse(JSON.stringify(after)))).toEqual(after);
  });

  it('游戏充值属于通用消费，余额、Appie Pay 流水和日志真实变化', () => {
    const before = world();
    const action = spend('在虚构手游购买月卡', 500);
    const paid = outcome(before, '为游戏购买月卡。', [action], 'generic-game-expense');
    expect(paid.player.balance).toBe(before.player.balance - 500);
    expect(paid.protagonists!.accounts.people.soyo.cards.gpt).toBe(before.protagonists!.accounts.people.soyo.cards.gpt - 50000);
    expect(paid.protagonists!.accounts.ledger.length).toBe(before.protagonists!.accounts.ledger.length + 1);
    expect(paid.protagonists!.accounts.ledger.some(row => row.deltaCents === -50000)).toBe(true);
    expect(paid.journal.some(row => row.text.includes('在虚构手游购买月卡'))).toBe(true);
    expect(parseState(JSON.parse(JSON.stringify(paid)))).toEqual(paid);
    const replay = commitStoryTurn(paid, '为游戏购买月卡。',
      { text: '为游戏购买月卡。', phoneMessages: [], worldActions: [action] },
      { userId: 'generic-game-expense-user', assistantId: 'generic-game-expense-assistant' });
    expect(replay.player.balance).toBe(paid.player.balance);
    expect(replay.protagonists!.accounts.ledger).toEqual(paid.protagonists!.accounts.ledger);
  });

  it('打赏、捐款等其他通用支出复用同一行动，不新增动作类别', () => {
    const before = world();
    const paid = outcome(before, '给街头表演者小费。', [spend('给街头表演者小费', 300)], 'generic-tip');
    expect(paid.player.balance).toBe(before.player.balance - 300);
    expect(paid.journal.some(row => row.text.includes('给街头表演者小费'))).toBe(true);
  });

  it('通用消费余额不足时整轮拒绝，不能只在小说里写支付成功', () => {
    const before = world();
    const amount = Math.min(100000, Math.floor(before.player.balance) + 1);
    expect(() => outcome(before, '购买高级礼包。', [spend('购买高级礼包', amount)], 'insufficient-topup')).toThrow();
    expect(before.protagonists!.accounts.ledger).toEqual(world().protagonists!.accounts.ledger);
  });

  it('当面交换联系方式由真实近距离NPC同意后立即加入，无需先建档', () => {
    const { state, person } = makeMeet();
    const line = '好的，我们交换号码吧。';
    const action: StoryAction = { type: 'exchange_contact', npcId: person.id, consentQuote: line };
    const updated = outcome(state, '|'+person.name+'|开心|'+line+'|', [action], 'exchange-contact');
    const contact = updated.contacts.find(row => row.id === person.id);
    expect(contact).toMatchObject({ name: person.name, status: '已交换联系方式', sourcePersonId: person.id });
    expect(parseState(updated).contacts.some(row => row.id === person.id)).toBe(true);
  });

  it('NPC 没有说出同意的话，不能凭模型自称同意而偷偷加入', () => {
    const { state, person } = makeMeet();
    expect(() => outcome(state, '|'+person.name+'|严肃|现在不方便。|',
      [{ type: 'exchange_contact', npcId: person.id, consentQuote: '好的，我们交换号码吧。' }], 'exchange-rejected')).toThrow(/缺少/);
    expect(state.contacts.some(row => row.id === person.id)).toBe(false);
  });

  it('同一回合先交换联系方式再从正文发短信，落在NPC的真实短信会话', () => {
    const { state, person } = makeMeet();
    const sent = outcome(state, '|'+person.name+'|开心|可以交换号码。|', [
      { type: 'exchange_contact', npcId: person.id, consentQuote: '可以交换号码。' },
      { type: 'send_sms', targetId: person.id, text: '周末一起去公园吗？' },
    ], 'contact-then-sms');
    expect(sent.protagonists!.npcPhone!.messages.some(row => row.direction === 'outgoing' && row.text === '周末一起去公园吗？')).toBe(true);
  });

  it('直接输入短信给祥子，进入另一个可操作主角的收件箱', () => {
    const sent = outcome(world(), '给祥子发短信。',
      [{ type: 'send_sms', targetId: 'protagonist-sakiko', text: '放学后见面吧。' }], 'protagonist-story-sms');
    expect(sent.protagonists?.conversations?.some(row => row.from === 'soyo' && row.to === 'sakiko' && row.text === '放学后见面吧。')).toBe(true);
    expect(sent.protagonists?.inactive.phone.some(message => message.text === '放学后见面吧。')).toBe(true);
  });

  it('当面邀约可以得到明确答复，口头拒绝则不会变成约定成功', () => {
    const { state, person } = makeMeet();
    const tomorrow = state.clock.day + 1;
    const invited = outcome(state, '|'+person.name+'|开心|当然，明天见。|', [{
      type: 'social_invite', targetId: person.id, source: 'meeting', locationId: 'cafe',
      day: tomorrow, time: '18:30', message: '明天一起喝茶吗？',
      outcome: 'accepted', responseQuote: '当然，明天见。',
    }], 'meeting-invite');
    expect(invited.protagonists?.socialInvitations?.[0]?.status).toBe('accepted');
    expect(parseState(invited)).toEqual(invited);
    expect(() => outcome(state, '|'+person.name+'|难过|明天我有事。|', [{
      type: 'social_invite', targetId: person.id, source: 'meeting', locationId: 'cafe',
      day: tomorrow, time: '18:30', message: '明天一起喝茶吗？',
      outcome: 'accepted', responseQuote: '当然，明天见。',
    }], 'meeting-invite-false')).toThrow();
  });

  it('短信邀约先待回复，手机正常回复时可明确同意或拒绝', () => {
    const invited = outcome(world(), '短信邀请祥子明天喝茶。', [{
      type: 'social_invite', targetId: 'protagonist-sakiko', source: 'sms', locationId: 'cafe',
      day: 2, time: '18:30', message: '明天下午一起喝茶吗？', outcome: 'pending',
    }], 'sms-invitation');
    const item = invited.protagonists!.socialInvitations![0]!;
    expect(item.status).toBe('pending');
    expect(item.messageId?.startsWith('dual:')).toBe(true);
    const context = phoneReplyContext(invited, item.messageId!);
    expect(context.invitation?.message).toBe('明天下午一起喝茶吗？');
    expect(JSON.stringify(context)).not.toContain(item.messageId);
    expect(invited.protagonists?.conversations?.some(row => row.id === item.messageId)).toBe(true);
    const reply = parsePhoneReplyWithScene('<phone_reply>'+JSON.stringify({
      messageId: item.messageId, text: '好啊，我们明天见。', inviteDecision: 'accepted',
    })+'</phone_reply>', item.messageId!, false);
    const accepted = applySocialInvitationReply(invited, item.messageId!, reply.inviteDecision, reply.text);
    expect(accepted.protagonists?.socialInvitations?.[0]?.status).toBe('accepted');
    expect(parseState(accepted)).toEqual(accepted);
  });

  it('非法价格、无联系人短信、同地点未发生的接触全部拒绝', () => {
    const s = world();
    expect(() => outcome(s, '随便发短信。',
      [{ type: 'send_sms', targetId: 'unknown-person', text: '你好！' }], 'stranger-sms')).toThrow();
    expect(() => outcome(s, '打算付款。',
      [spend('金额超出单轮合法范围', 100001)], 'negative-charge')).toThrow();
    expect(() => parseSocialInvitations([{ id: 'bad' }], 30)).toThrow();
  });

  it('状态页保留邀约入口，消费只使用原有账户和最近变化', () => {
    const panel = readFileSync(resolve(process.cwd(), 'src/frontend/WorldPanels.vue'), 'utf8');
    expect(panel).toContain('data-status-section="social"');
    expect(panel).toContain('data-status-section="recent"');
    expect(panel).not.toContain('data-status-section="game-purchases"');
    expect(panel).toContain("emit('invitations')");
    expect(panel).toContain('data-status-open-invitations');
  });

  it('素世回家进入长崎家高层公寓，支持全部居家交互、开放式厨房与长崎夫人同住日程', () => {
    const door = outcome(world(), '素世回到公寓门口。', [{ type: 'go_home' }], 'soyo-go-home');
    expect(door.interior).toBeNull();
    const foyer = reduceState(door,{type:'enter_interior',roomId:'soyo-house'});
    expect(foyer.interior?.roomId).toBe('soyo-house-foyer');
    const home = reduceState(foyer, { type: 'novel_travel', locationId: 'soyo-house' });
    expect(home.locationId).toBe('soyo-house');
    expect(home.interior?.roomId).toBe('soyo-house');
    expect(kitchenAt(home)).toBeNull();
    const kitchen = reduceState(home, { type: 'novel_travel', locationId: 'soyo-house-kitchen' });
    expect(kitchenAt(kitchen)?.roomId).toBe('soyo-house');

    const room = getCampusInterior('soyo-house');
    expect(room?.parentLocationId).toBe('downtown');
    expect(room?.interactions.map(item => item.id)).toEqual([
      'soyo-bass-practice',
      'soyo-mother-note',
      'soyo-mother-chat',
      'soyo-sofa-rest',
    ]);

    let current = home;
    while (current.clock.hour < 18) {
      const remaining = (18 - current.clock.hour) * 60 - current.clock.minute;
      current = reduceState(current, { type: 'wait', minutes: Math.min(120, remaining) });
    }
    for (const item of room!.interactions) {
      current = reduceState(current, { type: 'novel_approach', interactionId: item.id });
      current = reduceState(current, { type: 'interior_interact', interactionId: item.id });
    }
    expect(current.journal.some(entry => entry.text.includes('在温暖柔和的客餐厅灯光下度过了宁静的茶歇时光'))).toBe(true);

    const mother = residentById('nagasaki-mother');
    expect(mother?.name).toBe('长崎夫人');
    expect(mother?.home).toBe('soyo-house');

    const eveningPeople = worldScenePeople({
      ...home,
      clock: { ...home.clock, hour: 19, minute: 30 },
    });
    expect(eveningPeople.some(person => person.id === 'nagasaki-mother' && person.name === '长崎夫人')).toBe(true);
  });
});

