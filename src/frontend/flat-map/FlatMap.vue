<script setup lang="ts">
import EstateGuide from '../estate/EstateGuide.vue';
import { estatePin } from '../../runtime/tsurumaki-estate';
import { wakabaEntrance } from '../../runtime/highland';
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import type { MapBrowseMemory } from './browse-memory';
import { clamp, glyph, labels, pinColor, regions, sheets, solveRoutePath, type Pin, type Region } from './maps';
import { positionOfMapAddress as positionOf, positionOfMapPresence } from './presence';
import { mapTransfer, submitMapTransfer } from '../map-transfer';
import { mapDepartures, mapTrip, mapWalk, mapBike, mapTram, submitMapTrip } from '../map-travel';
import type { ShellActions, ShellModel } from '../types';
import MapLayers from './MapLayers.vue';
import RouteOption from './RouteOption.vue';
import { usePlaceSheet } from './place-sheet';
import RegionalAnnotations from './RegionalAnnotations.vue';
import { regionalIcon } from './regional-art';
import type { ControlRect, RegionalView } from './regional-layout';
import TokyoMobilityLayers from './TokyoMobilityLayers.vue';
import { tokyoWalkRestriction } from '../../runtime/tokyo-mobility';
import TokyoStreetLayers from './TokyoStreetLayers.vue';
import TokyoAnnotations from './TokyoAnnotations.vue';
import { tokyoAtlas, tokyoDrawingPath } from './tokyo-atlas';
import { tokyoArt, pinPaths } from './tokyo-art';
import { tokyoPinSymbol } from './tokyo-layout';
import MapPersonSearch from '../MapPersonSearch.vue';
import { campusRoomLabel, householdElsewhere, selectedPublicSchedule } from '../map-person-directory';
import MapCharacterAvatar from '../MapCharacterAvatar.vue';
import { publicResidentSchedule, worldMapRadarPeople } from '../../runtime/world-presence';
import { scenePersonLabel } from '../../runtime/scene-context';
import { formatGameNumber } from '../format-game-number';
import { getNovelBackground } from '../novel-backgrounds';
import { travelLocalClock } from '../../runtime/california';
import { getResidentialDoorBackground } from '../residential-door-art';
import { hereResidentialDoor, residentialDoor, residentialDoorLabel } from '../../runtime/residential-doors';
import { protagonistHomeRooms } from '../../runtime/natural-interactions';
import { activeProtagonist } from '../../runtime/protagonist-world';
import { getLocationStatus, getLocationServices, isTimedTravelDestination } from '../../runtime/location-services';
import { hotelAtLocation, hotelForRoom } from '../../runtime/hotels';
import { activeHotelStay } from '../../runtime/lodging';
import sfoAerial from '../../../assets/california-sandbox/sfo-aerial.webp?inline';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  tokyoOnly?: boolean;
  viewMemory?: MapBrowseMemory;
  closable?: boolean;
}>();
const emit = defineEmits<{ travelled: []; close: []; transit: []; hotel: []; estateActivity: [id: string] }>();

const homeDoor = computed(() => hereResidentialDoor(props.model.state));
const here = computed(() => props.model.state.interior?.roomId || homeDoor.value?.id || props.model.state.locationId);
const actual = computed(() => positionOfMapPresence(props.model.state));
const herePin = computed(() => actual.value?.pin.id ?? here.value);
const homeAddress = computed(() => protagonistHomeRooms[activeProtagonist(props.model.state)]);
const choices = computed(() => props.tokyoOnly ? (['tokyo'] as Region[]) : regions);
const scope = computed(() => props.model.memoryScope ?? '');
const context = computed(() => JSON.stringify([scope.value, activeProtagonist(props.model.state), here.value, herePin.value]));
const saved = props.viewMemory?.current?.scope === scope.value ? props.viewMemory.current : undefined;
const restored = saved?.context === context.value && choices.value.includes(saved.region) ? saved : undefined;
let viewContext = context.value;
let viewScope = scope.value;
const region = ref<Region>(restored?.region ?? (props.tokyoOnly ? 'tokyo' : actual.value?.region || 'tokyo'));
const island = computed(() => region.value === 'shikine');
const tokyo = computed(() => region.value === 'tokyo');
const sheet = computed(() => tokyo.value ? tokyoAtlas() : sheets[region.value]);
const regional = computed(() => !!sheet.value.atlasLayers);
const atlas = computed(() => tokyo.value || regional.value);
const routeFrom = ref(restored?.routeFrom ?? '');
// A separately chosen origin is a drawing aid, never the player's position or a trip quote.
const previewOnly = computed(() => atlas.value && !!routeFrom.value);
const atlasRail = ref(saved?.atlasRail ?? true), atlasLabels = ref(saved?.atlasLabels ?? true), atlasPins = ref(saved?.atlasPins ?? true);
const hasAtlasRail = computed(() => sheet.value.atlasLayers?.some(layer => layer.type === 'rail'));
const controlRects = ref<ControlRect[]>([]);
const selected = ref(restored?.selected ?? ''), query = ref(''), group = ref(restored?.group ?? ''), cat = ref(restored?.cat ?? ''), sending = ref(false);
const directory = ref<'places' | 'people' | null>(null);
const personSearchButton = ref<HTMLButtonElement>();
const sidePanel = ref<HTMLElement>();
const { sheetExpanded, sheetHeight, resetSheetSize, toggleSheet, sheetDrag } = usePlaceSheet(sidePanel);
const theme = ref<'dark' | 'day'>(saved?.themeChosen ? saved.theme : tokyo.value || island.value ? 'day' : 'dark');
const tokyoRail = ref(saved?.tokyoRail ?? false), tokyoNames = ref(saved?.tokyoNames ?? true);
let themeChosen = saved?.themeChosen ?? false;
function changeTheme() {
  themeChosen = true;
  theme.value = theme.value === 'dark' ? 'day' : 'dark';
}
const regionOpen = ref(false), catOpen = ref(false);
const openMacro = ref<Record<string, boolean>>({ asia: true, europe: true, america: false, global: false });
const openGroupFold = ref<Record<string, boolean>>({});
const macroGroups = [
  { id: 'asia', label: '东亚', items: ['tokyo','shikine','beijing'] as Region[] },
  { id: 'europe', label: '欧洲', items: ['london', 'moscow', 'paris'] as Region[] },
  { id: 'america', label: '北美', items: ['california'] as Region[] },
  { id: 'global', label: '全球总览', items: ['world'] as Region[] },
];
const showBuildings = ref(saved?.showBuildings ?? true), showRoads = ref(saved?.showRoads ?? true);
const mobilityPanel = ref(false), showRail = ref(saved?.showRail ?? false), showFoot = ref(saved?.showFoot ?? false), previewTram = ref(false);

const stage = ref<HTMLElement>(), svg = ref<SVGSVGElement>(), size = ref({ w: 680, h: 440 });
const center = ref({ x: 0, y: 0 }), zoom = ref(1);
const fit = (box: number[]) => Math.min((size.value.w - 38) / (box[2] - box[0]), (size.value.h - 44) / (box[3] - box[1]));
const home = computed(() => sheet.value.view || sheet.value.bounds);
const openingScale = computed(() => {
  if (tokyo.value) {
    const { w, h } = size.value;
    return w <= 700 ? clamp(Math.min(w / 1700, h / 2250), .18, .62) : clamp(Math.min(w / 1955, h / 1840), .3, 1.13);
  }
  if (island.value) {
    const {w,h}=size.value;
    return Math.min(Math.max(120,w-64)/1750, Math.max(110,h-103)/1410);
  }
  if (!regional.value) return fit(home.value);
  const [x, y, right, bottom] = home.value, { w, h } = size.value;
  return Math.max(w / (right - x) * (w <= 560 ? .94 : .82), h / (bottom - y) * (w <= 560 ? .77 : .9));
});
const scale = computed(() => openingScale.value * zoom.value);
/** A regional sheet can fit its full extent, including distant airports and schools. */
const fullZoom = computed(() => {
  const [x, y, right, bottom] = sheet.value.bounds, { w, h } = size.value;
  return Math.min(Math.max(80, w - 112) / (right - x), Math.max(55, h - 154) / (bottom - y)) / openingScale.value;
});
const maxZoom = computed(() => tokyo.value ? 3.2 / openingScale.value : 36);
const minZoom = computed(() => atlas.value ? Math.min(.8, fullZoom.value) : Math.min(.8, fit(sheet.value.bounds) / openingScale.value));
const matrix = computed(() => `translate(${size.value.w / 2} ${size.value.h / 2}) scale(${scale.value}) translate(${-center.value.x} ${-center.value.y})`);

