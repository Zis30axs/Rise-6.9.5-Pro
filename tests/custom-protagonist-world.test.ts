import { describe, expect, it } from 'vitest';
import { commitStoryTurn, createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { wardrobeStoryContext } from '../src/runtime/wardrobe-state';
import { activeProtagonist, enabledProtagonists, gameMinute, personState, protagonistName } from '../src/runtime/protagonist-world';
import { ownsResidentialDoor } from '../src/runtime/residential-doors';
import { CUSTOM_PROTAGONIST_HOME } from '../src/runtime/custom-protagonist-start';

const profile = { name: '林岬', description: '喜欢拍街景，周末去淘二手唱片。' };
const builtIn = ['soyo', 'sakiko', 'emma', 'renako'] as const;
const add = (state = createNewGameState()) => reduceState(state, { type: 'add_custom_protagonist', profile });
const reload = (state: ReturnType<typeof createNewGameState>) => parseState(JSON.parse(JSON.stringify(state)));

describe('同一存档的第五主角', () => {
  it('以自定义名字给出衣着上下文，叙事换装后切人和读档保留个人衣着', () => {
    const initial = add();
    expect(wardrobeStoryContext(initial, [])).toContainEqual({ person: 'custom', name: profile.name });
    const changed = reload(commitStoryTurn(initial, '换装', { text: '换了衬衫。', phoneMessages: [],
      wardrobeUpdates: [{ person: 'custom', details: { top: '白衬衫' } }] },
      { userId: 'custom-user-1', assistantId: 'custom-story-1' }));
    const other = reload(reduceState(changed, { type: 'switch_protagonist', target: 'soyo' }));
    const back = reload(reduceState(other, { type: 'switch_protagonist', target: 'custom' }));
    expect(back.wardrobe?.custom?.details?.top).toBe('白衬衫');
  });

  it('旧档默认四人；在任一原主角视角加入时只增加一份独立个人状态', () => {
    const stock = reload(reduceState(createNewGameState(), { type: 'switch_protagonist', target: 'emma' }));
    expect(enabledProtagonists(stock)).toEqual(builtIn);
    expect(() => reduceState(stock, { type: 'switch_protagonist', target: 'custom' })).toThrow();
    const state = reload(add(stock));
    expect(activeProtagonist(state)).toBe('custom');
    expect(enabledProtagonists(state)).toEqual([...builtIn, 'custom']);
    expect(protagonistName(state, 'custom')).toBe(profile.name);
    expect(gameMinute(state)).toBe(gameMinute(stock));
    expect(state).toMatchObject({ locationId: CUSTOM_PROTAGONIST_HOME, academics: null, contacts: [], phone: [],
      protagonists: { customProfile: profile, devices: { custom: { calendar: [], notifications: [] } } } });
    for (const owner of builtIn) {
      expect(personState(state, owner).story).toEqual(personState(stock, owner).story);
      expect(personState(state, owner).contacts).toEqual(personState(stock, owner).contacts);
      expect(personState(state, owner).player.balance).toBe(personState(stock, owner).player.balance);
    }
    expect(() => add(state)).toThrow();
  });

  it('来回切换和重开保留自己的住所、时间与短信', () => {
    let state = reload(add());
    expect(ownsResidentialDoor('custom', CUSTOM_PROTAGONIST_HOME)).toBe(true);
    expect(ownsResidentialDoor('soyo', CUSTOM_PROTAGONIST_HOME)).toBe(false);
    state = reload(reduceState(state, { type: 'leave_interior' }));
    expect(state.interior).toBeNull();
    state = reload(reduceState(state, { type: 'enter_interior', roomId: CUSTOM_PROTAGONIST_HOME }));
    state = reload(reduceState(state, { type: 'phone_app', requestId: 'custom-sms-1', owner: 'custom',
      command: { type: 'send_message', to: 'sakiko', text: '你好，我刚搬来。' } }));
    state = reload(reduceState(state, { type: 'switch_protagonist', target: 'sakiko' }));
    expect(state.phone.some(message => message.npcId === 'protagonist-custom' && message.text === '你好，我刚搬来。')).toBe(true);
    state = reload(reduceState(state, { type: 'wait', minutes: 2 }));
    state = reload(reduceState(state, { type: 'switch_protagonist', target: 'custom' }));
    expect(state.locationId).toBe(CUSTOM_PROTAGONIST_HOME);
    expect(state.protagonists?.conversations).toContainEqual(expect.objectContaining({ from: 'custom', to: 'sakiko' }));
  });
});
