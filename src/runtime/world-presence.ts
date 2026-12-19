import { residentialDoor, streetOrigin } from './residential-doors';
import { canUseHomeBed, canVisitHomeRoom, homeRoom, homeRooms, sameHome, type HostedHomeVisit } from './home-floor-plan';
import { isPrivateHotelRoom } from './lodging';
import { campusWorkshops } from './campus-originals';
import { gameCalendar, gameMinute } from './game-calendar';
import { highSchoolAt } from './high-schools';
import { universityRoomIndex } from './university-campus';
import { EDOGAWA } from './edogawa';
import { CIRCLE_CAFE_ROOM_ID } from './circle-venue';
import { MARGO_CAFE_OWNER_ID, MARGO_CAFE_ROOM_ID } from './margo-cafe-venue';
import type { CharacterContact, ScenePresence, WorldState } from '../frontend/types';
import { characterForPerson } from '../frontend/character-appearance';
import { sceneLandmarks } from '../frontend/scene-layout';
import { PROTAGONISTS, PROTAGONIST_PERSON_ID_LIST, protagonistPersonId, type ProtagonistId } from './dual-protagonists';
import { activeProtagonist, otherProtagonists, personState, protagonistName, protagonistNames, type PersonalState } from './protagonist-world';
import { getInteriorPeople, getInteriorPeopleForValidation, getSceneArea, getSceneContext, getScenePeople, isSameScenePlace, residentEncounterPerson, selectSceneRoster, scenePersonAnchors, sceneLocationId, type ScenePerson } from './scene-context';
import { allResidentCast, residentById, residentPresence } from './npc-cast';
import { housingForPerson } from './majo-housing';
import { courseAction, prepareCoursework } from './university-coursework';
import { getCampusInterior, sakikoPianoPractice } from './campus-interiors';
import { activeOtherSideNpcLocation, npcAt } from './other-side';
import { isNpcUnderCourtRestriction } from './court-legal-effects';
import { residentSocialAgendaPresence } from './social-agenda';
import { resolveWeather, weatherNarrative } from './weather';
import { storyNpcPeople } from './npc-world';
import { cityOfLocation, type WorldCity } from './city';

export interface WorldScenePerson extends ScenePerson {
  protagonistId?: ProtagonistId;
}

/** Existing resident IDs stay stable when their character becomes playable. */
export function protagonistSceneId(owner: ProtagonistId): string {
  return protagonistPersonId(owner) ?? `protagonist-${owner}`;
}

/** Old travel saves only retain a location; use that location's authored arrival point. */
export function worldScenePresence(state: Pick<PersonalState, 'scene' | 'locationId'>): ScenePresence | null {
  if (state.scene) return state.scene;
  const point = sceneLandmarks.find(landmark => sceneLocationId(landmark.id) === state.locationId);
  const area = point && getSceneArea(point.x, point.z);
  if (!point || !area || sceneLocationId(area.id) !== state.locationId) return null;
  return { x: point.x, z: point.z, yaw: 0, areaId: area.id, seed: 'novel-world-v1', encounterId: null };
}

export function worldScenePosition(state: Pick<PersonalState, 'scene' | 'locationId' | 'interior'>) {
  return state.interior ?? worldScenePresence(state);
}

/**
 * Where a registered resident actually is right now: a committed meeting, then a
 * story-set off-screen location, then the authored daily schedule, then home.
 */
export function residentCurrentLocationId(state: WorldState, residentId: string): string | null {
  const resident = allResidentCast.find(row => row.id === residentId);
  if (!resident) return null;
  return residentSocialAgendaPresence(state, residentId)?.locationId
    ?? activeOtherSideNpcLocation(state, residentId)?.locationId
    ?? residentPresence(residentId, state.clock, state.npcProfessions?.people[residentId]?.majorId, state.weather)?.locationId
    ?? resident.home;
}

/**
 * Decide each bedroom separately. A roommate, future appointment, district marker,
 * working shift or stale NPC copy of a playable character is not a host.
 */
