import { createDemoHost } from '../../src/frontend/demo';
import { mountShell } from '../../src/frontend/lifecycle';
import { createInitialState, reduceState } from '../../src/runtime/model';
import { enableProtagonists } from '../../src/runtime/protagonist-world';
import { getAcademicMajor } from '../../src/runtime/academics';
import { shopFronts, INVENTORY_ITEM_LIMIT } from '../../src/runtime/convenience-store';

// Keep each case in its own in-memory save. Use the real travel, quote and interaction paths.
const params = new URLSearchParams(location.search);
const shop = shopFronts.find(entry => entry.locationId === params.get('venue'));
if (!shop) throw new Error('请选择已登记的商店。');
const start = createInitialState();
start.clock = { day: 4, hour: 12, minute: 0 };
if (params.has('rich')) start.player.balance = 4_000_000;
if (params.has('full')) start.inventory.push({ itemId: shop.items[0].id, quantity: INVENTORY_ITEM_LIMIT });
const majorId = getAcademicMajor(params.get('major') ?? '')?.id ?? 'music';
const student = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId });
if (params.get('points') === '120') {
  const academic = student.academics!;
  const subject = academic.subjects.find(row => row.subjectId === 'literature-classical') ?? academic.subjects[0];
  subject.points = 120;
  academic.lastGain = {
    subjectId: subject.subjectId, minutes: 120, points: 120, totalPoints: 120, at: '第 3 天 15:30',
    outcome: null, channel: null, interactionId: null, energyConsumed: null, moraleChange: null, stressChange: null,
  };
}
let atShop = reduceState(student, { type: 'novel_travel', locationId: shop.locationId });
if (params.has('hour')) {
  const target = Number(params.get('hour')) * 60 + Number(params.get('minute') ?? '0');
  const now = atShop.clock.hour * 60 + atShop.clock.minute;
  for (let remaining = (target - now + 1440) % 1440; remaining > 0; remaining -= 120) {
    atShop = reduceState(atShop, { type: 'wait', minutes: Math.min(120, remaining) });
  }
}
const bridge = createDemoHost().createBridge();
bridge.save(atShop);
mountShell(window, window, bridge, () => {});
Object.assign(window, { readStoreState: () => bridge.load() });