const searchedPerson = ref('');
const searchTarget = computed(() => {
  const id=searchedPerson.value;
  if(!id)return;
  const row=radar.value.find(entry=>entry.person.id===id);
  const lead=selectedPublicSchedule(props.model.state,id,radar.value,personLocationLabel);
  const roomId=row?.locationId ?? lead?.locationId;
  if (!roomId || positionOf(roomId)?.pin.id!==selected.value) return;
  return {id:roomId,name:row ? scenePersonLabel(row.person) : lead?.name,until:lead?.until ?? publicResidentSchedule(props.model.state,id)?.until};
});
const chosen = computed(() => {
  const pin=sheet.value.pins.find(p => p.id === selected.value);
  const room=searchTarget.value?.id;
  return pin && room && campusRoomLabel(room) ? {...pin,id:room,name:campusRoomLabel(room)!} : pin;
});
const chosenHome = computed(() => residentialDoor(chosen.value?.id));
const atChosenHome = computed(() => !!chosenHome.value && chosenHome.value.id === herePin.value);
const chosenHotel = computed(() => chosen.value?.kind === 'place' ? hotelAtLocation(chosen.value.id) ?? hotelForRoom(chosen.value.id) : undefined);
const roomKey = computed(() => chosenHotel.value && activeHotelStay(props.model.state, chosenHotel.value.id));
/** Views that exist only for the map card; story scenes keep their own art. */
const cardViews: Readonly<Record<string, string>> = { 'sfo-airport': sfoAerial };
const chosenBg = computed(() => {
  if (!chosen.value || region.value === 'world') return undefined;
  const placeId = chosen.value.visitPlaceId ?? chosen.value.id;
  const hour = travelLocalClock(placeId, props.model.state.clock).hour;
  const scene = placeId === 'residential-mutsumi'
    ? getNovelBackground('highland', hour, wakabaEntrance)
    : getNovelBackground(placeId, hour);
  const door = homeDoor.value?.id === placeId ? getResidentialDoorBackground(placeId, hour) : undefined;
  if (door) return { ...scene, ...door, caption: '门口' };
  if ((island.value && !estatePin.has(placeId)) || placeId === 'takeshiba-pier') return undefined;
  const view = cardViews[chosen.value.id];
  return view ? { ...scene, src: view, caption: '俯瞰图' } : { ...scene, caption: chosen.value.visitPlaceId ? '访客入口' : '场景背景' };
});
const quote = computed(() => !previewOnly.value && chosen.value?.kind === 'place' ? mapTrip(props.model, chosen.value.id) : undefined);
const transfer = computed(() => !atChosenHome.value && quote.value?.blocked && chosen.value && !sending.value
  ? mapTransfer(props.model, chosen.value.id) : undefined);
const guideOpen = ref(false);
const estateSelected = computed(() => island.value && !previewOnly.value && estatePin.has(selected.value));
const showEstate = computed(() => guideOpen.value && estateSelected.value);
function pickEstateStop(id: string) {
  const target = sheet.value.pins.find(p => p.id === id);
  if (target && estatePin.has(id)) focus(target);
}
const walk = computed(() => !atChosenHome.value && !previewOnly.value && chosen.value?.kind === 'place' ? mapWalk(props.model, chosen.value.id) : undefined);
const tram = computed(() => !atChosenHome.value && !previewOnly.value && chosen.value?.kind === 'place' ? mapTram(props.model, chosen.value.id) : undefined);
const footOnly = computed(() => !previewOnly.value && chosen.value?.kind === 'place' ? tokyoWalkRestriction(here.value, chosen.value.id) : null);
const bike = computed(() => !atChosenHome.value && !previewOnly.value && chosen.value?.kind === 'place' ? mapBike(props.model, chosen.value.id) : undefined);
const timedHighlights = computed(() => new Set(sheet.value.pins
  .filter(pin => isTimedTravelDestination(pin.id) && getLocationStatus(pin.id, props.model.state.clock)?.isOpen)
  .map(pin => pin.id)));
const openingStatus = computed(() => chosen.value?.kind === 'place' && !isTimedTravelDestination(chosen.value.id)
  ? getLocationStatus(chosen.value.id, props.model.state.clock) : null);
const regionalActivities = computed(() => {
  const pin = chosen.value;
  if (!regional.value || pin?.kind !== 'place') return [];
  return getLocationServices({ locationId: pin.id, interior: null }).map(service => service.label);
});
const opening = computed(() => {
  const status = openingStatus.value;
  const trialBusy = (chosen.value?.id === 'courthouse' || chosen.value?.id === 'court-hearing') &&
    !!props.model.state.courtroom?.active;
  return status ? `${trialBusy ? '庭审进行中，暂不开放旁听' : '此刻' + status.statusLabel} · ${status.hoursLabel}` : '';
});
const localTime = computed(() => {
  if (chosen.value?.kind !== 'place') return '';
  const clock = props.model.state.clock, id = chosen.value.id;
  const local = travelLocalClock(id, clock);
  return local.hour === clock.hour && local.minute === clock.minute ? ''
    : `当地 ${String(local.hour).padStart(2, '0')}:${String(local.minute).padStart(2, '0')}`;
});
/** Airports, stations and other long-distance stops list what leaves from here. */
const departures = computed(() => !previewOnly.value && chosen.value?.kind === 'place' && chosen.value.id === here.value
  ? mapDepartures(props.model.state.locationId).map(leg => ({ ...leg, name: positionOf(leg.to)?.pin.name ?? leg.to })) : []);
const legToChosen = computed(() => !previewOnly.value && chosen.value?.kind === 'place'
  ? mapDepartures(props.model.state.locationId).find(leg => leg.to === chosen.value!.id) : undefined);
const atDestination = computed(() => !previewOnly.value && (atChosenHome.value || quote.value?.alreadyThere));
const directWay = computed(() => {
  const q = quote.value;
  if (legToChosen.value && !q?.airportWalk) return { icon: 'route', name: legToChosen.value.method } as const;
  if (q?.blocked) return { icon: 'route', name: '暂时无法前往' } as const;
  if (q?.ride === 'metro') return { icon: 'rail', name: '地铁' } as const;
  if (q?.ride === 'bus') return { icon: 'bus', name: '公交' } as const;
  return { icon: 'walk', name: '步行' } as const;
});
// The first enabled row is highlighted. Keep DOM, keyboard and visual order in sync.
const routeOrder = computed(() => {
  const options = [
    { mode: 'direct', trip: transfer.value ?? quote.value },
    { mode: 'walk', trip: walk.value },
    { mode: 'bike', trip: bike.value },
    { mode: 'tram', trip: tram.value },
  ] as const;
  return options.flatMap(({mode, trip}) => trip ? [{mode, trip}] : [])
    .sort((a,b) => Number(!!a.trip.blocked) - Number(!!b.trip.blocked) ||
      a.trip.minutes - b.trip.minutes || a.trip.fare - b.trip.fare || a.trip.energy - b.trip.energy);
});
watch([() => chosen.value?.id, directory], () => {
  resetSheetSize();
  if (sidePanel.value) sidePanel.value.scrollTop = 0;
}, { flush: 'post' });
const groups = computed(() => [...new Set(sheet.value.pins.map(p => p.group).filter(Boolean))]);
const normalize = (s: string) => s.toLowerCase().replace(/[\s·／\u30fb-]/g, '');
function hotelKeywords(id: string) {
  const hotel = hotelAtLocation(id) ?? hotelForRoom(id);
  return hotel ? hotel.name + '酒店住宿宾馆客房前台hotel' : '';
}

const islandMatch = computed(() => {
  if (props.tokyoOnly || island.value || !query.value.trim()) return;
  const term=normalize(query.value.replaceAll('巻','卷'));
  if (!term) return;
  if (term==='式根岛' || term==='式根' || term==='弦卷家' || term==='弦卷') return sheets.shikine.pins.find(p=>p.id==='tsurumaki-estate');
  return sheets.shikine.pins.find(p=>normalize(p.name).includes(term) && term.length>=2);
});
const available = computed(() => sheet.value.pins.filter(p =>
  (!group.value || p.group === group.value) &&
  (!cat.value || p.cat === cat.value || (cat.value === 'home' && residentialDoor(p.id))) &&
  (!query.value || normalize(p.name + p.id + p.group + (p.sub || '') + (p.short || '') + hotelKeywords(p.id)).includes(normalize(query.value)))
));