export function hostedHomeVisit(state: WorldState): HostedHomeVisit | undefined {
  const home = homeRooms.get(state.locationId);
  if (!home || state.interior?.roomId !== state.locationId || !residentialDoor(home.plan.address)) return;
  const visitor = activeProtagonist(state);
  const access = new Map<string, string | null>();
  for (const floor of home.plan.floors) for (const room of floor.rooms) {
    const owner = room.owner;
    if (!room.private || !owner || canVisitHomeRoom(room.id, visitor)) continue;
    // Only a real sleeping space with an identified occupant can receive visitors.
    // A family bedroom, office or staff lounge remains a private space.
    if (owner === 'watanare-koto-mother' || !getCampusInterior(room.id)?.interactions.some(item => item.bedSleep)) continue;
    const actor = PROTAGONISTS.find(id => protagonistSceneId(id) === owner);
    let name: string, away = false, busy = false;
    if (actor && state.protagonists) {
      const host = personState(state, actor);
      const activity = state.protagonists.backgroundLife?.people[actor].pending?.kind;
      name = protagonistName(state, actor);
      away = !sameHome(host.interior?.roomId, room.id);
      busy = activity === 'travel' || activity === 'rest' || activity === 'study'
        || state.clock.hour >= 23 || state.clock.hour < 6;
    } else {
      const resident = residentById(owner);
      if (!resident || (housingForPerson(owner)?.interiorId ?? resident.home) !== home.plan.address) continue;
      const host = npcAt(state, owner);
      name = resident.name;
      away = !!host && (host.kind !== 'room' || !sameHome(host.locationId, room.id));
      // The chairman receives visitors at work, not in his personal suite.
      busy = !host || (owner === 'toyokawa-sadaharu' && host.locationId !== room.id);
    }
    const restricted = isNpcUnderCourtRestriction(state, owner, state.clock.day, state.clock.hour);
    access.set(room.id, busy || restricted ? name + '现在不方便接待，私人卧室暂不开放。'
      : away ? name + '不在家，私人卧室暂不开放。' : null);
  }
  return access.size ? access : undefined;
}

/** The current protagonist's city, counting a room as its parent place. */
export function protagonistCity(state: Pick<WorldState, 'interior' | 'locationId'>): WorldCity {
  return cityOfLocation(state.interior?.roomId ?? state.locationId);
}

/**
 * A narrative encounter may only call a registered resident who is in the
 * current protagonist's city. Returns null when allowed, otherwise the reason.
 */
export function residentEncounterCityBlock(state: WorldState, residentId: string): string | null {
  const locationId = residentCurrentLocationId(state, residentId);
  if (!locationId) return null;
  const theirs = cityOfLocation(locationId), ours = protagonistCity(state);
  if (theirs.id === ours.id) return null;
  const name = allResidentCast.find(row => row.id === residentId)?.name ?? residentId;
  return `${name}此刻在${theirs.name}，与当前主角（在${ours.name}）不在同一城市，不能当面相遇`;
}

function protagonistContact(contacts: readonly CharacterContact[], owner: ProtagonistId): CharacterContact | undefined {
  const personId = protagonistSceneId(owner);
  return contacts.find(contact => contact.sourcePersonId === personId || contact.id === personId)
    ?? contacts.find(contact => contact.id === `protagonist-${owner}`);
}

