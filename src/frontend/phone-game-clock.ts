import type {WorldState} from './types';
import {gameCalendar,GAME_DAY_LIMIT} from '../runtime/game-calendar';
import {resolveWeather,weatherNarrative} from '../runtime/weather';
import {PROTAGONISTS,type ProtagonistId} from '../runtime/dual-protagonists';

export interface GamePhoneClockReading { time:string; label:string; date:Date }
function reading(day:number,hour:number,minute:number,weather?:unknown):GamePhoneClockReading {
  const c=gameCalendar(day), date=new Date(Date.UTC(c.year,c.month-1,c.date,hour,minute));
  const w=weather as {label?:unknown;icon?:unknown}|undefined;
  const suffix=typeof w?.label==='string'&&/^[一-鿿]{1,4}$/.test(w.label)?` ${typeof w.icon==='string'&&w.icon.length<=8?w.icon:''}${w.label}`:'';
  return {time:`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`,label:`${c.month}月${c.date}日星期${c.weekdayLabel.slice(1)}${suffix}`,date};
}
/** Native desktop: no host clock, world clone, account snapshot or wall-clock timer. */
export function handsetClock(s:Pick<WorldState,'clock'|'weather'>){const {day,hour,minute}=s.clock;return reading(day,hour,minute,weatherNarrative(resolveWeather(s)));}
export function gamePhoneClockFromSnapshot(raw:unknown):GamePhoneClockReading|null {
  if(!raw||typeof raw!=='object')return null;
  const {active,deviceId,clock,calendarDate,weather}=raw as Record<string,unknown>;
  if(!PROTAGONISTS.includes(active as ProtagonistId)||deviceId!==`unread-city-phone-${active}`||!clock||typeof clock!=='object')return null;
  const {day,hour,minute}=clock as Record<string,unknown>;
  if(typeof day!=='number'||!Number.isSafeInteger(day)||day<1||day>GAME_DAY_LIMIT||typeof hour!=='number'||!Number.isInteger(hour)||hour<0||hour>23||typeof minute!=='number'||!Number.isInteger(minute)||minute<0||minute>59)return null;
  if((calendarDate as {iso?:unknown}|null)?.iso!==gameCalendar(day).iso)return null;
  return reading(day,hour,minute,weather);
}
export function readGamePhoneClock(read?:()=>unknown):GamePhoneClockReading|null {try{return gamePhoneClockFromSnapshot(read?.());}catch{return null;}}