const atlasView = computed<RegionalView>(() => ({
  sheet: sheet.value, pins: available.value, center: center.value, size: size.value, scale: scale.value,
  zoom: zoom.value, chosen: selected.value, here: herePin.value, origin: routeFrom.value, controls: controlRects.value,
  showLabels: tokyo.value ? tokyoNames.value : atlasLabels.value, showRail: tokyo.value ? tokyoRail.value : atlasRail.value, showPins: atlasPins.value || !!(query.value || cat.value),
}));

const dots = computed(() => {
  const { w, h } = size.value, c = center.value, s = scale.value, seen = new Set<string>(), out = [];
  const pins = [...available.value].sort((a, b) =>
    Number(b.id === selected.value) * 4 + Number(b.id === herePin.value) * 2 -
    (Number(a.id === selected.value) * 4 + Number(a.id === herePin.value) * 2)
  );
  for (const pin of pins) {
    const x = (pin.x - c.x) * s + w / 2;
    // Keep both regional buttons tappable while the two ports are only a few pixels apart.
    const y = (pin.y - c.y) * s + h / 2 + (pin.kind==='region' && pin.id==='shikine' ? Math.max(0,33-1.37*s) : 0);
    const key = pin.x + ',' + pin.y;
    if (x < 4 || y < 4 || x > w - 4 || y > h - 4 || seen.has(key)) continue;
    seen.add(key);
    out.push({ pin, x, y, color: pinColor(pin) });
  }
  return out;
});

const captions = computed(() => labels(dots.value, size.value.w, size.value.h, selected.value, herePin.value, zoom.value));
const captionedIds = computed(() => new Set(captions.value.map(c => c.pin.id)));

type Rect = [left: number, top: number, right: number, bottom: number];
const overlaps = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** Screen space taken by markers and their names; a decluttered sheet keeps road text off it. */
const markerRects = computed<Rect[]>(() => [
  ...dots.value.map(p => [p.x - 10, p.y - 10, p.x + 10, p.y + 10] as Rect),
  ...captions.value.map(c => {
    const width = Array.from(c.pin.name).reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 12.5 : 7), 0) + 6;
    const left = c.anchor === 'start' ? c.tx : c.tx - width;
    return [left, c.y - 10, left + width, c.y + 10] as Rect;
  }),
]);
const shieldRect = (sh: { sx: number; sy: number; bw: number }): Rect => [sh.sx - sh.bw / 2, sh.sy - 8, sh.sx + sh.bw / 2, sh.sy + 8];

const screenShields = computed(() => {
  if (!showRoads.value || !sheet.value.shields) return [];
  const { w, h } = size.value, c = center.value, s = scale.value;
  const visible = sheet.value.shields.map(sh => ({
    ...sh,
    sx: (sh.x - c.x) * s + w / 2,
    sy: (sh.y - c.y) * s + h / 2,
    bw: sh.code.length * 8 + 12,
  })).filter(sh => sh.sx > 24 && sh.sy > 20 && sh.sx < w - 24 && sh.sy < h - 24);
  if (!sheet.value.declutter) return visible;
  const taken = [...markerRects.value];
  return visible.filter(sh => {
    const rect = shieldRect(sh);
    if (taken.some(other => overlaps(other, rect))) return false;
    taken.push(rect);
    return true;
  });
});

/** Merge points within a few pixels of a straight run, so a winding road offers stretches long enough to name. */
function straighten(line: number[][], tolerance: number): number[][] {
  const [ax, ay] = line[0], [bx, by] = line[line.length - 1], dx = bx - ax, dy = by - ay;
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const t = Math.max(0, Math.min(1, ((line[i][0] - ax) * dx + (line[i][1] - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(line[i][0] - ax - t * dx, line[i][1] - ay - t * dy);
    if (d > far) { far = d; at = i; }
  }
  return far > tolerance ? [...straighten(line.slice(0, at + 1), tolerance).slice(0, -1), ...straighten(line.slice(at), tolerance)] : [line[0], line[line.length - 1]];
}

const screenRoads = computed(() => {
  if (!showRoads.value || !sheet.value.roads) return [];
  const { w, h } = size.value, c = center.value, s = scale.value, out = [];
  const tidy = !!sheet.value.declutter;
  const taken: Rect[] = tidy ? [...markerRects.value, ...screenShields.value.map(shieldRect)] : [];
  for (const r of sheet.value.roads) {
    if (zoom.value < (r.minZoom || 1)) continue;
    let pts = r.pts.map(([px, py]) => [(px - c.x) * s + w / 2, (py - c.y) * s + h / 2]);
    if (tidy) pts = straighten(pts, 4);
    const runs: { length: number; x: number; y: number; ang: number; box: Rect }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      if (mx < 28 || my < 24 || mx > w - 28 || my > h - 28) continue;
      const length = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      if (length < r.name.length * (tidy ? 8 : 10)) continue;
      let ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) * 180 / Math.PI;
      if (ang > 90 || ang < -90) ang += 180;
      const cos = Math.abs(Math.cos(ang * Math.PI / 180)), sin = Math.abs(Math.sin(ang * Math.PI / 180)), text = r.name.length * 9;
      const dx = (cos * text + sin * 12) / 2, dy = (sin * text + cos * 12) / 2;
      runs.push({ length, x: mx, y: my, ang, box: [mx - dx, my - dy, mx + dx, my + dy] });
    }
    // The longest stretch wins; a decluttered sheet takes the longest one whose text covers nothing.
    const run = runs.sort((a, b) => b.length - a.length).find(next => !tidy || !taken.some(other => overlaps(other, next.box)));
    if (!run) continue;
    if (tidy) taken.push(run.box);
    out.push({ name: r.name, x: run.x, y: run.y, ang: run.ang, tier: r.tier });
  }
  return out.slice(0, 18);
});

const routeOrigin = computed(() => {
  // Sights deliberately have no global travel position. Resolve them on this sheet only.
  if (previewOnly.value) {
    const pin = sheet.value.pins.find(p => p.id === routeFrom.value);
    return pin ? { region: region.value, pin } : undefined;
  }
  return routeFrom.value && positionOf(routeFrom.value)?.region === region.value ? positionOf(routeFrom.value) : actual.value;
});
const canSetOrigin = computed(() => regional.value
  ? sheet.value.routeGraph?.some(edge => edge.from === selected.value || edge.to === selected.value)
  : chosen.value?.kind === 'place');
const routePoints = computed(() => {
  const origin = routeOrigin.value;
  if (island.value && origin && origin.region!=='shikine' && chosen.value && transfer.value && !transfer.value.blocked) {
    const route=transfer.value.ids.filter(id=>positionOf(id)?.region==='shikine');
    if (route.length>1) return solveRoutePath('shikine',route[0],chosen.value.id);
  }
  if (!chosen.value || !origin || origin.region !== region.value || chosen.value.id === origin.pin.id || (!routeFrom.value && chosen.value.id === here.value)) return [];
  const plan = transfer.value;
  if (plan && !plan.blocked) {
    const ids = [origin.pin.id, ...plan.ids];
    if (ids.every(id => positionOf(id)?.region === region.value)) {
      const parts = plan.ids.map((id, i) => tokyo.value ? tokyoDrawingPath(ids[i], id) : solveRoutePath(region.value, ids[i], id));
      return parts.every(part => part.length > 1) ? parts.flatMap((points, index) => index ? points.slice(1) : points) : [];
    }
  }
  if (regional.value && !island.value && !previewOnly.value && (!legToChosen.value || !quote.value || quote.value.blocked)) return [];
  if (island.value && !previewOnly.value && quote.value?.blocked) return [];
  const restriction = region.value === 'tokyo' ? tokyoWalkRestriction(origin.pin.id, chosen.value.id) : null;
  if (restriction && !restriction.canWalk) return [];
  if (tokyo.value) {
    if (chosen.value.kind !== 'place' || (!previewOnly.value && ![quote.value,walk.value,tram.value,bike.value].some(o=>o && !o.blocked))) return [];
    return tokyoDrawingPath(origin.pin.id, chosen.value.id, previewTram.value && !previewOnly.value && !!tram.value && !tram.value.blocked);
  }
  return solveRoutePath(region.value, origin.pin.id, chosen.value.id);
});
const routeSvgPath = computed(() => {
  const pts = routePoints.value;
  if (pts.length < 2) return '';
  return 'M' + pts.map(([x, y]) => `${(x - center.value.x) * scale.value + size.value.w / 2},${(y - center.value.y) * scale.value + size.value.h / 2}`).join(' L');
});
function fitRoute() {
  if (!atlas.value || routePoints.value.length < 2) return;
  const xs = routePoints.value.map(p => p[0]), ys = routePoints.value.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys), right = Math.max(...xs), bottom = Math.max(...ys);
  const { w, h } = size.value;
  const scaleToFit = Math.min(Math.max(80, w - 142) / Math.max(1, right - left),
    Math.max(55, h - 174) / Math.max(1, bottom - top));
  zoom.value = clamp(scaleToFit / openingScale.value, minZoom.value, maxZoom.value);
  bounded((left + right) / 2, (top + bottom) / 2);
}