/** All live outdoor people, or the live occupants of the current room. No affinity filter. */
export function worldScenePeople(state: WorldState): WorldScenePerson[] {
  // Guestroom IDs are shared floor-plan templates, not shared physical rooms.
  if (isPrivateHotelRoom(state.interior?.roomId)) return [];
  const scene = worldScenePresence(state);
  // Once a resident has a personal save, only that save may position her.
  const hidden = state.protagonists ? PROTAGONIST_PERSON_ID_LIST : [];
  const people: WorldScenePerson[] = state.interior
    ? getInteriorPeople(state.interior.roomId, state.contacts, state.clock, hidden, state.npcProfessions, state.weather)
    : scene ? getScenePeople(scene, state.contacts, state.clock, hidden, state.npcProfessions, state.weather) : [];
  // Story-created people stand where the narrative placed them, until they leave.
  people.push(...storyNpcPeople(state, scene));
  // Emma's standing legal partner also attends the actual court when retained
  // for this case, without changing other residents' authored daily schedules.
  const trial = state.courtroom?.active;
  const courtSummoned = new Set<string>();
  if (state.interior?.roomId === 'court-hearing' && trial &&
    (trial.owner === 'emma' || trial.fee?.sherry) &&
    trial.respondent !== '橘雪莉' &&
    !isNpcUnderCourtRestriction(state,'majo-sherry',state.clock.day,state.clock.hour)) {
    const sherry = allResidentCast.find(person => person.id === 'majo-sherry');
    if (sherry) {
      const contact = state.contacts.find(row => row.id === sherry.id || row.sourcePersonId === sherry.id);
      courtSummoned.add(sherry.id);
      people.push({
        id:sherry.id,name:contact?.name ?? sherry.name,candidateName:sherry.name,
        identity:'律师事务所法律协助人员',tags:['常驻人物','法律协助'],
        description:'随同当事人来到法庭，依据当前案卷整理证据。',
        x:-2.5,z:0.7,color:0x859c6d,portraitId:contact?.portraitId ?? characterForPerson(sherry.id),
        contactId:contact?.id ?? null,isMain:contact?.isMain ?? false,
      });
    }
  }
  // The client and opposing party are represented in their actual trial,
  // including temporarily introduced clients with no permanent city schedule.
  if (state.interior?.roomId === 'court-hearing' && trial) {
    const named = [
      ...(trial.source==='commission' ? [{name:trial.client,role:'委托人' as const,x:-2.4}] : []),
      ...(trial.respondent ? [{name:trial.respondent,role:'诉讼相对方' as const,x:2.4}] : []),
    ];
    const shown=new Set(people.map(person=>person.name));
    for (const entry of named) {
      if(shown.has(entry.name) || (Object.values(protagonistNames) as string[]).includes(entry.name)) continue;
      const resident=allResidentCast.find(row=>
        row.name===entry.name || row.id===entry.name || row.aliases.includes(entry.name));
      if(resident && PROTAGONIST_PERSON_ID_LIST.includes(resident.id)) continue;
      const id=resident?.id ?? 'court-person-'+(entry.role==='委托人'?'client':'respondent');
      if(isNpcUnderCourtRestriction(state,id,state.clock.day,state.clock.hour)) continue;
      const contact=state.contacts.find(row=>row.sourcePersonId===id || row.name===entry.name);
      courtSummoned.add(id);
      people.push({
        id,name:contact?.name ?? entry.name,candidateName:entry.name,
        identity:entry.role,tags:['法庭',entry.role],
        description:entry.role==='委托人'?'正在参与自己的案件，保留自身知情与表达。':'依据案卷身份应诉，保留自身意志与答辩空间。',
        x:entry.x,z:0.8,color:0x89766a,
        portraitId:contact?.portraitId ?? characterForPerson(id),
        contactId:contact?.id ?? null,isMain:contact?.isMain ?? false,
      });
      shown.add(entry.name);
    }
  }
  // Expiring story-committed NPC locations supersede authored fallback schedules.
  // Never project an NPC twice or let a saved NPC event steal a playable identity.
  if (state.protagonists?.otherSideNpc) {
    const authoredIds = new Set(allResidentCast.map(row => row.id));
    for (let index = people.length - 1; index >= 0; index--) {
      const person = people[index]!;
      if (!courtSummoned.has(person.id) && authoredIds.has(person.id) && activeOtherSideNpcLocation(state, person.id)) people.splice(index, 1);
    }
    for (const resident of allResidentCast) {
      if (hidden.includes(resident.id) || !authoredIds.has(resident.id) || courtSummoned.has(resident.id)) continue;
      const override = activeOtherSideNpcLocation(state, resident.id);
      if (!override) continue;
      const inRoom = !!getCampusInterior(override.locationId);
      if (state.interior ? (!inRoom || state.interior.roomId !== override.locationId)
        : (inRoom || !scene || sceneLocationId(scene.areaId) !== override.locationId)) continue;
      const room = inRoom ? getCampusInterior(override.locationId) : null;
      const roomAnchor = room
        ? getInteriorPeopleForValidation(room.id).find(person => person.id === resident.id)
          ?? { x: room.spawn.x, z: room.spawn.z }
        : null;
      // Keep the resident at their real scheduled anchor if the override did not move them.
      const scheduled = residentPresence(resident.id, state.clock, state.npcProfessions?.people[resident.id]?.majorId, state.weather);
      const original = scenePersonAnchors.find(anchor => anchor.id === scheduled?.anchorId);
      const originalArea = original && getSceneArea(original.x, original.z);
      const retained = original && originalArea && sceneLocationId(originalArea.id) === override.locationId
        ? { x: original.x + .6, z: original.z + .6 } : null;
      const outdoorAnchor = !inRoom ? retained ?? sceneLandmarks.find(row => sceneLocationId(row.id) === override.locationId) : null;
      if (!roomAnchor && !outdoorAnchor) continue;
      const contact = state.contacts.find(row => row.sourcePersonId === resident.id || row.id === resident.id);
      people.push({
        id: resident.id, name: contact?.name ?? resident.name, candidateName: resident.name,
        identity: '常驻居民', tags: ['常驻人物'],
        description: `${contact?.summary ? contact.summary.slice(0, 160) + '；' : ''}${override.status}`,
        x: roomAnchor?.x ?? outdoorAnchor?.x ?? 0, z: roomAnchor?.z ?? outdoorAnchor?.z ?? 0,
        locationId: override.locationId, pinned: true,
        color: 0x859c6d, portraitId: contact?.portraitId ?? characterForPerson(resident.id),
        contactId: contact?.id ?? null, isMain: contact?.isMain ?? false,
      });
    }
  }

  // Private, committed meeting itineraries take precedence over authored
  // resident routines and temporary off-screen hints. Neither the planned
  // departure nor a missed meeting teleports a resident into the room.
  if (state.protagonists) for (const resident of allResidentCast) {
    if (hidden.includes(resident.id) || courtSummoned.has(resident.id)) continue;
    const agenda = residentSocialAgendaPresence(state,resident.id);
    if (!agenda) continue;
    for (let i=people.length-1;i>=0;i--) if(people[i]?.id===resident.id) people.splice(i,1);
    if (agenda.phase!=='present') continue;
    const room=getCampusInterior(agenda.locationId);
    if (state.interior ? !room || state.interior.roomId!==room.id :
      !!room || !scene || sceneLocationId(scene.areaId)!==agenda.locationId) continue;
    const roomAnchor=room ? getInteriorPeopleForValidation(room.id).find(person=>person.id===resident.id)
      ??{x:room.spawn.x,z:room.spawn.z}:null;
    const outdoorAnchor=!room?scenePersonAnchors.find(anchor=>anchor.locationId===agenda.locationId&&anchor.id===resident.id)
      ??scenePersonAnchors.find(anchor=>anchor.locationId===agenda.locationId)
      ??sceneLandmarks.find(row=>sceneLocationId(row.id)===agenda.locationId):null;
    const anchor=roomAnchor??outdoorAnchor;
    if(!anchor)continue;
    const contact=state.contacts.find(row=>row.id===resident.id||row.sourcePersonId===resident.id);
    people.push({id:resident.id,name:contact?.name??resident.name,candidateName:resident.name,
      identity:'常驻居民',tags:['常驻人物'],description:agenda.detail,
      x:anchor.x,z:anchor.z,locationId:agenda.locationId,pinned:true,color:0x859c6d,portraitId:contact?.portraitId??characterForPerson(resident.id),
      contactId:contact?.id??null,isMain:contact?.isMain??false});
  }
  // A same-city conversation can override ordinary routines, but cannot pull
  // someone back from a journey or out of an active appointment elsewhere.
  const encounterId = scene?.encounterId;
  const encounterLocationId = state.interior?.roomId ?? (scene ? sceneLocationId(scene.areaId) : state.locationId);
  // Only a resident who is in the protagonist's city can be called over.
  if (encounterId && !hidden.includes(encounterId) && !PROTAGONIST_PERSON_ID_LIST.includes(encounterId) &&
      !residentSocialAgendaPresence(state, encounterId) && !residentEncounterCityBlock(state, encounterId)) {
    const alreadyHere = people.some(person =>
      person.id === encounterId && isSameScenePlace(person, encounterLocationId, !!state.interior));
    if (!alreadyHere) {
      for (let index = people.length - 1; index >= 0; index--) {
        if (people[index]?.id === encounterId) people.splice(index, 1);
      }
      const temporary = residentEncounterPerson(encounterId, scene, state.interior, state.contacts);
      if (temporary) people.push(temporary);
    }
  }

  if (!state.protagonists) return people.filter(person => !isNpcUnderCourtRestriction(state,person.id,state.clock.day,state.clock.hour));
  // A formal summons supersedes other playable characters' ordinary scene
  // projection only while this hearing is live. Their saved personal position
  // and point-of-view are never overwritten by the court scene projection.
  const courtAttendees = new Set<ProtagonistId>();
  if (state.interior?.roomId === 'court-hearing' && trial?.fee) {
    for (const owner of otherProtagonists(activeProtagonist(state), state)) {
      const summoned = trial.fee.defendant === protagonistName(state, owner);
      const counsel = trial.fee.lawyer === owner;
      if (!summoned && !counsel) continue;
      courtAttendees.add(owner);
      const id = protagonistSceneId(owner), contact = protagonistContact(state.contacts, owner);
      people.push({
        id,protagonistId:owner,name:contact?.name ?? protagonistName(state, owner),
        candidateName:protagonistName(state, owner),identity:summoned?'被告当事人':'法律协助人员',
        tags:['法庭','主角',summoned?'被告':'协助'],
        description:summoned?'应诉并保留独立知情范围与人格立场。':'协助整理案卷与出庭论证。',
        x:summoned?2.4:-2.4,z:0.8,locationId:'court-hearing',pinned:true,color:0x859c6d,
        portraitId:contact?.portraitId ?? characterForPerson(id),
        contactId:contact?.id ?? null,isMain:true,
      });
    }
  }
  for (const owner of otherProtagonists(activeProtagonist(state), state)) {
    if (courtAttendees.has(owner)) continue;
    const personal = personState(state, owner);
    if (state.interior ? personal.interior?.roomId !== state.interior.roomId : !!personal.interior) continue;
    // A district can contain many doorsteps. Keep the other player on the radar, not in this conversation.
    if (!state.interior && state.locationId === personal.locationId && streetOrigin(state) !== streetOrigin(personal)) continue;
    const position = worldScenePosition(personal);
    if (!position) continue;
    const otherLocationId = personal.interior?.roomId ?? (personal.scene ? sceneLocationId(personal.scene.areaId) : personal.locationId);
    const id = protagonistSceneId(owner), contact = protagonistContact(state.contacts, owner);
    people.push({
      id, protagonistId: owner, name: contact?.name ?? protagonistName(state, owner), candidateName: protagonistName(state, owner),
      identity: '主角', tags: ['主角'], description: contact?.summary ?? '她正在这里。',
      x: position.x, z: position.z, locationId: otherLocationId, color: 0x859c6d,
      portraitId: contact?.portraitId ?? characterForPerson(id), contactId: contact?.id ?? null, isMain: true,
    });
  }
  return people.filter(person => !isNpcUnderCourtRestriction(state,person.id,state.clock.day,state.clock.hour));
}

