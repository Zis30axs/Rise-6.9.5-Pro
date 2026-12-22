import band from '../worldbook/bang-dream-canon.json' with { type: 'json' };
import family from '../worldbook/background-characters.json' with { type: 'json' };
import prison from '../worldbook/majo-residents.json' with { type: 'json' };
import school from '../worldbook/watanare-residents.json' with { type: 'json' };
import clinic from '../worldbook/fengjin-clinic.json' with { type: 'json' };
import music from '../worldbook/poppin-party.json' with { type: 'json' };
import { enabledBandEntries } from './band-members';
import edogawa from '../worldbook/edogawa-music.json' with { type: 'json' };
import venues from '../worldbook/circle-livehouse.json' with { type: 'json' };
import traveler from '../worldbook/mystery-visitor.json' with { type: 'json' };
import visitor from '../worldbook/anthropic-visitor.json' with { type: 'json' };
import { locations } from './model';
import { sheets, regions } from '../frontend/flat-map/maps';
import { transitStops } from './transit';
import { tokyoTramStops } from './tokyo-mobility';
import type { WorldState } from '../frontend/types';

interface CastEntry {
  name: string;
  extensions?: { shortVideoBio?: string; shortVideoPeople?: Record<string,string>; personId?: string; publicProfile?: string };
}
const cast = new Map<string,string>();
const entries: CastEntry[] = [band,family,prison,school,clinic,venues,edogawa,music,traveler,visitor].flatMap(book => book.entries as CastEntry[]);
entries.push(...enabledBandEntries);
for (const {name, extensions} of entries) {
  if (!extensions) continue;
  const { shortVideoBio, shortVideoPeople, personId, publicProfile } = extensions;
  if (shortVideoBio) cast.set(name, shortVideoBio);
  else if (personId) cast.set(name, publicProfile ?? '');
  for (const [person, bio] of Object.entries(shortVideoPeople ?? {})) cast.set(person,bio);
}
const people = Array.from(cast, ([name, bio]) => name + '：' + bio).join('\n');
function locationList(): string {
  const seen = new Set<string>();
  const groups: string[] = [];
  for (const region of regions) {
    const sheet = sheets[region];
    const names = new Set([...sheet.pins, ...(sheet.districts ?? []), ...(region === 'world' ? [] : sheet.roads ?? [])].map(row => row.name));
    if (region === 'tokyo') {
      transitStops.forEach(stop => names.add(stop.label));
      tokyoTramStops.forEach(stop => names.add(stop.name));
    }
    for (const name of names) seen.add(name);
    groups.push(sheet.name + '：' + [...names].join('、'));
  }
  const rest = [...new Set(locations.map(location => location.name))].filter(name => !seen.has(name));
  if (rest.length) groups.push('其他场景：' + rest.join('、'));
  return groups.join('\n');
}
export function shortVideoContext(state: WorldState): string {
  const names = locationList();
  const recaps = state.story.filter(row => row.role === 'assistant' && row.summary).slice(-3).map(row=>row.summary);
  return ['地点', names, '故事总结', recaps.join('\n') || '暂无', '世界书人物', people].join('\n');
}