const radar = computed(() => worldMapRadarPeople(props.model.state));
const scheduleLead = computed(() => {
  if (!searchedPerson.value) return;
  const lead = selectedPublicSchedule(props.model.state, searchedPerson.value, radar.value, personLocationLabel);
  if (lead?.locationId && positionOf(lead.locationId)?.pin.id === selected.value) return lead;
});
const household = computed(() => chosen.value && residentialDoor(chosen.value.id)
  ? householdElsewhere(props.model.state, chosen.value.id, radar.value, personLocationLabel) : []);

/** Group classrooms at the same pin without claiming they are in the same room. */
const nearby = computed(() => {
  const place = chosen.value;
  if (!place) return [];
  return radar.value
    .filter(row => row.locationId === place.id ||
      (campusRoomLabel(row.locationId) && positionOf(row.locationId)?.pin.id === place.id) ||
      (row.atCurrentPlace && place.id === here.value && !residentialDoor(place.id)))
    .map(row => ({ id: row.person.id, name: scenePersonLabel(row.person), personId: row.person.id,
      portraitId: row.person.portraitId, protagonistId: row.person.protagonistId,
      kind: row.kind, far: row.atCurrentPlace && !row.canTalk,
      room: campusRoomLabel(row.locationId)?.split(' · ').at(-1),
      where: row.atDoor ? '门口' : chosenHome.value ? '屋内' : !row.atCurrentPlace ? '在这里' : row.canTalk ? '近处' : '远处' }))
    .sort((a, b) => Number(a.kind === 'passerby') - Number(b.kind === 'passerby') || Number(a.far) - Number(b.far));
});

const siblings = computed(() => {
  const native = sheet.value.pins;
  const address = native.find(p => p.id === chosen.value?.id);
  if (!address) return [];
  return native.filter(p => p.id!==address.id && p.x===address.x && p.y===address.y);
});

function bounded(x: number, y: number) {
  const [a, b, c, d] = sheet.value.bounds;
  center.value = { x: clamp(x, a, c), y: clamp(y, b, d) };
}
function reset(all = false) {
  const full = all && atlas.value;
  const [a, b, c, d] = full ? sheet.value.bounds : home.value;
  zoom.value = full ? fullZoom.value : 1;
  bounded((a + c) / 2, (b + d) / 2);
}
function setRegion(r: Region) {
  if (!choices.value.includes(r)) return;
  if (!themeChosen) theme.value = r==='tokyo' || r==='shikine' ? 'day' : 'dark';
  guideOpen.value = false; resetSheetSize(); sheetExpanded.value = false;
  region.value = r; regionOpen.value = false; catOpen.value = false; mobilityPanel.value = false; previewTram.value = false; group.value = ''; cat.value = ''; query.value = ''; selected.value = ''; directory.value = null; routeFrom.value = ''; reset();
}
function focus(pin: Pin) {
  searchedPerson.value = '';
  // Locate/home/person results always arrive in game coordinates; resolve the drawing by ID.
  const target = sheet.value.pins.find(p=>p.id===pin.id) ?? pin;
  selected.value = target.id; previewTram.value = false;
  if (target.priority !== -1) bounded(target.x, target.y);
  const detail = tokyo.value ? (target.cat==='school' && !target.icon ? 1.65 : residentialDoor(target.id) ? 1.2 : .79)/openingScale.value : region.value==='world' ? 1.1 : island.value ? Math.max(1.85,.53/openingScale.value) : regional.value ? 1.55 : 2.1;
  zoom.value = clamp(Math.max(zoom.value,detail),minZoom.value,maxZoom.value);
  directory.value = null; query.value = '';
  if (atlas.value) { catOpen.value = false; mobilityPanel.value = false; }
}
function personLocationLabel(id: string) {
  const position = positionOf(id);
  if (position && choices.value.includes(position.region)) {
    return `${sheets[position.region].name} · ${position.pin.name}`;
  }
}
function closePersonSearch() {
  directory.value = null;
  personSearchButton.value?.focus({ preventScroll: true });
}
function locatePlace(locationId: string, personId = '') {
  const position = positionOf(locationId);
  if (!position || !choices.value.includes(position.region)) return;
  if (directory.value === 'people') closePersonSearch();
  setRegion(position.region);
  focus(position.pin);
  searchedPerson.value = personId;
}
function locateHome() {
  catOpen.value = false;
  resetSheetSize();
  sheetExpanded.value = false;
  locatePlace(homeAddress.value);
}
function togglePersonSearch() {
  if (directory.value === 'people') return closePersonSearch();
  query.value = '';
  regionOpen.value = false;
  catOpen.value = false;
  directory.value = 'people';
}
function locate() {
  const p = actual.value;
  if (!p || !choices.value.includes(p.region)) return;
  setRegion(p.region); focus(p.pin);
}
function filterGroup(name: string) {
  group.value = name; selected.value = ''; query.value = ''; reset();
  const ps = available.value;
  if (!name || !ps.length) return;
  const x = ps.map(p => p.x), y = ps.map(p => p.y), a = Math.min(...x), b = Math.min(...y), c = Math.max(...x), d = Math.max(...y);
  bounded((a + c) / 2, (b + d) / 2);
  zoom.value = clamp(Math.min((size.value.w - 60) / (c - a || 1), (size.value.h - 60) / (d - b || 1)) / scale.value, 1, 15);
}
function changeZoom(f: number, px = size.value.w / 2, py = size.value.h / 2) {
  const s = scale.value, old = center.value;
  zoom.value = clamp(zoom.value * f, minZoom.value, maxZoom.value);
  bounded(old.x + (px - size.value.w / 2) * (1 / s - 1 / scale.value), old.y + (py - size.value.h / 2) * (1 / s - 1 / scale.value));
}
function choose(p: Pin) {
  if (p.kind === 'region') { setRegion(p.id as Region); return; }
  focus(p);
}
async function depart(mode?: 'walk' | 'bike' | 'tram' | 'transfer') {
  const p = chosen.value;
  if (!p || p.kind !== 'place' || previewOnly.value || sending.value || props.model.busy) return;
  if (searchedPerson.value && !searchTarget.value) {
    togglePersonSearch();
    return;
  }
  const option = mode === 'transfer' ? transfer.value : mode === 'tram' ? tram.value : mode === 'bike' ? bike.value : mode === 'walk' ? walk.value : quote.value;
  if (!option || option.blocked) return;
  sending.value = true;
  try {
    const arrived = mode === 'transfer' ? await submitMapTransfer(props.model, props.actions, p.id)
      : await submitMapTrip(props.model, props.actions, p.id, mode);
    if (arrived) emit('travelled');
  }
  finally { sending.value = false; }
}

