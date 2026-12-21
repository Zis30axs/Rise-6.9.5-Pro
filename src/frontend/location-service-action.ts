import { getLocationServiceQuote, getTakeawayQuote } from '../runtime/location-services';
import { PRO200_RESELL_SERVICE_ID, travelLocalClock } from '../runtime/california';
import { buildActivityReceipt, moneyChip, playerStatDeltas, RECEIPT_STAT_LABELS, signedReceiptNumber, type ActivityReceipt, type ReceiptChip } from './activity-receipt';
import { runInteraction } from './interaction-action';
import { consumableEffectForService } from './consumable-effect';
import type { ShellActions, ShellModel, WorldState } from './types';

type Quote = ReturnType<typeof getLocationServiceQuote>;
export type ServiceEffectKey = Exclude<keyof Quote['changes'], 'balance'>;
const labels: Record<ServiceEffectKey, string> = RECEIPT_STAT_LABELS;
export const signedServiceEffect = signedReceiptNumber;
export function serviceEffects(quote: Quote) {
  return (Object.keys(labels) as ServiceEffectKey[])
    .filter(key => quote.changes[key] !== 0 || quote.service?.effects[key])
    .map(key => ({ key, label: labels[key], value: quote.changes[key], unit: key === 'foodEnergy' ? ' kcal' : '', harmful: key === 'stress' ? quote.changes[key] > 0 : quote.changes[key] < 0 }));
}
const absoluteMinutes = (clock: WorldState['clock']) => clock.day * 1440 + clock.hour * 60 + clock.minute;

/** Both service surfaces show success only after the same authoritative save has completed. */
export async function completeLocationService(model: ShellModel, actions: ShellActions, serviceId: string, tableStarted?: number): Promise<ActivityReceipt | null> {
  const before = model.state;
  const quote = getLocationServiceQuote(before, serviceId);
  if (model.busy || quote.blockedReason || !quote.service) return null;
  if (!await runInteraction(model, actions, { type: 'location_service', serviceId }, tableStarted!==undefined ? { presentation: 'table-settlement', tableStarted } : undefined)) return null;
  const saved = model.state;
  const localClock = travelLocalClock(before.locationId, saved.clock);
  const time = `${String(localClock.hour).padStart(2, '0')}:${String(localClock.minute).padStart(2, '0')}`;
  const balance = Number((saved.player.balance - before.player.balance).toFixed(2));
  const actor = saved.protagonists?.accounts.active ?? 'soyo';
  const learned = serviceId === 'court-observe'
    ? (saved.courtroom?.observationKnowledge?.[actor] ?? 0) - (before.courtroom?.observationKnowledge?.[actor] ?? 0) : 0;
  const highlights: ReceiptChip[] = [];
  if (balance) highlights.push(moneyChip(serviceId === PRO200_RESELL_SERVICE_ID ? '交易收入' : quote.payout ? '工资' : '余额', balance));
  if (serviceId === 'court-observe') highlights.push({ label: '法庭见闻', text: `+${learned}`, tone: learned > 0 ? 'good' : 'neutral' });
  const receipt = buildActivityReceipt({
    title: `${quote.service.label}完成`,
    minutes: absoluteMinutes(saved.clock) - absoluteMinutes(before.clock),
    highlights,
    stats: playerStatDeltas(before.player, saved.player),
    details: [`结束于第 ${localClock.day} 天 ${time}`],
  });
  if (tableStarted!==undefined) return receipt;
  const consumableEffect = consumableEffectForService(serviceId);
  return consumableEffect && consumableEffect !== 'meal' ? { ...receipt, consumableEffect } : receipt;
}

export async function packageLocationService(model: ShellModel, actions: ShellActions, serviceId: string): Promise<ActivityReceipt | null> {
  const before = model.state;
  const quote = getTakeawayQuote(before, serviceId, 1);
  if (model.busy || quote.blockedReason || !quote.item) return null;
  if (!await runInteraction(model, actions, { type: 'pack_service', serviceId, quantity: 1 })) return null;
  return buildActivityReceipt({
    title: `${quote.item.name.replace(/^打包/, '')}打包完成`,
    highlights: [moneyChip('商品及包装费', -quote.totalPrice)],
    details: ['已放入背包'],
  });
}