/** Use the same live participants for the place panel, the floor plan and settlement. */
export function campusCourseQuote(state: WorldState, id: string, population?: readonly WorldScenePerson[]) {
  if (!courseAction(id)) return null;
  try {
    const peer = id === 'uni-group' ? worldSceneRoster(state, population ? [...population] : undefined)
      .find(({person,canTalk}) => canTalk && (person.tags.includes('大学生') || person.protagonistId || /同学|大学生/.test(person.identity))) : null;
    const task = prepareCoursework(state,id,peer?.person);
    return { task, label: task.record.kind === 'exam' ? task.label.split('，')[0] : task.label, reason: state.player.energy < Math.ceil(task.minutes / 6) ? '精力不足，先休息一会儿。' : null };
  } catch (error) { return { task:null, reason:error instanceof Error ? error.message : '当前无法参加。' }; }
}

/** Apply room-specific restrictions to the visible and executable action list. */
export function isInteriorInteractionAvailable(
  state: WorldState, interactionId: string, population?: readonly WorldScenePerson[], roomId = state.interior?.roomId,
): boolean {
  // A hosted visit grants the room, not the host's bed.
  if (roomId && homeRooms.has(roomId) && !canUseHomeBed(roomId, activeProtagonist(state)) &&
      getCampusInterior(roomId)?.interactions.some(item => item.id === interactionId && item.bedSleep)) return false;
  if (interactionId === sakikoPianoPractice.id) {
    return state.interior?.roomId === 'toyokawa-house' && activeProtagonist(state) === 'sakiko';
  }
  const workshop = campusWorkshops.find(w => w.id === interactionId);
  if (workshop) {
    const { session } = workshop, minute = state.clock.hour * 60 + state.clock.minute;
    return state.interior?.roomId === workshop.roomId && session.weekdays.includes(gameCalendar(state.clock.day).weekday)
      && minute >= session.start && minute + workshop.minutes <= session.end;
  }
  if (interactionId !== 'soyo-mother-chat') return true;
  return state.interior?.roomId === 'soyo-house' &&
    (population ?? worldScenePeople(state)).some(person =>
      person.id === 'nagasaki-mother' && isSameScenePlace(person, 'soyo-house', true));
}

