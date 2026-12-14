import type { WorldState } from '../frontend/types';
import { PROTAGONISTS, type ProtagonistId } from './dual-protagonists';
import { AFTER_RAIN_SPIRIT_ID, rainReadingSpirit } from './book-reading';
import { gymTrainingProgress, REGULAR_TRAINING_ID } from './neighborhood-gym';
import { CLEANLINESS_GUARD_ID, hygieneProgress } from './hygiene';
import { FORTUNE_SIGNS } from './fortune-kiosk-data';
import { activeFortuneSign } from './fortune-kiosk';
import { adjustEnergy } from './energy';
import { emptyLivehouseVisit, INSTRUMENT_SKILL_CAP } from './livehouse-visit';
import { advisorDecisionAdjustments, strategyExternalModifiersByOwner } from './npc-traits';
import { enabledProtagonists, personState } from './protagonist-world';
import {
  DECISION_CATALOG, applyStrategyCommand, createGameStrategyState, parseStrategyState,
  settleStrategyState, type StrategyCommand,
} from './strategy';

const gameMinute = (state: WorldState) => (state.clock.day - 1) * 1440 + state.clock.hour * 60 + state.clock.minute;
const clampStat = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

/** UI-originated commands never advance the clock or invoke the narrative model. */
export function commitStrategyCommand(world: WorldState, requestId: string, command: StrategyCommand): WorldState {
  if (!world.protagonists) throw new Error('请先初始化四主角世界');
  const next: WorldState = structuredClone(world), p = next.protagonists!;
  const before = p.strategy ?? createGameStrategyState(gameMinute(world));
  const isReplay = before.receipts.some(row => row.id === requestId);
  const decision = command.type === 'choose_decision'
    ? DECISION_CATALOG.find(row => row.id === command.decisionId && row.owner === command.owner)
    : undefined;
  const isPlayableOwner = (PROTAGONISTS as readonly string[]).includes(command.owner);
  const person = isPlayableOwner ? personState(next, command.owner as ProtagonistId) : null;
  const decisionEffect = decision && isPlayableOwner
    ? advisorDecisionAdjustments(next, command.owner as ProtagonistId, decision)
    : null;
  const effectiveCost = decisionEffect?.energyCost ?? decision?.energyCost ?? 0;

  if (!isReplay && command.type === 'choose_decision' && effectiveCost > 0 && person) {
    if (person.player.energy < effectiveCost) {
      throw new Error(`精力不足，执行「${decision!.title}」需要 ${effectiveCost} 点精力。`);
    }
  }

  const changed = applyStrategyCommand(before, command, requestId);
  if (changed === before) return world; // same request, same payload

  if (command.type === 'choose_decision' && decision && person) {
    const effectiveStress = decisionEffect?.stressDelta ?? decision.stressDelta ?? 0;
    const effectiveInstrument = decisionEffect?.instrumentDelta ?? decision.instrumentDelta ?? 0;
    if (effectiveCost > 0) {
      person.player.energy = adjustEnergy(person.player.energy, -effectiveCost);
    }
    if (decision.moraleDelta) {
      person.player.morale = clampStat(person.player.morale + decision.moraleDelta);
    }
    if (effectiveStress) {
      person.player.stress = clampStat(person.player.stress + effectiveStress);
    }
    if (effectiveInstrument && isPlayableOwner) {
      const ownerId = command.owner as ProtagonistId;
      const visit = next.livehouseVisit ?? emptyLivehouseVisit();
      visit.skill[ownerId] = Math.min(INSTRUMENT_SKILL_CAP, (visit.skill[ownerId] ?? 0) + effectiveInstrument);
      next.livehouseVisit = visit;
    }
    const stamp = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
    const costNote = effectiveCost > 0 ? `消耗精力 ${effectiveCost}` : '';
    const instNote = effectiveInstrument > 0 ? `乐器熟练度 +${effectiveInstrument}` : '';
    const advisorNote = decisionEffect?.appliedAdvisorNames.length
      ? `顾问助益：${decisionEffect.appliedAdvisorNames.join('、')}`
      : '';
    const extra = [costNote, instNote, advisorNote].filter(Boolean).join('，');
    person.journal.push({
      id: `decision:${requestId}`,
      at: stamp,
      text: `执行个人决议「${decision.title}」${extra ? `（${extra}）` : ''}。`,
    });
    if (person.journal.length > 100) person.journal.splice(0, person.journal.length - 100);
  }

  p.strategy = parseStrategyState(changed, gameMinute(world));
  p.revision++;
  return next;
}

