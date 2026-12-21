import { afterEach, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw, type App as VueApp } from 'vue';
import App from '../src/frontend/App.vue';
import LocationServices from '../src/frontend/LocationServices.vue';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { afterTableBite, type TableOrder } from '../src/frontend/dining-order';
import { retireFinishedMeal } from '../src/runtime/table-meal';
import type { InteractionOptions } from '../src/frontend/types';
import { servingPortions } from '../src/frontend/dining-art';
import { cookingDishId } from '../src/runtime/cooking-catalog';

let app: VueApp | undefined;
afterEach(() => {
  app?.unmount(); document.body.replaceChildren(); localStorage.clear();
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

it('参观回执显示湾区当地的日期和时间，并只在能打包时显示餐饮提示', async () => {
  const state = createInitialState();
  state.locationId = 'apple-park';
  state.clock = { day: 2, hour: 2, minute: 0 };
  const model = reactive({ state, busy: false, notice: '' } as ShellModel);
  const actions = { dispatch(action: WorldAction) { model.state = reduceState(toRaw(model.state), action); } } as ShellActions;
  const root = document.createElement('div');
  app = createApp(LocationServices, { model, actions });
  app.mount(root);
  expect(root.textContent).not.toContain('打包带走');
  root.querySelector<HTMLButtonElement>('[data-use-location-service="apple-park-ar-model"]')!.click();
  await vi.waitFor(() => expect(root.querySelector('[data-location-service-receipt]')?.textContent).toContain('第 1 天 10:20'));
  expect(model.state.clock).toEqual({ day: 2, hour: 2, minute: 20 });
  actions.dispatch({ type: 'novel_travel', locationId: 'google-canopy' });
  await nextTick();
  // Coffee here is ordered from the counter window, which holds both eating in and packing.
  expect(root.querySelector('[data-location-counter]')).not.toBeNull();
  expect(root.querySelector('[data-package-service="drink-coffee"]')).toBeNull();
});

it('连续吃同一道菜以及街边用餐后，手动和定时收起提示都保留食用结果', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const start = createInitialState();
  start.clock = { day: 4, hour: 12, minute: 0 };
  const dish = cookingDishId('egg-fried-rice', 'normal');
  start.inventory.push({ itemId: dish, quantity: 2 });
  const student = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: 'music' });
  const state = reduceState(student, { type: 'novel_travel', locationId: 'commercial' });
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const actions = {
    dispatch(action:WorldAction) { model.state=reduceState(toRaw(model.state),action); },
    saveTableBite(order:TableOrder) {
      model.state=afterTableBite({...model,state:toRaw(model.state)},order);
      return true;
    },
    async interact(action:WorldAction,options?:InteractionOptions) {
      const original=toRaw(model.state);
      const seated=options?.presentation==='table-settlement' && action.type==='location_service'
        ? retireFinishedMeal(original,action.serviceId,options.tableStarted) : original;
      model.state=reduceState(seated,action);return true;
    },
  } as ShellActions;
  const root = document.createElement('div'); document.body.append(root);
  app = createApp(App, { model, actions }); app.mount(root);
  const button = async (selector: string) => {
    const el = root.querySelector<HTMLButtonElement>(selector);
    expect(el, selector).toBeTruthy(); expect(el!.disabled).toBe(false);
    vi.advanceTimersByTime(1); // Separate Vue capture handlers from the mount timestamp.
    el!.click(); await vi.advanceTimersByTimeAsync(0); await nextTick();
  };
  const meal = `[data-inventory-product="${dish}"] button.inventory-use`;
  await button('.tool-dock button[aria-label="我"]');
  await button('[data-me-tab="carry"]');
  await button(meal);
  expect(root.querySelector('[data-use-receipt]')?.textContent).toContain('蛋炒饭');
  expect(root.querySelectorAll('[data-consumable-effect="meal"]')).toHaveLength(0);
  await button('[data-use-receipt] button[aria-label="关闭提示"]');
  expect(root.querySelector('[data-use-receipt]')).toBeNull();
  expect(model.state.inventory.find(row => row.itemId === dish)?.quantity).toBe(1);
  await button(meal);
  await vi.advanceTimersByTimeAsync(5999);
  expect(root.querySelector('[data-use-receipt]')).not.toBeNull();
  await vi.advanceTimersByTimeAsync(1);
  expect(root.querySelector('[data-use-receipt]')).toBeNull();
  expect(model.state.inventory.some(row => row.itemId === dish)).toBe(false);
  await button('[data-me-panel] .pn-close');
  const chat = '[data-reading-layer] [data-local-activity-receipt]';
  // Food is no longer a chip beside the composer; the strip opens the counter window instead.
  expect(root.querySelector('[data-here-strip] [data-quick-service="eat-meal"]')).toBeNull();
  await button('[data-here-strip] [data-place-counter]');
  expect(root.querySelector('[data-food-counter]')).not.toBeNull();
  await button('[data-counter-open]');
  await vi.advanceTimersByTimeAsync(550);
  const eat = async () => {
    await button('[data-counter-select="eat-meal"]');
    await button('[data-counter-dine="eat-meal"]');
    await button('[data-table-confirm]');
    for(let i=0;i<servingPortions('eat-meal');i++){
      await button('[data-table-eat]');
      await vi.advanceTimersByTimeAsync(300);
    }
  };
  for (const manual of [true, false]) {
    await eat();
    expect(root.querySelector('[data-counter-receipt]')?.textContent).toContain('吃简餐');
    expect(root.querySelector(chat)?.textContent).toContain('吃简餐');
    expect(root.querySelectorAll('[data-consumable-effect="meal"]')).toHaveLength(0);
    const saved = JSON.stringify(model.state);
    if (manual) await button(chat + ' button[aria-label="关闭提示"]');
    else await vi.advanceTimersByTimeAsync(6000);
    expect(root.querySelector(chat)).toBeNull();
    expect(JSON.stringify(model.state)).toEqual(saved);
    expect(root.querySelector<HTMLTextAreaElement>('#uc-action-input')?.disabled).toBe(false);
  }
  await eat();
  await button('[data-window="counter"] button[aria-label^="关闭"][aria-label$="窗口"]');
  expect(root.querySelector(chat)?.textContent).toContain('吃简餐');
  expect(root.querySelector('[data-consumable-effect="meal"]')).toBeNull();
});
