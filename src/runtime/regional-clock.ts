import type { WorldState } from '../frontend/types';
import { gameCalendar } from './game-calendar';

type Clock = WorldState['clock'];

/** The saved day always belongs to Tokyo. Derive a local view, including DST and date rollover. */
export function regionalClock(timeZone: string): (clock: Clock) => Clock {
  const civil = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  return clock => {
    const { year, month, date } = gameCalendar(clock.day);
    const midnight = Date.UTC(year, month - 1, date);
    const instant = midnight + ((clock.hour - 9) * 60 + clock.minute) * 60_000;
    const local = Object.fromEntries(civil.formatToParts(instant).map(part => [part.type, Number(part.value)]));
    const localMidnight = Date.UTC(local.year, local.month - 1, local.day);
    return { day: clock.day + (localMidnight - midnight) / 86_400_000, hour: local.hour, minute: local.minute };
  };
}