/** Called exactly once along with background-life settlement in the authoritative timeline. */
export function settleStrategyWorld(before: WorldState, after: WorldState): void {
  if (!after.protagonists) return;
  const start = gameMinute(before), end = gameMinute(after);
  if (end < start) throw new Error('国策时钟不能倒退');
  const saved = after.protagonists.strategy ?? createGameStrategyState(start);
  if (saved.cursor !== start) throw new Error('国策时钟与权威时间不同步');
  after.protagonists.strategy = settleStrategyState(saved, end, strategyExternalModifiersByOwner(after));
  projectTrainingSpirits(after);
  projectHygieneSpirits(after);
  projectFortuneSpirits(after);
}

/** The diary receipt is authoritative; this projection reuses the normal spirit UI and expiry. */
export function projectHygieneSpirits(state: WorldState): void {
  const strategy = state.protagonists?.strategy;
  if (!strategy) return;
  for (const owner of enabledProtagonists(state)) {
    const profile = strategy.people[owner];
    if (!profile) continue;
    const { grantedAt } = hygieneProgress(state, owner);
    const existing = profile.spirits.find(row => row.id === CLEANLINESS_GUARD_ID);
    if ((!existing && grantedAt === null) || (existing && existing.grantedAt === grantedAt && existing.expiresAt === null)) continue;
    profile.spirits = profile.spirits.filter(row => row.id !== CLEANLINESS_GUARD_ID);
    if (grantedAt !== null) profile.spirits.push({ id: CLEANLINESS_GUARD_ID, grantedAt, expiresAt: null });
  }
}

/** Temporary spirits are derived from the one authoritative daily kiosk receipt. */
export function projectFortuneSpirits(state: WorldState): void {
  const strategy = state.protagonists?.strategy;
  if (!strategy) return;
  for (const owner of enabledProtagonists(state)) {
    const profile = strategy.people[owner];
    if (!profile) continue;
    const sign = activeFortuneSign(state, owner);
    profile.spirits = profile.spirits.filter(spirit => !FORTUNE_SIGNS.some(f => f.id === spirit.id));
    if (sign) profile.spirits.push({ id: sign.definition.id, grantedAt: sign.grantedAt, expiresAt: sign.day * 1440 });
  }
}

export function projectTrainingSpirits(state: WorldState): void {
  const strategy = state.protagonists?.strategy;
  if (!strategy) return;
  for (const owner of enabledProtagonists(state)) {
    const profile = strategy.people[owner];
    if (!profile) continue;
    const progress = gymTrainingProgress(state, owner);
    const existing = profile.spirits.find(row => row.id === REGULAR_TRAINING_ID);
    if (!progress.active && !existing) continue;
    if (progress.active && existing?.grantedAt === progress.grantedAt && existing.expiresAt === progress.expiresAt) continue;
    profile.spirits = profile.spirits.filter(row => row.id !== REGULAR_TRAINING_ID);
    if (progress.active) profile.spirits.push({
      id: REGULAR_TRAINING_ID, grantedAt: progress.grantedAt, expiresAt: progress.expiresAt,
    });
  }
}


/** Reading receipts are the authority; the existing spirit dossier shows the active duration. */
export function projectReadingSpirits(state: WorldState): void {
  const p = state.protagonists, strategy = p?.strategy;
  if (!p || !strategy) return;
  for (const owner of Object.keys(p.devices) as ProtagonistId[]) {
    const profile = strategy.people[owner];
    if (!p.devices[owner] || !profile) continue;
    const active = rainReadingSpirit(personState(state, owner), gameMinute(state));
    const existing = profile.spirits.find(row => row.id === AFTER_RAIN_SPIRIT_ID);
    if ((!existing && !active) || (existing && active && existing.grantedAt === active.grantedAt && existing.expiresAt === active.expiresAt)) continue;
    profile.spirits = profile.spirits.filter(row => row.id !== AFTER_RAIN_SPIRIT_ID);
    if (active) profile.spirits.push(active);
  }
}
