import { achievements, choices, discoveries, type Discovery } from './talent-catalog';
import type { WorldState } from '../frontend/types';

export const POINT_CAP = 12;
export interface TalentProfile {
  unlocked: string[];
  milestones: string[];
  found: Discovery[];
  awards: { day: number; turn: string; event: string; reason: string }[];
  used: Record<string, number>;
  places: string[];
  walks: string[];
  notes: { book: string; text: string }[];
  research: number;
  collaborations: number;
  nights: number[];
  skyAt: number | null;
}
export type Holder = Pick<WorldState, 'talents'>;
export type TalentEdit = { operation: 'learn' | 'refund'; key: string } | { operation: 'reset' };
export const freshTalents = (): TalentProfile => ({
  unlocked: [],
  milestones: [],
  found: [],
  awards: [],
  used: {},
  places: [],
  walks: [],
  notes: [],
  research: 0,
  collaborations: 0,
  nights: [],
  skyAt: null,
});
export const profile = (s: Holder) => (s.talents ??= freshTalents());
export const has = (s: Holder, id: string) => !!s.talents?.unlocked.includes(id);
export const discovered = (s: Holder, id: Discovery) => !!s.talents?.found.includes(id);
export const earned = (p: TalentProfile) => Math.min(POINT_CAP, 4 + p.milestones.length + p.awards.length);
export const available = (p: TalentProfile) => earned(p) - p.unlocked.reduce((sum, k) => sum + choices.get(k)!.cost, 0);
export function milestone(p: TalentProfile, id: string) {
  if (Object.hasOwn(achievements, id) && !p.milestones.includes(id)) p.milestones.push(id);
}
export function editTalents(s: WorldState, command: TalentEdit) {
  shape(command, command?.operation === 'reset' ? ['operation'] : ['operation', 'key']);
  const p = profile(s);
  if (command.operation === 'reset') {
    p.unlocked = [];
    return;
  }
  const t = choices.get(command.key);
  if (!t || (t.index < 5 && !t.key.startsWith(s.academics?.majorId + '.'))) throw Error('请先确认对应的大学专业。');
  if (command.operation === 'learn') {
    if (has(s, t.key)) return;
    if (t.requires && !has(s, t.requires)) throw Error('请先点亮前置天赋。');
    if (t.cost > available(p)) throw Error('天赋点不足。');
    p.unlocked.push(t.key);
  } else if (command.operation === 'refund') {
    const lost = new Set([t.key]);
    for (const node of choices.values()) if (node.requires && lost.has(node.requires)) lost.add(node.key);
    p.unlocked = p.unlocked.filter((k) => !lost.has(k));
  } else throw Error('无法更改天赋。');
}
function invalid(): never {
  throw Error('天赋记录不完整或与当前专业不符。');
}
function check(ok: unknown): asserts ok {
  if (!ok) invalid();
}
const scalar = (n: unknown, max = 525600000) => Number.isSafeInteger(n) && Number(n) >= 0 && Number(n) <= max;
const token = (s: unknown) =>
  typeof s === 'string' && /^[a-zA-Z0-9_.:/>-]{1,200}$/.test(s) && !Object.hasOwn(Object.prototype, s);
