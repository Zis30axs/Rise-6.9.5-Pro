import type { WorldState } from '../frontend/types';
import { isProtagonistId, type ProtagonistId } from './dual-protagonists';
import { GAME_DAY_LIMIT, gameMinute } from './game-calendar';
import { activeHotelStay, hotelActivityBlocked } from './lodging';
import { agendaTargetProtagonist, agendaTargetResident, agreedMinute } from './social-agenda';
import { worldSceneRoster } from './world-presence';
import { filmExercises, films, pastimes, reflections, roomMenu, snacks, stations } from './leisure-data';

export type LeisureAction = { type: 'leisure' } & (
  | { kind: 'watch'; key: string; at: number; seat: number; snack: string; guests: string[] }
  | { kind: 'reflect'; key: string; at: number }
  | { kind: 'start'; key: string; hours: number; guests: string[] }
  | { kind: 'net' | 'room'; key: string }
);
interface Ticket {
  film: string; at: number; seat: number; snack: string; guests: string[]; review: string | null;
}
interface Pass { station: string; start: number; end: number; guests: string[] }
interface Visit { tickets: Ticket[]; pass?: Pass; dimmedAt?: number }
export type LeisureState = Partial<Record<ProtagonistId, Visit>>;
const limit = GAME_DAY_LIMIT * 1440;
const instant = (n: number) => Number.isSafeInteger(n) && n >= 0 && n < limit;
const names = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 4 && v.every(
  s => typeof s === 'string' && s.trim() && s.length <= 128 && !/[\r\n]/.test(s));
const fields = (v: unknown, required: string[], optional: string[] = []) => !!v && typeof v === 'object' &&
  !Array.isArray(v) && required.every(k => Object.hasOwn(v, k)) &&
  Object.keys(v).every(k => required.includes(k) || optional.includes(k));

export function parseLeisureAction(value: unknown): LeisureAction {
  const a = value as LeisureAction;
  const exact = (...keys: string[]) => fields(a, ['type','kind','key', ...keys]);
  if (a?.type === 'leisure' && typeof a.key === 'string') {
    switch (a.kind) {
      case 'watch':
        if (exact('at','seat','snack','guests') && names(a.guests) && instant(a.at) &&
          Number.isInteger(a.seat) && a.seat >= 0 && a.seat < 48 && films.some(f => f.id === a.key) &&
          snacks.some(s => s.id === a.snack)) return a;
        break;
      case 'reflect':
        if (exact('at') && instant(a.at) && reflections.some(r => r.skill === a.key)) return a;
        break;
      case 'start':
        if (exact('hours','guests') && names(a.guests) && [1,3,8].includes(a.hours) && stations.some(s => s.id === a.key)) return a;
        break;
      case 'net':
      case 'room':
        if (exact() && (a.kind === 'net' ? pastimes : roomMenu).some(s => s.id === a.key)) return a;
    }
  }
  throw new Error('请重新核对休闲活动和选项。');
}

