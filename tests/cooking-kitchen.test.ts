import { createApp, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import CookingMinigame from '../src/frontend/CookingMinigame.vue';
import type { ShellActions, ShellModel, WorldAction, WorldState } from '../src/frontend/types';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { cookingIngredientItems, cookingRecipes, openCookingSession } from '../src/runtime/cooking';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';

const cleanup: Array<() => void> = [];
afterEach(() => { while (cleanup.length) cleanup.pop()!(); });

function inKitchen(inventory: WorldState['inventory'] = cookingIngredientItems.map(item => ({ itemId: item.id, quantity: 3 }))) {
  const roomId = 'soyo-house-kitchen';
  const room = getCampusInterior(roomId)!;
  return parseState({
    ...createInitialState(), locationId: roomId, inventory,
    scene: { ...room.entrance, areaId: room.parentLocationId, seed: 'cook-test', encounterId: null },
    interior: { roomId, ...room.spawn, activityId: null, lastRest: null, lastStudy: null },
  });
}

async function render(state: WorldState) {
  const model = reactive({ state, busy: false, notice: '' }) as ShellModel;
  const history: WorldAction[] = [];
  let closed = 0;
  let failOnce = false;
  const actions = {
    dispatch(action: WorldAction) {
      history.push(action);
      if (failOnce) { failOnce = false; model.notice = '请重试。'; return; }
      model.state = reduceState(model.state, action);
      model.notice = '';
    },
  } as ShellActions;
  const host = document.createElement('div');
  document.body.append(host);
  const app = createApp(CookingMinigame, { model, actions, onClose: () => { closed++; } });
  app.mount(host);
  cleanup.push(() => { app.unmount(); host.remove(); });
  await nextTick();
  const button = (selector: string) => {
    const result = host.querySelector<HTMLButtonElement>(selector);
    if (!result) throw Error('Missing ' + selector);
    return result;
  };
  async function click(selector: string) { button(selector).click(); await nextTick(); }
  return { host, model, history, button, click, closed: () => closed, reject: () => { failOnce = true; } };
}

describe('kitchen stations and saved actions', () => {
  it('lets the player inspect a missing ingredient, not start with it, then navigate back without spending', async () => {
    const state = inKitchen(['egg', 'rice', 'soy', 'vegetable'].map(id => ({ itemId: 'ingredient-' + id, quantity: 1 })));
    const { host, history, button, click } = await render(state);
    expect(host.querySelectorAll('[data-dish-art]')).toHaveLength(cookingRecipes.length);
    await click('[data-cook-station=fridge]');
    expect(host.querySelector('[data-fridge-open=true]')).toBeTruthy();
    expect(host.querySelectorAll('.cook-scene .cook-ingredient-art')).toHaveLength(4);
    expect(host.querySelectorAll('[data-cook-ingredient]')).toHaveLength(cookingIngredientItems.length);
    await click('[data-cook-ingredient=ingredient-egg]');
    expect(host.querySelectorAll('[data-cook-recipe]')).toHaveLength(cookingRecipes.filter(recipe => recipe.ingredients.some(i => i.id === 'ingredient-egg')).length);
    await click('[data-cook-recipe=egg-fried-rice]');
    expect(host.querySelector('.cook-missing')?.textContent).toMatch(/鸡蛋.*还差 1 份.*1 \/ 2/);
    expect(host.querySelector('.cook-stats')?.textContent).toContain('¥193');
    expect(button('[data-cook-begin]').disabled).toBe(true);
    await click('[data-cook-begin]');
    await click('[data-cook-back]');
    await click('[data-cook-back]');
    expect(host.querySelector('[data-cook-page=fridge]')).toBeTruthy();
    await click('[data-cook-station=stove]');
    expect(host.querySelectorAll('[data-cook-recipe]')).toHaveLength(0);
    expect(history).toEqual([]);
  });

  it('uses a single real transaction for one dish and displays only what was saved', async () => {
    const { host, model, history, button, click } = await render(inKitchen());
    await click('[data-cook-station=stove]');
    expect(host.querySelectorAll('[data-cook-recipe]')).toHaveLength(cookingRecipes.length);
    await click('[data-cook-recipe=egg-fried-rice]');
    expect(history).toEqual([]);
    const start = button('[data-cook-begin]');
    start.click(); start.click(); await nextTick();
    expect(host.querySelector('[data-hot=true]')).toBeTruthy();
    const stop = button('[data-cook-stop]');
    stop.click(); stop.click(); await nextTick();
    expect(history.map(action => action.type)).toEqual(['cook_begin', 'cook_settle']);
    expect(model.state.clock).toEqual({ day: 1, hour: 17, minute: 36 });
    expect(model.state.inventory.find(i => i.itemId === 'ingredient-egg')?.quantity).toBe(1);
    const tier = model.state.cooking!.sessions[0]!.tier!;
    const recipe = cookingRecipes.find(item => item.id === 'egg-fried-rice')!;
    expect(host.querySelector('[data-cook-result]')?.textContent).toContain(recipe.dishes[tier].name);
    expect(host.querySelector('[data-cook-result]')?.textContent).toContain('已放进背包');
    await click('[data-cook-again]');
    await click('[data-cook-recipe=egg-fried-rice]');
    expect(button('[data-cook-begin]').disabled).toBe(true);
    expect(model.state.inventory.filter(i => i.itemId.startsWith('dish-'))).toHaveLength(1);
    expect(host.textContent).not.toMatch(/MVU|LLM|world_actions|cook_begin|cook_settle|模型请求|接口|测试/);
  });

  it('keeps a saved session on close and only cancels explicitly, without using stock or time', async () => {
    const world = inKitchen();
    const active = reduceState(world, { type: 'cook_begin', recipeId: 'cheese-chicken-gratin' });
    const first = await render(active);
    await first.click('[data-cook-close]');
    expect(first.closed()).toBe(1);
    expect(first.history).toHaveLength(0);
    const second = await render(parseState(JSON.parse(JSON.stringify(active))));
    expect(second.host.querySelector('[data-cook-meter]')).toBeTruthy();
    second.reject();
    await second.click('[data-cook-cancel]');
    expect(second.closed()).toBe(0);
    expect(second.host.querySelector('[role=alert]')?.textContent).toContain('请重试');
    await second.click('[data-cook-cancel]');
    expect(second.closed()).toBe(1);
    expect(openCookingSession(second.model.state)).toBeNull();
    expect(second.model.state.inventory).toEqual(world.inventory);
    expect(second.model.state.clock).toEqual(world.clock);
  });

  it('does not show a false result after a rejected save and prevents stopping in another kitchen', async () => {
    const world = inKitchen();
    const active = reduceState(world, { type: 'cook_begin', recipeId: 'miso-soup' });
    const { host, model, history, click, reject } = await render(active);
    reject(); await click('[data-cook-stop]');
    expect(host.querySelector('[data-cook-result]')).toBeNull();
    expect(host.querySelector('[data-cook-meter]')).toBeTruthy();
    expect(model.state.inventory).toEqual(world.inventory);
    model.state.interior!.roomId = 'emma-yuki-home-kit';
    await nextTick();
    expect(host.querySelector('[data-cook-stop]')).toBeNull();
    expect(host.querySelector('[role=alert]')?.textContent).toMatch(/回去/);
    expect(history).toHaveLength(1);
  });

  it('shows empty shelves or a low-energy blocker, reads the game sky, and never invents an ingredient', async () => {
    const { host, model, history, click, button } = await render(inKitchen([]));
    await click('[data-cook-station=fridge]');
    expect(host.querySelectorAll('.cook-scene .cook-ingredient-art')).toHaveLength(0);
    expect(host.querySelector('[data-cook-ingredient]:not([data-empty])')).toBeNull();
    model.state = inKitchen();
    model.state.player.energy = 0;
    model.state.clock.hour = 21;
    model.state.weather = { id: 'rain', day: 1 };
    await click('[data-cook-station=book]');
    expect(host.querySelector('[data-light=night] .cook-rain')).toBeTruthy();
    await click('[data-cook-recipe=miso-soup]');
    expect(button('[data-cook-begin]').textContent).toContain('精力不够');
    expect(button('[data-cook-begin]').disabled).toBe(true);
    expect(history).toHaveLength(0);
  });
});