const unique = (v: unknown[], max: number) => Array.isArray(v) && v.length <= max && new Set(v).size === v.length;
function shape(v: unknown, names: string[]) {
  check(
    v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      Object.keys(v).length === names.length &&
      names.every((k) => Object.hasOwn(v, k)),
  );
}
export function parseTalents(raw: unknown, major?: string): TalentProfile {
  shape(raw, Object.keys(freshTalents()));
  const p = raw as TalentProfile;
  check(
    unique(p.unlocked, POINT_CAP) &&
      p.unlocked.every((k) => {
        const n = choices.get(k);
        return n && (n.index >= 5 || k.startsWith(major + '.')) && (!n.requires || p.unlocked.includes(n.requires));
      }),
  );
  check(unique(p.milestones, 8) && p.milestones.every((k) => typeof k === 'string' && Object.hasOwn(achievements, k)));
  check(unique(p.found, 6) && p.found.every((k) => typeof k === 'string' && Object.hasOwn(discoveries, k)));
  check(unique(p.awards, 8));
  p.awards.forEach((a, i) => {
    shape(a, ['day', 'turn', 'event', 'reason']);
    check(
      scalar(a.day, 365000) &&
        a.day > 0 &&
        (!i || a.day - p.awards[i - 1].day >= 3) &&
        token(a.turn) &&
        token(a.event) && /^event(?::[0-9a-z]{1,7}){1,16}$/.test(a.event) &&
        typeof a.reason === 'string' &&
        a.reason.trim().length >= 4 &&
        a.reason.length <= 120 &&
        !/[<>\u0000-\u001f]/.test(a.reason) &&
        normalizeReason(a.reason) &&
        !p.awards
          .slice(0, i)
          .some(
            (b) => sameEvent(b.event, a.event) || b.turn === a.turn || normalizeReason(a.reason) === normalizeReason(b.reason),
          ),
    );
  });
  check(p.used && typeof p.used === 'object' && !Array.isArray(p.used) && Object.keys(p.used).length <= 128);
  for (const [k, v] of Object.entries(p.used)) check(token(k) && scalar(v));
  check(unique(p.places, 15) && p.places.every(token) && unique(p.walks, 96) && p.walks.every(token));
  check(
    unique(p.nights, 3) &&
      p.nights.every((d) => scalar(d, 365000)) &&
      scalar(p.research, 3) &&
      scalar(p.collaborations, 3),
  );
  check(p.skyAt === null || (scalar(p.skyAt) && p.research === 3));
  check(unique(p.notes, 64));
  for (const note of p.notes) {
    shape(note, ['book', 'text']);
    check(token(note.book) && typeof note.text === 'string' && note.text.trim() && note.text.length <= 200);
  }
  check(
    unique(
      p.notes.map((n) => n.book),
      64,
    ) && available(p) >= 0,
  );
  return JSON.parse(JSON.stringify(p)) as TalentProfile;
}
export const normalizeReason = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{Z}\s]/gu, '');
export function awardWindow(p: TalentProfile, day: number) {
  const last = p.awards.at(-1);
  return earned(p) < POINT_CAP && (!last || day - last.day >= 3);
}
function eventKey(fact: string) {
  let hash = 2166136261;
  for (const c of fact) hash = Math.imul(hash ^ c.codePointAt(0)!, 16777619);
  return (hash >>> 0).toString(36);
}
function sameEvent(a: string, b: string) {
  const keys = a.split(':').slice(1);
  return b.split(':').slice(1).some((key) => keys.includes(key));
}
// Only called for a newly committed narrative turn. Never called by a quote, preview or edit.
export function awardTalent(
  s: WorldState,
  turn: string,
  reason: string,
  actions: readonly import('../frontend/types').StoryAction[],
  before?: WorldState,
) {
  const p = profile(s),
    day = s.clock.day;
  if (!awardWindow(p, day) || !token(turn) || !normalizeReason(reason)) return;
  const facts = actions.flatMap((a) => {
    switch (a.type) {
      case 'complete_schedule':
        return before?.schedule.some((row) => row.id === a.id && !row.done) &&
          s.schedule.some((row) => row.id === a.id && row.done) ? ['schedule:' + a.id] : [];
      case 'court_finish':
        return before?.courtroom?.active?.id && (a.verdict === 'win' || a.verdict === 'settled')
          ? ['court:' + before.courtroom.active.id] : [];
      case 'talent_use':
        return ['project', 'independent', 'special', 'company'].includes(a.use)
          ? ['project:' + s.academics?.majorId + ':' + a.use] : [];
      case 'interact': {
        const task = s.academics?.coursework?.at(-1);
        return task && before && JSON.stringify(task) !== JSON.stringify(before.academics?.coursework?.at(-1))
          ? ['course:' + task.subjectId + ':' + task.kind + ':' + task.day] : [];
      }
      case 'social_skill': {
        const owner = s.protagonists?.accounts.active;
        const latest = owner && s.protagonists?.socialSkills?.people[owner]?.latest;
        return a.npcId && latest?.earned && latest.skillId === a.skillId && latest.day === day
          ? ['skill:' + a.skillId + ':' + a.npcId] : [];
      }
      case 'activity':
        return a.minutes > 0 && a.effects.energy < 0 && normalizeReason(a.label)
          ? ['activity:' + normalizeReason(a.label)] : [];
      case 'promote_relationship':
        return ['friend:' + a.npcId];
      default:
        return [];
    }
  });
  if (!facts.length) return;
  // Compare each piece of evidence, so padding the same event with unrelated actions cannot pay twice.
  const event = 'event:' + [...new Set(facts.map(eventKey))].sort().slice(0, 16).join(':');
  if (
    p.awards.some((a) => a.turn === turn || sameEvent(a.event, event) || normalizeReason(a.reason) === normalizeReason(reason))
  )
    return;
  p.awards.push({ turn, day, event, reason });
}