/** Rendering, talk targeting and model context share the same saved population. */
export function worldSceneRoster(state: WorldState, population = worldScenePeople(state)) {
  const position = worldScenePosition(state);
  if (!position) return [];
  const locationId = state.interior?.roomId ?? (state.scene ? sceneLocationId(state.scene.areaId) : state.locationId);
  const seed = state.scene?.seed ?? 'novel-world-v1';
  return selectSceneRoster(population, position, !!state.interior, state.scene?.encounterId, {
    locationId, seed, clock: state.clock,
  });
}

export function worldSceneContext(state: WorldState) {
  const scene = getSceneContext(worldScenePresence(state), state.interior, state.contacts, state.clock, [], worldScenePeople(state));
  if (!scene) return null;
  return { ...scene, weather: weatherNarrative(resolveWeather(state)) };
}

/** Co-located protagonists share a location or room; still does not confer phone access without permission. */
export function protagonistsInTalkingRange(state: WorldState): (WorldScenePerson & { protagonistId: ProtagonistId })[] {
  return worldSceneRoster(state)
    .map(row => row.person)
    .filter((person): person is WorldScenePerson & { protagonistId: ProtagonistId } => !!person.protagonistId);
}

export interface WorldMapRadarPerson {
  person: WorldScenePerson;
  locationId: string;
  placeId: string;
  /** The mapped address can be a building even when person.locationId is a district or room. */
  atDoor?: boolean;
  atCurrentPlace: boolean;
  kind: 'person' | 'passerby';
  canTalk: boolean;
  distance: number;
  activity?: string;
}