const fingers = new Map<number, { x: number; y: number }>();
let moved = false, from = { x: 0, y: 0 }, pressed = '';
function coords(e: MouseEvent) {
  const r = svg.value!.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function down(e: PointerEvent) {
  if (e.button !== 0) return;
  const p = coords(e);
  if (!fingers.size) { from = p; moved = false; pressed = (e.target as Element).closest('[data-pin]')?.getAttribute('data-pin') || ''; }
  else moved = true;
  fingers.set(e.pointerId, p); svg.value?.setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  const prev = fingers.get(e.pointerId);
  if (!prev) return;
  const p = coords(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, p);
  if (Math.hypot(p.x - from.x, p.y - from.y) > 4) moved = true;
  if (!moved) return;
  if (other) {
    const a = Math.hypot(prev.x - other.x, prev.y - other.y), b = Math.hypot(p.x - other.x, p.y - other.y);
    if (a > 4 && b > 4) changeZoom(b / a, (prev.x + other.x) / 2, (prev.y + other.y) / 2);
  }
  const factor = other ? 2 : 1;
  bounded(center.value.x - (p.x - prev.x) / scale.value / factor, center.value.y - (p.y - prev.y) / scale.value / factor);
}
function up(e: PointerEvent) {
  if (!fingers.delete(e.pointerId)) return;
  if (e.type === 'pointerup' && !moved && !fingers.size && pressed) {
    const p = sheet.value.pins.find(x => x.id === pressed);
    if (p) choose(p);
  }
}
function wheel(e: WheelEvent) {
  const p = coords(e);
  changeZoom(Math.exp(-clamp(e.deltaY, -180, 180) * 0.003), p.x, p.y);
}

// Keep text and route signs clear of the actual floating controls, including small phones.
// Only measure when their layout changes; panning never needs a DOM read here.
function measureControls() {
  const el = stage.value;
  if (!el || !atlas.value) return;
  const frame = el.getBoundingClientRect();
  const rects: ControlRect[] = [];
  for (const tool of el.querySelectorAll('.fm-head, .fm-cats, .fm-zoom, .fm-transit-mobile, .fm-location-tools, .fm-north, .fm-mobility-panel')) {
    const r = tool.getBoundingClientRect();
    if (r.width && r.height) rects.push([r.left - frame.left, r.top - frame.top, r.right - frame.left, r.bottom - frame.top]);
  }
  controlRects.value = rects;
}
watch([region, catOpen, mobilityPanel], measureControls, { flush: 'post' });
let observer: ResizeObserver | undefined;
reset();
if (!restored && actual.value?.region === region.value) {
  if (tokyo.value || island.value) selected.value = actual.value.pin.id;
  else focus(actual.value.pin);
}
onMounted(() => {
  const el = stage.value!;
  const measure = () => {
    const r = el.getBoundingClientRect();
    if (r.width > 50 && r.height > 50) size.value = { w: r.width, h: r.height };
    measureControls();
  };
  measure();
  // Fit the first view after the actual stage (not the whole screen) is measured.
  // Keep central landmarks visible while allowing for the current pin and floating tools.
  if (restored) {
    bounded(restored.center.x, restored.center.y);
    zoom.value = clamp(restored.zoom, minZoom.value, maxZoom.value);
  } else if (tokyo.value && atChosenHome.value && chosen.value) focus(chosen.value);
  else if (tokyo.value && chosen.value && chosen.value.priority !== -1) {
    const { x, y } = chosen.value, { w, h } = size.value;
    const dx = Math.max(0, w / 2 - 59) / scale.value;
    const dy = Math.max(0, h / 2 - 90) / scale.value;
    if (Math.abs(x - center.value.x) > 2 * dx || Math.abs(y - center.value.y) > 2 * dy) bounded(x, y);
    else bounded(clamp(center.value.x, x - dx, x + dx), clamp(center.value.y, y - dy, y + dy));
  }
  const R = el.ownerDocument.defaultView?.ResizeObserver;
  if (R) { observer = new R(measure); observer.observe(el); }
});
onBeforeUnmount(() => {
  observer?.disconnect(); fingers.clear();
  if (props.viewMemory) props.viewMemory.current = {
    scope: viewScope, context: viewContext, region: region.value, center: {...center.value}, zoom: zoom.value,
    selected: selected.value, group: group.value, cat: cat.value, routeFrom: routeFrom.value,
    theme: theme.value, themeChosen, atlasRail: atlasRail.value, atlasLabels: atlasLabels.value, atlasPins: atlasPins.value,
    tokyoRail: tokyoRail.value, tokyoNames: tokyoNames.value, showBuildings: showBuildings.value,
    showRoads: showRoads.value, showRail: showRail.value, showFoot: showFoot.value,
  };
});
watch(context, next => {
  // A real movement, protagonist or chat change supersedes a browsing camera.
  viewContext = next; viewScope = scope.value;
  locate();
});

const catChips = [
  { id: '', label: '全部' },
  { id: 'shopping', label: '商业' },
  { id: 'food', label: '餐饮' },
  { id: 'culture', label: '演艺文化' },
  { id: 'sport', label: '运动' },
  { id: 'school', label: '文教' },
  { id: 'home', label: '住宅' },
  { id: 'park', label: '公园' },
  { id: 'transit', label: '交通' },
];
const visibleChips = computed(() => {
  if (!atlas.value) return catChips;
  const categories = new Set(sheet.value.pins.map(p => p.cat));
  return [...catChips, ...(tokyo.value?[{id:'medical',label:'医疗'}]:[]), { id: 'landmark', label: '地标' }, { id: 'office', label: '办公' }]
    .filter(c => !c.id || categories.has(c.id));
});
</script>
<template>
  <section class="fm" :class="{ 'fm-regional': atlas, 'fm-tokyo': tokyo, 'fm-shikine': island }" :data-flat-region="region" :data-fm-theme="theme" aria-label="平面地图">
    <EstateGuide v-if="showEstate" :selected="selected" :here="here" :hour="model.state.clock.hour"
                 :minute="model.state.clock.minute" :trip="transfer ?? quote" :busy="model.busy || sending"
                 @choose="pickEstateStop" @activity="emit('estateActivity', $event)" @depart="depart(transfer ? 'transfer' : undefined)" @close="guideOpen = false" />
    <div class="fm-body" :inert="showEstate || undefined">
      <div ref="stage" class="fm-stage" :class="{ ocean: region === 'world' || region === 'california', day: theme === 'day' }">
        <!-- Single Unified Compact Map Bar -->
        <div class="fm-head">
          <div v-if="!tokyoOnly" class="fm-region-fold">
            <button type="button" class="fm-fold-trigger" :aria-expanded="regionOpen" @click="regionOpen = !regionOpen">
              <span>{{ sheet.name }}</span>
              <i>{{ regionOpen ? '▴' : '▾' }}</i>
            </button>
            <!-- Keep native select synchronized for accessibility & automated test suites -->
            <label class="fm-region fm-sr-only">切换地区
              <select aria-label="切换地区" :value="region" @change="setRegion(($event.target as HTMLSelectElement).value as Region)">
                <option v-for="r in choices" :key="r" :value="r">{{ sheets[r].name }}</option>
              </select>
            </label>
            <div v-if="regionOpen" class="fm-region-drawer"
                 :style="atlas ? { maxHeight: Math.max(96, Math.min(420, size.h - 60)) + 'px' } : undefined">
              <div v-for="mg in macroGroups" :key="mg.id" class="fm-macro-group">
                <button type="button" class="fm-macro-head" @click="openMacro[mg.id] = !openMacro[mg.id]">
                  <span>{{ mg.label }}</span><i>{{ openMacro[mg.id] ? '▾' : '▸' }}</i>
                </button>
                <div v-if="openMacro[mg.id]" class="fm-macro-body">
                  <button v-for="r in mg.items.filter(x => choices.includes(x))" :key="r" type="button"
                          :class="['fm-region-opt', { active: region === r }]" @click="setRegion(r)">
                    <span>{{ r==='shikine' ? '式根岛 · 弦卷家' : sheets[r].name }}</span><small>{{ sheets[r].pins.length }} 处</small>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <span v-else class="fm-region-pill">{{ sheet.name }}</span>

          <div class="fm-tools">
            <label>
              <span aria-hidden="true">⌕</span>
              <input v-model="query" type="search" aria-label="搜索当前地图地点" placeholder="搜索地点" @input="directory = 'places'">
            </label>
            <button type="button" class="fm-bar-btn" :class="{ active: directory === 'places' }" :aria-expanded="directory === 'places'" @click="directory = directory === 'places' ? null : 'places'">目录</button>
          </div>

          <button type="button" class="fm-cat-toggle" :class="{ active: catOpen || !!cat }" :aria-expanded="catOpen" @click="catOpen = !catOpen">
            筛选{{ cat ? '·1' : '' }}
          </button>
          <button v-if="island" type="button" class="fm-bar-btn fm-transit-desktop" @click="locatePlace('takeshiba-pier')">{{ actual?.region==='shikine' ? '返回竹芝' : '竹芝码头' }}</button>
          <button v-else-if="!tokyoOnly" type="button" class="fm-bar-btn fm-transit-desktop" @click="emit('transit')">公交</button>
          <button v-if="closable" type="button" class="fm-bar-close" aria-label="关闭地图" @click="emit('close')">×</button>
        </div>

        <div v-if="catOpen" class="fm-cats" role="group" aria-label="分类筛选">
          <button v-for="c in visibleChips" :key="c.id" type="button" :class="['fm-cat', { active: cat === c.id }]" @click="cat = cat === c.id ? '' : c.id">{{ c.label }}</button>
        </div>

        <svg ref="svg" class="fm-svg" :style="regional ? { background: theme === 'day' ? sheet.base : island ? '#123353' : '#253446' } : undefined" :viewBox="'0 0 ' + size.w + ' ' + size.h" :role="atlas ? 'group' : 'img'" :aria-label="sheet.name + '地点图'"
             @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up" @wheel.prevent="wheel">
          <TokyoStreetLayers v-if="tokyo" :view="atlasView" :day="theme==='day'" :buildings="showBuildings"
                             :rail="tokyoRail" :transform="matrix" @choose="choose" />
          <MapLayers v-else :sheet="sheet" :scale="scale" :show-atlas-rail="atlasRail" :theme="theme" :show-buildings="showBuildings" :detail="scale >= 1.7" :transform="matrix"/>

          <TokyoMobilityLayers v-if="region === 'tokyo'"
                               :day="theme === 'day'" :rail="showRail" :walk="showFoot" :scale="scale" :transform="matrix"/>

          <!-- Active Route Polyline -->
          <g v-if="atlas && routeSvgPath" data-atlas-route fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
            <path :d="routeSvgPath" stroke="#768dad88" stroke-width="11" />
            <path :d="routeSvgPath" stroke="#fff" stroke-width="9" />
            <path :d="routeSvgPath" :stroke="previewTram ? '#ab356f' : '#316ce1'" stroke-width="5.6" />
            <path :d="routeSvgPath" :stroke="previewTram ? '#f39bc1' : '#73aafc'" stroke-width="1.7" />
          </g>
          <g v-else-if="routeSvgPath" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
            <path :d="routeSvgPath" stroke="rgba(231,197,132,0.34)" stroke-width="9"/>
            <path :d="routeSvgPath" :stroke="previewTram ? '#e794b9' : '#e7c584'" stroke-width="3.6" stroke-dasharray="6 5"/>
          </g>

          <TokyoAnnotations v-if="tokyo" :view="atlasView" :timed="timedHighlights" :tram="showRail"
                            :filtered="!!(query || cat || group)" @choose="choose" />
          <RegionalAnnotations v-else-if="regional" :view="atlasView" :timed="timedHighlights" @choose="choose" />
          <template v-else>
          <!-- Angled Street Labels -->
          <g v-for="(rd, idx) in screenRoads" :key="'rd-' + idx" pointer-events="none"
             :transform="`translate(${rd.x} ${rd.y}) rotate(${rd.ang})`">
            <text text-anchor="middle" dominant-baseline="central" :class="['fm-road-label', rd.tier]">{{ rd.name }}</text>
          </g>

          <!-- Highway Shields -->
          <g v-for="(sh, idx) in screenShields" :key="'sh-' + idx" pointer-events="none" :transform="`translate(${sh.sx} ${sh.sy})`">
            <rect :x="-sh.bw / 2" y="-8" :width="sh.bw" height="16" rx="4" class="fm-shield-bg"/>
            <text y="0.5" text-anchor="middle" dominant-baseline="central" class="fm-shield-txt">{{ sh.code }}</text>
          </g>

          <!-- POI Category Badges & Secondary Golden Dots -->
          <g v-for="p in dots" :key="p.pin.id" :data-pin="p.pin.id" :transform="'translate(' + p.x + ' ' + p.y + ')'"
             :class="['fm-mark', { 'is-here': p.pin.id === herePin, 'is-chosen': p.pin.id === selected, 'is-sight': p.pin.kind === 'sight' }]"
             :data-timed-highlight="timedHighlights.has(p.pin.id) ? 'true' : undefined">
            <circle r="13" fill="transparent"/>
            <circle v-if="timedHighlights.has(p.pin.id)" r="13" class="fm-timed-halo"/>
            <template v-if="p.pin.id === herePin">
              <circle r="12" fill="rgba(124,192,174,0.28)"/>
              <circle r="6.8" fill="#7cc0ae" stroke="#ffffff" stroke-width="2.2"/>
            </template>
            <template v-else-if="captionedIds.has(p.pin.id) || p.pin.id === selected || timedHighlights.has(p.pin.id)">
              <circle class="fm-ring" :style="{ fill: p.color }" :r="p.pin.id === selected ? 10.5 : 8.5"/>
              <text y="0.5" text-anchor="middle" dominant-baseline="central" class="fm-glyph">{{ glyph(p.pin) }}</text>
            </template>
            <circle v-else r="3.3" class="fm-dot"/>
          </g>

          <g v-for="p in captions" :key="'cap-' + p.pin.id" :data-pin="p.pin.id">
            <text :x="p.tx" :y="p.y + 4" :text-anchor="p.anchor" :class="['fm-label', p.pin.cat || '', { 'is-here': p.pin.id === herePin, 'is-timed-open': timedHighlights.has(p.pin.id) }]">{{ p.pin.name }}</text>
          </g>
          </template>
        </svg>

        <!-- Compass Dial -->
        <button type="button" class="fm-north" title="复位全图与正北" @click="filterGroup(''); reset()">
          <span class="fm-north-ptr">▲</span><b>北</b>
        </button>

        <button v-if="island" type="button" class="fm-transit-mobile" @click="locatePlace('takeshiba-pier')">{{ actual?.region==='shikine' ? '返回竹芝' : '竹芝码头' }}</button>
        <button v-else-if="!tokyoOnly" type="button" class="fm-transit-mobile" @click="emit('transit')">公交线路</button>

        <!-- Floating Vertical Right Pill (Theme + Buildings + Zoom + Full) -->
        <div class="fm-zoom">
          <button type="button" aria-label="切换日夜主题" :title="theme === 'dark' ? '切换日间地图' : '切换深色导航地图'" @click="changeTheme">{{ theme === 'dark' ? '☀' : '☾' }}</button>
          <button type="button" aria-label="开关建筑轮廓" title="显示/隐藏建筑轮廓" @click="showBuildings = !showBuildings">▤</button>
          <button type="button" aria-label="放大地图" @click="changeZoom(1.5)">＋</button>
          <button type="button" aria-label="缩小地图" @click="changeZoom(1 / 1.5)">−</button>
          <button type="button" aria-label="全图" title="全图" @click="filterGroup(''); reset(true)">⛶</button>
        </div>
        <div v-if="region === 'tokyo' && mobilityPanel" class="fm-mobility-panel" aria-label="地图线路">
          <button type="button" :aria-pressed="showRail" @click="showRail = !showRail">轻轨详情</button>
          <button type="button" :aria-pressed="showFoot" @click="showFoot = !showFoot">步行线</button>
          <button type="button" :aria-pressed="tokyoRail" @click="tokyoRail = !tokyoRail">轨道交通</button>
          <button type="button" :aria-pressed="tokyoNames" @click="tokyoNames = !tokyoNames">路名与街区</button>
        </div>
        <div v-if="regional && mobilityPanel" class="fm-mobility-panel" aria-label="区域图层">
          <button type="button" :aria-pressed="atlasLabels" @click="atlasLabels = !atlasLabels">路名与街区</button>
          <button type="button" :aria-pressed="atlasPins" @click="atlasPins = !atlasPins">地标</button>
          <button v-if="hasAtlasRail" type="button" :aria-pressed="atlasRail" @click="atlasRail = !atlasRail">铁路</button>
        </div>
        <div class="fm-location-tools">
          <button v-if="regional" type="button" class="fm-bar-btn" :aria-expanded="mobilityPanel"
                  @click="mobilityPanel = !mobilityPanel">图层</button>
          <button v-if="region === 'tokyo'" type="button" class="fm-bar-btn" :aria-expanded="mobilityPanel"
                  @click="mobilityPanel = !mobilityPanel">线路</button>
          <button ref="personSearchButton" type="button" class="fm-bar-btn" :class="{ active: directory === 'people' }"
                  :aria-expanded="directory === 'people'" @click="togglePersonSearch">找人物</button>
          <button type="button" class="fm-bar-btn" title="在地图上定位住处" @click="locateHome">回家</button>
          <button type="button" class="fm-locate" :disabled="!actual" @click="locate">⊿ 我的位置</button>
        </div>
      </div>

      <aside ref="sidePanel" class="fm-side" :style="sheetHeight === undefined ? undefined : { '--fm-sheet-height': sheetHeight + 'px' }" :class="{
        'is-resized': sheetHeight !== undefined,
        'is-place': chosen && !directory, 'is-expanded': sheetExpanded || directory || !!query,
        'has-options': !directory && !atDestination && quote && (tram || bike),
      }">
        <button type="button" class="fm-sheet-grip" v-on="sheetDrag" title="上下拖动调整高度"
          :aria-label="sheetExpanded ? '收起地点详情' : '展开地点详情'" :aria-expanded="sheetExpanded" @click="toggleSheet">
          <span aria-hidden="true"></span>
        </button>

        <MapPersonSearch v-if="directory === 'people'" :state="model.state" :resolve-location="personLocationLabel"
                         @locate="locatePlace" @close="closePersonSearch" />
        <div v-else-if="directory === 'places'" class="fm-directory">
          <div class="fm-dir-top">
            <strong>地点目录（{{ available.length + Number(!!islandMatch) }}）</strong>
            <button type="button" @click="directory = null; query = ''">返回地点卡</button>
          </div>
          <div class="fm-results">
            <template v-if="query">
              <button v-if="islandMatch" type="button" @click="locatePlace(islandMatch.id)">
                <img class="fm-atlas-thumb" :src="regionalIcon(islandMatch)" alt="" />
                <span>{{ islandMatch.name }}<small>式根岛 · 切换地区</small></span><b>›</b>
              </button>
              <button v-for="p in available" :key="p.id" type="button" :data-place="p.id" @click="choose(p)">
                <img v-if="tokyo && p.icon" class="fm-atlas-thumb" :src="tokyoArt(p.icon)" alt="" />
                <img v-else-if="regional" class="fm-atlas-thumb" :src="regionalIcon(p)" alt="" />
                <i v-else :style="{ background: pinColor(p) }">{{ glyph(p) }}</i>
                <span>{{ p.name }}<small>{{ [p.group, hotelAtLocation(p.id)?.name || p.sub].filter(Boolean).join(' · ') }}</small></span>
                <b>›</b>
              </button>
            </template>
            <template v-else>
              <div v-for="(g, gi) in (groups.length ? groups : ['全部地点'])" :key="g" class="fm-dir-group">
                <button type="button" class="fm-dir-head" @click="openGroupFold[g] = !(openGroupFold[g] ?? gi < 2)">
                  <span>{{ g }}（{{ available.filter(x => !x.group || x.group === g).length }}）</span>
                  <b>{{ (openGroupFold[g] ?? gi < 2) ? '▾' : '▸' }}</b>
                </button>
                <div v-show="openGroupFold[g] ?? gi < 2">
                  <button v-for="p in available.filter(x => !x.group || x.group === g)" :key="p.id" type="button" :data-place="p.id" @click="choose(p)">
                    <img v-if="tokyo && p.icon" class="fm-atlas-thumb" :src="tokyoArt(p.icon)" alt="" />
                    <img v-else-if="regional" class="fm-atlas-thumb" :src="regionalIcon(p)" alt="" />
                    <i v-else :style="{ background: pinColor(p) }">{{ glyph(p) }}</i>
                    <span>{{ p.name }}<small>{{ p.sub || p.group }}</small></span>
                    <b>›</b>
                  </button>
                </div>
              </div>
            </template>
            <p v-if="!available.length && !islandMatch">没有找到这个地点。</p>
          </div>
        </div>

        <div v-else-if="chosen" class="fm-detail fm-place" :data-has-bike="bike || tram ? true : undefined">
          <header class="fm-place-head" v-on="sheetDrag">
            <img v-if="tokyo && chosen.icon" class="fm-place-art" :src="tokyoArt(chosen.icon)" alt="" />
            <svg v-else-if="tokyo" class="fm-place-art" viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="19" :fill="atDestination ? '#2676da' : '#e94152'" opacity=".13" />
              <circle cx="20" cy="20" r="15" :fill="atDestination ? '#2676da' : '#e94152'" stroke="var(--paper)" stroke-width="2" />
              <path :d="pinPaths[tokyoPinSymbol(chosen)]" transform="translate(10 10) scale(.833)" stroke="white" fill="none"
                stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <img v-else-if="regional" class="fm-place-art" :src="regionalIcon(chosen)" alt="" />
            <svg v-else class="fm-place-art" viewBox="0 0 40 40" aria-hidden="true">
              <ellipse cx="20" cy="35" rx="9" ry="2.6" fill="currentColor" opacity=".14" />
              <path d="M20 35C16 30 7 22 7 15a13 13 0 0 1 26 0c0 7-9 15-13 20Z" :fill="pinColor(chosen)" />
              <circle cx="20" cy="15" r="5" fill="white" />
            </svg>
            <div class="fm-detail-titles">
              <small>
                <span v-if="atDestination" class="fm-current" role="status">当前地点</span>
                {{ [chosen.group, chosen.sub || (chosen.kind === 'sight' ? '观景点' : '')].filter(Boolean).join(' · ') }}
              </small>
              <h3>{{ homeDoor && chosen.id === homeDoor.id ? residentialDoorLabel(homeDoor) : chosen.name }}</h3>
              <p v-if="opening || localTime" class="fm-place-hours" data-place-hours
                :data-closed="openingStatus && !openingStatus.isOpen ? 'true' : undefined">
                <span v-if="opening">{{ opening }}</span>{{ opening && localTime ? ' · ' : '' }}{{ localTime }}
              </p>
            </div>
            <button v-if="estateSelected" type="button" class="eg-open" @pointerdown.stop @click="guideOpen = true">逛庄园</button>
            <button type="button" class="fm-expand-btn" :aria-expanded="sheetExpanded" @click="resetSheetSize(); sheetExpanded = !sheetExpanded">
              {{ sheetExpanded ? '收起' : '详情' }}
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3 10 5-5 5 5" /></svg>
            </button>
          </header>

          <div v-if="previewOnly" class="fm-place-notice">
            <span data-atlas-preview role="status">地图预览 · {{ routeFrom === chosen.id ? '请选择终点' : routeSvgPath ? '从' + (routeOrigin?.pin.short || routeOrigin?.pin.name) + '出发' : '暂无连通路线' }}</span>
            <button type="button" data-route-origin-reset @click="routeFrom = ''">结束预览</button>
          </div>
          <div v-else-if="!quote" class="fm-place-notice">
            <span>观景地标 · 仅供浏览</span>
            <button v-if="chosen.visitPlaceId" class="fm-visit-entrance" type="button" data-visit-entrance @click="locatePlace(chosen.visitPlaceId)">查看访客入口</button>
          </div>
          <div v-else-if="!atDestination" class="fm-detail-cta" :class="{ 'is-rail': previewTram && tram && !tram.blocked }" role="group" aria-label="出行方式">
            <template v-for="option in routeOrder" :key="option.mode">
              <RouteOption v-if="option.mode === 'direct' && transfer" mode="transfer" icon="transfer" :method="transfer.blocked ? '暂时无法转程' : '全程约'" label="快捷转程"
                :trip="transfer" :via="transfer.via" :busy="model.busy || sending" data-transfer-quote @go="depart('transfer')" />
              <RouteOption v-else-if="option.mode === 'direct'" :icon="directWay.icon" :method="directWay.name" :scheduled="!!legToChosen && !quote.airportWalk"
                :label="quote.via.length ? '快捷转程' : chosenHome ? '前往门口' : footOnly?.canWalk || quote.airportWalk ? '步行前往' : '前往此地'"
                :trip="quote" :via="quote.via" :busy="model.busy || sending" @go="depart()">
                <span v-if="quote.walkingMinutes">步行 {{ quote.walkingMinutes }} 分钟</span>
              </RouteOption>
              <RouteOption v-else-if="option.mode === 'walk' && walk" mode="walk" icon="walk" method="步行" label="步行前往"
                :trip="walk" :busy="model.busy || sending" data-walk-quote @go="depart('walk')" />
              <RouteOption v-else-if="option.mode === 'bike' && bike" mode="bike" icon="bike" method="骑行" label="骑车前往"
                :trip="bike" :busy="model.busy || sending" data-bike-quote @go="depart('bike')" />
              <RouteOption v-else-if="option.mode === 'tram' && tram" mode="tram" icon="rail" method="轻轨" label="搭轻轨"
                :trip="tram" :busy="model.busy || sending" data-tram-quote @go="depart('tram')">
                <span v-if="tram.walkingMinutes">步行 {{ tram.walkingMinutes }} 分钟</span>
                <span v-if="tram.transfers">换乘 {{ tram.transfers }} 次</span>
              </RouteOption>
            </template>
          </div>
          <p v-if="footOnly?.canWalk" class="fm-desc">{{ footOnly.message }}</p>

          <div class="fm-atlas-plan">
            <button v-if="tram && !tram.blocked && !atDestination" class="fm-route-preview" type="button"
              :aria-pressed="previewTram" @click="previewTram = !previewTram">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="pinPaths.rail" /></svg>
              看轻轨路线
            </button>
            <button v-if="footOnly && !footOnly.canWalk" type="button" @click="locatePlace(footOnly.entrance)">查看{{ footOnly.label }}</button>
            <button v-if="atlas && routeFrom !== chosen.id && canSetOrigin" type="button" data-route-origin @click="previewTram = false; routeFrom = chosen.id">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0" /></svg>
              设为起点
            </button>
            <button v-if="atlas && routeSvgPath" type="button" data-atlas-fit @click="fitRoute">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" /></svg>
              查看全程
            </button>
            <button v-if="previewOnly && routeFrom === chosen.id" type="button" @click="directory = 'places'">选择终点</button>
          </div>

          <div v-if="chosenHotel" class="fm-siblings fm-hotel" :data-hotel-at="chosenHotel.id">
            <span>{{ chosenHotel.name }} · {{ roomKey ? roomKey.roomNumber + ' 号房' : chosenHotel.id === 'hotel-lune' ? '¥3,800 起' : '¥' + formatGameNumber(chosenHotel.price) + ' / 晚' }}</span>
            <button v-if="!previewOnly && !model.state.interior && chosen.id === here" type="button" :data-hotel-entry="chosenHotel.id"
              :disabled="model.busy || sending" @click="emit('hotel')">{{ roomKey ? '返回旅馆' : '去前台' }} ↗</button>
          </div>

          <section v-if="quote" class="fm-here-people" data-here-people aria-label="此处人物">
            <p v-if="searchedPerson && !searchTarget" role="status">对方已离开或位置已更新，请重新搜索。</p>
            <p v-if="searchTarget?.until && quote && !quote.blocked && model.state.clock.hour*60+model.state.clock.minute+quote.minutes>=searchTarget.until" role="status">按这条路线到达时，对方可能已离开。</p>
            <h4>此处人物<span v-if="nearby.length"> · {{ nearby.length }}</span></h4>
            <ul v-if="nearby.length">
              <li v-for="p in nearby" :key="p.id" :data-person-kind="p.kind" :class="{ 'is-far': p.far }" :title="p.name + ' · ' + (p.room || p.where)">
                <MapCharacterAvatar :name="p.name" :person-id="p.personId" :portrait-id="p.portraitId" :protagonist-id="p.protagonistId" />
                <span>{{ p.name }}</span>
                <small v-if="p.room || chosenHome">{{ p.room ?? p.where }}</small>
                <span v-else class="fm-sr-only"> · {{ p.where }}</span>
              </li>
            </ul>
            <p v-else-if="!scheduleLead">{{ chosen.id === here || atChosenHome ? '此刻没有看到其他人。' : '此刻没有人的消息。' }}</p>
            <p v-if="scheduleLead">{{ scheduleLead.name }} · {{ scheduleLead.place }}<br>{{ scheduleLead.activity }}</p>
            <div v-if="household.length" class="fm-household">
              <h4>其他住户</h4>
              <div v-for="p in household" :key="p.id" class="fm-household-row">
                <MapCharacterAvatar :name="p.name" :person-id="p.id" :portrait-id="p.portraitId" />
                <button v-if="p.locationId" type="button" @click="locatePlace(p.locationId, p.id)">
                  <strong>{{ p.name }}</strong> · {{ p.place }} ↗
                  <small v-if="p.activity">{{ p.activity }}</small>
                </button>
                <span v-else>{{ p.name }} · {{ p.status }}</span>
              </div>
            </div>
          </section>

          <div class="fm-extra">
            <div v-if="chosenBg" class="fm-bg-preview" :data-phase="chosenBg.phase">
              <img :src="chosenBg.src" :alt="chosen.name + chosenBg.caption">
            </div>
            <p v-if="chosenBg?.photoCredit" class="fm-desc">
              场馆实景 · <a :href="chosenBg.photoCredit.sourceUrl" target="_blank" rel="noopener noreferrer">{{ chosenBg.photoCredit.author }}</a>
              · <a :href="chosenBg.photoCredit.licenseUrl" target="_blank" rel="noopener noreferrer">{{ chosenBg.photoCredit.license }}</a> · 已裁切
            </p>
            <p v-if="chosen.desc" class="fm-desc">{{ chosen.desc }}</p>
            <p v-if="regionalActivities.length" class="fm-desc" data-place-activities>可做：{{ regionalActivities.join('、') }}</p>

            <p v-if="quote?.costs" class="fm-desc" data-trip-costs>{{ quote.costs }}</p>
            <p v-for="event in quote?.events" :key="event.title" class="fm-desc" data-trip-event>路况 · {{ event.title }}：{{ event.description.replace(/^【演示路况】/, '') }}</p>
            <details v-if="quote?.energyNote" class="fm-energy">
              <summary>精力消耗</summary>
              <p class="fm-desc">{{ quote.energyNote }}</p>
              <p class="fm-desc">健康、饱腹和压力各 50% 为中性线。高健康、高饱腹减耗，高压力增耗；以出发时状态计算。</p>
            </details>
            <div v-if="departures.length" class="fm-siblings fm-departures" aria-label="从这里出发">
              <span>从这里出发</span>
              <button v-for="leg in departures" :key="leg.to" type="button" :data-departure="leg.to" @click="locatePlace(leg.to)">{{ leg.name }} · {{ leg.method }} · {{ leg.minutes }} 分钟 · ¥{{ leg.fare }}</button>
            </div>
            <div v-if="!atlas && chosen.kind === 'place'" class="fm-siblings">
              <span>路线起点</span>
              <button v-if="routeOrigin?.pin.id !== chosen.id" type="button" data-route-origin @click="previewTram = false; routeFrom = chosen.id">设为起点</button>
              <template v-if="routeFrom"><b>{{ routeOrigin?.pin.name }}</b><button type="button" data-route-origin-reset @click="routeFrom = ''">改回当前位置</button></template>
            </div>
            <div v-if="siblings.length" class="fm-siblings">
              <span>同址</span>
              <button type="button" v-for="p in siblings" :key="p.id" @click="choose(p)">{{ p.name }}</button>
            </div>
          </div>
        </div>

        <div v-else class="fm-detail">
          <div class="fm-detail-head">
            <div class="fm-detail-titles">
              <small>{{ region === 'world' ? '世界图集' : '地点导航' }}</small>
              <h3>{{ region === 'world' ? '选择一座城市' : '探索' + sheet.name }}</h3>
              <p v-if="previewOnly" class="fm-desc" data-atlas-preview>地图预览 · 从{{ routeOrigin?.pin.name }}出发，选择终点。</p>
              <p v-else-if="sheet.subtitle" class="fm-desc">{{ sheet.subtitle }}</p>
              <p v-else class="fm-desc">点选地图上的彩色地标，或在上方搜索框查找地点与路线。</p>
              <button v-if="previewOnly" type="button" data-route-origin-reset @click="routeFrom = ''">结束预览</button>
              <div v-else-if="island" class="fm-siblings">
                <button type="button" @click="locatePlace('tsurumaki-estate')">弦卷家正门</button>
                <button type="button" @click="locatePlace('shikine-nobushi')">野伏港</button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>