export function parseLeisure(value: unknown): LeisureState {
  const fail = (): never => { throw new Error('休闲记录无效。'); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
  const result: LeisureState = {};
  for (const [owner, visit] of Object.entries(value as Record<string,Visit>)) {
    if (!isProtagonistId(owner) || !fields(visit, ['tickets'], ['pass','dimmedAt']) ||
      !Array.isArray(visit.tickets) || visit.tickets.length > 8 ||
      (visit.dimmedAt !== undefined && !instant(visit.dimmedAt))) return fail();
    let previous = limit;
    for (const t of visit.tickets) {
      if (!fields(t, ['film','at','seat','snack','guests','review']) || !instant(t.at) || t.at >= previous ||
        !names(t.guests) || !snacks.some(s => s.id === t.snack) ||
        !films.some(f => f.id === t.film) || !seatBlock(t.at, t.seat, t.guests.length + 1) ||
        (t.review !== null && !reflections.some(r => r.skill === t.review))) return fail();
      previous = t.at;
    }
    const p = visit.pass;
    if (p !== undefined && (!fields(p, ['station','start','end','guests']) || !names(p.guests) ||
        !instant(p.start) || !instant(p.end) || ![60,180,480].includes(p.end - p.start) ||
        !stations.some(s => s.id === p.station && p.guests.length + 1 >= s.min && p.guests.length + 1 <= s.max))) return fail();
    result[owner] = {
      tickets: visit.tickets.map(t => ({ ...t, guests:[...t.guests] })),
      ...(p ? { pass:{ ...p, guests:[...p.guests] } } : {}),
      ...(visit.dimmedAt === undefined ? {} : { dimmedAt:visit.dimmedAt }),
    };
  }
  return result;
}

export function clockLabel(at: number) {
  return String(Math.floor(at / 60) % 24).padStart(2,'0') + ':' + String(at % 60).padStart(2,'0');
}

// Three screens. The music special stays on the bill while the other two titles rotate weekly.
export function screenings(now: number) {
  const day = Math.floor(now / 1440);
  return [day,day+1].filter(d => d < GAME_DAY_LIMIT).flatMap(d => {
    const week = Math.floor(d / 7);
    return [films[0]!, films[1 + week % 3]!, films[1 + (week+1) % 3]!].flatMap((film,i) =>
      [570,750,930,1110,1270].map(start => ({ film, at: d * 1440 + start + i * 12, hall: i + 1 })));
  }).filter(show => show.at >= now && show.at - now <= 1440 && show.at + show.film.duration < limit)
    .sort((a,b) => a.at - b.at);
}
export const seatName = (seat: number) => 'ABCDEF'[Math.floor(seat / 8)] + String(seat % 8 + 1);
export const seatTier = (seat: number) => seat < 32 ? '普通' : seat < 40 ? '双人' : '臻享';
export const sold = (at: number, seat: number) => {
  const n = seatTier(seat) === '双人' ? seat - seat % 2 : seat;
  return (Math.floor(at / 3) + n * 13 + Math.floor(n/8) * 7) % 19 < 3;
};
export function seatBlock(at: number, seat: number, count: number) {
  if (!Number.isInteger(seat) || seat < 0 || seat >= 48 || seat % 8 + count > 8 ||
    (seatTier(seat) === '双人' && (count !== 2 || seat % 2))) return null;
  const seats = Array.from({length:count}, (_,i) => seat + i);
  return seats.some(n => sold(at,n)) ? null : seats;
}

export function leisureGuests(state: WorldState, until = gameMinute(state)) {
  const owner = state.protagonists?.accounts.active;
  const now = gameMinute(state);
  const result: { id: string; name: string; person: string }[] = [];
  const roster = worldSceneRoster(state).filter(row => row.canTalk).map(row => row.person);
  for (const invite of state.protagonists?.socialInvitations ?? []) {
    if (invite.status !== 'accepted' || invite.locationId !== state.locationId) continue;
    const target = agendaTargetProtagonist(state,invite);
    if (invite.owner !== owner && target !== owner) continue;
    const agenda = invite.agenda, due = agreedMinute(invite);
    const leave = agenda?.steps.find(s => s.kind === 'leave');
    if (agenda ? agenda.status !== 'scheduled' || !agenda.steps.some(s => s.kind === 'arrive' && s.done) ||
      leave?.done || until > (leave?.at ?? due + 240) : now < due - 180 || until > due + 240) continue;
    const other = invite.owner === owner ? target : invite.owner;
    const resident = agendaTargetResident(state,invite);
    const guest = roster.find(p => other ? p.protagonistId === other :
      resident ? p.id === resident : p.id === invite.targetId || p.contactId === invite.targetId);
    if (guest && guest.protagonistId !== owner && !result.some(g => g.person === guest.id))
      result.push({ id: invite.id, name: guest.name, person: guest.id });
  }
  return result;
}
export function visitOf(state: WorldState, owner = state.protagonists?.accounts.active ?? 'soyo'): Visit {
  return state.leisure?.[owner] ?? { tickets: [] };
}
export function currentPass(state: WorldState, owner = state.protagonists?.accounts.active ?? 'soyo') {
  const p = visitOf(state,owner).pass;
  return p && p.start <= gameMinute(state) && p.end > gameMinute(state) ? p : null;
}
export function canReview(state: WorldState, ticket = visitOf(state).tickets[0]) {
  if (!ticket || ticket.review !== null) return false;
  const end = ticket.at + films.find(f => f.id === ticket.film)!.duration;
  return gameMinute(state) >= end && gameMinute(state) <= end + 60;
}

export function planLeisure(state: WorldState, action: LeisureAction, owner = state.protagonists?.accounts.active ?? 'soyo') {
  const a = parseLeisureAction(action);
  const now = gameMinute(state), pass = currentPass(state,owner);
  const visit = { ...visitOf(state,owner) };
  let price = 0, minutes = 0, stress = 0, energy = 0, kcal = 0, label = '';
  const place = a.kind === 'room' ? 'hotel-lune-room' : a.kind === 'net' || a.kind === 'start' ? 'star-net' : 'star-cinema';
  if (state.locationId !== place || state.interior?.roomId !== place) throw new Error('请先抵达活动地点。');
  function party(ids: string[], until: number) {
    if (!ids.length) return [];
    if (new Set(ids).size !== ids.length) throw new Error('同行人重复。');
    const candidates = leisureGuests(state,until);
    return ids.map(id => {
      const guest = candidates.find(g => g.id === id);
      if (!guest) throw new Error('同行人尚未到场，或约好的时间不够。');
      return guest.name;
    });
  }
  if (a.kind === 'watch') {
    const show = screenings(now).find(s => s.film.id === a.key && s.at === a.at);
    if (!show) throw new Error('该场次已停止售票，请重新选择。');
    minutes = show.at - now + show.film.duration;
    const block = seatBlock(a.at,a.seat,a.guests.length + 1);
    if (!block) throw new Error('请选择足够的相邻空位，双人座需两人同行。');
    const guests = party(a.guests,now + minutes);
    const snack = snacks.find(s => s.id === a.snack)!;
    price = block.length * (a.seat < 32 ? 1500 : a.seat < 40 ? 1800 : 2300) + snack.price;
    kcal = snack.id === 'pop' ? 360 : 0;
    stress = -6;
    label = (guests.length ? '和' + guests.join('、') + '一起' : '') + '看完《' + show.film.name + '》 · ' +
      show.hall + ' 号厅 ' + block.map(seatName).join('、') + (snack.price ? ' · ' + snack.name : '');
    const ticket = { film:a.key, at:a.at, seat:a.seat, snack:a.snack, guests, review:null };
    visit.tickets = [ticket,...visit.tickets].slice(0,8);
  } else if (a.kind === 'reflect') {
    const ticket = visit.tickets[0];
    if (!ticket || ticket.at !== a.at || !canReview(state,ticket)) throw new Error('映后谈已结束，或这张票已经参加过练习。');
    const practice = filmExercises(ticket.film).find(r => r.skill === a.key)!;
    minutes = 15;
    label = '《' + films.find(f => f.id === ticket.film)!.name + '》映后谈 · ' + practice.label + '。' + practice.text;
    visit.tickets = [{...ticket,review:a.key}, ...visit.tickets.slice(1)];
  } else if (a.kind === 'start') {
    if (pass) throw new Error('席位仍在计时，请使用当前席位。');
    const s = stations.find(item => item.id === a.key)!;
    if (a.guests.length + 1 < s.min || a.guests.length + 1 > s.max) throw new Error('请按席位人数选择已赴约的同伴。');
    if (a.hours === 8 && state.clock.hour >= 6 && state.clock.hour < 22) throw new Error('夜场仅在 22:00 至次日 06:00 前开通。');
    minutes = 2;
    const start = now + minutes, end = start + a.hours * 60;
    const guests = party(a.guests,start);
    price = Math.round(s.price * (a.hours === 1 ? 1 : a.hours === 3 ? 2.4 : 4));
    visit.pass = { station:a.key, start, end, guests };
    label = s.name + (guests.length ? ' · ' + guests.join('、') : '') + ' · ' + a.hours + ' 小时，至 ' + clockLabel(end);
  } else {
    const room = a.kind === 'room';
    const item = (room ? roomMenu : pastimes).find(s => s.id === a.key)!;
    ({price,minutes,stress,energy} = item);
    label = item.name;
    kcal = item.id === 'noodle' ? 520 : item.id === 'cake' ? 280 : 0;
    if (room) {
      const blocked = hotelActivityBlocked(state,minutes,owner);
      if (blocked) throw new Error(blocked);
      if (item.id === 'light') {
        const stay = activeHotelStay(state,'hotel-lune',owner)!;
        if (visit.dimmedAt === stay.checkedInAt) { delete visit.dimmedAt; label = '打开主灯'; }
        else { visit.dimmedAt = stay.checkedInAt; label = '切换到月光灯'; }
      }
    } else if (!pass || pass.end < now + minutes) throw new Error('剩余机时不够，请选择短一些的活动。');
  }
  if (now + minutes >= limit || (visit.pass && visit.pass.end >= limit)) throw new Error('已超出可安排的时间。');
  if (state.player.balance < price) throw new Error('余额不足，需要 ¥' + price + '。');
  if (state.player.energy + energy < 0) throw new Error('精力不足，请先休息。');
  return { visit, label, price, minutes, stress, energy, kcal };
}

/** Compact, location-scoped context for the same actions as the venue panels. */
export function leisureContext(state: WorldState, text: string) {
  const at = state.locationId, now = gameMinute(state);
  const cinema = at === 'star-cinema' || /电影院|星映|看电影|映后谈|香澄前辈|BanG Dream/i.test(text);
  const net = at === 'star-net' || /网吧|漫画吧|上机/.test(text);
  const room = at === 'hotel-lune-room';
  if (!cinema && !net && !room) return {};
  const guestIds = at === 'star-cinema' || at === 'star-net' ? leisureGuests(state).map(({id,name}) => [id,name]) : [];
  const ticket = visitOf(state).tickets[0];
  return { leisure: {
    rule: '明确行动才提交 type=leisure。以下每项列出 kind 和所需字段，先到场。金额、时长、经验由程序结算，勿用 activity、social_skill 重复发放。不得代约、代答、自动加好感。guests 仅填在场赴约的邀请编号，独自参加填空数组。',
    guestIds,
    ...(cinema ? { cinema: {
      place:'star-cinema', watch:'key=片号, at=开场绝对分钟, seat=首座序号, snack=小食编号, guests。购票含等候及整场观影。A1至F8从0逐行编号，E排双人，两人一组从偶数座号开始。需连座。',
      shows:screenings(now).map(s => [s.film.id, s.at, clockLabel(s.at), Array.from({length:48},(_,i)=>i).filter(n=>sold(s.at,n))]),
      columns:'片号、绝对分钟、时间、已售座号', prices:'A–D每人1500，E每人1800，F每人2300',
      films:films.map(f => [f.id,f.name,f.duration,f.hook]), snacks,
      ...(ticket ? { last:ticket, discussion:films.find(f => f.id === ticket.film)?.topic, ending:films.find(f => f.id === ticket.film)?.ending } : {}),
      ...(at === 'star-cinema' && canReview(state) ? {
        reflect:'at=最近票根的开场绝对分钟，key=所选练习编号，限一次。', exercises:filmExercises(ticket!.film).map(r=>[r.skill,r.text]),
      } : {}),
    }} : {}),
    ...(net ? { net: { place:'star-net', start:'key=席位编号, hours=1、3或8, guests。8小时仅限22点至次日6点前。', stations,
      pass:currentPass(state), net:'key=活动编号，需有剩余机时。', pastimes } } : {}),
    ...(room ? { room: { rule:'key=客房服务编号', roomMenu } } : {}),
  } };
}