// The directory can surface actual public activities, including unplanned free time.
// It must never turn a private itinerary into a remote radar marker.
const publicWorkplaces = new Set([EDOGAWA, CIRCLE_CAFE_ROOM_ID, 'ring-desk', 'clinic', 'legal-office']);
export function publicResidentSchedule(state: WorldState, id: string) {
  if (PROTAGONIST_PERSON_ID_LIST.includes(id) || state.scene?.encounterId === id ||
      isNpcUnderCourtRestriction(state, id, state.clock.day, state.clock.hour) ||
      residentSocialAgendaPresence(state, id) || activeOtherSideNpcLocation(state, id)) return;
  const slot = residentPresence(id, state.clock, state.npcProfessions?.people[id]?.majorId, state.weather);
  if (!slot?.available) return;
  const { locationId, activity } = slot;
  const university = universityRoomIndex.get(locationId);
  const onCampus = slot.district === 'campus' && (highSchoolAt(locationId) || (university && university.building.id !== 'uni-dorm'));
  if (slot.district !== 'outing' && !slot.anchorId && !onCampus && !publicWorkplaces.has(locationId) &&
      !(id === MARGO_CAFE_OWNER_ID && locationId === MARGO_CAFE_ROOM_ID)) return;
  return { locationId, activity, until:'until' in slot ? slot.until : undefined };
}

/** Keep indoor scene IDs (and therefore access) private to the scene. Only
 * residential subrooms collapse to their street number on the city map. */
function radarRoom(roomId: string) {
  const address = homeRoom(roomId)?.plan.address;
  return address && residentialDoor(address) ? address : roomId;
}

function radarStreet(view: Pick<PersonalState, 'locationId' | 'interior' | 'scene'>) {
  const locationId = view.interior ? radarRoom(view.interior.roomId) : streetOrigin(view);
  return { locationId, atDoor: !view.interior && !!residentialDoor(locationId) };
}

/** Map radar: full active-location roster plus known contacts & protagonists elsewhere.
 * Never exposes unacquainted strangers in remote districts or unarrived private itineraries.
 */
