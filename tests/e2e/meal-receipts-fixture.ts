import { createDemoHost } from '../../src/frontend/demo';
import { mountShell } from '../../src/frontend/lifecycle';
import { createInitialState, reduceState } from '../../src/runtime/model';
import { enableProtagonists } from '../../src/runtime/protagonist-world';
import { cookingDishId } from '../../src/runtime/cooking-catalog';

const venue = new URLSearchParams(location.search).get('venue');
const locationId = ['commercial', 'market', 'convenience', 'matcha-shop', 'street-cafe', 'cafe'].find(id => id === venue) ?? 'commercial';
const start = createInitialState();
start.clock = { day: 4, hour: locationId === 'market' ? 17 : 12, minute: 0 };
start.inventory.push({ itemId: cookingDishId('egg-fried-rice', 'normal'), quantity: 2 });
const student = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: 'music' });
const persistent = new URLSearchParams(location.search).has('persist');
const bridge = createDemoHost(persistent?localStorage:undefined).createBridge();
if (!persistent || !localStorage.getItem('unread-city.demo-save.v1:demo-a')) bridge.save(reduceState(student, { type: 'novel_travel', locationId }));
mountShell(window, window, bridge, () => {});
Object.assign(window, { readMealState: () => bridge.load() });