export function worldMapRadarPeople(state: WorldState): WorldMapRadarPerson[] {
  const currentLocationId = state.interior?.roomId ?? (state.scene ? sceneLocationId(state.scene.areaId) : state.locationId);
  const currentRoster = worldSceneRoster(state);
  const currentIds = new Set(currentRoster.map(row => row.person.id));
  const here = radarStreet(state);
  const district = getCampusInterior(currentLocationId)?.parentLocationId ?? currentLocationId;
  const result: WorldMapRadarPerson[] = currentRoster.map(({ person, distance, kind, canTalk }) => {
    // Outdoor rosters cover the whole district. Sharing it is not evidence
    // of sharing a doorstep. Indoor rosters and active encounters are local.
    const address = state.interior ? here
      : person.protagonistId ? radarStreet(personState(state, person.protagonistId))
      : person.id === state.scene?.encounterId ? here : { locationId: currentLocationId };
    return { person, ...address, placeId: district, atCurrentPlace: address.locationId === here.locationId,
      kind, canTalk, distance };
  });

  const seenRemote = new Set<string>();
  const resolveAnchorPoint = (anchorId?: string | null, locationId?: string | null) => {
    if (anchorId) {
      const anchor = scenePersonAnchors.find(a => a.id === anchorId);
      if (anchor) return { x: anchor.x, z: anchor.z, locationId: anchor.locationId };
    }
    if (locationId) {
      const room = getCampusInterior(locationId);
      if (room) return { x: room.entrance.x, z: room.entrance.z, locationId: room.id };
      const anchor = scenePersonAnchors.find(a => a.locationId === locationId);
      if (anchor) return { x: anchor.x, z: anchor.z, locationId: anchor.locationId };
      const landmark = sceneLandmarks.find(l => sceneLocationId(l.id) === locationId);
      if (landmark) return { x: landmark.x, z: landmark.z, locationId: sceneLocationId(landmark.id) };
    }
    return null;
  };

  if (state.protagonists) {
    const active = activeProtagonist(state);
    for (const owner of otherProtagonists(active, state)) {
      const id = protagonistSceneId(owner);
      seenRemote.add(id);
      if (currentIds.has(id)) continue;
      const personal = personState(state, owner);
      const room = personal.interior ? getCampusInterior(personal.interior.roomId) : null;
      const outdoorLoc = personal.scene ? sceneLocationId(personal.scene.areaId) : personal.locationId;
      const locationId = room ? room.id : outdoorLoc;
      const placeId = room ? room.parentLocationId : locationId;
      const pos = room ? room.entrance : worldScenePosition(personal) ?? resolveAnchorPoint(null, locationId);
      if (!pos) continue;
      const contact = protagonistContact(state.contacts, owner);
      result.push({
        person: {
          id, protagonistId: owner,
          name: contact?.name ?? protagonistName(state, owner),
          candidateName: protagonistName(state, owner),
          identity: '主角', tags: ['主角'],
          description: contact?.summary ?? '她正在这里。',
          x: pos.x, z: pos.z, locationId,
          color: 0x859c6d, portraitId: contact?.portraitId ?? characterForPerson(id),
          contactId: contact?.id ?? null, isMain: true,
        },
        ...radarStreet(personal), placeId, atCurrentPlace: false, kind: 'person', canTalk: false, distance: 0,
      });
    }
  }

  const activeOwner = state.protagonists ? activeProtagonist(state) : 'soyo';
  const acceptedInviteTargets = new Set(
    (state.protagonists?.socialInvitations ?? [])
      .filter(inv => inv.status === 'accepted' && inv.owner === activeOwner)
      .map(inv => state.contacts.find(c => c.id === inv.targetId || c.sourcePersonId === inv.targetId)?.sourcePersonId ?? inv.targetId),
  );
  const trackedIds = new Set<string>();
  for (const contact of state.contacts) {
    const pid = contact.sourcePersonId ?? contact.id;
    if (pid) trackedIds.add(pid);
  }
  for (const pid of acceptedInviteTargets) trackedIds.add(pid);

  for (const targetId of trackedIds) {
    if (seenRemote.has(targetId) || currentIds.has(targetId)) continue;
    if (state.protagonists && (PROTAGONIST_PERSON_ID_LIST.includes(targetId) || targetId.startsWith('protagonist-'))) continue;
    if (isNpcUnderCourtRestriction(state, targetId, state.clock.day, state.clock.hour)) continue;
    seenRemote.add(targetId);

    const contact = state.contacts.find(c => c.sourcePersonId === targetId || c.id === targetId);
    const resident = allResidentCast.find(r => r.id === targetId);
    if (resident) {
      const agenda = state.protagonists ? residentSocialAgendaPresence(state, resident.id) : null;
      if (agenda && agenda.phase !== 'present') continue;
      let locationId: string | null = null;
      let pt: { x: number; z: number } | null = null;
      let description = contact?.summary ?? resident.publicProfile;
      let activity: string | undefined;
      if (agenda?.phase === 'present') {
        if (!contact && !acceptedInviteTargets.has(resident.id)) continue;
        locationId = agenda.locationId;
        pt = resolveAnchorPoint(null, locationId);
        description = agenda.detail;
      } else if (contact) {
        const override = activeOtherSideNpcLocation(state, resident.id);
        const scheduled = residentPresence(resident.id, state.clock, state.npcProfessions?.people[resident.id]?.majorId, state.weather);
        if (override) {
          locationId = override.locationId;
          pt = resolveAnchorPoint(null, override.locationId);
          description = override.status;
        } else if (scheduled?.available && !('flexible' in scheduled && scheduled.flexible && scheduled.district!=='outing')) {
          locationId = scheduled.locationId;
          pt = resolveAnchorPoint(scheduled.anchorId, scheduled.locationId);
          activity = scheduled.activity;
        }
      }
      if (!locationId || !pt) continue;
      if (state.interior ? locationId === state.interior.roomId : locationId === currentLocationId) continue;
      const room = getCampusInterior(locationId);
      const placeId = room ? room.parentLocationId : locationId;
      result.push({
        person: {
          id: resident.id, name: contact?.name ?? resident.name, candidateName: resident.name,
          identity: '常驻居民', tags: ['常驻人物'], description,
          x: pt.x, z: pt.z, locationId, color: 0x859c6d,
          portraitId: contact?.portraitId ?? characterForPerson(resident.id),
          contactId: contact?.id ?? null, isMain: contact?.isMain ?? true,
        },
        locationId: radarRoom(locationId), placeId, atCurrentPlace: false, kind: 'person', canTalk: false, distance: 0, activity,
      });
      continue;
    }

    const story = state.npcWorld?.npcs.find(npc => npc.npcId === targetId);
    if (story && contact) {
      const spot = story.presence;
      if (!spot || spot.until <= gameMinute(state) || spot.locationId === currentLocationId || isPrivateHotelRoom(spot.locationId)) continue;
      const room = getCampusInterior(spot.locationId);
      const point = room?.entrance ?? spot;
      result.push({
        person: {
          id: targetId, name: contact.name, candidateName: story.definition.name,
          identity: story.definition.identity, tags: ['剧情人物'], description: story.definition.description,
          x: point.x, z: point.z, locationId: spot.locationId, color: 0x8a7f99,
          portraitId: contact.portraitId, contactId: contact.id, isMain: contact.isMain,
        },
        locationId: spot.locationId, placeId: room?.parentLocationId ?? spot.locationId,
        atCurrentPlace: false, kind: 'person', canTalk: false, distance: 0,
      });
      continue;
    }

    if (contact?.sourcePersonId?.startsWith('ped-')) {
      const anchor = scenePersonAnchors.find(a => contact.sourcePersonId!.endsWith('-' + a.id));
      if (!anchor || (!state.interior && anchor.locationId === currentLocationId)) continue;
      result.push({
        person: {
          id: contact.sourcePersonId, name: contact.name, candidateName: contact.name,
          identity: contact.tag || '认识的路人', tags: ['联系人'], description: contact.summary,
          x: anchor.x, z: anchor.z, locationId: anchor.locationId, color: 0x859c6d,
          portraitId: contact.portraitId, contactId: contact.id, isMain: contact.isMain,
        },
        locationId: anchor.locationId, placeId: anchor.locationId,
        atCurrentPlace: false, kind: 'person', canTalk: false, distance: 0,
      });
    }
  }

  return result;
}
