import { coastalStops, coastalTransfer } from './shikine';
import { estate } from './tsurumaki-estate';
import { awardTalent, editTalents, parseTalents, freshTalents } from './talent-state';
import { projectReceipt, syncTalents, notifyTalentChanges, useTalent, recordExcerpt, registerCampusWork, completeCompanionship } from './talent-world';
import { exerciseDelta, finishTraining, morningRefund, movingEnergy, rememberTrip, restEffects, studyExtra, transitSaving, useToday, validStudyExtra, walkTime, weatherCost } from './talent-effects';
import { RETIRED_CAMPUS_ID, savedPortrait } from './legacy-campus';
import { parseLeisure, planLeisure } from './leisure';
import { hotelForRoom, type Hotel } from './hotels';
import { BED_SLEEP_ID, bedSleepEnergyCeiling, bedSleepQuote, LONG_SLEEP_MINUTES, MAX_SLEEP_MINUTES, MIN_SLEEP_MINUTES } from './bed-sleep';
import { activeHotelStay, applyHotelDesk, hotelActivityBlocked, hotelForService, HOTEL_WALK_MINUTES, isHotelGuestRoom, isPrivateHotelRoom, parseLodging } from './lodging';
import { EDOGAWA, SOYO_BASS, isGiftInstrument, changeInstrument, inventoryInstrument, parseBass, shopIsOpen, workshopQuote } from './edogawa';
import { AFTER_RAIN_WALK_MULTIPLIER, advanceBookReading, getBook, parseBookReading, rainReadingWalkDiscount } from './book-reading';
import { weekMinuteLabel, weekWindow, type WeekSkipPreview } from './week-skip';
import { normalizeTurnSummary } from './turn-summary';
import { furnishingRooms, relocatedHomeActivities, studioPracticeId, isHygieneInteraction } from './home-room-activities';
import { highSchoolAt, highSchoolStudy, schoolRoomById, schoolCorridors } from './high-schools';
import { SOYO_HOME, SOYO_FOYER, homeRoom, homeFloorRoute, isHiddenHomeRoom, sameHome } from './home-floor-plan';
import { hereResidentialDoor, residentialDoorLabel, sameBuildingPassage, streetOrigin } from './residential-doors';
import { isSnapScene, OPTIONAL_APPS, PHOTO_LIMIT, isTikTokClip, TIKTOK_MINUTES, TIKTOK_STRESS_RELIEF } from './handset-store';
import { campusActivityEffects, universityRoomIndex } from './university-campus';
import { courseAction, campusPracticeSubject, independentStudySubject, isCampusStudyActivity, readCoursework } from './university-coursework';
import { PHONE_EVENT_LISTINGS } from './phone-events';
import { hasTokyoTaxiCurb, TOKYO_TRAM_WAIT_MINUTES, planTokyoTram, tokyoStreetWalkMinutes, tokyoWalkRestriction } from './tokyo-mobility';
import { quoteTokyoTaxi } from './tokyo-taxi';
import { budokan } from './budokan';
import { marketStreet } from './market-street';
import { fortuneKiosk } from './fortune-kiosk-data';
import { fortuneKioskCommand, parseFortuneKiosk } from './fortune-kiosk';
import { savedOutingLocation } from './legacy-outing-places';
import { parseSavedInnerThoughts } from './inner-thoughts';
import { parseSavedTurnSummary } from './turn-summary';
import { GYM_ID, TRAINING_DAYS_REQUIRED, TRAINING_EXPOSURE_MULTIPLIER, TRAINING_TRAVEL_MULTIPLIER, gymTrainingProgress, parseGymTraining, recordGymTraining } from './neighborhood-gym';
import { academicEquipment, bicycleEquipped, canEquipItem, equipmentCatalog, equipmentProfile, ensurePersonalBelongings, getEquipmentItem, historicalAcademicMultiplier, isEquipmentSlot, r27et1Equipped, setEquipment, setEquipmentSlot, studyPointsWithEquipment, R27ET1_STUDY_BONUS, validatePersonalEquipment } from './equipment';
import type { ProtagonistId } from './dual-protagonists';
import { createInitialLivehouse, reconcileEstablishedBands, parseLivehouseState, validateLivehouseLinks, prepareLivehouseInteraction, syncPerformanceCalendars, livehouseReceipt } from './livehouse';
import { applyNpcPhoneCommand, groupUnread, commitNpcDialogue, ownPhoneGroups, npcMeetingAtEncounter, recordNpcMeetings, recordStoryTexts, seedOpeningPhone, type NpcMeeting } from './npc-phone';
import { openingNetworkPosts } from './network-posts';
import { addCustomProtagonist, enabledProtagonists, protagonistSlots, protagonistName, activeProtagonist, enableProtagonists, settleEquippedReading, applyPartyTransfer, applyStoryTransferLegs, finishPersonalChange, notifyNewPersonalSpirits, gameMinute, legacyView, otherProtagonists, parseProtagonists, personState, protagonistNames, reduceProtagonistAction } from './protagonist-world';
import { applyCardTransaction, FICTIONAL_CARDS, PROTAGONISTS, isProtagonistId } from './dual-protagonists';
import { initializeBackgroundLife } from './background-life';
import { createWeeklyMemory } from './weekly-memory';
import { settleStockWorld } from './stock-world';
import { hygieneProgress, parseHygiene, recordHygiene } from './hygiene';
import { commitStrategyCommand, projectReadingSpirits, projectTrainingSpirits, projectHygieneSpirits, projectFortuneSpirits } from './strategy-world';
import { commitSocietyCommand } from './society-world';
import { campusCourseQuote, hostedHomeVisit, isInteriorInteractionAvailable, protagonistSceneId, residentEncounterCityBlock, worldScenePeople, worldScenePosition, worldScenePresence, worldSceneRoster } from './world-presence';
import { adjustedAffinity, availablePromotion, isConfessionStatus } from './affinity-tiers';
import { applyConfession } from './confession';
import { soyoInitialContacts } from './initial-contacts';
import { protagonistOpening, protagonistOpeningJournal } from './viewpoint-openings';
import { applyWeeklySummary, captureNewJournalEvidence, recordWeeklyStory, settleWeeklyMemory } from './weekly-memory';
import { recordProtagonistNarrative } from './protagonist-narrative';
import { commitOtherSideEvents } from './other-side';
import type { AcademicState, GeneratedStory, InteriorPresence, Location, PlayerState, ScenePresence, StoryAction, TransitState, WorldAction, WorldState, InteractionEventRateState } from '../frontend/types';
import { INTERACTION_EVENT_HISTORY_LIMIT } from './interaction-event-rate';
import { parseAutonomousSmsState } from './autonomous-sms';
import { applyMargoCafeGift, parseMargoCafeState } from './margo-cafe';
import { CAFE_EMMA_DRINK_ID, EMMA_CAFE_SERVING_TEXT, getCafePurchaseQuote, rememberCafeSpecial } from './margo-cafe-menu';
import { MARGO_CAFE_LOCATION_ID, MARGO_CAFE_ROOM_ID } from './margo-cafe-venue';
import { previousUniversityArea, sceneAreas, sceneLandmarks } from '../frontend/scene-layout';
import { historicalToYen, TOKYO_MONEY_FACTOR } from './tokyo-world';
import { getSceneArea, getScenePeople, getInteriorPeopleForValidation, isSameScenePlace, sceneEnvironments, sceneLocationId } from './scene-context';
import { STORY_OUTPUT_LIMITS, validateGeneratedStory } from './story-protocol';
import { sakikoPianoPractice, soyoBassPractice, BASS_SCORE_THEORY_POINTS, bedRestOptions, novelScenePlaces, canManageLivehouseAndBand, getCampusInterior, getInteriorActivity, getInteriorMovementWorld, getMlmWorkBlockedReason, getStudyEnergyCost, isStudyInteraction, studyDurationOptions, INTERIOR_ENTRANCE_RANGE, INTERIOR_INTERACTION_RANGE } from './campus-interiors';
import { isScenePositionWalkable } from '../frontend/scene-movement';
import { createTransitState, getBoardingStop, getTransitRoutes, isFarTransitLocation, busMapDistance, nearbyTokyoBusStop, planBusJourney, selectTravelVehicle, transitStops, transitVehicles, TRANSIT_SEQUENCE_LIMIT } from './transit';
import { advancePlayerNutrition, getConvenienceShelfItem, getInventoryCatalog, getPurchaseQuote, getStoreItem, getUseItemQuote, initialPlayerNeeds, INVENTORY_ITEM_LIMIT, R27ET1_ITEM_ID } from './convenience-store';
import { parseTableMeals } from './table-meal';
import { applyCookingBegin, applyCookingCancel, applyCookingSettle, parseCookingState } from './cooking';
import { adjustEnergy, energyDifference, energyUnits } from './energy';
import { applyOutdoorHealth, applyWeatherForElapsedDays, dailyEnergyAfter, exposureSeed, outdoorEnergyDrain, outdoorHealthExposure, resolveWeather, weatherForDay, type WeatherState, isWeatherId } from './weather';
import { applySocialSkillTurn, socialSkillQuote } from './social-skills';
import { narrativeMessageId, narrativeOperationId, protagonistHomeRooms, recordSocialInvitations } from './natural-interactions';
import { applySocialAgendaActions, acknowledgeAgendaNarration } from './social-agenda';
import { getActivityEffects, type ActivityKind } from './activity-effects';
import { quoteStudyEfficiency, recordStudyEfficiency, studyEfficiency, studyEfficiencyAtEnd, studyEfficiencyPoints, studyEfficiencyReceipt, STUDY_EFFICIENCY_MIN, STUDY_EXHAUSTED } from './study-efficiency';
import { academicMajors, bookReadingVenueAt, getAcademicMajor, getAcademicSubject, getAcademicSubjectById, getAcademicStudyQuote, MAX_ACADEMIC_POINTS } from './academics';
import { timedTravelClosure, getCourtClosureReason, COURT_OBSERVE_ID, COURT_OBSERVE_MAX_MINUTES, courtObservationKnowledgeCap, courtObservationServiceForMinutes, getLocationServiceQuote, getLocationStatus, getTakeawayQuote, locationServiceCatalog } from './location-services';
import { isCircleVenueRoom } from './circle-venue';
import { RING_ENTRANCE_ID } from './ring-venue';
import { internationalPlaces, travelLocalClock, isOverseasLocation, hanedaWalkApproachIds, hanedaWalkLeg, internationalLeg, isInternationalLocation, parseCaliforniaState, PRO200_CLAIM_SERVICE_ID, PRO200_RESELL_SERVICE_ID, PRO200_GAME_ITEM_ID } from './california';
import { beijingPlaces, beijingTravelLeg, isBeijingLocation } from './beijing';
import { FULL_RESET_ITEM_ID, PRO500_ITEM_ID, MYSTERY_GIFT_RESET_COUNT, mysteryVisitorPresent, parseMysteryVisitorState,
  secondMysteryVisitorPresent, completeMysteryOfficeVisit, MAX20X_ITEM_ID, KYC_ITEM_ID, LAST_DECISION_ITEM_ID } from './mystery-visitor';
import { storyActionFingerprint, storyParticipant, validateStoryActions } from './story-actions';
import { emptyNpcWorld, addToNpcBag, adoptNpcStoryItem, npcBagItem, npcBagOwner, parseNpcWorld, placeStoryNpc, takeFromNpcBag } from './npc-world';
import { CONTACT_PROFILE_LIMITS, isCharacterPortraitId, legacyCharacterProfile, validateContactProfileInput } from './characters';
import { parseNovelDialogue } from '../frontend/novel-dialogue';
import { detectIllnessTransition, getIllnessDebuffs } from './illness';
import { initialLawCareer, parseLawCareerState, quoteLawCase, settleLawCase } from './law-career';
import { activeProtagonistId, getGameWeek, parseFengjinClinicState, recordFengjinCounseling } from './fengjin-clinic';
import { playBass, settleBassPractice, settleInstrumentPractice } from './bass-practice';
import { applyLivehouseVisit, parseLivehouseVisit } from './livehouse-visit';
import { initialNpcProfessions, parseNpcProfessions } from './npc-professions';
import { initialCourtroom, parseCourtroom, courtAction, courtStoryAction, abandonTrialOnSwitch, deliverCourtRecap, isCourtInSession, acknowledgeCourtTransfers } from './courtroom';
import { acknowledgeWorldChronicle, parseWorldChronicleState } from './world-chronicle';
import { parseStoryItemCatalog } from './story-items';
import { residentById } from './npc-cast';
import { sceneGiftOffers } from './scene-gifts';
import { acknowledgeNpcGiftDaily, parseNpcGiftDailyState } from './npc-gift-traits';
import { STORY_RECORD_LIMIT, retainStoryHistory } from './story-history';
import { parseWardrobeState, wardrobeCategory, commitWardrobeUpdates, seedWardrobe } from './wardrobe-state';
import { live2dPack } from './live2d-pack';

/** Bounded P0/P1 save format. */
export const STATE_LIMITS = { journal: 100, story: STORY_RECORD_LIMIT, phone: 200, ...STORY_OUTPUT_LIMITS } as const;
/** Every outdoor place on the local sandtable. Gate, library, cafe, dorm,
 * teaching and the bus stop keep the primary labels; the remaining existing
 * places use compact numbered markers. */
export const mapLocations: Location[] = [
  { id: 'gate', name: '校园南门', subtitle: '城市与校园的交界', description: sceneEnvironments['south-gate'], x: 46, y: 75 },
  { id: 'library', name: '图书馆', subtitle: '图书馆外的前庭', description: sceneEnvironments.library, x: 36, y: 28 },
  { id: 'cafe', name: '街角咖啡店', subtitle: '校园咖啡店外的露台', description: sceneEnvironments['campus-cafe'], x: 76, y: 64 },
  { id: 'dorm', name: '学生公寓', subtitle: '公寓外的宿舍院落', description: sceneEnvironments.residences, x: 70, y: 23 },
  { id: 'teaching', name: '教学楼', subtitle: '教学楼外的广场', description: sceneEnvironments.teaching, x: 48, y: 13 },
  { id: 'sports', name: '运动场', subtitle: '跑道、球场与看台', description: sceneEnvironments.sports, x: 46, y: -11 },
  { id: 'junction', name: '南门十字路口', subtitle: '斑马线、交通灯与商铺', description: sceneEnvironments.junction, x: 0, y: 48 },
  { id: 'construction-site', name: '建设工地', subtitle: '南门街区 · 临时工集合点', description: sceneEnvironments['construction-site'], x: -52, y: 62 },
  { id: 'bookshop', name: '街角书店', subtitle: '书店门前的橱窗', description: sceneEnvironments.bookshop, x: -22, y: 56.5 },
  { id: 'convenience', name: '便利店', subtitle: '便利店门前', description: sceneEnvironments.convenience, x: 21, y: 56.5 },
  { id: 'street-cafe', name: '街边咖啡馆', subtitle: '街边露台', description: sceneEnvironments['street-cafe'], x: 48, y: 56.5 },
  { id: 'pocket-park', name: '口袋公园', subtitle: '步道、长椅与小喷泉', description: sceneEnvironments['pocket-park'], x: 37, y: 80 },
  { id: 'courthouse', name: '审判法庭', subtitle: '民事与刑事案件 · 公开入口', description: sceneEnvironments.courthouse, x: -20, y: 94 },
  { id: 'bus-stop', name: '南门交通站', subtitle: '候车棚与公交线路入口', description: sceneEnvironments['bus-stop'], x: 47, y: 39.5 },
];
export const locations: Location[] = [
  ...mapLocations,
  ...sceneAreas.filter(area => !mapLocations.some(location => location.id === sceneLocationId(area.id))).map(area => ({
    id: area.id, name: area.label, subtitle: '户外步行区域', description: sceneEnvironments[area.id],
    x: (area.minX + area.maxX) / 2, y: (area.minZ + area.maxZ) / 2,
  })),
  ...novelScenePlaces.map(room => ({ id: room.id, name: room.label, subtitle: room.outdoors ? '户外地点' : '室内地点', description: room.description, x: room.entrance.x, y: room.entrance.z })),
  ...[...internationalPlaces,...coastalStops].map(place => ({ ...place, x: 0, y: 0 })),
  ...beijingPlaces.map(place => ({ ...place, x: 0, y: 0 })),
];

/** Navigation remains limited to existing, reachable landmarks and authored rooms. */
export interface NovelDestination {
  id: string;
  name: string;
  description: string;
  kind: 'outdoor' | 'interior';
  parentLocationId?: string;
}
export const novelDestinations: readonly NovelDestination[] = [
  ...sceneLandmarks.map(landmark => {
    const location = locations.find(item => item.id === sceneLocationId(landmark.id))!;
    return { id: location.id, name: location.name, description: location.description, kind: 'outdoor' as const };
  }),
  ...novelScenePlaces.filter(room => room.id !== 'court-hearing').map(room => ({ id: room.id, name: room.label, description: room.description, kind: room.outdoors ? 'outdoor' as const : 'interior' as const, parentLocationId: room.parentLocationId })),
  ...[...internationalPlaces,...coastalStops].map(place => ({ id: place.id, name: place.name, description: place.description, kind: 'outdoor' as const })),
  ...beijingPlaces.map(place => ({ id: place.id, name: place.name, description: place.description, kind: 'outdoor' as const })),
];

export interface NovelTravelQuote {
  minutes: number;
  baseEnergyCost: number;
  baseEnergyMultiplier: 0.1;
  conditionMultiplier: number;
  calculatedEnergyCost: number;
  regularTraining?: true;
  rainReadingDiscount?: true;
  airportWalk?: true;
  stopWalkMinutes?: number;
  mobility?: { mode: 'tram' | 'trail'; walkingMinutes: number; transfers: number; label: string };
  energyCost: number;
  foodEnergyCost: number;
  satietyCost: number;
  fare: number;
  rides: { vehicleId: string; fromStopId: string; toStopId: string; minutes: number; fare: number }[];
  /** Road events on the walked stretch; their extra minutes are already part of `minutes`. */
  events: NonNullable<RouteOutlook['event']>[];
  alreadyThere: boolean;
  blockedReason: string | null;
}

function travelVehicle(locationId: string, destinationId: string, requested?: string): string {
  const origin = getCampusInterior(locationId)?.parentLocationId ?? locationId;
  const destination = getCampusInterior(destinationId)?.parentLocationId ?? destinationId;
  return selectTravelVehicle(origin, destination, requested);
}

/** Settle local rail and marked footpaths with the same quote used by the map. */
function planTokyoLocal(state: WorldState, locationId: string, mode: 'tram' | 'trail', authority?: WorldState,
  owner = activeProtagonistId(state, authority)) {
  let next = parseStateCore(state, true);
  const departure = { ...next.player };
  const conditionMultiplier = Math.round(Math.max(.5, Math.min(1.5, (350 - departure.health - departure.satiety + departure.stress) / 300))
    * getIllnessDebuffs(departure).travelEnergyMultiplier * 100) / 100;
  const quote: NovelTravelQuote = { minutes: 0, baseEnergyCost: 0, baseEnergyMultiplier: .1, conditionMultiplier,
    calculatedEnergyCost: 0, energyCost: 0, foodEnergyCost: 0, satietyCost: 0, fare: 0, rides: [], events: [],
    alreadyThere: false, blockedReason: null };
  try {
    if (hotelForRoom(state.locationId) || hotelForRoom(locationId)) throw new Error('旅馆与车站或机场之间请步行。');
    if (isHiddenHomeRoom(locationId) || sameHome(state.interior?.roomId, locationId)) throw new Error('室内房间之间请步行。');
    const from = streetOrigin(state);
    if (from === locationId) { quote.alreadyThere = true; return { next, quote }; }
    if (locationId === 'court-hearing' || !novelDestinations.some(dest => dest.id === locationId))
      throw new Error('不存在可直接到达的地图目的地。');
    const restriction = tokyoWalkRestriction(from, locationId);
    if (restriction && (!restriction.canWalk || mode === 'tram')) throw new Error(restriction.message);
    const trip = mode === 'tram' ? planTokyoTram(from, locationId) : null;
    if (mode === 'trail' && !restriction?.canWalk || mode === 'tram' && !trip)
      throw new Error(mode === 'tram' ? '附近没有可用的轻轨联程。' : '这两个地点不在同一条专用步道上。');
    const savedTransfer=trip?transitSaving(state,TOKYO_TRAM_WAIT_MINUTES):0;
    const walkingMinutes = trip ? trip.walkMinutes : walkTime(state,from,locationId,restriction!.minutes);
    const minutes = trip ? trip.minutes-savedTransfer : walkingMinutes;
    if(savedTransfer)useToday(next,'transfer');
    quote.fare = trip?.fare ?? 0; quote.minutes = minutes;
    quote.mobility = { mode, walkingMinutes, transfers: trip?.transfers ?? 0,
      label: trip ? `${trip.from.name} → ${trip.to.name}` : restriction!.name };
    if (trip) quote.rides = trip.legs.map((leg,i) => ({ vehicleId: leg.line, fromStopId: leg.from, toStopId: leg.to,
      minutes: leg.minutes, fare: i === 0 ? trip.fare : 0 }));
    const fit = gymTrainingProgress(state, owner).active;
    if (walkingMinutes && fit) quote.regularTraining = true;
    const raw = walkingMinutes * (mode === 'trail' ? .18 : STREET_WALK_ENERGY);
    quote.baseEnergyCost = raw * 10;
    const weatherId = resolveWeather(state).id;
    const afterRain = !trip && walkingMinutes > 0 && rainReadingWalkDiscount(state, gameMinute(state), weatherId);
    if (afterRain) quote.rainReadingDiscount = true;
    quote.calculatedEnergyCost = walkingMinutes ? Math.round((raw * conditionMultiplier + weatherCost(state,weatherId,outdoorEnergyDrain(weatherId)))
      * (fit ? TRAINING_TRAVEL_MULTIPLIER : 1) * (afterRain ? AFTER_RAIN_WALK_MULTIPLIER : 1) * 100) / 100 : 0;
    quote.calculatedEnergyCost=movingEnergy(state,quote.calculatedEnergyCost,walkingMinutes);
    quote.energyCost = quote.calculatedEnergyCost;
    if (departure.balance < quote.fare) throw new Error(`余额不足，本次轻轨需要 ${quote.fare} 日元。`);
    if (energyUnits(departure.energy) < energyUnits(quote.energyCost)) throw new Error('精力不足');
    const room = getCampusInterior(locationId);
    const target = room?.parentLocationId ?? locationId;
    const stop = transitStops.find(s => s.locationId === target);
    const point = stop ?? sceneLandmarks.find(l => sceneLocationId(l.id) === target);
    if (!point) throw new Error('此地点没有可用的到达位置。');
    const seed = next.scene?.seed ?? 'novel-world-v1';
    next.interior = null;
    advance(next, minutes);
    const closed = timedTravelClosure(locationId, next.clock);
    if (closed) throw new Error(closed);
    next.scene = { ...sceneCoordinates(point.x, point.z, stop?.yaw ?? 0), seed, encounterId: null };
    next.locationId = target;
    if (room) {
      next.scene = { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw), seed, encounterId: null };
      if (!room.privateHome) next = reduceLegacyState(next, {type:'enter_interior',roomId:room.id}, authority, owner);
    }
    quote.foodEnergyCost = departure.foodEnergy - next.player.foodEnergy;
    quote.satietyCost = departure.satiety - next.player.satiety;
    next.player = { ...next.player, balance:departure.balance - quote.fare,
      energy:dailyEnergyAfter(adjustEnergy(departure.energy,-quote.energyCost),state.clock.day,next.clock.day) };
    if (walkingMinutes) {
      const exposed = applyOutdoorHealth(next.player, outdoorHealthExposure(resolveWeather(state),
        exposureSeed(state.clock, 'travel', `${from}>${locationId}`), fit ? TRAINING_EXPOSURE_MULTIPLIER : 1));
      next.player = exposed.player;
      if(exposed.log)note(next,exposed.log);
    }
    const destination = room?.privateHome ? residentialDoorLabel(room) : novelDestinations.find(d => d.id === locationId)!.name;
    const description = trip ? `搭乘轻轨${[...new Set(trip.legs.map(l=>l.line))].join('、')}，${trip.transfers ? `换乘 ${trip.transfers} 次，` : ''}车费 ¥${quote.fare}`
      : `沿${restriction!.name}步行，没有花车费`;
    note(next, `${description}，耗时 ${quote.minutes} 分钟，抵达${destination}。`, undefined,
      trip ? { tram: { from: trip.from.name, to: trip.to.name, departureHour: state.clock.hour, weather: resolveWeather(state).id } } : undefined);
  } catch (error) {
    quote.blockedReason = error instanceof Error ? error.message : '无法规划本次出行。';
  }
  return {next,quote};
}

/** A residence pin or its actual street entrance, not the center of the shared district. */
function airportWalkFrom(state: WorldState, destination: string) {
  if (destination !== 'haneda-airport') return null;
  const origin = state.interior?.roomId ?? state.locationId;
  const direct = hanedaWalkLeg(origin,destination);
  if (direct || state.interior || !state.scene) return direct;
  const current = state.scene;
  const entrance = hanedaWalkApproachIds.find(id => {
    const room = getCampusInterior(id);
    return room?.parentLocationId === state.locationId
      && Math.hypot(current.x - room.entrance.x, current.z - room.entrance.z) <= 8;
  });
  return entrance ? hanedaWalkLeg(entrance,destination) : null;
}

/** Both preview and commit execute the same deterministic plan on a private clone. */
type HotelPosition = Pick<WorldState, 'locationId' | 'interior' | 'scene'>;

/** Overseas stops use no Tokyo street coordinates. Never synthesize a Tokyo return position. */
function hotelLobby(person: HotelPosition, hotel: Hotel): void {
  const room = getCampusInterior(hotel.lobbyId)!;
  person.locationId = room.id;
  person.scene = null;
  person.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
}

function enforceGuestAccess(state: WorldState, person: HotelPosition, owner: ProtagonistId): void {
  const hotel = hotelForRoom(person.locationId);
  if (hotel && person.locationId !== hotel.lobbyId && !activeHotelStay(state, hotel.id, owner)) hotelLobby(person, hotel);
}

function walkHotelEntrance(next: WorldState, hotel: Hotel, entering: boolean): void {
  if (entering && (next.interior || next.locationId !== hotel.locationId))
    throw new Error(`请先前往${locations.find(place => place.id === hotel.locationId)!.name}。`);
  advance(next, HOTEL_WALK_MINUTES);
  if (entering) hotelLobby(next, hotel);
  else {
    next.interior = null;
    next.scene = hotel.id === 'hotel-lune'
      ? { ...sceneCoordinates(165, 140, 0), seed: 'novel-world-v1', encounterId: null } : null;
    next.locationId = hotel.locationId;
  }
  const destination = entering ? hotel.name + '前台' : locations.find(place => place.id === hotel.locationId)!.name;
  note(next, `步行 ${HOTEL_WALK_MINUTES} 分钟，抵达${destination}。`);
}

function planNovelTravel(state: WorldState, locationId: string, vehicleId: string, authority?: WorldState, allowTraining = true,
  owner = activeProtagonistId(state, authority), checkOpening = true) {
  let next = parseStateCore(state, true);
  const departure = { ...next.player };
  // Capture conditions before any leg consumes nutrition. The rational form
  // also gives exact rounding at half-cent boundaries without float drift.
  const debuffs = getIllnessDebuffs(departure);
  const conditionNumerator = Math.min(450, Math.max(150, 350 - departure.health - departure.satiety + departure.stress));
  const conditionMultiplier = Math.round((conditionNumerator / 300) * debuffs.travelEnergyMultiplier * 100) / 100;
  const quote: NovelTravelQuote = { minutes: 0, baseEnergyCost: 0, baseEnergyMultiplier: 0.1, conditionMultiplier, calculatedEnergyCost: 0, energyCost: 0, foodEnergyCost: 0, satietyCost: 0, fare: 0, rides: [], events: [], alreadyThere: false, blockedReason: null };
  const fromRoom = next.interior?.roomId;
  const fromHotel = hotelForRoom(fromRoom), toHotel = hotelForRoom(locationId);
  const stay = activeHotelStay(next, undefined, owner);
  if (toHotel && locationId !== toHotel.lobbyId && stay?.hotelId !== toHotel.id)
    return { next, quote: { ...quote, blockedReason: '请先到旅馆前台办理入住。' } };
  if (fromRoom && fromRoom === locationId) return { next, quote: { ...quote, alreadyThere: true } };
  if (fromRoom && sameHome(fromRoom, locationId)) {
    const visit = hostedHomeVisit(authority?.protagonists ? { ...next, protagonists: authority.protagonists } : next);
    if (!homeFloorRoute(fromRoom, locationId, owner, stay?.hotelId, visit)) {
      quote.blockedReason = visit?.get(locationId)
        ?? (homeRoom(locationId)?.room.name.includes('卧') ? '这里是私人卧室。' : '无法经过私人空间。');
      return { next, quote };
    }
    const room = getCampusInterior(locationId)!;
    next.locationId = room.id;
    next.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
    if (next.scene) next.scene.encounterId = null;
    if (universityRoomIndex.has(locationId) || schoolRoomById.has(locationId) || schoolCorridors.has(locationId)) {
      quote.minutes = homeRoom(fromRoom)?.floor === homeRoom(locationId)?.floor ? 1 : 2;
      advance(next, quote.minutes);
      quote.foodEnergyCost = departure.foodEnergy - next.player.foodEnergy;
      quote.satietyCost = departure.satiety - next.player.satiety;
    }
    note(next, `走到${room.label}。`);
    return { next, quote };
  }
  // An authored door inside the same building is not a street journey. A
  // private rear dwelling still requires the player to open its own door.
  if (sameBuildingPassage(streetOrigin(next), locationId)) {
    const room = getCampusInterior(locationId)!;
    next.interior = null;
    next.locationId = room.parentLocationId;
    next.scene = { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw),
      seed: next.scene?.seed ?? 'novel-world-v1', encounterId: null };
    if (room.privateHome) note(next, '走到' + residentialDoorLabel(room) + '。');
    else {
      try { next = reduceLegacyState(next, { type: 'enter_interior', roomId: room.id }, authority, owner); }
      catch (error) { quote.blockedReason = error instanceof Error ? error.message : '无法通过这扇门。'; }
    }
    return { next, quote };
  }
  if (!fromHotel && toHotel?.id === 'hotel-lune' && locationId === toHotel.lobbyId &&
      (next.interior || next.locationId !== toHotel.locationId)) {
    const leg: { next: WorldState; quote: NovelTravelQuote } = planNovelTravel(state, toHotel.locationId, vehicleId, authority, allowTraining, owner, checkOpening);
    if (!leg.quote.blockedReason) {
      walkHotelEntrance(leg.next, toHotel, true);
      leg.quote.minutes += HOTEL_WALK_MINUTES;
      leg.quote.alreadyThere = false;
      leg.quote.foodEnergyCost = departure.foodEnergy - leg.next.player.foodEnergy;
      leg.quote.satietyCost = departure.satiety - leg.next.player.satiety;
    }
    return leg;
  }
  if (fromHotel || toHotel) {
    const hotel = fromHotel ?? toHotel!;
    try {
      if (fromHotel && locationId !== hotel.locationId) throw new Error(hotel.id === 'hotel-lune' ? '请先离开月隐，回到商业街。' : '请先离开旅馆，回到车站或机场。');
      if (toHotel && locationId !== hotel.lobbyId) throw new Error('请从旅馆大堂进入客房。');
      walkHotelEntrance(next, hotel, !!toHotel);
      quote.minutes = HOTEL_WALK_MINUTES;
      quote.foodEnergyCost = departure.foodEnergy - next.player.foodEnergy;
      quote.satietyCost = departure.satiety - next.player.satiety;
    } catch (error) {
      quote.blockedReason = error instanceof Error ? error.message : '无法前往旅馆。';
    }
    return { next, quote };
  }
  if (isHiddenHomeRoom(locationId)) {
    quote.blockedReason = '请经相连的房门前往。';
    return { next, quote };
  }
  if (tokyoWalkRestriction(state.interior?.roomId ?? state.locationId, locationId))
    return planTokyoLocal(state, locationId, 'trail', authority, owner);
  // Exiting an already visited room is free and must retain its real exterior pose;
  // never teleport the player back to a distant bus stop on a same-district exit.
  if (state.interior && getCampusInterior(state.interior.roomId)?.parentLocationId === locationId) {
    return { next: reduceLegacyState(next, { type: 'leave_interior' }), quote };
  }
  try {
    if(locationId==='court-hearing') throw new Error('请从审判法庭的公开入口进入旁听席。');
    if (!novelDestinations.some(destination => destination.id === locationId)) throw new Error('不存在的地图目的地。');
    if (!transitVehicles.some(vehicle => vehicle.id === vehicleId)) throw new Error('请选择都营巴士或东京Metro接驳线路。');
    const origin = streetOrigin(state);
    if (origin === locationId) { quote.alreadyThere = true; return { next, quote }; }
    if (coastalTransfer(next.locationId) || coastalTransfer(locationId) || isInternationalLocation(next.locationId) || isInternationalLocation(locationId) || isBeijingLocation(next.locationId) || isBeijingLocation(locationId)) {
      const airportWalk = airportWalkFrom(next, locationId);
      const leg = airportWalk ?? beijingTravelLeg(next.locationId, locationId) ?? internationalLeg(next.locationId, locationId);
      if (!leg && (coastalTransfer(next.locationId) || coastalTransfer(locationId)))
        throw new Error('请经东京竹芝码头和式根岛野伏港转乘高速船。');
      if (!leg) throw new Error('跨城市旅行只能沿已开放的交通线路逐站前往。');
      if (next.interior && !airportWalk) throw new Error('请先离开建筑，再前往机场交通站。');
      quote.minutes = leg.minutes;
      if (airportWalk) quote.airportWalk = true;
      quote.fare = leg.fare;
      quote.baseEnergyCost = leg.minutes >= 300 ? 8 : Math.max(2, Math.ceil(leg.minutes / 30));
      quote.calculatedEnergyCost = Math.round(quote.baseEnergyCost * quote.baseEnergyMultiplier * conditionMultiplier * 100) / 100;
      quote.energyCost = Math.min(energyUnits(departure.energy), energyUnits(quote.calculatedEnergyCost)) / 100;
      if (departure.balance < leg.fare) throw new Error(`余额不足，本段行程需要 ${leg.fare} 日元。`);
      advance(next, leg.minutes);
      const closed = checkOpening ? timedTravelClosure(locationId, next.clock) : null;
      if (closed) throw new Error(closed);
      next.player.energy = dailyEnergyAfter(adjustEnergy(departure.energy, -quote.energyCost), state.clock.day, next.clock.day);
      next.player.balance = departure.balance - leg.fare;
      quote.foodEnergyCost = state.player.foodEnergy - next.player.foodEnergy;
      quote.satietyCost = state.player.satiety - next.player.satiety;
      next.interior = null;
      const arrival = (leg.to === estate.id || leg.to === 'bus-stop')
        ? sceneLandmarks.find(p => sceneLocationId(p.id) === leg.to) : undefined;
      next.scene = arrival ? { ...sceneCoordinates(arrival.x,arrival.z,0), seed:state.scene?.seed ?? 'novel-world-v1', encounterId:null } : null;
      next.locationId = leg.to;
      const movement = leg.method.endsWith('步行') ? leg.method : '搭乘' + leg.method;
      const destination = locations.find(place => place.id === leg.to)!.name;
      note(next, `${movement}抵达${destination}，耗时 ${leg.minutes} 分钟，${!leg.fare ? '免费' : `车票 ¥${leg.fare}`}。`, undefined,
        leg.mode === 'bus' ? { bus: { from: locations.find(place => place.id === leg.from)!.name, to: destination,
          departureHour: travelLocalClock(leg.from, state.clock).hour,
          weather: isOverseasLocation(leg.from) ? null : resolveWeather(state).id } } : undefined);
      return { next, quote };
    }
    // Quote the complete trip even when the real player cannot afford it. This
    // private planning budget is replaced with the real balance before commit.
    next.player = { ...next.player, energy: 100, balance: 1_000_000 };
    const seed = next.scene?.seed ?? 'novel-world-v1';
    const position = (id: string) => {
      const stop = transitStops.find(item => item.locationId === id);
      const landmark = sceneLandmarks.find(item => sceneLocationId(item.id) === id);
      const point = stop ?? landmark;
      if (!point) throw new Error('此地点没有可用的到达位置。');
      const coordinates = sceneCoordinates(point.x, point.z, stop?.yaw ?? 0);
      if (sceneLocationId(coordinates.areaId) !== id) throw new Error('地图到达位置与地点不一致。');
      next.scene = { ...coordinates, seed, encounterId: null };
      next.locationId = id;
    };
    let onFoot = 0;
    const walk = (id: string, fromPin: string, toPin = id) => {
      if (fromPin !== toPin) {
        const outlook = getRouteOutlook(next, id);
        const base = tokyoStreetWalkMinutes(fromPin, toPin) ?? 15;
        const delay = Math.min(outlook.extraMinutes, Math.floor(base / 3));
        const minutes = allowTraining && fromPin===origin && toPin===locationId ? walkTime(state,origin,locationId,base+delay) : base+delay;
        advance(next, minutes); onFoot += minutes;
        next.locationId = id;
        if (outlook.event && delay) quote.events.push(outlook.event);
        const eventNote = outlook.event && delay ? `途中遇到${outlook.event.title}，额外停留 ${delay} 分钟。${outlook.event.description}` : '';
        note(next, `前往${locations.find(item => item.id === id)!.name}，步行耗时 ${minutes} 分钟。${eventNote}`);
      }
      position(id);
    };
    const ride = (toStopId: string) => {
      next = reduceLegacyState(next, { type: 'ride_transit', vehicleId, stopId: toStopId });
      const saved = next.transit.lastRide!;
      quote.rides.push({ vehicleId: saved.vehicleId, fromStopId: saved.fromStopId, toStopId: saved.toStopId, minutes: saved.minutes, fare: saved.fare });
    };
    if (next.interior) next = reduceLegacyState(next, { type: 'leave_interior' });
    const room = getCampusInterior(locationId);
    const target = room?.parentLocationId ?? locationId;
    const from = next.locationId;
    const originStop = nearbyTokyoBusStop(origin) ?? nearbyTokyoBusStop(from);
    const targetStop = nearbyTokyoBusStop(locationId) ?? nearbyTokyoBusStop(target);
    // Stop-to-stop service stays on corridors. Start/end away from a stop on foot.
    const circleOnFoot = (from === 'grand-commercial' && target === 'circle')
      || (from === 'circle' && target === 'grand-commercial');
    const shortWalk = (!!highSchoolAt(origin) && highSchoolAt(origin) === highSchoolAt(locationId)) || (universityRoomIndex.has(locationId) && originStop?.id === targetStop?.id) || busMapDistance(origin,locationId) <= 38 && target !== 'takao-mountain' && from !== 'takao-mountain';
    const vehicle = transitVehicles.find(item => item.id === vehicleId)!;
    let lastWalkOrigin = origin;
    if (!circleOnFoot && !shortWalk && originStop && targetStop) {
      const route = planBusJourney(origin, locationId, originStop, targetStop, vehicle.id);
      if (route) {
        walk(route.start.locationId, origin);
        for (const leg of route.legs) ride(leg.stop.id);
        lastWalkOrigin = route.end.locationId;
      }
    }
    walk(target, lastWalkOrigin, locationId);
    // A far-city residence is still an indoor destination after its transit leg.
    if (room) {
      next.scene = { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw), seed, encounterId: null };
      if (room.privateHome) note(next, `抵达${residentialDoorLabel(room)}。`);
      else if (checkOpening) next = reduceLegacyState(next, { type: 'enter_interior', roomId: room.id }, authority);
    }
    const absoluteMinutes = (value: WorldState) => value.clock.day * 1440 + value.clock.hour * 60 + value.clock.minute;
    quote.minutes = absoluteMinutes(next) - absoluteMinutes(state);
    if (quote.rides.length) quote.stopWalkMinutes = onFoot;
    quote.baseEnergyCost = onFoot * STREET_WALK_ENERGY / quote.baseEnergyMultiplier;
    const scaledEnergyCost = onFoot * STREET_WALK_ENERGY * conditionMultiplier;
    const weatherId = resolveWeather(state).id, weatherDrain = outdoorEnergyDrain(weatherId);
    const fit = gymTrainingProgress(state, owner).active;
    const walkingOnly = allowTraining && quote.rides.length === 0 && onFoot > 0;
    const trained = walkingOnly && fit;
    const afterRain = walkingOnly && rainReadingWalkDiscount(state, gameMinute(state), weatherId);
    if (trained) quote.regularTraining = true;
    if (afterRain) quote.rainReadingDiscount = true;
    quote.calculatedEnergyCost = Math.round((scaledEnergyCost + (onFoot ? weatherCost(state,weatherId,weatherDrain) : 0)) * (trained ? TRAINING_TRAVEL_MULTIPLIER : 1)
      * (afterRain ? AFTER_RAIN_WALK_MULTIPLIER : 1) * 100) / 100;
    if (onFoot) quote.calculatedEnergyCost = movingEnergy(state, quote.calculatedEnergyCost, onFoot);
    quote.energyCost = Math.min(energyUnits(departure.energy), energyUnits(quote.calculatedEnergyCost)) / 100;
    quote.foodEnergyCost = state.player.foodEnergy - next.player.foodEnergy;
    quote.satietyCost = state.player.satiety - next.player.satiety;
    quote.fare = 1_000_000 - next.player.balance;
    const closed = checkOpening ? timedTravelClosure(locationId, next.clock) : null;
    if (closed) quote.blockedReason = closed;
    else if (departure.balance < quote.fare) quote.blockedReason = `余额不足，本次出行需要 ${quote.fare} 日元。`;
    const traveledDay = next.clock.day;
    next.player = {
      ...next.player,
      energy: dailyEnergyAfter(adjustEnergy(departure.energy, -quote.energyCost), state.clock.day, traveledDay),
      balance: departure.balance - quote.fare,
    };
    if (!quote.blockedReason) {
      const exposed = applyOutdoorHealth(next.player, outdoorHealthExposure(resolveWeather(state), exposureSeed(state.clock, 'travel', `${state.locationId}>${locationId}`), fit ? TRAINING_EXPOSURE_MULTIPLIER : 1));
      next.player = exposed.player;
      if (exposed.log) note(next, exposed.log);
    }
  } catch (error) {
    quote.blockedReason = error instanceof Error ? error.message : '无法规划本次出行。';
  }
  return { next, quote };
}

// The same street effort applies to a direct walk and both ends of a transit trip.
export const STREET_WALK_ENERGY = 0.12;
/** Districts outside the walkable Tokyo sheet; far cities are excluded separately. */
const walkFarAreaIds: ReadonlySet<string> = new Set(['takao-mountain']);
const walkArea = (id: string) => getCampusInterior(id)?.parentLocationId ?? id;

/** Walking stays inside Tokyo's city districts: no far cities and no Takao outskirts. */
export function isWalkableTrip(fromId: string, toId: string): boolean {
  const hotel = hotelForRoom(fromId) ?? hotelForRoom(toId);
  if (hotel) return sameHome(fromId, toId) || (fromId === hotel.locationId && toId === hotel.lobbyId)
    || (hotelForRoom(fromId) === hotel && toId === hotel.locationId);
  if (hanedaWalkLeg(fromId,toId)) return true;
  const restriction = tokyoWalkRestriction(fromId,toId);
  if (restriction) return restriction.canWalk;
  return [fromId, toId].every(id => {
    const area = walkArea(id);
    return !coastalTransfer(area) && !isInternationalLocation(area) && !isBeijingLocation(area) && !walkFarAreaIds.has(area);
  });
}

const bikeArea = (id: string) => {
  const area = walkArea(id);
  return area === 'takao-mountain' || isWalkableTrip(area, area);
};

/** City streets and the Takao foothill, never the trail to the summit or a cross-city leg. */
export function isBikeableTrip(fromId: string, toId: string): boolean {
  return fromId !== toId && walkArea(fromId) !== toId
    && !tokyoWalkRestriction(fromId,toId) && !getCampusInterior(toId) && bikeArea(fromId) && bikeArea(toId);
}

/** Share route validation, arrival and expenditure between walking and cycling. */
function planNovelSelfPowered(state: WorldState, locationId: string, vehicleId: string, authority?: WorldState, mode: 'walk' | 'bike' = 'walk', owner = activeProtagonistId(state, authority)) {
  const cycling = mode === 'bike';
  if (hotelForRoom(state.locationId) || hotelForRoom(locationId)) {
    const walk = planNovelTravel(state, locationId, vehicleId, authority, false, owner);
    if (cycling) walk.quote.blockedReason = '旅馆通道请步行。';
    return walk;
  }
  if (!cycling && airportWalkFrom(state, locationId)) return planNovelTravel(state,locationId,vehicleId,authority,false,owner);
  const restriction = tokyoWalkRestriction(state.interior?.roomId ?? state.locationId, locationId);
  if (restriction) {
    const planned = planTokyoLocal(state, locationId, 'trail', authority, owner);
    if (cycling) planned.quote.blockedReason = restriction.message;
    return planned;
  }
  // The other mode supplies route pricing only; its arrival time may differ.
  const ride = planNovelTravel(state, locationId, vehicleId, authority, false, owner, false);
  const base = ride.quote;
  if (sameHome(state.interior?.roomId, locationId) || sameBuildingPassage(streetOrigin(state), locationId)) {
    if (cycling) ride.quote.blockedReason = '室内房间之间请步行。';
    return ride;
  }
  if (base.alreadyThere || (!cycling && state.interior && getCampusInterior(state.interior.roomId)?.parentLocationId === locationId)) return ride;
  let next = parseStateCore(state, true);
  const departure = { ...next.player };
  const walkingMinutes = tokyoStreetWalkMinutes(streetOrigin(state), locationId) ?? base.minutes;
  const alreadyWalking = !cycling && base.rides.length === 0 && base.fare === 0;
  const quote: NovelTravelQuote = { ...base, rides: [], events: alreadyWalking ? base.events : [], fare: 0,
    minutes: alreadyWalking ? base.minutes : walkingMinutes, calculatedEnergyCost: 0, energyCost: 0, foodEnergyCost: 0, satietyCost: 0, blockedReason: null };
  try {
    if (cycling) {
      if (!bicycleEquipped(state)) throw new Error('请先在背包装备自行车。');
      if (!isBikeableTrip(state.locationId, locationId)) throw new Error('此段不能骑行，请选择其他出行方式。');
      const outskirts = walkArea(state.locationId) === 'takao-mountain' || locationId === 'takao-mountain';
      quote.minutes = Math.max(outskirts ? 90 : 1, Math.ceil(walkingMinutes / 2.6));
    } else if (!isWalkableTrip(state.locationId, locationId)) throw new Error('路程太远，只能乘车前往。');
    if (base.blockedReason && !base.blockedReason.startsWith('余额不足')) throw new Error(base.blockedReason);
    if(!cycling)quote.minutes=walkTime(state,streetOrigin(state),locationId,quote.minutes);
    delete quote.stopWalkMinutes;
    const effortMinutes = cycling ? walkingMinutes : quote.minutes;
    quote.baseEnergyCost = effortMinutes * STREET_WALK_ENERGY / quote.baseEnergyMultiplier;
    const trained = gymTrainingProgress(state, owner).active;
    const afterRain = !cycling && rainReadingWalkDiscount(state, gameMinute(state), resolveWeather(state).id);
    if (trained) quote.regularTraining = true;
    if (afterRain) quote.rainReadingDiscount = true;
    const weatherId=resolveWeather(state).id;
    const weatherDrain = weatherCost(state, weatherId, outdoorEnergyDrain(weatherId));
    quote.calculatedEnergyCost = Math.round((effortMinutes * STREET_WALK_ENERGY * base.conditionMultiplier + weatherDrain) * (cycling ? 0.5 : 1)
      * (trained ? TRAINING_TRAVEL_MULTIPLIER : 1) * (afterRain ? AFTER_RAIN_WALK_MULTIPLIER : 1) * 100) / 100;
    quote.calculatedEnergyCost=movingEnergy(state,quote.calculatedEnergyCost,quote.minutes,cycling);
    quote.energyCost = quote.calculatedEnergyCost;
    if (energyUnits(departure.energy) < energyUnits(quote.energyCost)) throw new Error('精力不足');
    if (next.interior) next = reduceLegacyState(next, { type: 'leave_interior' });
    const room = getCampusInterior(locationId);
    const target = room?.parentLocationId ?? locationId;
    const seed = next.scene?.seed ?? 'novel-world-v1';
    const stop = transitStops.find(item => item.locationId === target);
    const point = stop ?? sceneLandmarks.find(item => sceneLocationId(item.id) === target);
    if (!point) throw new Error('此地点没有可用的到达位置。');
    advance(next, quote.minutes);
    const closed = timedTravelClosure(locationId, next.clock);
    if (closed) throw new Error(closed);
    next.scene = { ...sceneCoordinates(point.x, point.z, stop?.yaw ?? 0), seed, encounterId: null };
    next.locationId = target;
    note(next, `${cycling ? '骑自行车' : '步行'}前往${locations.find(item => item.id === target)?.name ?? '目的地'}，耗时 ${quote.minutes} 分钟，没有花车费。`);
    if (room) {
      next.scene = { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw), seed, encounterId: null };
      if (!room.privateHome) next = reduceLegacyState(next, { type: 'enter_interior', roomId: room.id }, authority);
      else note(next, `抵达${residentialDoorLabel(room)}。`);
    }
    quote.foodEnergyCost = state.player.foodEnergy - next.player.foodEnergy;
    quote.satietyCost = state.player.satiety - next.player.satiety;
    next.player = { ...next.player, energy: dailyEnergyAfter(adjustEnergy(departure.energy, -quote.energyCost), state.clock.day, next.clock.day), balance: departure.balance };
    const exposed = applyOutdoorHealth(next.player, outdoorHealthExposure(resolveWeather(state), exposureSeed(state.clock, 'travel', `${state.locationId}>${locationId}`), trained ? TRAINING_EXPOSURE_MULTIPLIER : 1));
    next.player = exposed.player;
    if (exposed.log) note(next, exposed.log);
  } catch (error) {
    quote.blockedReason = error instanceof Error ? error.message : (cycling ? '无法规划本次骑行。' : '无法规划本次步行。');
  }
  return { next, quote };
}

/** Viewing a route never writes a save, moves the player or samples rest/study time. */
export function getNovelTravelQuote(state: WorldState, locationId: string, vehicleId?: string, owner?: ProtagonistId): NovelTravelQuote {
  return planNovelTravel(legacyView(state), locationId, travelVehicle(state.locationId, locationId, vehicleId), state, true, owner).quote;
}

/** Walking preview: same read-only guarantee as the ride quote. */
export function getNovelWalkQuote(state: WorldState, locationId: string): NovelTravelQuote {
  return planNovelSelfPowered(legacyView(state), locationId, travelVehicle(state.locationId, locationId), state).quote;
}

export function getNovelBikeQuote(state: WorldState, locationId: string): NovelTravelQuote {
  return planNovelSelfPowered(legacyView(state), locationId, travelVehicle(state.locationId, locationId), state, 'bike').quote;
}

export function getNovelTramQuote(state: WorldState, locationId: string): NovelTravelQuote {
  return planTokyoLocal(legacyView(state), locationId, 'tram', state).quote;
}

/** Doorstep and outdoor positions share the canonical novel/map scene. */
function taxiStop(locationId: string) {
  if (!hasTokyoTaxiCurb(locationId) || isHiddenHomeRoom(locationId)) return null;
  const place = locations.find(row => row.id === locationId);
  if (!place) return null;
  const room = getCampusInterior(locationId);
  const area = room?.parentLocationId ?? locationId;
  const stop = transitStops.find(row => row.locationId === area);
  const point = room?.entrance ?? stop ?? sceneLandmarks.find(row => sceneLocationId(row.id) === area);
  if (!point) return null;
  const scene = sceneCoordinates(point.x, point.z, room?.entrance.yaw ?? stop?.yaw ?? 0);
  if (sceneLocationId(scene.areaId) !== area) return null;
  const name = room ? (room.privateHome ? residentialDoorLabel(room) : room.outdoors ? room.label : room.label + '门口') : place.name;
  return { id: locationId, name, area, scene };
}

let taxiDestinations: { id: string; name: string }[] | undefined;
export function tokyoTaxiDestinations() {
  return taxiDestinations ??= novelDestinations.flatMap(({ id }) => {
    const stop = taxiStop(id);
    return stop ? [{ id, name: stop.name }] : [];
  });
}

export function tokyoTaxiPickup(state: WorldState) {
  const id = streetOrigin(state);
  if (tokyoWalkRestriction('gate', id)) return null;
  const room = getCampusInterior(id);
  // A nearby interior and its road-facing building can share one curb.
  return taxiStop(id) ?? (room && !highSchoolAt(id) && !universityRoomIndex.has(id) ? taxiStop(room.parentLocationId) : null);
}

export function getNovelTaxiQuote(state: WorldState, destinationId: string, owner = activeProtagonistId(state)) {
  const from = tokyoTaxiPickup(state), to = taxiStop(destinationId);
  const trip = from && to ? quoteTokyoTaxi(state, from.id, to.id) : null;
  const quoteId = trip && JSON.stringify([owner, from!.id, to!.id, state.scene?.x, state.scene?.z, gameMinute(state), trip.fare, trip.minutes]);
  const blockedReason = isCourtInSession(state) ? '庭审尚未结束，暂时不能叫车。'
    : !from ? '此处不能上车，请先走到东京市内可停车的道路。'
    : !to ? '出租车无法在此下客，请选择可停车的道路或入口。'
    : !trip ? '没有可用车程；附近地点可步行前往。'
    : state.player.balance < trip.fare ? 'Appie Pay 余额不足。' : null;
  return { from, to, trip, quoteId, blockedReason };
}

function settleNovelTaxi(state: WorldState, id: string, quoteId: string | undefined, authority: WorldState | undefined, owner: ProtagonistId) {
  const quote = getNovelTaxiQuote(state, id, owner);
  // The reducer can be called directly by both the handset and the story engine.
  if (authority && isCourtInSession(authority)) throw new Error('庭审尚未结束，暂时不能叫车。');
  if (quote.blockedReason || !quote.trip || !quote.to || !quote.from) throw new Error(quote.blockedReason ?? '暂时无法叫车。');
  if (quoteId !== undefined && quoteId !== quote.quoteId) throw new Error('出发地点或报价已变化，请重新确认车费。');
  const next = parseStateCore(state, true);
  const { to, trip } = quote;
  const departureHour = state.clock.hour, weather = resolveWeather(state).id;
  next.interior = null;
  advance(next, trip.minutes);
  next.player.balance -= trip.fare;
  next.scene = { ...to.scene, seed: next.scene?.seed ?? 'novel-world-v1', encounterId: null };
  next.locationId = to.area;
  note(next, `从${quote.from.name}搭乘出租车抵达${to.name}。候车 ${trip.pickupMinutes} 分钟，行驶 ${trip.rideMinutes} 分钟；Appie Pay 已付 ¥${trip.fare}。`, undefined, {
    taxi: { from: quote.from.name, to: to.name, departureHour, weather, minutes: trip.minutes, fare: trip.fare },
  });
  return next;
}

export interface RouteOutlook {
  extraMinutes: number;
  event: null | { kind: 'traffic' | 'special'; title: string; description: string };
}

/** Reproducible demo outlook: opening the map never rerolls a route or changes the save. */
export function getRouteOutlook(state: WorldState, targetId: string): RouteOutlook {
  if (targetId === state.locationId || !locations.some(location => location.id === targetId)) return { extraMinutes: 0, event: null };
  const seed = ['unread-city-route-v1:2', state.clock.day, state.clock.hour, state.clock.minute, state.locationId, targetId, state.journal.length].join('|');
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const sample = (hash >>> 0) % 100;
  if (sample < 20) {
    return (hash & 1) === 0
      ? { extraMinutes: 10, event: { kind: 'traffic', title: '路口施工', description: '【演示路况】前方路口正在施工，需要沿旁边的人行道绕行。' } }
      : { extraMinutes: 15, event: { kind: 'traffic', title: '下课人流', description: '【演示路况】下课的人流集中经过路口，步行速度暂时放慢。' } };
  }
  if (sample < 35) {
    return ((hash >>> 8) & 1) === 0
      ? { extraMinutes: 5, event: { kind: 'special', title: '行人问路', description: '【演示路遇】一位行人停下来问路，途中多停留了片刻。' } }
      : { extraMinutes: 5, event: { kind: 'special', title: '临时校园活动', description: '【演示路遇】路边正举行临时校园活动，经过时短暂停留。' } };
  }
  return { extraMinutes: 0, event: null };
}

export function createNewGameState(options: { parcelOpening?: boolean } = {}): WorldState {
  const ring = getCampusInterior(RING_ENTRANCE_ID)!;
  const initial = createInitialState();
  initial.locationId = RING_ENTRANCE_ID;
  initial.scene = {
    ...sceneCoordinates(ring.entrance.x, ring.entrance.z, ring.entrance.yaw),
    seed: 'dual-world-v1',
    encounterId: null,
  };
  initial.interior = { roomId: RING_ENTRANCE_ID, ...ring.spawn, activityId: null, lastRest: null, lastStudy: null };
  const state = enableProtagonists(initial);
  state.protagonists!.internet = {guests:[], follows:[], posts:openingNetworkPosts(gameMinute(state))};
  seedOpeningPhone(state);
  if (options.parcelOpening) state.protagonists!.parcelOpening = { phase: 'pending', recipient: null };
  syncTalents(state);
  return state;
}

export function createInitialState(): WorldState {
  const clock = { day: 1, hour: 17, minute: 20 };
  return {
    schema_version: '1.11.0', currency: 'JPY', clock, weather: weatherForDay(clock.day), locationId: 'gate', scene: null, interior: null,
    talents: freshTalents(),
    transit: createTransitState(),
    lawCareer: initialLawCareer(),
    courtroom: initialCourtroom(),
    npcProfessions: initialNpcProfessions(),
    livehouse: createInitialLivehouse(),
    player: { energy: 80, balance: 6560, ...initialPlayerNeeds },
    storyItems: [],
    inventory: [{ itemId: 'crychic-photo', quantity: 1 }, { itemId: SOYO_BASS, quantity: 1 }],
    academics: null,
    phone: [],
    contacts: soyoInitialContacts(protagonistNames.sakiko),
    schedule: [],
    journal: [protagonistOpeningJournal('soyo', clock)],
    story: [{ id: 'opening', role: 'assistant', text: protagonistOpening('soyo', clock) }],
  };
}

function invalid(path: string): never { throw new Error(`存档格式无效：${path}。原存档已保留，请先备份并检查数据。`); }
function object(value: unknown, keys: string[], path: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return invalid(path);
  const ownKeys = Object.keys(value);
  if (ownKeys.length !== keys.length || ownKeys.some(key => !keys.includes(key))) return invalid(`${path} 字段`);
  return value as Record<string, unknown>;
}
function text(value: unknown, path: string, max = 1000): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || value.includes('\u0000')) return invalid(path);
  return value;
}
function id(value: unknown, path: string): string {
  const result = text(value, path, 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(result)) return invalid(path);
  return result;
}
function number(value: unknown, path: string, min: number, max: number, integer = true): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) return invalid(path);
  return value;
}
function energyNumber(value: unknown, path: string, max = 100): number {
  const parsed = number(value, path, 0, max, false);
  if (energyUnits(parsed) / 100 !== parsed) return invalid(`${path} 最多保留两位小数`);
  return parsed;
}
function boolean(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') return invalid(path);
  return value;
}
function list<T extends { id: string }>(value: unknown, path: string, max: number, parse: (item: unknown, path: string) => T): T[] {
  if (!Array.isArray(value) || value.length > max) return invalid(path);
  const result = value.map((item, index) => parse(item, `${path}[${index}]`));
  if (new Set(result.map(item => item.id)).size !== result.length) return invalid(`${path} ID 重复`);
  return result;
}
function place(value: unknown, path: string): string {
  const result = savedOutingLocation(id(value, path));
  if (!locations.some(location => location.id === result)) return invalid(path);
  return result;
}
function time(value: unknown, path: string): string {
  const result = text(value, path, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result)) return invalid(path);
  return result;
}

function sceneSeed(value: unknown): string {
  const seed = text(value, 'scene.seed', 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(seed)) return invalid('scene.seed');
  return seed;
}
function sceneCoordinates(x: unknown, z: unknown, yaw: unknown) {
  if (typeof x !== 'number' || typeof z !== 'number' || typeof yaw !== 'number' || !Number.isFinite(yaw) || !getSceneArea(x, z)) return invalid('scene 位置');
  const point = { x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000 };
  const area = getSceneArea(point.x, point.z);
  if (!area) return invalid('scene 位置');
  // Normalise orientation before quantisation so arbitrary turn counts cannot grow saves.
  const wrappedYaw = ((yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return { ...point, yaw: Math.max(-3.141, Math.min(3.141, Math.round(wrappedYaw * 1000) / 1000)), areaId: area.id };
}
function parseScenePresence(
  value: unknown,
  interior: InteriorPresence | null,
  deferProtagonists = false,
  clock?: { hour: number; minute: number; day?: number },
): ScenePresence {
  const item = object(value, ['x', 'z', 'yaw', 'areaId', 'seed', 'encounterId'], 'scene');
  let coordinates = sceneCoordinates(item.x, item.z, item.yaw);
  // Older outdoor saves at a newly named landmark still carry its former area.
  const legacyLandmarkRoad = !interior && item.areaId === 'city-roads' &&
    (coordinates.areaId === budokan.id || coordinates.areaId === marketStreet.id || coordinates.areaId === fortuneKiosk.id);
  const oldCampusArea = item.areaId !== coordinates.areaId &&
    previousUniversityArea(coordinates.x,coordinates.z,coordinates.areaId) === item.areaId;
  if (oldCampusArea && interior) {
    const room = getCampusInterior(interior.roomId)!;
    if (sceneLocationId(String(item.areaId)) !== room.parentLocationId ||
        Math.hypot(coordinates.x-room.entrance.x,coordinates.z-room.entrance.z) > INTERIOR_ENTRANCE_RANGE)
      return invalid('室内返回位置与校园入口不一致');
    coordinates = sceneCoordinates(room.entrance.x,room.entrance.z,coordinates.yaw);
  }
  if (item.areaId !== coordinates.areaId && !oldCampusArea && !legacyLandmarkRoad
    && !(item.areaId === 'neighborhood' && coordinates.areaId === 'construction-site')) return invalid('scene.areaId 与坐标不一致');
  // Only relocate the old fountain exit. Ordinary Ikebukuro visits keep their return pose.
  if (interior?.roomId === 'asukayama' && coordinates.areaId === 'commercial') {
    const oldEntrance = sceneLandmarks.find(point => point.id === 'commercial')!;
    if (Math.hypot(coordinates.x - oldEntrance.x, coordinates.z - oldEntrance.z) <= INTERIOR_ENTRANCE_RANGE) {
      const entrance = getCampusInterior('asukayama')!.entrance;
      coordinates = sceneCoordinates(entrance.x, entrance.z, coordinates.yaw);
    }
  }
  const scene: ScenePresence = { ...coordinates, seed: sceneSeed(item.seed), encounterId: legacyLandmarkRoad || (oldCampusArea && !interior && typeof item.encounterId === 'string' && item.encounterId.startsWith('ped-')) || item.encounterId === null ? null : id(item.encounterId, 'scene.encounterId') };
  if (scene.encounterId === RETIRED_CAMPUS_ID) scene.encounterId = null;
  // Canonical residents are identity-validated, not schedule-validated: an active
  // narrative encounter may temporarily place them anywhere without editing their routine.
  // Story-created people are checked against the shared registry once the whole save is read.
  const residentEncounter = !!scene.encounterId && !!residentById(scene.encounterId) && !isProtagonistEncounter(scene.encounterId);
  if (scene.encounterId && !(deferProtagonists && isProtagonistEncounter(scene.encounterId)) &&
      !isStoryNpcEncounter(scene.encounterId) && !residentEncounter) {
    const encounterRoom = interior?.roomId ?? null;
    const targetLocationId = encounterRoom ?? sceneLocationId(scene.areaId);
    const people = encounterRoom ? getInteriorPeopleForValidation(encounterRoom) : getScenePeople(scene, [], clock);
    const person = people.find(person => person.id === scene.encounterId);
    if (!person || !isSameScenePlace(person, targetLocationId, !!encounterRoom))
      return invalid('scene.encounterId 人物身份或场景引用无效');
  }
  return scene;
}

function interiorCoordinates(roomId: string, x: unknown, z: unknown, yaw: unknown) {
  const room = getCampusInterior(roomId);
  if (!room || typeof x !== 'number' || typeof z !== 'number' || typeof yaw !== 'number' || !Number.isFinite(yaw)) return invalid('interior 位置');
  const world = getInteriorMovementWorld(room);
  if (!isScenePositionWalkable(x, z, world)) return invalid('interior 位置或碰撞');
  // Keep the full bounded point at rounded furniture corners if millimetre
  // quantisation would push a valid position inside the collision radius.
  const rounded = { x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000 };
  const point = isScenePositionWalkable(rounded.x, rounded.z, world) ? rounded : { x, z };
  const wrappedYaw = ((yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return { ...point, yaw: Math.max(-3.141, Math.min(3.141, Math.round(wrappedYaw * 1000) / 1000)) || 0 };
}

function parseInteriorPresence(value: unknown, version: '1.3.0' | '1.4.0' | '1.5.0' | '1.6.0' | '1.7.0' | '1.8.0' | '1.9.0' | '1.10.0' | '1.11.0'): InteriorPresence {
  const hasStudy = version === '1.5.0' || version === '1.6.0' || version === '1.7.0' || version === '1.8.0' || (version === '1.9.0' || version === '1.10.0' || version === '1.11.0');
  const item = object(value, ['roomId', 'x', 'z', 'yaw', 'activityId', ...(version === '1.3.0' ? [] : ['lastRest']), ...(hasStudy ? ['lastStudy'] : [])], 'interior');
  const roomId = id(item.roomId, 'interior.roomId');
  const room = getCampusInterior(roomId);
  if (!room) return invalid('interior.roomId');
  const coordinates = interiorCoordinates(roomId, item.x, item.z, item.yaw);
  const savedActivityId = item.activityId === null ? null : id(item.activityId, 'interior.activityId');
  // Past activities stay in the journal; only clear a receipt that belonged to the old layout.
  const obsoleteReceipt = savedActivityId && (
    (roomId === 'toyokawa-house' && savedActivityId === 'toyokawa-piano-observe') ||
    homeRoom(furnishingRooms[savedActivityId])?.plan.address === roomId ||
    (homeRoom(roomId)?.plan.address === roomId && Object.entries(relocatedHomeActivities).some(([destination, activities]) =>
      homeRoom(destination)?.plan.address === roomId && activities.some(activity => activity.id === savedActivityId)))
  );
  const activityId = obsoleteReceipt ? null : savedActivityId;
  if (activityId && !getInteriorActivity(room, activityId)) return invalid('interior.activityId');
  if (activityId === 'study-reading' && version !== '1.10.0' && version !== '1.11.0') return invalid('旧版 interior.activityId');
  let lastRest: InteriorPresence['lastRest'] = null;
  if (version !== '1.3.0' && item.lastRest !== null) {
    const saved = object(item.lastRest, ['optionId', 'minutes', 'energyRecovered'], 'interior.lastRest');
    const optionId = id(saved.optionId, 'interior.lastRest.optionId');
    const option = bedRestOptions.find(option => option.id === optionId);
    const exact = optionId === BED_SLEEP_ID && room.interactions.some(item => item.bedSleep);
    if (activityId !== optionId || (!exact && (!option || (roomId !== 'dorm-room' && !isHotelGuestRoom(roomId))))) return invalid('interior.lastRest 与房间或活动不一致');
    const minutes = number(saved.minutes, 'interior.lastRest.minutes', exact ? MIN_SLEEP_MINUTES : option!.minMinutes, exact ? MAX_SLEEP_MINUTES : option!.maxMinutes);
    // Sunrise can add 1 energy; a qualifying first rest at home can add another 3.
    const ceiling = exact ? bedSleepEnergyCeiling(minutes) : optionId === 'dorm-rest-long' ? 100 : Math.floor(minutes * 0.4);
    const maximumRecovery = Math.min(100, ceiling + 1 + (minutes >= 30 && !isHotelGuestRoom(roomId) ? 3 : 0));
    lastRest = { optionId, minutes, energyRecovered: version === '1.8.0' || (version === '1.9.0' || version === '1.10.0' || version === '1.11.0') ? energyNumber(saved.energyRecovered, 'interior.lastRest.energyRecovered', maximumRecovery) : number(saved.energyRecovered, 'interior.lastRest.energyRecovered', 0, maximumRecovery) };
  }
  if ((activityId === BED_SLEEP_ID || bedRestOptions.some(option => option.id === activityId)) && !lastRest) return invalid('interior.lastRest 缺少已结算休息记录');
  let lastStudy: InteriorPresence['lastStudy'] = null;
  if (hasStudy && item.lastStudy !== null) {
    const saved = object(item.lastStudy, ['interactionId', 'optionId', 'minutes', 'energyConsumed'], 'interior.lastStudy');
    const interactionId = id(saved.interactionId, 'interior.lastStudy.interactionId');
    const optionId = id(saved.optionId, 'interior.lastStudy.optionId');
    const option = studyDurationOptions.find(option => option.id === optionId);
    if (!isStudyInteraction(interactionId) || !room.interactions.some(interaction => interaction.id === interactionId) || activityId !== interactionId || !option || lastRest) return invalid('interior.lastStudy 与房间或活动不一致');
    const minutes = number(saved.minutes, 'interior.lastStudy.minutes', option.minMinutes, option.maxMinutes);
    const energyConsumed = number(saved.energyConsumed, 'interior.lastStudy.energyConsumed', 0, 100);
    if (energyConsumed !== getStudyEnergyCost(minutes) && !((version === '1.10.0' || version === '1.11.0') && energyConsumed === getStudyEnergyCost(minutes) + 3)) return invalid('interior.lastStudy.energyConsumed 与实际时长不一致');
    lastStudy = { interactionId, optionId, minutes, energyConsumed };
  }
  return { roomId, ...coordinates, activityId, lastRest, lastStudy };
}

function parseTransitState(value: unknown, clock: WorldState['clock']): TransitState {
  const item = object(value, ['sequence', 'lastRide'], 'transit');
  const sequence = number(item.sequence, 'transit.sequence', 0, TRANSIT_SEQUENCE_LIMIT);
  if (item.lastRide === null) {
    if (sequence !== 0) return invalid('transit.lastRide 缺少已结算车程');
    return createTransitState();
  }
  if (sequence === 0) return invalid('transit.sequence 与车程不一致');
  const ride = object(item.lastRide, ['id', 'vehicleId', 'fromStopId', 'toStopId', 'minutes', 'fare', 'at'], 'transit.lastRide');
  const rideId = id(ride.id, 'transit.lastRide.id');
  const vehicle = transitVehicles.find(vehicle => vehicle.id === ride.vehicleId);
  const fromStopId = id(ride.fromStopId, 'transit.lastRide.fromStopId');
  const toStopId = id(ride.toStopId, 'transit.lastRide.toStopId');
  const route = vehicle && getTransitRoutes(fromStopId, vehicle.id).find(route => route.stop.id === toStopId);
  const minutes = number(ride.minutes, 'transit.lastRide.minutes', 1, 10080);
  const fare = number(ride.fare, 'transit.lastRide.fare', 0, 20_000_000);
  // Historical RMB tickets retain their settled time/fare, even after conversion.
  const oldRoutes: Record<string, { minutes: number; fare: number }> = {
    home: { minutes: 45, fare: 6 }, commercial: { minutes: 25, fare: 3 },
    'city-park': { minutes: 35, fare: 4 }, downtown: { minutes: 55, fare: 12 },
    'grand-commercial': { minutes: 40, fare: 8 },
    'takao-mountain': { minutes: 50, fare: 10 },
  };
  const oldDestination = fromStopId === 'campus' ? toStopId : toStopId === 'campus' ? fromStopId : '';
  const old = oldRoutes[oldDestination];
  const currentTicket = !!route && minutes === route.minutes && fare === route.fare;
  const formerMejiroTicket = oldDestination === 'downtown' && minutes === 22 && fare === route?.fare;
  const historicalTicket = !!route && !!old && minutes === old.minutes && (fare === old.fare || fare === old.fare * TOKYO_MONEY_FACTOR);
  if (!vehicle || rideId !== `transit-ride-${sequence}` || !route || (!currentTicket && !historicalTicket && !formerMejiroTicket)) return invalid('transit.lastRide 车辆、路线或结算不一致');
  const at = text(ride.at, 'transit.lastRide.at', 40);
  const stamp = /^第 ([1-9]\d{0,5}) 天 ([01]\d|2[0-3]):([0-5]\d)$/.exec(at);
  const day = stamp ? Number(stamp[1]) : 0;
  const total = stamp ? day * 1440 + Number(stamp[2]) * 60 + Number(stamp[3]) : 0;
  if (!stamp || day > 365000 || total > clock.day * 1440 + clock.hour * 60 + clock.minute) return invalid('transit.lastRide.at');
  return { sequence, lastRide: { id: rideId, vehicleId: vehicle.id, fromStopId, toStopId, minutes, fare, at } };
}

function academicPoints(value: unknown, path: string): number {
  const result = number(value, path, 0, MAX_ACADEMIC_POINTS, false);
  if (!Number.isInteger(result * 4)) return invalid(path);
  return result;
}
function parseAcademics(value: unknown, clock: WorldState['clock'], legacy: boolean): AcademicState | null {
  if (value === null) return null;
  const hasCorrection = !legacy && !!value && typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, 'correction');
  const hasCourses = !legacy && !!value && typeof value === 'object' && Object.hasOwn(value, 'coursework');
  const hasEfficiency = !legacy && !!value && typeof value === 'object' && Object.hasOwn(value, 'studyEfficiency');
  const pendingCard = !legacy && !!value && typeof value === 'object' && Object.hasOwn(value, 'studentCardPending');
  const item = object(value, legacy ? ['majorId', 'subjectId', 'points', 'lastGain'] : ['majorId', 'subjects', 'lastGain', ...(pendingCard ? ['studentCardPending'] : []), ...(hasCourses ? ['coursework'] : []), ...(hasCorrection ? ['correction'] : []), ...(hasEfficiency ? ['studyEfficiency'] : [])], 'academics');
  const efficiency = hasEfficiency ? (() => {
    const raw = object(item.studyEfficiency, ['day','minutes'], 'academics.studyEfficiency');
    const day = number(raw.day, 'academics.studyEfficiency.day', 1, clock.day);
    const minutes = number(raw.minutes, 'academics.studyEfficiency.minutes', 0, 1440);
    return day === clock.day ? { day, minutes } : { day: clock.day, minutes: 0 };
  })() : undefined;
  const correction = hasCorrection ? (() => {
    const raw = object(item.correction, ['previousMajorId', 'keepProgress'], 'academics.correction');
    const previousMajorId = id(raw.previousMajorId, 'academics.correction.previousMajorId');
    if (!getAcademicMajor(previousMajorId)) return invalid('academics.correction.previousMajorId');
    return { previousMajorId, keepProgress: boolean(raw.keepProgress, 'academics.correction.keepProgress') };
  })() : undefined;
  if (pendingCard && item.studentCardPending !== true) return invalid('academics.studentCardPending');
  const correctionField = { ...(pendingCard ? { studentCardPending: true as const } : {}), ...(efficiency ? { studyEfficiency: efficiency } : {}), ...(correction ? { correction } : {}), ...(hasCourses ? { coursework: readCoursework(item.coursework, clock.day) } : {}) };
  const majorId = id(item.majorId, 'academics.majorId');
  const major = getAcademicMajor(majorId);
  if (!major) return invalid('academics.majorId');
  const subjects: AcademicState['subjects'] = [];
  if (legacy) {
    const subjectId = id(item.subjectId, 'academics.subjectId');
    if (!getAcademicSubject(majorId, subjectId)) return invalid('academics 专业与学科不匹配');
    const points = number(item.points, 'academics.points', 0, MAX_ACADEMIC_POINTS);
    subjects.push(...major.subjects.map(subject => ({ subjectId: subject.id, points: subject.id === subjectId ? points : 0 })));
  } else {
    if (!Array.isArray(item.subjects) || item.subjects.length < 3 || item.subjects.length > academicMajors.reduce((sum, m) => sum + m.subjects.length, 0)) return invalid('academics.subjects');
    for (const [index, raw] of item.subjects.entries()) {
      const path = `academics.subjects[${index}]`;
      const entry = object(raw, ['subjectId', 'points'], path);
      const subjectId = id(entry.subjectId, `${path}.subjectId`);
      if (!getAcademicSubjectById(subjectId) || subjects.some(subject => subject.subjectId === subjectId)) return invalid(`${path}.subjectId`);
      const points = academicPoints(entry.points, `${path}.points`);
      if (!getAcademicSubject(majorId, subjectId) && points === 0) return invalid(`${path} 跨专业科目缺少学习进度`);
      subjects.push({ subjectId, points });
    }
    if (major.subjects.some(subject => !subjects.some(entry => entry.subjectId === subject.id))) return invalid('academics.subjects 缺少本专业课程');
  }
  if (item.lastGain === null) {
    if (subjects.some(subject => subject.points !== 0) && !correction?.keepProgress) return invalid('academics.lastGain 缺少已结算学习记录');
    return { majorId, subjects, lastGain: null, ...correctionField };
  }
  const extras = ['outcome', 'channel', 'interactionId', 'energyConsumed', 'moraleChange', 'stressChange'];
  const hasEquipment = !legacy && !!item.lastGain && typeof item.lastGain === 'object' && Object.hasOwn(item.lastGain, 'equipmentProfile');
  const hasStationery = !legacy && !!item.lastGain && typeof item.lastGain === 'object' && Object.hasOwn(item.lastGain, 'equipmentId');
  const hasTalentBonus = !legacy && !!item.lastGain && typeof item.lastGain === 'object' && Object.hasOwn(item.lastGain, 'talentBonus');
  const hasWeight = !legacy && !!item.lastGain && typeof item.lastGain === 'object' && Object.hasOwn(item.lastGain, 'efficiencyWeight');
  const gain = object(item.lastGain, ['subjectId', 'minutes', 'points', 'totalPoints', 'at', ...(legacy ? [] : extras), ...(hasEquipment ? ['equipmentProfile'] : []), ...(hasStationery ? ['equipmentId'] : []), ...(hasWeight ? ['efficiencyWeight'] : []), ...(hasTalentBonus ? ['talentBonus'] : [])], 'academics.lastGain');
  const equipmentId = hasStationery ? id(gain.equipmentId, 'academics.lastGain.equipmentId') : null;
  if (equipmentId !== null && equipmentId !== R27ET1_ITEM_ID) return invalid('academics.lastGain.equipmentId');
  if (hasEquipment && !equipmentProfile(gain.equipmentProfile)) return invalid('academics.lastGain.equipmentProfile');
  const subjectId = id(gain.subjectId, 'academics.lastGain.subjectId');
  const entry = subjects.find(subject => subject.subjectId === subjectId);
  const bonus=hasTalentBonus ? academicPoints(gain.talentBonus,'academics.lastGain.talentBonus') : 0;
  if(hasTalentBonus && (!bonus || gain.outcome===null || gain.channel==='court-hearing'||gain.channel==='soyo-house'))return invalid('academics.lastGain.talentBonus');
  const isCourtObservation = !legacy && gain.channel === 'court-hearing';
  const minutes = number(gain.minutes, 'academics.lastGain.minutes',
    isCourtObservation ? 1 : 15, isCourtObservation ? COURT_OBSERVE_MAX_MINUTES : 240);
  const weight = hasWeight ? number(gain.efficiencyWeight, 'academics.lastGain.efficiencyWeight', minutes * 10, minutes * 100) : minutes * 100;
  const efficiencyReceipt = studyEfficiencyReceipt(minutes, weight);
  const points = legacy ? number(gain.points, 'academics.lastGain.points', 0, MAX_ACADEMIC_POINTS) : academicPoints(gain.points, 'academics.lastGain.points');
  const totalPoints = academicPoints(gain.totalPoints, 'academics.lastGain.totalPoints');
  if (!entry || totalPoints !== entry.points || points > totalPoints || (legacy && subjectId !== item.subjectId)) return invalid('academics.lastGain 与学科或实际学习进度不一致');
  const at = text(gain.at, 'academics.lastGain.at', 40);
  const stamp = /^第 ([1-9]\d{0,5}) 天 ([01]\d|2[0-3]):([0-5]\d)$/.exec(at);
  const day = stamp ? Number(stamp[1]) : 0;
  const total = stamp ? day * 1440 + Number(stamp[2]) * 60 + Number(stamp[3]) : 0;
  if (!stamp || day > 365000 || total > clock.day * 1440 + clock.hour * 60 + clock.minute) return invalid('academics.lastGain.at');
  if (legacy || gain.outcome === null) {
    if (hasEquipment || hasStationery || hasWeight) return invalid('academics.lastGain 旧记录不应包含装备加成');
    if (points !== minutes || !getAcademicSubject(majorId, subjectId) || (!legacy && extras.some(key => gain[key] !== null))) return invalid('academics.lastGain 旧学习记录不一致');
    return { majorId, subjects, lastGain: { subjectId, minutes, points, totalPoints, at, outcome: null, channel: null, interactionId: null, energyConsumed: null, moraleChange: null, stressChange: null }, ...correctionField };
  }
  const outcome = gain.outcome;
  if (outcome !== 'normal' && outcome !== 'inspiration' && outcome !== 'confusion') return invalid('academics.lastGain.outcome');
  const channel = gain.channel;
  if(channel==='talent'){
    const receipt=projectReceipt(majorId,gain.interactionId);
    if(!receipt || hasWeight || hasTalentBonus || hasEquipment || hasStationery || subjectId!==receipt.subject ||
        outcome!=='normal'||receipt.minutes!==minutes || points!==receipt.points || gain.energyConsumed!==receipt.cost ||
        gain.moraleChange!==0 || !Number.isInteger(gain.stressChange) || Number(gain.stressChange)>0 || Number(gain.stressChange)<-3)
      return invalid('academics.lastGain 专业实践记录不符');
    return {majorId,subjects,lastGain:{subjectId,minutes,points,totalPoints,at,outcome,channel,
      interactionId:String(gain.interactionId),energyConsumed:receipt.cost,moraleChange:0,stressChange:Number(gain.stressChange)},...correctionField};
  }
  if (channel !== 'classroom' && channel !== 'study-room' && channel !== 'bookshop' && channel !== 'background-self-study' && channel !== 'court-hearing' && channel !== 'soyo-house') return invalid('academics.lastGain.channel');
  const interactionId = gain.interactionId === null ? null : id(gain.interactionId, 'academics.lastGain.interactionId');
  if (channel === 'soyo-house') {
    const { energyDelta, id: practiceId, minutes: duration } = soyoBassPractice;
    if (hasEquipment || hasStationery || outcome !== 'normal' || subjectId !== 'music-theory' ||
      interactionId !== practiceId || minutes !== duration || gain.energyConsumed !== -energyDelta ||
      points <= 0 || points > studyEfficiencyPoints(BASS_SCORE_THEORY_POINTS, minutes, weight) || (points < studyEfficiencyPoints(BASS_SCORE_THEORY_POINTS, minutes, weight) && totalPoints !== MAX_ACADEMIC_POINTS))
      return invalid('academics.lastGain 照谱练习记录不一致');
    const moraleChange = number(gain.moraleChange, 'academics.lastGain.moraleChange', -100, 100, false);
    const stressChange = number(gain.stressChange, 'academics.lastGain.stressChange', -100, 100, false);
    return { majorId, subjects, lastGain: { ...efficiencyReceipt, subjectId, minutes, points, totalPoints, at, outcome, channel,
      interactionId, energyConsumed: -energyDelta, moraleChange, stressChange }, ...correctionField };
  }
  if (channel === 'court-hearing') {
    if (hasEquipment || hasStationery) return invalid('academics.lastGain 法庭旁听不使用装备加成');
    const observe = courtObservationServiceForMinutes(minutes);
    const energyConsumed = number(gain.energyConsumed, 'academics.lastGain.energyConsumed', 0, 100);
    const moraleChange = number(gain.moraleChange, 'academics.lastGain.moraleChange', -100, 100);
    const stressChange = number(gain.stressChange, 'academics.lastGain.stressChange', -100, 100);
    // Court observation has its own validated learning yield and fixed cost.
    if (subjectId !== 'law-advocacy' || interactionId !== null || outcome !== 'normal' ||
      minutes !== observe.minutes || points < 0 || points > studyEfficiencyPoints(courtObservationKnowledgeCap(minutes), minutes, weight) ||
      energyConsumed !== Math.max(0, -observe.effects.energy) ||
      moraleChange < 0 || moraleChange > observe.effects.morale ||
      stressChange > 0 || stressChange < observe.effects.stress)
      return invalid('academics.lastGain 法庭旁听记录不一致');
    return { majorId, subjects, lastGain: { subjectId, minutes, points, totalPoints, at,
      outcome, channel, interactionId, energyConsumed, moraleChange, stressChange }, ...correctionField };
  }
  const isFacultyPractice = channel === 'classroom' && interactionId !== null && campusPracticeSubject(interactionId, majorId) === subjectId;
  if (!isFacultyPractice && (channel === 'bookshop' || channel === 'background-self-study' ? interactionId !== null : !getCampusInterior(channel)!.interactions.some(item => item.id === interactionId && isStudyInteraction(item.id)))) return invalid('academics.lastGain.interactionId');
  const crossMajor = !getAcademicSubject(majorId, subjectId);
  if ((!crossMajor && outcome !== 'normal') || (crossMajor && (channel === 'background-self-study' || (channel === 'classroom' && !isFacultyPractice)))) return invalid('academics.lastGain 学习渠道或结果不一致');
  const multiplier = outcome === 'inspiration' ? 3 : outcome === 'confusion' ? 1 : 2;
  const energyConsumed = number(gain.energyConsumed, 'academics.lastGain.energyConsumed', 0, 100);
  const equipmentMultiplier = hasEquipment ? historicalAcademicMultiplier(gain.equipmentProfile, majorId, subjectId, !crossMajor) : 1;
  const baseStudyPoints = minutes * multiplier / 2 * equipmentMultiplier;
  const expectedStudyPoints = studyEfficiencyPoints(equipmentId ? Math.round(baseStudyPoints * R27ET1_STUDY_BONUS * 2) / 2 : baseStudyPoints, minutes, weight);
  if (!validStudyExtra(majorId,subjectId,channel,expectedStudyPoints,crossMajor,bonus) || points !== expectedStudyPoints + bonus || energyConsumed !== getStudyEnergyCost(minutes) + (outcome === 'confusion' ? 3 : 0)) return invalid('academics.lastGain 收益或消耗不一致');
  const moraleChange = number(gain.moraleChange, 'academics.lastGain.moraleChange', -100, 100);
  const stressChange = number(gain.stressChange, 'academics.lastGain.stressChange', -100, 100);
  const base = getActivityEffects('study', minutes);
  const morale = base.morale + (outcome === 'inspiration' ? 3 : outcome === 'confusion' ? -4 : 0);
  const stress = base.stress + (outcome === 'inspiration' ? -2 : outcome === 'confusion' ? 5 : 0);
  if (moraleChange < Math.min(0, morale) || moraleChange > Math.max(0, morale) || stressChange < Math.min(0, stress) || stressChange > Math.max(0, stress)) return invalid('academics.lastGain 精神或压力净变化不一致');
  return { majorId, subjects, lastGain: { ...efficiencyReceipt, ...(bonus ? {talentBonus:bonus}:{}), subjectId, minutes, points, totalPoints, at, outcome, channel, interactionId, energyConsumed, moraleChange, stressChange,
    ...(hasEquipment ? { equipmentProfile: gain.equipmentProfile as import('./equipment').EquipmentProfileId } : {}), ...(equipmentId ? { equipmentId } : {}) }, ...correctionField };
}

/** Convert historical money once; a persisted currency tag stops repeat conversions. */
function migrateHistoricalMoney(state: WorldState): void {
  state.player.balance = historicalToYen(state.player.balance);
  if (state.transit.lastRide) state.transit.lastRide.fare *= TOKYO_MONEY_FACTOR;
}

/** Reconstruct known fields; never merge untrusted save objects into live state. */
function parseInteractionEventRateState(value: unknown, clock: WorldState['clock']): InteractionEventRateState {
  const rate = object(value, ['version', 'checks'], 'interactionEventRate');
  if (rate.version !== 1 || !Array.isArray(rate.checks) || rate.checks.length > INTERACTION_EVENT_HISTORY_LIMIT)
    return invalid('interactionEventRate');
  const now = (clock.day - 1) * 1440 + clock.hour * 60 + clock.minute;
  const checks: InteractionEventRateState['checks'] = [];
  for (const [index, raw] of rate.checks.entries()) {
    const path = `interactionEventRate.checks[${index}]`;
    const row = object(raw, ['owner', 'at', 'locationId', 'arrival', 'offered'], path);
    if (!isProtagonistId(row.owner)) return invalid(`${path}.owner`);
    const at = number(row.at, `${path}.at`, 0, now);
    if (checks.length && at < checks[checks.length - 1]!.at) return invalid(`${path}.at 顺序`);
    checks.push({
      owner: row.owner as InteractionEventRateState['checks'][number]['owner'],
      at, locationId: place(row.locationId, `${path}.locationId`),
      arrival: boolean(row.arrival, `${path}.arrival`),
      offered: boolean(row.offered, `${path}.offered`),
    });
  }
  return { version: 1, checks };
}

const isProtagonistEncounter = (id: string): boolean => id === protagonistSceneId('custom') || PROTAGONISTS.some(owner => protagonistSceneId(owner) === id);

function protagonistViews(state: WorldState): WorldState[] {
  if (!state.protagonists) return [state];
  return [state, ...otherProtagonists(activeProtagonist(state), state).map(owner => {
    const view = { ...state, ...personState(state, owner) };
    const others = otherProtagonists(owner, state);
    return { ...view, protagonists: { ...state.protagonists!,
      accounts: { ...state.protagonists!.accounts, active: owner },
      ...protagonistSlots(others, id => personState(state, id)),
    } };
  })];
}

function hasLiveEncounter(state: WorldState): boolean {
  return worldSceneRoster(state).some(({ person, canTalk }) => person.id === state.scene?.encounterId && canTalk);
}

function isResidentEncounter(personId: string): boolean {
  return !!residentById(personId) && !isProtagonistEncounter(personId);
}

/** Called after movement/clock settlement, never as a substitute for input validation. */
function clearDepartedProtagonistEncounters(state: WorldState): WorldState {
  for (const view of protagonistViews(state)) {
    const encounterId = view.scene?.encounterId;
    if (!encounterId) continue;
    if (isProtagonistEncounter(encounterId) && !hasLiveEncounter(view)) view.scene!.encounterId = null;
    // A resident who has left for another city (or whose protagonist did) is no longer met.
    else if (isResidentEncounter(encounterId) && residentEncounterCityBlock(view, encounterId)) view.scene!.encounterId = null;
  }
  return state;
}

export function parseState(value: unknown, ownerOverride?: ProtagonistId): WorldState {
  const state = parseStateCore(value, true);
  projectTrainingSpirits(state);
  projectReadingSpirits(state);
  projectHygieneSpirits(state);
  projectFortuneSpirits(state);
  syncTalents(state,ownerOverride);
  validateLivehouseLinks(state);
  reconcileEstablishedBands(state);
  validateLivehouseLinks(state);
  for (const owner of state.protagonists ? enabledProtagonists(state) : [ownerOverride ?? 'soyo'] as ProtagonistId[]) {
    const personal = state.protagonists ? personState(state, owner) : state;
    // Only the reassembled world knows which personal slot owns this room.
    enforceGuestAccess(state, personal, owner);
    const booking = state.lodging?.[owner];
    if (booking && (booking.checkedOutAt !== undefined || booking.expiresAt <= gameMinute(state))) delete state.lodging![owner];
    validatePersonalEquipment(personal, owner);
    ensurePersonalBelongings(personal, owner);
  }
  for (const view of state.protagonists ? protagonistViews(state) : [state]) {
    const encounterId = view.scene?.encounterId;
    if (encounterId && isStoryNpcEncounter(encounterId) && !state.npcWorld?.npcs.some(row => row.npcId === encounterId))
      return invalid('scene.encounterId 指向未登记的人物');
    if (encounterId && isResidentEncounter(encounterId) && residentEncounterCityBlock(view, encounterId))
      return invalid('scene.encounterId 指向不在当前主角所在城市的常驻人物');
  }
  for (const view of protagonistViews(state)) {
    if (!view.scene?.encounterId || !isProtagonistEncounter(view.scene.encounterId)) continue;
    if (view.protagonists && view.scene.encounterId === protagonistSceneId(activeProtagonist(view))) return invalid('scene.encounterId 不能指向当前主角');
    if (view.protagonists && hasLiveEncounter(view)) continue;
    // Older Emma NPC encounters used authored anchors. They remain readable,
    // but the live population never reuses those anchors for a playable Emma.
    parseScenePresence(view.scene, view.interior, false, view.clock);
  }
  return state;
}

/** Personal compatibility projections lack the other protagonists until reassembled. */
function parseStateCore(value: unknown, deferProtagonists = false): WorldState {
  if (value && typeof value === 'object' && !Array.isArray(value) && ['1.12.0', '1.13.0'].includes(String((value as Record<string, unknown>).schema_version))) {
    const source = value as Record<string, unknown>;
    const hasYen = Object.hasOwn(source, 'currency');
    if (hasYen && source.currency !== 'JPY') return invalid('currency');
    const { protagonists, currency: _currency, worldChronicle: worldChronicleRaw, npcGiftDaily: npcGiftDailyRaw, ...rest } = source;
    // Parse all existing ledgers in their previous units before converting once.
    const base = parseStateCore({ ...rest, currency: 'JPY', schema_version: '1.11.0' }, deferProtagonists);
    const state: WorldState = { ...base, schema_version: '1.13.0', currency: 'JPY',
      ...(Object.hasOwn(source, 'worldChronicle') ? { worldChronicle: parseWorldChronicleState(worldChronicleRaw) } : {}),
      ...(Object.hasOwn(source, 'npcGiftDaily') ? { npcGiftDaily: parseNpcGiftDailyState(npcGiftDailyRaw) } : {}),
      protagonists: parseProtagonists(protagonists, base, value => parseStateCore(value, deferProtagonists), !hasYen) };
    if (!hasYen) {
      migrateHistoricalMoney(state);
      const p = state.protagonists!;
      for (const personal of [p.inactive, p.third, p.fourth, ...(p.fifth ? [p.fifth] : [])]) {
        personal.player.balance = historicalToYen(personal.player.balance);
        if (personal.transit.lastRide) personal.transit.lastRide.fare *= TOKYO_MONEY_FACTOR;
      }
      for (const owner of Object.values(p.accounts.people)) for (const key of ['gpt', 'claude', 'gemini'] as const)
        owner.cards[key] *= TOKYO_MONEY_FACTOR;
      for (const transaction of p.accounts.ledger) transaction.deltaCents *= TOKYO_MONEY_FACTOR;
      for (const order of p.orders) order.totalCents *= TOKYO_MONEY_FACTOR;
      for (const person of Object.values(p.backgroundLife?.people ?? {})) {
        const pending = person.pending;
        if (!pending) continue;
        if (pending.routeContext) pending.routeContext.player.balance = historicalToYen(pending.routeContext.player.balance);
        if (pending.arrival) {
          pending.arrival.fareCents *= TOKYO_MONEY_FACTOR;
          if (pending.arrival.transit.lastRide) pending.arrival.transit.lastRide.fare *= TOKYO_MONEY_FACTOR;
        }
      }
    }
    return state;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return invalid('state');
  const version = (value as Record<string, unknown>).schema_version;
  if (version !== '1.0.0' && version !== '1.1.0' && version !== '1.2.0' && version !== '1.3.0' && version !== '1.4.0' && version !== '1.5.0' && version !== '1.6.0' && version !== '1.7.0' && version !== '1.8.0' && version !== '1.9.0' && version !== '1.10.0' && version !== '1.11.0') return invalid('schema_version（支持 1.0.0 至 1.11.0）');
  const hasInteractionEventRate = version === '1.11.0' && Object.hasOwn(value, 'interactionEventRate');
  const hasAutonomousSms = version === '1.11.0' && Object.hasOwn(value, 'autonomousSms');
  const hasLivehouse = version === '1.11.0' && Object.hasOwn(value, 'livehouse');
  const hasMargoCafeDaily = version === '1.11.0' && Object.hasOwn(value, 'margoCafeDaily');
  const hasLawCareer = version === '1.11.0' && Object.hasOwn(value, 'lawCareer');
  const hasCourtroom = version === '1.11.0' && Object.hasOwn(value, 'courtroom');
  const hasNpcProfessions = version === '1.11.0' && Object.hasOwn(value, 'npcProfessions');
  const hasFortuneKiosk = version === '1.11.0' && Object.hasOwn(value, 'fortuneKiosk');
  const hasHygiene = version === '1.11.0' && Object.hasOwn(value, 'hygiene');
  const hasLeisure = version === '1.11.0' && Object.hasOwn(value, 'leisure');
  const hasLodging = version === '1.11.0' && Object.hasOwn(value, 'lodging');
  const hasGymTraining = version === '1.11.0' && Object.hasOwn(value, 'gymTraining');
  const hasFengjinClinic = version === '1.11.0' && Object.hasOwn(value, 'fengjinClinic');
  const hasWeather = version === '1.11.0' && Object.hasOwn(value, 'weather');
  const hasWorldChronicle = version === '1.11.0' && Object.hasOwn(value, 'worldChronicle');
  const hasNpcGiftDaily = version === '1.11.0' && Object.hasOwn(value, 'npcGiftDaily');
  const hasWardrobe = version === '1.11.0' && Object.hasOwn(value, 'wardrobe');
  const hasTableMeals = version === '1.11.0' && Object.hasOwn(value, 'tableMeals');
  const hasCooking = version === '1.11.0' && Object.hasOwn(value, 'cooking');
  const hasLivehouseVisit = version === '1.11.0' && Object.hasOwn(value, 'livehouseVisit');
  const hasCalifornia = version === '1.11.0' && Object.hasOwn(value, 'california');
  const hasMysteryVisitor = version === '1.11.0' && Object.hasOwn(value, 'mysteryVisitor');
  const hasAnthropicVisitor = version === '1.11.0' && Object.hasOwn(value, 'anthropicVisitor');
  const hasBass = version === '1.11.0' && Object.hasOwn(value, 'soyoBass');
  const hasTalents = version === '1.11.0' && Object.hasOwn(value, 'talents');
  const hasBookReading = version === '1.11.0' && Object.hasOwn(value, 'bookReading');
  const hasStoryItems = version === '1.11.0' && Object.hasOwn(value, 'storyItems');
  const hasNpcWorld = version === '1.11.0' && Object.hasOwn(value, 'npcWorld');
  const hasMorale = version === '1.8.0' || (version === '1.9.0' || version === '1.10.0' || version === '1.11.0');
  const hasInventory = version === '1.7.0' || hasMorale;
  const hasTransit = version === '1.6.0' || hasInventory;
  const hasInterior = version === '1.3.0' || version === '1.4.0' || version === '1.5.0' || hasTransit;
  const hasYen = Object.hasOwn(value, 'currency');
  const state = object(value, ['schema_version', ...(hasYen ? ['currency'] : []), 'clock', 'locationId', 'player', 'phone', 'contacts', 'schedule', 'journal', 'story', ...(version !== '1.0.0' ? ['scene'] : []), ...(hasInterior ? ['interior'] : []), ...(hasTransit ? ['transit'] : []), ...(hasInventory ? ['inventory'] : []), ...(hasStoryItems ? ['storyItems'] : []), ...(hasBass ? ['soyoBass'] : []), ...(hasBookReading ? ['bookReading'] : []), ...((version === '1.9.0' || version === '1.10.0' || version === '1.11.0') ? ['academics'] : []), ...(hasInteractionEventRate ? ['interactionEventRate'] : []), ...(hasAutonomousSms ? ['autonomousSms'] : []), ...(hasMargoCafeDaily ? ['margoCafeDaily'] : []), ...(hasLivehouse ? ['livehouse'] : []), ...(hasLawCareer ? ['lawCareer'] : []), ...(hasCourtroom ? ['courtroom'] : []), ...(hasNpcProfessions ? ['npcProfessions'] : []), ...(hasFengjinClinic ? ['fengjinClinic'] : []), ...(hasGymTraining ? ['gymTraining'] : []), ...(hasLeisure ? ['leisure'] : []), ...(hasTalents ? ['talents'] : []), ...(hasLodging ? ['lodging'] : []), ...(hasHygiene ? ['hygiene'] : []), ...(hasFortuneKiosk ? ['fortuneKiosk'] : []), ...(hasWeather ? ['weather'] : []), ...(hasTableMeals ? ['tableMeals'] : []), ...(hasCooking ? ['cooking'] : []), ...(hasLivehouseVisit ? ['livehouseVisit'] : []), ...(hasWorldChronicle ? ['worldChronicle'] : []), ...(hasNpcGiftDaily ? ['npcGiftDaily'] : []), ...(hasWardrobe ? ['wardrobe'] : []), ...(hasNpcWorld ? ['npcWorld'] : []), ...(hasCalifornia ? ['california'] : []), ...(hasMysteryVisitor ? ['mysteryVisitor'] : []), ...(hasAnthropicVisitor ? ['anthropicVisitor'] : [])], 'state');
  if (hasYen && state.currency !== 'JPY') return invalid('currency');
  const clock = object(state.clock, ['day', 'hour', 'minute'], 'clock');
  const player = object(state.player, ['energy', 'balance', ...(hasInventory ? ['health', 'stress', 'satiety', 'foodEnergy'] : []), ...(hasMorale ? ['morale'] : [])], 'player');
  const storyItems = hasStoryItems ? parseStoryItemCatalog(state.storyItems) : [];
  const inventory: WorldState['inventory'] = [];
  if (hasInventory) {
    if (!Array.isArray(state.inventory) || state.inventory.length > getInventoryCatalog().length + storyItems.length + equipmentCatalog.length + state.inventory.filter(row => typeof row?.itemId === 'string' && row.itemId.startsWith('fitted-')).length) return invalid('inventory');
    for (const [index, value] of state.inventory.entries()) {
      const path = `inventory[${index}]`;
      const hasEquipped = !!value && typeof value === 'object' && Object.hasOwn(value, 'equipped');
      const item = object(value, ['itemId', 'quantity', ...(hasEquipped ? ['equipped'] : [])], path);
      const itemId = id(item.itemId, `${path}.itemId`);
      if ((!getStoreItem(itemId, { storyItems }) && !getEquipmentItem(itemId)) || inventory.some(entry => entry.itemId === itemId)) return invalid(`${path}.itemId`);
      if (hasEquipped && getEquipmentItem(itemId) && typeof item.equipped !== 'boolean') return invalid(`${path}.equipped`);
      if (hasEquipped && !getEquipmentItem(itemId) &&
        (!isEquipmentSlot(item.equipped) || !canEquipItem(itemId, item.equipped) ||
          inventory.some(entry => entry.equipped === item.equipped))) return invalid(`${path}.equipped`);
      inventory.push({ itemId, quantity: number(item.quantity, `${path}.quantity`, 1, getEquipmentItem(itemId) ? 1 : INVENTORY_ITEM_LIMIT),
        ...(hasEquipped ? { equipped: (getEquipmentItem(itemId) ? boolean(item.equipped, `${path}.equipped`)
          : item.equipped as import('./equipment').EquipmentSlot) } : {}) });
    }
  }
  const parsedClock = { day: number(clock.day, 'clock.day', 1, 365000), hour: number(clock.hour, 'clock.hour', 0, 23), minute: number(clock.minute, 'clock.minute', 0, 59) };
  const weather = hasWeather ? parseWeather(state.weather, parsedClock.day) : weatherForDay(parsedClock.day);
  const locationId = place(state.locationId, 'locationId');
  const retiredOuting = locationId !== state.locationId;
  let savedScene = state.scene;
  if (retiredOuting) {
    const room = state.interior as Partial<InteriorPresence> | null;
    const exterior = state.scene as Partial<ScenePresence> | null;
    if (room?.roomId !== state.locationId || !exterior || typeof exterior.areaId !== 'string'
      || sceneLocationId(exterior.areaId) !== locationId) return invalid('旧地点与返回位置不一致');
    // Returning to the saved entrance costs no time or resources and drops the indoor encounter.
    savedScene = { ...exterior, encounterId: null };
  }
  const parsedInterior = hasInterior && !retiredOuting && state.interior !== null ? parseInteriorPresence(state.interior, version) : null;
  const npcWorld = hasNpcWorld ? parseNpcWorld(state.npcWorld) : undefined;
  const result: WorldState = {
    schema_version: '1.11.0', currency: 'JPY',
    clock: parsedClock,
    weather,
    ...(hasWorldChronicle ? { worldChronicle: parseWorldChronicleState(state.worldChronicle) } : {}),
    ...(hasNpcGiftDaily ? { npcGiftDaily: parseNpcGiftDailyState(state.npcGiftDaily) } : {}),
    ...(hasWardrobe ? { wardrobe: parseWardrobeState(state.wardrobe, npcWorld) } : {}),
    ...(npcWorld ? { npcWorld } : {}),
    locationId,
    scene: version === '1.0.0' || savedScene === null ? null : parseScenePresence(savedScene, parsedInterior, deferProtagonists, parsedClock),
    interior: parsedInterior,
    transit: hasTransit ? parseTransitState(state.transit, parsedClock) : createTransitState(),
    ...(hasInteractionEventRate ? { interactionEventRate: parseInteractionEventRateState(state.interactionEventRate, parsedClock) } : {}),
    ...(hasAutonomousSms ? { autonomousSms: parseAutonomousSmsState(state.autonomousSms, (parsedClock.day - 1) * 1440 + parsedClock.hour * 60 + parsedClock.minute) } : {}),
    ...(hasLivehouse ? { livehouse: parseLivehouseState(state.livehouse, (parsedClock.day - 1) * 1440 + parsedClock.hour * 60 + parsedClock.minute) } : {}),
    ...(hasMargoCafeDaily ? { margoCafeDaily: parseMargoCafeState(state.margoCafeDaily, parsedClock) } : {}),
    lawCareer: hasLawCareer ? parseLawCareerState(state.lawCareer) : initialLawCareer(),
    courtroom: hasCourtroom ? parseCourtroom(state.courtroom) : initialCourtroom(),
    npcProfessions: hasNpcProfessions ? parseNpcProfessions(state.npcProfessions) : initialNpcProfessions(),
    ...(hasGymTraining ? { gymTraining: parseGymTraining(state.gymTraining, parsedClock) } : {}),
    ...(hasLeisure ? { leisure: parseLeisure(state.leisure) } : {}),
    ...(hasLodging ? { lodging: parseLodging(state.lodging) } : {}),
    ...(hasHygiene ? { hygiene: parseHygiene(state.hygiene, parsedClock) } : {}),
    ...(hasFortuneKiosk ? { fortuneKiosk: parseFortuneKiosk(state.fortuneKiosk) } : {}),
    ...(hasFengjinClinic ? { fengjinClinic: parseFengjinClinicState(state.fengjinClinic) } : {}),
    ...(hasTableMeals ? {tableMeals:parseTableMeals(state.tableMeals)} : {}),
    ...(hasCooking ? { cooking: parseCookingState(state.cooking) } : {}),
    ...(hasCalifornia ? { california: parseCaliforniaState(state.california) } : {}),
    ...(hasMysteryVisitor ? { mysteryVisitor: parseMysteryVisitorState(state.mysteryVisitor) } : {}),
    ...(hasAnthropicVisitor ? { anthropicVisitor: parseMysteryVisitorState(state.anthropicVisitor) } : {}),
    ...(hasLivehouseVisit ? { livehouseVisit: parseLivehouseVisit(state.livehouseVisit) } : {}),
    player: { energy: hasMorale ? energyNumber(player.energy, 'player.energy') : number(player.energy, 'player.energy', 0, 100), balance: number(player.balance, 'player.balance', 0, 20_000_000, false),
      ...(hasInventory ? { health: number(player.health, 'player.health', 0, 100), stress: number(player.stress, 'player.stress', 0, 100), satiety: number(player.satiety, 'player.satiety', 0, 100), foodEnergy: number(player.foodEnergy, 'player.foodEnergy', 0, 3000) } : initialPlayerNeeds),
      morale: hasMorale ? number(player.morale, 'player.morale', 0, 100) : 70 },
    inventory, storyItems,
    ...(hasBass ? { soyoBass: parseBass(state.soyoBass) } : {}),
    ...(hasTalents ? { talents: parseTalents(state.talents, (state.academics as AcademicState|null)?.majorId) } : {}),
    ...(hasBookReading ? { bookReading: parseBookReading(state.bookReading) } : {}),
    academics: (version === '1.9.0' || version === '1.10.0' || version === '1.11.0') ? parseAcademics(state.academics, parsedClock, version === '1.9.0') : null,
    phone: list(state.phone, 'phone', STATE_LIMITS.phone, (value, path) => {
      const item = object(value, ['id', 'npcId', 'text', 'read', 'at'], path);
      return { id: id(item.id, `${path}.id`), npcId: id(item.npcId, `${path}.npcId`), text: text(item.text, `${path}.text`, 4000), read: boolean(item.read, `${path}.read`), at: text(item.at, `${path}.at`, 40) };
    }),
    contacts: list(state.contacts, 'contacts', CONTACT_PROFILE_LIMITS.contacts, (value, path) => {
      const hasConfession = !!value && typeof value === 'object' && Object.hasOwn(value, 'confession');
      const hasRelationNote = !!value && typeof value === 'object' && Object.hasOwn(value, 'relationNote');
      const item = object(value, ['id', 'name', 'tag', 'summary', 'affinity', 'status', ...(version === '1.11.0' ? ['portraitId', 'sourcePersonId', 'isMain'] : []), ...(hasRelationNote ? ['relationNote'] : []), ...(hasConfession ? ['confession'] : [])], path);
      const contactId = id(item.id, `${path}.id`);
      const portrait = savedPortrait(item.portraitId);
      const profile = version === '1.11.0' ? {
        portraitId: isCharacterPortraitId(portrait) ? portrait : invalid(`${path}.portraitId`),
        sourcePersonId: item.sourcePersonId === null ? null : id(item.sourcePersonId, `${path}.sourcePersonId`),
        isMain: boolean(item.isMain, `${path}.isMain`),
      } : legacyCharacterProfile(contactId);
      const relationNote = hasRelationNote ? text(item.relationNote, `${path}.relationNote`, 240) : undefined;
      return { id: contactId, name: text(item.name, `${path}.name`, 80), tag: text(item.tag, `${path}.tag`, 80), summary: text(item.summary, `${path}.summary`, 2000), affinity: number(item.affinity, `${path}.affinity`, -100, 100), status: text(item.status, `${path}.status`, 200), ...profile, ...(relationNote ? { relationNote } : {}), ...(hasConfession ? { confession: isConfessionStatus(item.confession) ? item.confession : invalid(`${path}.confession`) } : {}) };
    }),
    schedule: list(state.schedule, 'schedule', 100, (value, path) => {
      const item = object(value, ['id', 'title', 'locationId', 'time', 'done'], path);
      return { id: id(item.id, `${path}.id`), title: text(item.title, `${path}.title`, 200), locationId: place(item.locationId, `${path}.locationId`), time: time(item.time, `${path}.time`), done: boolean(item.done, `${path}.done`) };
    }),
    journal: list(state.journal, 'journal', STATE_LIMITS.journal, (value, path) => {
      const keys = value && typeof value === 'object' ? Object.keys(value) : [];
      const mode = keys.includes('tram') ? 'tram' : keys.includes('bus') ? 'bus' : keys.includes('taxi') ? 'taxi' : null;
      const item = object(value, mode ? ['id', 'text', 'at', mode] : ['id', 'text', 'at'], path);
      const entry = { id: id(item.id, path + '.id'), text: text(item.text, path + '.text', 1000), at: text(item.at, path + '.at', 40) };
      if (!mode) return entry;
      const key = path + '.' + mode;
      const ride = object(item[mode], ['from', 'to', 'departureHour', 'weather', ...(mode === 'taxi' ? ['minutes', 'fare'] : [])], key);
      const weather = ride.weather;
      if (!(mode === 'bus' && weather === null) && !(typeof weather === 'string' && isWeatherId(weather))) return invalid(key + '.weather');
      return { ...entry, [mode]: { from: text(ride.from, key + '.from', 80), to: text(ride.to, key + '.to', 80),
        departureHour: number(ride.departureHour, key + '.departureHour', 0, 23), weather,
        ...(mode === 'taxi' ? { minutes: number(ride.minutes, key + '.minutes', 1, 1440), fare: number(ride.fare, key + '.fare', 1, 100_000) } : {}) } };
    }),
    story: retainStoryHistory(list(state.story, 'story', STATE_LIMITS.story, (value, path) => {
      const hasParticipants = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'participantIds');
      const hasSideBeats = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'otherSideBeats');
      const hasReturnStory = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'returnStory');
      const hasInnerThoughts = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'innerThoughts');
      const hasPhoneStage = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'phoneStage');
      const hasSummary = version === '1.11.0' && !!value && typeof value === 'object' && Object.hasOwn(value, 'summary');
      const item = object(value, ['id', 'role', 'text', ...(hasParticipants ? ['participantIds'] : []),
        ...(hasSideBeats ? ['otherSideBeats'] : []), ...(hasReturnStory ? ['returnStory'] : []),
        ...(hasInnerThoughts ? ['innerThoughts'] : []), ...(hasSummary ? ['summary'] : []), ...(hasPhoneStage ? ['phoneStage'] : [])], path);
      if (hasInnerThoughts && item.role !== 'assistant') return invalid(`${path}.innerThoughts`);
      if (hasSummary && item.role !== 'assistant') return invalid(`${path}.summary`);
      if (item.role !== 'user' && item.role !== 'assistant') return invalid(`${path}.role`);
      let participantIds: string[] | undefined;
      if (hasParticipants) {
        if (!Array.isArray(item.participantIds) || item.participantIds.length > 8) return invalid(`${path}.participantIds`);
        participantIds = item.participantIds.map((value, index) => id(value, `${path}.participantIds[${index}]`));
        if (new Set(participantIds).size !== participantIds.length) return invalid(`${path}.participantIds 重复`);
      }
      let otherSideBeats: NonNullable<WorldState['story'][number]['otherSideBeats']> | undefined;
      if (hasSideBeats) {
        if (item.role !== 'assistant' || !Array.isArray(item.otherSideBeats) || !item.otherSideBeats.length || item.otherSideBeats.length > 3)
          return invalid(`${path}.otherSideBeats`);
        const used = new Set<string>();
        otherSideBeats = item.otherSideBeats.map((rawBeat: unknown, beatIndex: number) => {
          const beat = object(rawBeat, ['protagonists', 'text'], `${path}.otherSideBeats[${beatIndex}]`);
          if (!Array.isArray(beat.protagonists) || beat.protagonists.length < 1 || beat.protagonists.length > 3)
            return invalid(`${path}.otherSideBeats protagonists`);
          const protagonists = beat.protagonists.map((raw: unknown) => {
            if (typeof raw !== 'string' || !isProtagonistId(raw) || used.has(raw))
              return invalid(`${path}.otherSideBeats 主角身份`);
            used.add(raw);
            return raw as (typeof PROTAGONISTS)[number];
          });
          return { protagonists, text: text(beat.text, `${path}.otherSideBeats text`, 1200) };
        });
      }
      if (hasReturnStory && (!hasSideBeats || item.role !== 'assistant')) return invalid(`${path}.returnStory`);
      let phoneStage: WorldState['story'][number]['phoneStage'];
      if (hasPhoneStage) {
        if (item.role !== 'assistant' || typeof item.id !== 'string' || !item.id.startsWith('phone-scene:')) return invalid(`${path}.phoneStage`);
        const stage=object(item.phoneStage,['actorId','at','locationId','kind','coords','outfitId','category'],`${path}.phoneStage`);
        if (!['room','outdoor','unknown'].includes(String(stage.kind)) || !(stage.category===null||['casual','school','work','performance','formal','warm','summer'].includes(String(stage.category)))) return invalid(`${path}.phoneStage`);
        const coords=stage.coords===null?null:object(stage.coords,['x','z'],`${path}.phoneStage.coords`);
        phoneStage={actorId:id(stage.actorId,`${path}.phoneStage.actorId`),at:number(stage.at,`${path}.phoneStage.at`,0,525600000),locationId:stage.locationId===null?null:id(stage.locationId,`${path}.phoneStage.locationId`),kind:stage.kind as NonNullable<typeof phoneStage>['kind'],coords:coords?{x:number(coords.x,`${path}.phoneStage.x`,-100000,100000,false),z:number(coords.z,`${path}.phoneStage.z`,-100000,100000,false)}:null,outfitId:stage.outfitId===null?null:id(stage.outfitId,`${path}.phoneStage.outfitId`),category:stage.category as NonNullable<typeof phoneStage>['category']};
      }
      return { id: id(item.id, `${path}.id`), role: item.role,
        text: text(item.text, `${path}.text`, STATE_LIMITS.storyText),
        ...(participantIds ? { participantIds } : {}),
        ...(otherSideBeats ? { otherSideBeats } : {}),
        ...(hasReturnStory ? { returnStory: text(item.returnStory, `${path}.returnStory`, 2000) } : {}),
        ...(hasInnerThoughts ? { innerThoughts: parseSavedInnerThoughts(item.innerThoughts, `${path}.innerThoughts`) } : {}),
        ...(hasSummary ? { summary: parseSavedTurnSummary(item.summary, `${path}.summary`) } : {}),
        ...(phoneStage ? { phoneStage } : {}) };
    })),
  };
  if (!result.interior && result.scene) {
    const previous = previousUniversityArea(result.scene.x,result.scene.z,result.scene.areaId);
    if (previous && sceneLocationId(previous) === result.locationId)
      result.locationId = sceneLocationId(result.scene.areaId);
  }
  if (result.scene?.areaId === 'construction-site' && result.locationId === 'neighborhood') result.locationId = 'construction-site';
  if (!result.interior && result.locationId === 'city-roads' &&
      (result.scene?.areaId === budokan.id || result.scene?.areaId === marketStreet.id || result.scene?.areaId === fortuneKiosk.id)) result.locationId = result.scene.areaId;
  if (result.phone.some(message => !result.contacts.some(contact => contact.id === message.npcId))) return invalid('phone.npcId 引用');
  const sourceIds = result.contacts.flatMap(contact => contact.sourcePersonId ? [contact.sourcePersonId] : []);
  if (new Set(sourceIds).size !== sourceIds.length) return invalid('contacts.sourcePersonId 重复');
  if (version === '1.0.0' && !['gate', 'library', 'cafe', 'dorm'].includes(result.locationId)) return invalid('1.0.0 locationId');
  if (!hasInterior && getCampusInterior(result.locationId)) return invalid('旧版 locationId');
  if (!hasTransit && (isFarTransitLocation(result.locationId) || (result.scene && (result.scene.x < -70 || result.scene.x > 70 || result.scene.z < -60 || result.scene.z > 90)))) return invalid('旧版 scene 或 locationId 超出原范围');
  // Preserve a legitimate pre-Tokyo hearing save. Only the authentic old
  // courtroom exterior is relocated, not arbitrary malformed locations.
  if (result.interior?.roomId === 'court-hearing' && result.courtroom?.active &&
    result.scene?.areaId === 'grand-commercial' &&
    Math.hypot(result.scene.x + 145, result.scene.z + 158) <= INTERIOR_ENTRANCE_RANGE) {
    const courtEntrance = getCampusInterior('court-hearing')!.entrance;
    result.scene = { ...sceneCoordinates(courtEntrance.x, courtEntrance.z, courtEntrance.yaw),
      seed: result.scene.seed, encounterId: null };
  }
  settleWalkedPlace(result);
  if (result.interior) {
    const room = getCampusInterior(result.interior.roomId)!;
    const validEntrance = hotelForRoom(room.id) ? result.scene === null
      : result.scene && sceneLocationId(result.scene.areaId) === room.parentLocationId
        && Math.hypot(result.scene.x - room.entrance.x, result.scene.z - room.entrance.z) <= INTERIOR_ENTRANCE_RANGE;
    if (result.locationId !== room.id || !validEntrance) return invalid('interior 与室外返回位置或 locationId 不一致');
    const study = result.interior.lastStudy;
    if (study && study.energyConsumed > getStudyEnergyCost(study.minutes)) {
      const gain = result.academics?.lastGain;
      if (!gain || gain.outcome !== 'confusion' || gain.channel !== room.id || gain.interactionId !== study.interactionId
        || gain.minutes !== study.minutes || gain.energyConsumed !== study.energyConsumed) return invalid('interior.lastStudy 额外消耗缺少已结算阅读结果');
    }
  } else {
    if (getCampusInterior(result.locationId)) return invalid('locationId 缺少 interior');
    if (isFarTransitLocation(result.locationId) && !result.scene) return invalid('远地 locationId 缺少 scene');
    if (result.scene && sceneLocationId(result.scene.areaId) !== result.locationId) return invalid('scene 与 locationId 不一致');
  }
  if (!hasYen) migrateHistoricalMoney(result);
  return result;
}

/** Open ground between named places; nobody can travel here, only older saves stop on it. */
const walkedAreaIds: ReadonlySet<string> = new Set(['campus', 'neighborhood', 'city-roads']);
function settleWalkedPlace(state: WorldState) {
  if (state.interior || !walkedAreaIds.has(state.locationId)) return;
  if (state.scene && sceneLocationId(state.scene.areaId) !== state.locationId) return;
  const from = state.scene ?? sceneLandmarks.find(point => point.id === 'south-gate')!;
  const landmark = sceneLandmarks.reduce((best, point) =>
    !timedTravelClosure(sceneLocationId(point.id), state.clock) &&
      Math.hypot(point.x - from.x, point.z - from.z) < Math.hypot(best.x - from.x, best.z - from.z) ? point : best);
  state.locationId = sceneLocationId(landmark.id);
  if (state.scene) state.scene = { ...sceneCoordinates(landmark.x, landmark.z, state.scene.yaw), seed: state.scene.seed, encounterId: null };
}

const isStoryNpcEncounter = (personId: string) => personId.startsWith('npc-');
/** The bag behind a person or contact ID; null for playable protagonists. */
function npcPersonBag(state: WorldState, personId: string): string | null {
  const contact = state.contacts.find(row => row.id === personId || row.sourcePersonId === personId);
  return npcBagOwner(contact ?? { id: personId, sourcePersonId: null });
}

/** Transient observation of validated moves, including multiple legs in one story.
 * Callers enqueue their collected views only after the whole turn has been saved. */
export type StoryTravelObserver = (before: WorldState, after: WorldState, action: Extract<WorldAction, { type: 'novel_travel' }>) => void;

interface StoryActionContext {
  talks: Map<string, NpcMeeting>;
  evidence?: { input: string; reply: GeneratedStory };
  onTravel?: StoryTravelObserver;
}

/** Apply a validated sequence on a private clone; the caller alone persists it. */
function applyLegacyStoryActions(state: WorldState, actions: readonly StoryAction[], turnId = 'preview', worldAuthority?: WorldState, ownerOverride?: ProtagonistId, context?: StoryActionContext, facultyPracticeId?: string, lessonKind?: string): WorldState {
  const evidence = context?.evidence;
  const owner = worldAuthority?.protagonists?.accounts.active ?? ownerOverride ?? activeProtagonist(state);
  let next = parseStateCore(state, true);
  // The legacy view omits the four-protagonist account owner. The court's
  // active speaker and filing payer must still be the selected protagonist.
  const courtView = (legacy: WorldState): WorldState =>
    worldAuthority?.protagonists ? { ...legacy, protagonists: worldAuthority.protagonists } : legacy;
  const validated = validateStoryActions(actions, courtView(next));
  if (validated.filter(action => action.type === 'service' && hotelForService(action.serviceId) && action.serviceId.endsWith('-check-in')).length > 1)
    throw new Error('一次只能办理一间客房的入住。');
  if (isCourtInSession(courtView(next)) && validated.some(action => !['court_step','court_assist','court_settlement','court_finish','transfer','relationship','promote_relationship','confession','talent_award'].includes(action.type)))
    throw new Error('庭审正在进行，不能离开法庭或进行其他活动；请先结案。');
  if (!isCourtInSession(courtView(next)) && validated.some(action => action.type === 'court_step' || action.type === 'court_assist' || action.type === 'court_finish'))
    throw new Error('当前没有进行中的庭审。');
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(turnId)) throw new Error('剧情行动记录 ID 无效。');
  const clearInteriorActivity = () => {
    if (next.interior) { next.interior.activityId = null; next.interior.lastRest = null; next.interior.lastStudy = null; }
  };
  function travel(move: Extract<WorldAction, { type: 'novel_travel' }>, traveler = ownerOverride) {
    const start = next;
    next = reduceLegacyState(start, move, worldAuthority, traveler);
    context?.onTravel?.(courtView(start), courtView(next), move);
  }
  for (const [index, action] of validated.entries()) {
    const energyAtStart = next.player.energy, actionStart = gameMinute(next);
    switch (action.type) {
      case 'equip':
      case 'unequip': {
        if (getEquipmentItem(action.itemId)) {
          if (action.slot && action.slot !== 'special') throw new Error('珍藏只能放进特殊道具栏。');
          if (setEquipment(next, owner, action.itemId, action.type === 'equip' && action.slot !== null))
            note(next, `${action.type === 'equip' && action.slot !== null ? '开始随身使用' : '收起'}${getEquipmentItem(action.itemId)!.name}。`);
        } else if (getStoreItem(action.itemId)?.equipmentKind) {
          const slot = action.type === 'unequip' || action.slot === null ? null : action.slot ?? 'permanent-1';
          if (slot !== null && !isEquipmentSlot(slot)) throw new Error('无效装备栏。');
          setEquipmentSlot(next, action.itemId, slot);
          note(next, `已${slot === null ? '卸下' : '装备'}${getStoreItem(action.itemId)!.name}。`);
        } else throw new Error('无效装备物品。');
        break;
      }
      case 'enter_interior': {
        const owner = ownerOverride ?? activeProtagonist(worldAuthority ?? next);
        if (action.roomId !== protagonistHomeRooms[owner]) throw new Error('只能用自己的钥匙进入本人住宅。');
        next = reduceLegacyState(next, action, worldAuthority, owner);
        break;
      }
      case 'go_home': {
        const owner = ownerOverride ?? activeProtagonist(worldAuthority ?? next);
        if (sameHome(next.interior?.roomId, protagonistHomeRooms[owner])) break;
        travel({ type: 'novel_travel', locationId: protagonistHomeRooms[owner] }, owner);
        break;
      }
      case 'talk': {
        // Only the focus is singular. Keep the first checked meeting for each NPC in action order.
        if (next.scene?.encounterId !== action.personId)
          next = reduceLegacyState(next, { type: 'encounter', personId: action.personId }, worldAuthority);
        if (context && !isProtagonistEncounter(action.personId) && !context.talks.has(action.personId))
          context.talks.set(action.personId, npcMeetingAtEncounter(courtView(next), action.personId));
        break;
      }
      case 'exchange_contact': {
        const person = storyParticipant(courtView(next), validated, index, action.npcId);
        if (!person || person.protagonistId === owner || (person.id !== action.npcId && (!person.protagonistId || `protagonist-${person.protagonistId}` !== action.npcId && person.protagonistId !== action.npcId)))
          throw new Error('必须与对方实际相遇并获得同意才能交换联系方式。');
        if (evidence) verifySocialConsentEvidence(person, action.consentQuote, evidence.reply);
        const contactId = person.protagonistId ? 'protagonist-' + person.protagonistId : person.id;
        if (next.contacts.some(contact => contact.id === contactId || contact.id === person.id || contact.sourcePersonId === person.id))
          throw new Error('双方已经交换联系方式。');
        if (next.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) throw new Error('联系人已满。');
        if (next.contacts.some(contact => contact.name.trim() === person.name.trim())) throw new Error('已有同名联系人。');
        next.contacts.push({ id: contactId, sourcePersonId: person.id, name: person.name,
          portraitId: person.portraitId, summary: person.description.slice(0, 2000), isMain: true,
          tag: '当面结识', affinity: 0, status: '已交换联系方式' });
        note(next, `与${person.name}交换联系方式。`);
        break;
      }
      case 'social_invite': {
        if (action.source !== 'meeting') break;
        const person = storyParticipant(courtView(next), validated, index, action.targetId);
        if (!person) throw new Error('当面邀约必须双方实际在场。');
        if (evidence && action.outcome !== 'pending')
          verifySocialConsentEvidence(person, action.responseQuote, evidence.reply);
        break;
      }
      case 'send_sms':
      case 'group_chat':
      case 'social_agenda': break;
      case 'court_docket':
      case 'court_special':
      case 'court_open':
      case 'court_quote':
      case 'court_step':
      case 'court_assist':
      case 'court_settlement':
      case 'court_fulfill':
      case 'court_finish': {
        const settled = courtStoryAction(courtView(next), action);
        next = legacyView(settled.state);
        if (settled.minutes) advance(next, settled.minutes);
        if (settled.reward) next.player.balance += settled.reward;
        if (action.type === 'court_finish') {
          const latest = next.courtroom?.results.at(-1);
          const sherry = next.npcProfessions?.people['majo-sherry'];
          if (sherry && latest?.owner === 'emma' && latest.source === 'commission' && latest.solvedBy === 'sherry')
            sherry.careerExperience = Math.min(10_000_000, sherry.careerExperience + Math.round(latest.experience * 1.5));
        }
        note(next, action.type === 'court_docket' ? '事务所公布今日三份委托。' : action.type === 'court_special' ? '特殊委托卷宗已送达。' : action.type === 'court_open' ? '随机委托已受理，庭审开始。' : action.type === 'court_quote' ? '诉前咨询与费用报价已确认。' : action.type === 'court_step' ? '庭审有了新的进展：' + action.summary : action.type === 'court_assist' ? '橘雪莉正式接手庭审。' : action.type === 'court_settlement' ? '双方提出了新的和解条件，等待原告决定。' : action.type === 'court_fulfill' ? '已记录法律义务履行：'+action.description : '庭审已结束：' + action.summary);
        break;
      }
      case 'travel': travel({ type: 'novel_travel', locationId: action.locationId, ...(action.mode ? { mode: action.mode } : {}) }); break;
      case 'leisure':
        next = reduceLegacyState(next, action, worldAuthority, ownerOverride);
        break;
      case 'service': {
        if (action.serviceId === COURT_OBSERVE_ID && next.academics && studyEfficiency(next) === STUDY_EFFICIENCY_MIN) throw new Error(STUDY_EXHAUSTED);
        if (action.serviceId !== COURT_OBSERVE_ID) {
          next = reduceLegacyState(next, { type: 'location_service', serviceId: action.serviceId },
            worldAuthority, ownerOverride);
          break;
        }
        // Same service as the UI, with one real-time settlement for any integer
        // minute duration. The narrator selects the knowledge gain; the reducer
        // validates it and the quoted physical costs before saving.
        const court = getCampusInterior('court-hearing')!;
        if (next.locationId === 'courthouse' && !next.interior) {
          if (next.scene && next.scene.areaId !== 'courthouse')
            throw new Error('当前不在法院入口，无法直接进入旁听席。');
          next.scene = { ...sceneCoordinates(court.entrance.x, court.entrance.z, court.entrance.yaw),
            seed: next.scene?.seed ?? 'court-observation', encounterId: null };
          next = reduceLegacyState(next, { type: 'enter_interior', roomId: court.id }, worldAuthority);
        }
        if (next.locationId !== court.id || next.interior?.roomId !== court.id)
          throw new Error('请先前往审判法庭大厅，再进入公开法庭旁听。');
        next = reduceLegacyState(next, {
          type: 'location_service', serviceId: COURT_OBSERVE_ID,
          ...(action.minutes !== undefined ? { minutes: action.minutes, knowledgeGain: action.knowledgeGain } : {}),
        }, worldAuthority);
        break;
      }
      case 'instrument_work': next = reduceLegacyState(next, action, worldAuthority, ownerOverride); break;
      case 'buy': next = reduceLegacyState(next, { type: 'buy_item', itemId: action.itemId, quantity: action.quantity }, worldAuthority); break;
      case 'pack': next = reduceLegacyState(next, { type: 'pack_item', itemId: action.itemId, quantity: action.quantity }); break;
      case 'takeaway': next = reduceLegacyState(next, { type: 'pack_service', serviceId: action.serviceId, quantity: action.quantity }); break;
      case 'gift': next = reduceLegacyState(next, { ...action, type: 'gift_item' }, worldAuthority, ownerOverride); break;
      case 'create_item': {
        const catalog = next.storyItems ??= [];
        if (action.definition && !catalog.some(row => row.itemId === action.itemId))
          catalog.push({ itemId: action.itemId, definition: action.definition });
        const item = getStoreItem(action.itemId, next)!;
        const owned = next.inventory.find(row => row.itemId === action.itemId);
        if ((owned?.quantity ?? 0) + action.quantity > INVENTORY_ITEM_LIMIT)
          throw new Error(`${item.name}最多可保存 ${INVENTORY_ITEM_LIMIT} ${item.useUnit}。`);
        if (owned) owned.quantity += action.quantity;
        else next.inventory.push({ itemId: action.itemId, quantity: action.quantity });
        note(next, `获得${item.name} ${action.quantity} ${item.useUnit}。${action.reason}`);
        break;
      }
      case 'campus_bond': {
        const { type, ...change } = action;
        const world = next.npcWorld ??= emptyNpcWorld();
        const bonds = world.campusBonds ??= [];
        const previous = bonds.findIndex(b => b.from === change.from && b.to === change.to);
        if (previous < 0) bonds.push(change);
        else bonds[previous] = change;
        break;
      }
      case 'create_npc': {
        if (isPrivateHotelRoom(next.locationId)) throw new Error('请到旅馆大堂与访客会面。');
        if (!next.interior && !next.scene) next.scene = worldScenePresence(next);
        const npc = placeStoryNpc(next, action.npcId, action.definition);
        note(next, `${npc.definition.name}（${npc.definition.identity}）出现在身边。${action.reason}`);
        break;
      }
      case 'npc_give': {
        const person = storyParticipant(courtView(next), validated, index, action.npcId);
        if (!person || person.protagonistId || person.id !== action.npcId) throw new Error('对方必须在身边才能当面递东西。');
        const holder = npcPersonBag(next, person.id);
        if (!holder) throw new Error('主角之间请使用各自的背包。');
        const item = npcBagItem(next, action.itemId);
        if (!item) throw new Error('这件物品没有登记。');
        const owned = next.inventory.find(row => row.itemId === action.itemId);
        if ((owned?.quantity ?? 0) + action.quantity > INVENTORY_ITEM_LIMIT)
          throw new Error(`${item.name}最多可保存 ${INVENTORY_ITEM_LIMIT} ${item.useUnit}。`);
        if (takeFromNpcBag(next, holder, action.itemId, action.quantity) !== action.quantity)
          throw new Error(`${person.name}没有这么多${item.name}。`);
        adoptNpcStoryItem(next, action.itemId);
        if (owned) owned.quantity += action.quantity;
        else next.inventory.push({ itemId: action.itemId, quantity: action.quantity });
        note(next, `${person.name}递来${item.name} ${action.quantity} ${item.useUnit}。${action.reason}`);
        break;
      }
      case 'receive_scene_gift':
      case 'npc_trait_gift': {
        if (action.type === 'receive_scene_gift' && !sceneGiftOffers(courtView(next)).some(
          offer => offer.npcId === action.npcId && offer.itemId === action.itemId)) throw new Error('此时无法当面收下这份礼物。');
        const quantity = action.type === 'receive_scene_gift' ? 1 : action.quantity;
        const item = getStoreItem(action.itemId)!;
        // Authored gifts come from the giver's own source (garden, shop, home);
        // anything of the same kind already in the giver's bag is handed over first.
        const giverBag = npcPersonBag(next, action.npcId);
        if (giverBag) takeFromNpcBag(next, giverBag, action.itemId, quantity);
        const entry = next.inventory.find(row => row.itemId === action.itemId);
        if (entry) {
          if (entry.quantity + quantity > INVENTORY_ITEM_LIMIT)
            throw new Error(`${item.name} 最多保存 ${INVENTORY_ITEM_LIMIT} 个使用单位。`);
          entry.quantity += quantity;
        } else {
          next.inventory.push({ itemId: action.itemId, quantity: quantity });
        }
        const giver = next.contacts.find(c => c.id === action.npcId || c.sourcePersonId === action.npcId)?.name ?? action.npcId;
        note(next, action.type === 'receive_scene_gift' ? `收下了${giver}递来的${item.name}。`
          : `${giver}在今日初次见面时递来 ${quantity} ${item.useUnit}${item.name}：${action.reason}`);
        break;
      }
      case 'use': next = reduceLegacyState(next, { type: 'use_item', itemId: action.itemId }, worldAuthority, ownerOverride); break;
      case 'interact':
        if (studyEfficiency(next) === STUDY_EFFICIENCY_MIN && (highSchoolStudy(action.interactionId) || isCampusStudyActivity(action.interactionId) || courseAction(action.interactionId) || isStudyInteraction(action.interactionId) || action.interactionId === soyoBassPractice.id && action.practiceMode === 'score')) throw new Error(STUDY_EXHAUSTED);
        if (getCampusInterior(next.interior?.roomId)?.interactions.some(item => item.bedSleep && item.id === action.interactionId) || isStudyInteraction(action.interactionId)) throw new Error('休息或学习请使用包含明确分钟数的剧情行动。');
        next = reduceLegacyState(next, { type: 'novel_approach', interactionId: action.interactionId });
        next = reduceLegacyState(next, { ...action, type: 'interior_interact' }, worldAuthority, ownerOverride);
        break;
      case 'rest': {
        if (action.kind === 'sleep') {
          next = reduceLegacyState(next, { type: 'interior_rest', roomId: next.interior?.roomId ?? '', minutes: action.minutes }, worldAuthority, ownerOverride);
          break;
        }
        if (action.kind !== 'wait') {
          const blocked = hotelActivityBlocked(next, action.minutes, owner);
          if (blocked) throw new Error(blocked);
        }
        const before = { ...next.player };
        advance(next, action.minutes);
        const recovery = action.kind === 'wait' ? Math.floor(action.minutes / 15) * 2 : Math.floor(action.minutes * .4);
        next.player.energy = adjustEnergy(next.player.energy, recovery);
        if (action.kind !== 'wait') restEffects(next, action.minutes, false, sameHome(next.interior?.roomId,protagonistHomeRooms[owner])||next.interior?.roomId==='dorm-room');
        applyActivityEffects(next, action.kind === 'wait' ? 'wait' : 'rest', action.minutes);
        clearInteriorActivity();
        note(next, `根据你的行动${{ rest: '休息', wait: '等待' }[action.kind]} ${action.minutes} 分钟。${activityChangeNote(before, next.player)}`);
        break;
      }
      case 'study': {
        if (turnId !== 'university-course' && studyEfficiency(next) === STUDY_EFFICIENCY_MIN) throw new Error(STUDY_EXHAUSTED);
        const subject = getAcademicSubjectById(action.subjectId)!;
        if (!next.academics) throw new Error('请先选择专业，再开始学习。');
        const readingVenue = bookReadingVenueAt(next);
        const building = universityRoomIndex.get(next.locationId)?.building;
        const facultyPractice = facultyPracticeId && independentStudySubject(next, facultyPracticeId) === action.subjectId;
        const selfStudy = lessonKind === 'background-self-study';
        const channel = selfStudy ? 'background-self-study' : facultyPractice ? 'classroom' : readingVenue ? 'bookshop' : building?.major ? 'classroom' : building?.id === 'uni-library' ? 'study-room' : next.locationId;
        if (!(selfStudy && channel === 'background-self-study') && channel !== 'classroom' && channel !== 'study-room' && channel !== 'bookshop') throw new Error('请先前往教室、图书馆自习室或书店再学习。');
        const crossMajor = !getAcademicSubject(next.academics.majorId, action.subjectId);
        if (selfStudy && crossMajor) throw new Error('只能自习本人课表内的科目。');
        if (channel === 'classroom' && crossMajor && !facultyPractice) throw new Error('教室仅学习本专业课程；跨专业阅读请去图书馆或书店。');
        if (channel === 'bookshop') {
          const venue = getLocationStatus(readingVenue!, next.clock)!;
          if (!venue.isOpen) throw new Error(`${venue.label}已打烊，营业时间 ${venue.hoursLabel}。`);
          if (venue.minutesUntilClose !== null && action.minutes > venue.minutesUntilClose) throw new Error(`这段阅读无法在${venue.label}关门前完成。`);
        }
        // A stable draw makes previews/retries agree, while preserving the
        // existing 25% inspiration / 25% confusion / 50% ordinary distribution.
        let sample = 2166136261;
        const seed = `${next.clock.day}:${next.clock.hour}:${next.clock.minute}:${action.subjectId}:${action.minutes}:${index}`;
        for (let i = 0; i < seed.length; i++) sample = Math.imul(sample ^ seed.charCodeAt(i), 16777619);
        const draw = (sample >>> 0) % 100;
        const outcome = !crossMajor || draw >= 50 ? 'normal' : draw < 25 ? 'inspiration' : 'confusion';
        const energyConsumed = getStudyEnergyCost(action.minutes) + (outcome === 'confusion' ? 3 : 0);
        if (next.player.energy < energyConsumed) throw new Error(`精力不足，此次学习需要 ${energyConsumed} 点精力，请先休息。`);
        const equipment = academicEquipment(next, owner, action.subjectId, !crossMajor);
        const equipmentId = r27et1Equipped(next) ? R27ET1_ITEM_ID : null;
        const session = quoteStudyEfficiency(next, action.minutes);
        const basePoints = studyEfficiencyPoints(studyPointsWithEquipment(next, action.minutes * (outcome === 'inspiration' ? 1.5 : outcome === 'confusion' ? .5 : 1) * equipment.multiplier), action.minutes, session.weight);
        const talentBonus=studyExtra(next,action.subjectId,channel,basePoints,crossMajor,lessonKind ?? (facultyPracticeId?'practice':'study'),true);
        const points=basePoints+talentBonus;
        let progress = next.academics.subjects.find(entry => entry.subjectId === action.subjectId);
        if ((progress?.points ?? 0) + points > MAX_ACADEMIC_POINTS) throw new Error('学习进度已到达存档上限。');
        const before = { ...next.player };
        advance(next, action.minutes);
        recordStudyEfficiency(next.academics, session);
        next.player.energy = adjustEnergy(next.player.energy, -energyConsumed);
        const effects = getActivityEffects('study', action.minutes);
        next.player.morale = Math.max(0, Math.min(100, next.player.morale + effects.morale + (outcome === 'inspiration' ? 3 : outcome === 'confusion' ? -4 : 0)));
        next.player.stress = Math.max(0, Math.min(100, next.player.stress + effects.stress + (outcome === 'inspiration' ? -2 : outcome === 'confusion' ? 5 : 0)));
        if (!progress) { progress = { subjectId: action.subjectId, points: 0 }; next.academics.subjects.push(progress); }
        progress.points += points;
        const at = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
        next.academics.lastGain = { ...(talentBonus?{talentBonus}:{}), ...studyEfficiencyReceipt(action.minutes, session.weight), ...(equipment.equipmentProfile ? { equipmentProfile: equipment.equipmentProfile } : {}), ...(equipmentId ? { equipmentId } : {}), subjectId: action.subjectId, minutes: action.minutes, points, totalPoints: progress.points, at, outcome, channel,
          interactionId: selfStudy ? null : facultyPractice ? facultyPracticeId! : channel === 'bookshop' ? null : channel === 'classroom' ? 'classroom-notes' : 'study-focus',
          energyConsumed, moraleChange: next.player.morale - before.morale, stressChange: next.player.stress - before.stress };
        clearInteriorActivity();
        note(next, `学习${subject.name} ${action.minutes} 分钟，进度 +${points}，累计 ${progress.points} 点。${crossMajor ? `跨专业阅读结果：${{ inspiration: '灵感', confusion: '困惑', normal: '普通' }[outcome]}。` : ''}${activityChangeNote(before, next.player)}`);
        break;
      }
      case 'schedule': {
        if (next.schedule.length >= 100) throw new Error('日程已满，本轮未新增安排。');
        const id = `${turnId}:schedule:${index}`;
        if (next.schedule.some(entry => entry.id === id)) throw new Error('日程 ID 冲突。');
        next.schedule.push({ id, title: action.title, locationId: action.locationId, time: action.time, done: false });
        note(next, `新增日程：${action.time}，${locations.find(place => place.id === action.locationId)!.name}，${action.title}。`);
        break;
      }
      case 'complete_schedule': next = reduceLegacyState(next, action); break;
      // Transfer legs are booked by applyStoryTransferLegs on the authoritative
      // ledger after finishPersonalChange; mirroring them here would double-count.
      case 'transfer': break;
      // Resolve stage and confession facts after ordinary effects; a breakthrough can precede a confession.
      case 'promote_relationship':
      case 'confession': break;
      case 'relationship': {
        const contact = next.contacts.find(contact => contact.id === action.npcId)!;
        const before = contact.affinity;
        // An effortful, out-of-character reply can still succeed, but requires
        // more work for the same positive rapport. Negative fallout is not softened.
        const effort = validated.find(item => item.type === 'social_skill' && item.npcId === action.npcId);
        const multiplier = effort && effort.type === 'social_skill'
          ? socialSkillQuote(worldAuthority ?? state, activeProtagonist(worldAuthority ?? state), effort.skillId, effort.deviation).positiveMultiplier : 1;
        const change = action.delta > 0 ? Math.round(action.delta * multiplier) : action.delta;
        contact.affinity = adjustedAffinity(before, change);
        note(next, `${contact.name}的关系变化 ${contact.affinity - before >= 0 ? '+' : ''}${contact.affinity - before}：${action.reason}`);
        break;
      }
      case 'talent_award': break; // only the commit path can grant points
      case 'talent_use': {
        if(action.use==='company'){
          const who=worldScenePeople(courtView(next)).find(x=>x.id===next.scene?.encounterId);
          if(!who || !evidence || !action.consentQuote?.trim() || !parseNovelDialogue(evidence.reply.text).some(line=>
            (line.speaker===who.name||line.speaker===who.candidateName) && line.text.trim()===action.consentQuote!.trim()))
            throw Error('请先征得对方同意。');
        }
        const result=useTalent(next,action.use,advance,courtView(next));
        note(next,result);clearInteriorActivity();break;
      }
      case 'social_skill': break;
      case 'activity': {
        const before = { ...next.player };
        if (action.effects.balance < 0 && next.player.balance < -action.effects.balance) throw new Error(`余额不足，${action.label}需要 ${-action.effects.balance} 日元。`);
        if (next.player.balance + action.effects.balance > 20_000_000) throw new Error('余额超过存档上限，本轮未结算。');
        if (action.effects.energy < 0 && energyUnits(next.player.energy) < -energyUnits(action.effects.energy)) throw new Error(`精力不足，无法完成${action.label}，请先休息。`);
        advance(next, action.minutes);
        next.player.energy = adjustEnergy(next.player.energy, action.effects.energy);
        for (const key of ['morale', 'stress', 'health', 'satiety'] as const) next.player[key] = Math.max(0, Math.min(100, next.player[key] + action.effects[key]));
        next.player.foodEnergy = Math.max(0, Math.min(3000, next.player.foodEnergy + action.effects.foodEnergy));
        next.player.balance += action.effects.balance;
        clearInteriorActivity();
        const transition = detectIllnessTransition(before, next.player);
        const transitionNote = transition.transitionNote ? ` ${transition.transitionNote}` : '';
        note(next, `${action.label}，耗时 ${action.minutes} 分钟。${action.effects.balance ? `余额${action.effects.balance > 0 ? '+' : ''}${action.effects.balance} 日元。` : ''}${activityChangeNote(before, next.player)}${transitionNote}`);
        break;
      }
    }
    if(gameMinute(next)>actionStart)
      morningRefund(next,energyAtStart,actionStart);
    enforceGuestAccess(next, next, owner);
  }
  for (const action of validated) {
    if (action.type !== 'promote_relationship') continue;
    const contact = next.contacts.find(row => row.id === action.npcId)!;
    const opening = state.contacts.find(row => row.id === action.npcId)!;
    const promotion = availablePromotion(opening.affinity);
    const self = contact.id === `protagonist-${owner}` || (contact.sourcePersonId ?? contact.id) === protagonistSceneId(owner);
    if (self || !promotion || contact.affinity !== opening.affinity)
      throw new Error('该联系人尚未达到可晋升的档位上限，或本轮关系已经变化。');
    contact.affinity = promotion.min;
    note(next, `${contact.name}与你的关系更近了一步。${action.reason}`);
  }
  for (const action of validated) {
    if (action.type !== 'confession') continue;
    const contact = next.contacts.find(row => row.id === action.npcId)!;
    applyConfession(contact, owner, action, evidence);
  }
  return parseStateCore(next, true);
}

/**
 * Build one atomic world snapshot. The caller saves this snapshot once, then
 * delivers its persisted phone records and displays the accepted world event.
 * Retrying delivery keeps the same IDs. Legacy saves retain their existing data.
 */
function commitLegacyStoryTurn(
  state: WorldState,
  input: string,
  result: GeneratedStory,
  ids: { userId: string; assistantId: string },
  talks: Map<string, NpcMeeting>,
  now = Date.now(),
  worldAuthority?: WorldState,
  onTravel?: StoryTravelObserver,
): WorldState {
  let next = parseStateCore(state, true);
  if (typeof input !== 'string' || !input.trim() || input.length > STATE_LIMITS.inputText || input.includes('\u0000')) {
    throw new Error(`请输入 1–${STATE_LIMITS.inputText} 字的行动。`);
  }
  // Leave room for the stable message suffix within the 128-char save ID limit.
  const validId = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(value);
  if (!ids || !validId(ids.userId) || !validId(ids.assistantId) || ids.userId === ids.assistantId) throw new Error('剧情记录 ID 无效；本轮未写入。');
  const existingUser = next.story.find(entry => entry.id === ids.userId);
  const existingAssistant = next.story.find(entry => entry.id === ids.assistantId);
  const reply = validateGeneratedStory(
    result,
    worldAuthority?.protagonists ? { ...next, protagonists: worldAuthority.protagonists } : next,
    existingAssistant?.role === 'assistant' ? ids.assistantId : undefined,
  );
  const inputText = input.trim();
  const worldActions = reply.worldActions ?? [];
  const actionPrefix = `${ids.assistantId}:wa:`;
  const actionReceiptId = `${actionPrefix}${storyActionFingerprint(worldActions)}`;
  const recordedActions = next.journal.filter(entry => entry.id.startsWith(actionPrefix));
  const unchangedActions = worldActions.length ? recordedActions.length === 1 && recordedActions[0].id === actionReceiptId : recordedActions.length === 0;
  if (existingUser || existingAssistant) {
    if (existingUser?.role === 'user' && existingUser.text === inputText && existingAssistant?.role === 'assistant' && existingAssistant.text === reply.text) {
      const unchanged = reply.phoneMessages.every((message, index) => {
        const existing = next.phone.find(item => item.id === `${ids.assistantId}:phone:${index}`);
        return existing && existing.npcId === message.npcId && existing.text === message.text;
      });
      const prefix = `${ids.assistantId}:phone:`;
      if (unchanged && next.phone.filter(item => item.id.startsWith(prefix)).length === reply.phoneMessages.length && unchangedActions) return next;
    }
    throw new Error('剧情记录 ID 冲突；本轮未写入。');
  }
  if (recordedActions.length) throw new Error('剧情行动 ID 冲突；本轮未写入。');
  next = applyLegacyStoryActions(next, worldActions, ids.assistantId, worldAuthority, undefined, { talks, evidence: { input: inputText, reply }, onTravel });
  const at = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
  const messages = reply.phoneMessages.map((message, index) => ({
    id: `${ids.assistantId}:phone:${index}`, npcId: message.npcId, text: message.text, read: false, at,
  }));
  if (messages.some(message => next.phone.some(existing => existing.id === message.id))) throw new Error('手机消息 ID 冲突；本轮未写入。');
  // Prune only acknowledged records from this bounded delivery list. The phone
  // owns its history; this function never deletes messages in its storage.
  let excess = Math.max(0, next.phone.length + messages.length - STATE_LIMITS.phone);
  if (next.phone.filter(message => message.read).length < excess) throw new Error('未读剧情消息已满，请先阅读手机消息后重试。本轮正文和消息均未写入。');
  next.phone = next.phone.filter(message => {
    if (excess > 0 && message.read) { excess--; return false; }
    return true;
  });
  next.phone.push(...messages);
  const participants = new Set<string>();
  for (const snapshot of [state, next]) {
    const people = worldSceneRoster({ ...snapshot, protagonists: worldAuthority?.protagonists }).map(row => row.person);
    const contacts = snapshot.contacts.filter(contact => {
      if (!worldAuthority?.protagonists) return true;
      const owner = enabledProtagonists(worldAuthority ?? next).find(owner => contact.id === `protagonist-${owner}` ||
        contact.id === protagonistSceneId(owner) || contact.sourcePersonId === protagonistSceneId(owner));
      return !owner || people.some(person => person.protagonistId === owner) ||
        reply.phoneMessages.some(message => message.npcId === contact.id);
    });
    if (people.some(person => person.id === snapshot.scene?.encounterId)) participants.add(snapshot.scene!.encounterId!);
    for (const segment of parseNovelDialogue(reply.text)) {
      if (!segment.speaker) continue;
      const matches = [
        ...contacts.filter(contact => contact.id === segment.speaker || contact.name === segment.speaker).map(contact => contact.id),
        ...people.filter(person => person.id === segment.speaker || person.name === segment.speaker || person.candidateName === segment.speaker).map(person => person.contactId ?? person.id),
      ];
      const unique = [...new Set(matches)];
      if (unique.length === 1) participants.add(unique[0]);
    }
  }
  const participantIds = [...participants].slice(0, 8);
  const participantEvidence = participantIds.length ? { participantIds } : {};
  next.story.push(
    { id: ids.userId, role: 'user', text: inputText, ...participantEvidence },
    { id: ids.assistantId, role: 'assistant', text: reply.text, ...participantEvidence },
  );
  next.story = retainStoryHistory(next.story);
  if (worldActions.length) note(next, `已结算本轮 ${worldActions.length} 项剧情行动。`, actionReceiptId);
  return parseStateCore(next, true);
}

/** Read receipts can only mark known message IDs; unknown/stale IDs do nothing. */
export function acknowledgePhoneRead(state: WorldState, ids: readonly string[]): WorldState {
  const next = parseState(state);
  if (!Array.isArray(ids) || ids.length > STATE_LIMITS.phone || ids.some(value => typeof value !== 'string')) throw new Error('手机已读回执无效，世界存档未更新。');
  const received = new Set(ids);
  for (const message of next.phone) if (received.has(message.id)) message.read = true;
  const who = activeProtagonist(next);
  const visibleGroups = new Set(groupUnread(next).filter(row => received.has(row.id)).map(row => row.id));
  for (const m of next.protagonists?.npcPhone?.messages ?? []) {
    if (visibleGroups.has(m.id)) m.unreadFor = m.unreadFor?.filter(recipient => recipient !== who);
  }
  return next;
}

function clearIndoorEncounter(state: WorldState) {
  // Check the complete projected population, including an active narrative override.
  if (state.interior && state.scene?.encounterId && !isProtagonistEncounter(state.scene.encounterId) &&
      !worldScenePeople(state).some(person =>
        person.id === state.scene!.encounterId && isSameScenePlace(person, state.interior!.roomId, true))) {
    state.scene.encounterId = null;
  }
}

function parseWeather(value: unknown, day: number): WeatherState {
  const row = object(value, ['id', 'day'], 'weather');
  const savedDay = number(row.day, 'weather.day', 1, 365000);
  const weatherId = text(row.id, 'weather.id', 16);
  if (!isWeatherId(weatherId)) return invalid('weather.id');
  if (savedDay !== day) return weatherForDay(day);
  return { id: weatherId, day };
}

function advance(state: WorldState, minutes: number) {
  const beforeBookMinute = gameMinute(state);
  const startDay = state.clock.day;
  state.player = advancePlayerNutrition(state.player, state.clock, minutes);
  const next = state.clock.hour * 60 + state.clock.minute + minutes;
  state.clock = { day: state.clock.day + Math.floor(next / 1440), hour: Math.floor(next / 60) % 24, minute: next % 60 };
  if (state.clock.day > 365000) throw new Error('已到达最大天数，无法继续推进。');
  advanceBookReading(state, beforeBookMinute, gameMinute(state));
  if (state.clock.day !== startDay || !state.weather || state.weather.day !== state.clock.day) state.weather = weatherForDay(state.clock.day);
  if (state.clock.day > startDay) state.player = applyWeatherForElapsedDays(state.player, startDay, state.clock.day);
  clearIndoorEncounter(state);
}
function note(state: WorldState, message: string, stableId?: string, journey?: Pick<WorldState['journal'][number], 'bus' | 'tram' | 'taxi'>) {
  const prefix = `entry-${state.clock.day}-${state.clock.hour}-${state.clock.minute}-`;
  const occupied = new Set(state.journal.map(entry => entry.id));
  let sequence = 1;
  while (occupied.has(`${prefix}${sequence}`)) sequence++;
  const at = `第 ${state.clock.day} 天 ${String(state.clock.hour).padStart(2, '0')}:${String(state.clock.minute).padStart(2, '0')}`;
  const entries = [...state.journal, { id: stableId ?? `${prefix}${sequence}`, text: message, at, ...journey }];
  // Keep replay evidence for every still-visible story turn, even after many
  // button actions. Once its story is pruned, its receipt may be pruned too.
  const storyIds = new Set(state.story.filter(item => item.role === 'assistant').map(item => item.id));
  const protectedReceipt = (entry: WorldState['journal'][number]) => {
    const match = /^(.*):wa:[0-9a-f]{24}$/.exec(entry.id);
    return (!!match && storyIds.has(match[1])) || entry.id.startsWith('fengjin-counseling:');
  };
  while (entries.length > STATE_LIMITS.journal) {
    const index = entries.findIndex(entry => !protectedReceipt(entry));
    entries.splice(index < 0 ? 0 : index, 1);
  }
  state.journal = entries;
}

function applyActivityEffects(state: WorldState, kind: ActivityKind, minutes: number) {
  const changes = getActivityEffects(kind, minutes);
  for (const key of ['morale', 'stress', 'health'] as const) state.player[key] = Math.min(100, Math.max(0, state.player[key] + changes[key]));
}

function activityChangeNote(before: PlayerState, after: PlayerState): string {
  const labels = { energy: '精力', morale: '精神', stress: '压力', health: '健康', satiety: '饱腹', foodEnergy: '食物能量' } as const;
  const changes = (Object.keys(labels) as (keyof typeof labels)[]).flatMap(key => {
    const delta = key === 'energy' ? energyDifference(after.energy, before.energy) : after[key] - before[key];
    return delta ? [`${labels[key]}${delta > 0 ? '+' : ''}${delta}${key === 'foodEnergy' ? ' kcal' : ''}`] : [];
  });
  return changes.length ? `实际变化：${changes.join('，')}。` : '身心状态未变化。';
}

/**
 * Prototype rules: travel costs 15 min plus the deterministic route outlook / 5 energy; waiting 1..120 min restores
 * 2 energy per complete 15 min. Reading costs no time. A schedule item is a
 * one-off task: complete at its location at/after its HH:mm on the current day.
 * Structured narrative actions share these transactions; exact-duration rest,
 * study, contextual effects and relationship changes are handled above.
 */
function reduceLegacyState(state: WorldState, action: WorldAction, worldAuthority?: WorldState, ownerOverride?: ProtagonistId): WorldState {
  const equipmentOwner = worldAuthority?.protagonists?.accounts.active ?? ownerOverride ?? activeProtagonist(state);
  const next = parseStateCore(state, true);
  if (!action || typeof action !== 'object') throw new Error('无效行动。');
  switch (action.type) {
    case 'talent_use': {
      if(action.use==='company')throw Error('请先征得对方同意。');
      note(next,useTalent(next,action.use,advance));break;
    }
    case 'talent_note': {
      note(next,recordExcerpt(next,action.book,action.text));break;
    }
    case 'equip_item':
    case 'unequip_item': {
      if (getEquipmentItem(action.itemId)) {
        if (action.slot && action.slot !== 'special') throw new Error('珍藏只能放进特殊道具栏。');
        if (setEquipment(next, equipmentOwner, action.itemId, action.type === 'equip_item' && action.slot !== null))
          note(next, `${action.type === 'equip_item' && action.slot !== null ? '开始随身使用' : '收起'}${getEquipmentItem(action.itemId)!.name}。`);
      } else if (getStoreItem(action.itemId)?.equipmentKind) {
        const slot = action.type === 'unequip_item' || action.slot === null ? null : action.slot ?? 'permanent-1';
        if (slot !== null && !isEquipmentSlot(slot)) throw new Error('无效装备栏。');
        setEquipmentSlot(next, action.itemId, slot);
        note(next, `已${slot === null ? '卸下' : '装备'}${getStoreItem(action.itemId)!.name}。`);
      } else throw new Error('无效装备物品。');
      break;
    }
    case 'claim_mystery_gift':
    case 'claim_second_mystery_gift': {
      const owner = activeProtagonist(worldAuthority ?? next);
      const isSecond = action.type === 'claim_second_mystery_gift';
      const authoritative = { ...next, protagonists: worldAuthority?.protagonists };
      const present = isSecond ? secondMysteryVisitorPresent(authoritative) : mysteryVisitorPresent(authoritative);
      const receipt = isSecond ? next.anthropicVisitor : next.mysteryVisitor;
      if (!present || receipt?.claimedBy[owner]) throw new Error('这位神秘访客此刻并不在附近，或者礼物已领取。');
      const gifts: readonly (readonly [string, number])[] = isSecond
        ? [[MAX20X_ITEM_ID, 1], [KYC_ITEM_ID, 1], [LAST_DECISION_ITEM_ID, 1]]
        : [[FULL_RESET_ITEM_ID, MYSTERY_GIFT_RESET_COUNT], [PRO500_ITEM_ID, 1]];
      for (const [itemId, quantity] of gifts) {
        const owned = next.inventory.find(row => row.itemId === itemId)?.quantity ?? 0;
        if (owned + quantity > INVENTORY_ITEM_LIMIT) throw new Error('背包无法容纳这份神秘礼物。');
      }
      for (const [itemId, quantity] of gifts) {
        const owned = next.inventory.find(row => row.itemId === itemId);
        if (owned) owned.quantity += quantity;
        else next.inventory.push({ itemId, quantity });
      }
      if (isSecond) next.anthropicVisitor = { ...next.anthropicVisitor, claimedBy: { ...next.anthropicVisitor?.claimedBy, [owner]: true } };
      else next.mysteryVisitor = { ...next.mysteryVisitor, claimedBy: { ...next.mysteryVisitor?.claimedBy, [owner]: true } };
      const giftText = isSecond
        ? '达里奥·阿莫迪微笑着递来三张不同的收藏凭证：Max 20x ×1、KYC ×1、Last Decision ×1。奖励已存入背包。'
        : '山姆奥特曼把一份罕见的礼物交到你手中：Full Reset ×10，以及 Pro 500 ×1。物品已存入背包。';
      note(next, giftText);
      next.story.push({ id: `${isSecond ? 'bay-visitor-gift' : 'mystery-gift'}-${owner}-${next.clock.day}-${next.clock.hour}-${next.clock.minute}`, role: 'assistant', text: giftText });
      next.story = next.story.slice(-STATE_LIMITS.story);
      break;
    }
    case 'save_contact': {
      const { type: _type, ...input } = action;
      const profile = validateContactProfileInput(input);
      const existing = next.contacts.find(contact => contact.id === profile.id);
      if (!existing && next.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) throw new Error(`主要人物已达${CONTACT_PROFILE_LIMITS.contacts}位，请先编辑已有联系人。`);
      if (next.contacts.some(contact => contact.id !== profile.id && contact.name.trim() === profile.name)) throw new Error('已有同名联系人，请使用可区分的姓名。');
      const sourcePersonId = profile.sourcePersonId === undefined ? existing?.sourcePersonId ?? null : profile.sourcePersonId;
      if (existing?.sourcePersonId && sourcePersonId !== existing.sourcePersonId) throw new Error('已确认人物的来源身份不能更换。');
      if (sourcePersonId && sourcePersonId !== existing?.sourcePersonId) {
        const people = worldScenePeople({ ...next, protagonists: worldAuthority?.protagonists });
        const person = people.find(person => person.id === sourcePersonId);
        if (!person) throw new Error('这位陌生人不属于当前场景。');
        if (!existing && profile.id !== sourcePersonId) throw new Error('请沿用陌生人的稳定人物 ID。');
      }
      if (sourcePersonId && next.contacts.some(contact => contact.id !== profile.id && (contact.sourcePersonId === sourcePersonId || contact.id === sourcePersonId))) throw new Error('这位人物已经是联系人。');
      if (existing && existing.name === profile.name && existing.portraitId === profile.portraitId && existing.summary === profile.summary && existing.sourcePersonId === sourcePersonId && existing.isMain) return next;
      const contact = existing
        ? { ...existing, name: profile.name, portraitId: profile.portraitId, summary: profile.summary, sourcePersonId, isMain: true }
        : { id: profile.id, name: profile.name, portraitId: profile.portraitId, summary: profile.summary, sourcePersonId, isMain: true, tag: '主要人物', affinity: 0, status: '已记入联系人' };
      if (existing) next.contacts[next.contacts.indexOf(existing)] = contact;
      else next.contacts.push(contact);
      // Profile text remains narrative data, including when an introduction
      // happens to contain the dialogue table delimiter used by the reader.
      const eventText = `人物档案已记录：${contact.name}。${contact.summary}`.replaceAll('|', '｜').replace(/[\r\n]+/g, ' ');
      note(next, eventText);
      const prefix = `profile-${next.clock.day}-${next.clock.hour}-${next.clock.minute}-`;
      let sequence = 1;
      while (next.story.some(entry => entry.id === `${prefix}${sequence}`)) sequence++;
      next.story.push({ id: `${prefix}${sequence}`, role: 'assistant', text: eventText, participantIds: [contact.id] });
      next.story = retainStoryHistory(next.story);
      break;
    }
    case 'choose_academics': {
      const major = getAcademicMajor(action.majorId);
      if (!major) throw new Error('请选择有效的专业。');
      if (next.academics) {
        if (next.academics.majorId === action.majorId) return next;
        throw new Error('专业已经确认，本阶段不能重新选择。');
      }
      next.academics = { majorId: major.id, subjects: major.subjects.map(subject => ({ subjectId: subject.id, points: 0 })), lastGain: null };
      note(next, `确认专业：${major.name}。本专业三门课程分别积累进度，周课表已生成；旧学习记录不补算。`);
      break;
    }
    case 'pack_item': // Legacy convenience-shelf purchases use the same price and inventory transaction as buy_item.
    case 'buy_item': {
      if (action.type === 'pack_item' && !getConvenienceShelfItem(action.itemId)) throw new Error('便利店货架没有这件商品。');
      if (!Number.isInteger(action.quantity) || action.quantity < 1) throw new Error('购买数量必须是 1–20 的整数。');
      const buyer = worldAuthority ?? next;
      const cafeQuote = action.type === 'buy_item' ? getCafePurchaseQuote(next, action.itemId, action.quantity, buyer.protagonists?.accounts.active ?? 'soyo') : null;
      if (cafeQuote?.recognized) {
        if (cafeQuote.blockedReason || !cafeQuote.item || cafeQuote.unitsAdded < 1) throw new Error(cafeQuote.blockedReason ?? '不存在的商品。');
        const owner = buyer.protagonists?.accounts.active ?? 'soyo';
        next.player.balance -= cafeQuote.totalPrice;
        const held = next.inventory.find(entry => entry.itemId === cafeQuote.item!.id);
        if (held) held.quantity += cafeQuote.unitsAdded;
        else next.inventory.push({ itemId: cafeQuote.item.id, quantity: cafeQuote.unitsAdded });
        if (cafeQuote.kind === 'daily') rememberCafeSpecial(next, owner, cafeQuote.item.id);
        if (cafeQuote.item.id === CAFE_EMMA_DRINK_ID && owner === 'emma') {
          let sequence = 1;
          let servingId = `cafe-serve.${owner}.${next.clock.day}.${sequence}`;
          while (next.story.some(row => row.id === servingId)) servingId = `cafe-serve.${owner}.${next.clock.day}.${++sequence}`;
          next.story = retainStoryHistory([...next.story, { id: servingId, role: 'assistant' as const, text: EMMA_CAFE_SERVING_TEXT, participantIds: ['majo-margo'] }]);
        }
        note(next, cafeQuote.journal);
        break;
      }
      const quote = getPurchaseQuote(next, action.itemId, action.quantity);
      if (quote.blockedReason || !quote.item) throw new Error(quote.blockedReason ?? '不存在的商品。');
      next.player.balance -= quote.totalPrice;
      const owned = next.inventory.find(entry => entry.itemId === action.itemId);
      if (owned) owned.quantity += quote.unitsAdded;
      else next.inventory.push({ itemId: quote.item.id, quantity: quote.unitsAdded });
      note(next, `购买${quote.item.name} ${quote.quantity} ${quote.item.purchaseUnit}，支付 ${quote.totalPrice} 日元；背包增加 ${quote.unitsAdded} ${quote.item.useUnit}。`);
      break;
    }
    case 'pack_service': {
      const quote = getTakeawayQuote(next, action.serviceId, action.quantity);
      if (quote.blockedReason || !quote.item) throw new Error(quote.blockedReason ?? '无法打包这份食品。');
      next.player.balance -= quote.totalPrice;
      const owned = next.inventory.find(entry => entry.itemId === quote.item!.id);
      if (owned) owned.quantity += quote.unitsAdded;
      else next.inventory.push({ itemId: quote.item.id, quantity: quote.unitsAdded });
      note(next, `打包${quote.item.name} ${quote.quantity} ${quote.item.purchaseUnit}，支付 ${quote.totalPrice} 日元（含打包费 ${quote.packagingFee} 日元），已放入背包；尚未食用。`);
      break;
    }
    case 'gift_item': {
      if (action.itemId === SOYO_BASS) throw new Error('素世要留着这把贝斯练习和演出。');
      const item = getStoreItem(action.itemId, next);
      const contact = next.contacts.find(contact => contact.id === action.npcId);
      if (!item || !contact) throw new Error('不存在的礼物或收礼人。');
      if (!Number.isInteger(action.quantity) || action.quantity < 1 || action.quantity > 20) throw new Error('赠送数量必须是 1–20 的整数。');
      if (!Number.isInteger(action.affinityDelta) || action.affinityDelta < 0 || action.affinityDelta > 20) throw new Error('送礼关系增益必须是 0–20 的整数。');
      if (typeof action.reason !== 'string' || !action.reason.trim() || action.reason.length > 240 || action.reason.includes('\u0000')) throw new Error('请提供送礼的情境依据。');
      const owned = next.inventory.find(entry => entry.itemId === action.itemId);
      if (!owned || owned.quantity < action.quantity) throw new Error('背包中的礼物数量不足，无法赠送。');
      next.inventory = next.inventory.flatMap(entry => entry.itemId !== action.itemId ? [entry] : entry.quantity > action.quantity ? [{ ...entry, quantity: entry.quantity - action.quantity }] : []);
      // The gift now belongs to the recipient; a playable protagonist keeps her own inventory instead.
      const holder = npcBagOwner(contact);
      const view = worldAuthority?.protagonists ? { ...next, protagonists: worldAuthority.protagonists } : next;
      const receiver = isGiftInstrument(action.itemId) ? instrumentGiftRecipient(view, contact.id) : undefined;
      if (isGiftInstrument(action.itemId) && !worldSceneRoster(view).some(row => row.canTalk &&
        (row.person.contactId === contact.id || row.person.id === (contact.sourcePersonId ?? contact.id) ||
          (!!receiver && row.person.protagonistId === receiver))))
        throw new Error('请见到收礼人后再交付乐器。');
      if (holder && !receiver) addToNpcBag(next, holder, action.itemId, action.quantity);
      const before = contact.affinity;
      contact.affinity = adjustedAffinity(before, action.affinityDelta);
      note(next, `将${item.name} ${action.quantity} ${item.useUnit}送给${contact.name}，关系 +${contact.affinity - before}。${action.reason.trim()}`);
      break;
    }
    case 'use_item': {
      const quote = getUseItemQuote(next, action.itemId);
      if (quote.blockedReason || !quote.item) throw new Error(quote.blockedReason ?? '不存在的商品。');
      const before = { ...next.player };
      const startDay = next.clock.day;
      advance(next, quote.minutes);
      next.player = applyWeatherForElapsedDays(quote.playerAfter, startDay, next.clock.day);
      if (quote.item.category !== 'tool') next.inventory = next.inventory.flatMap(entry => entry.itemId !== action.itemId ? [entry] : entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : []);
      if (action.itemId === SOYO_BASS) {
        const { gain, total } = playBass(next, worldAuthority ?? next, equipmentOwner, 'fingering', quote.minutes);
        note(next, `用${quote.item.name}练习了 ${quote.minutes} 分钟指法。乐器熟练度 +${gain}，累计 ${total}。`);
        break;
      }
      const played = inventoryInstrument(action.itemId);
      if (played && (played.id !== played.base || played.base.startsWith('edogawa-')) && played.condition > 0) changeInstrument(next, played, played.build, played.condition - 1);
      const labels = { energy: '精力', health: '健康', morale: '精神', stress: '压力', satiety: '饱腹', foodEnergy: '食物能量' } as const;
      const changes = (Object.keys(labels) as (keyof typeof labels)[]).filter(key => (quote.changes[key] ?? 0) !== 0).map(key => `${labels[key]}${(quote.changes[key] ?? 0) > 0 ? '+' : ''}${quote.changes[key]}${key === 'foodEnergy' ? ' kcal' : ''}`).join('，');
      const transition = detectIllnessTransition(before, next.player);
      const transitionNote = transition.transitionNote ? ` ${transition.transitionNote}` : '';
      note(next, `使用${quote.item.name} 1 ${quote.item.useUnit}，耗时 ${quote.minutes} 分钟。${changes ? `实际变化：${changes}。` : '状态已达边界，未产生额外变化。'}${transitionNote}`);
      break;
    }
    case 'law_case': {
      const lawContext = { ...next, protagonists: worldAuthority?.protagonists };
      const quote = quoteLawCase(lawContext, action);
      if (quote.blockedReason) throw new Error(quote.blockedReason);
      const before = { ...next.player };
      const result = settleLawCase(lawContext, action);
      advance(next, quote.minutes);
      next.player.energy = adjustEnergy(next.player.energy, -quote.energyCost);
      next.player.stress = Math.min(100, next.player.stress + quote.stressGain);
      next.player.morale = Math.min(100, next.player.morale + quote.moraleGain);
      next.player.balance += quote.payout;
      next.lawCareer = result.career;
      const lawOwnerId = worldAuthority?.protagonists?.accounts.active ?? 'soyo';
      const last = result.career.owners[lawOwnerId]?.lastResult;
      // The NPC professional ledger has its own progression and never borrows
      // the player's reward. Sherry gains credit only on a newly closed Emma case.
      if (last && !result.career.owners[lawOwnerId]?.active && lawOwnerId === 'emma') {
        const sherry = next.npcProfessions?.people['majo-sherry'];
        if (sherry) {
          const caseExperience = last.solvedBy === 'sherry' ? Math.round(last.experience * 1.5) : Math.round(last.experience * 0.2);
          sherry.careerExperience = Math.min(10_000_000, sherry.careerExperience + caseExperience);
        }
      }
      const details = last && !result.career.owners[lawOwnerId]?.active
        ? `案件已完美结案，由${last.solvedBy === 'sherry' ? '橘雪莉' : '玩家'}主导最终论证。职业经验 +${last.experience}，报酬 ${last.payout} 日元。`
        : quote.correct === false ? '举证未成功，可继续尝试。' : quote.feedback;
      const transition = detectIllnessTransition(before, next.player);
      note(next, `律师事务所：${details}耗时 ${quote.minutes} 分钟。${activityChangeNote(before, next.player)}${transition.transitionNote ? ' ' + transition.transitionNote : ''}`);
      break;
    }
    case 'instrument_work': {
      const quote = workshopQuote(next, equipmentOwner, action);
      if (!quote.inst || quote.blocked) throw new Error(quote.blocked || '乐器工单无效。');
      if (action.price !== quote.total) throw new Error('工单金额与当前报价不符，请重新确认。');
      changeInstrument(next, quote.inst, action.build, quote.condition);
      next.player.balance -= quote.total;
      advance(next, quote.minutes);
      note(next, quote.inst.name + '完成整备：' + quote.lines.map(row => row.name).join('、') + '。共 ' + quote.total + ' 日元，耗时 ' + quote.minutes + ' 分钟。');
      break;
    }
    case 'leisure': {
      const plan = planLeisure({ ...next, protagonists: worldAuthority?.protagonists }, action, equipmentOwner);
      next.leisure = { ...next.leisure, [equipmentOwner]: plan.visit };
      next.player.balance -= plan.price;
      advance(next, plan.minutes);
      next.player.energy = adjustEnergy(next.player.energy, plan.energy);
      next.player.stress = Math.max(0, next.player.stress + plan.stress);
      next.player.foodEnergy = Math.min(3000, next.player.foodEnergy + plan.kcal);
      next.player.satiety = Math.min(100, next.player.satiety + Math.round(plan.kcal / 20));
      note(next, plan.label + ' · ' + plan.minutes + ' 分钟' + (plan.price ? ' · 支付 ¥' + plan.price : ''));
      break;
    }
    case 'location_service': {
      const customObservation = action.minutes !== undefined || action.knowledgeGain !== undefined;
      if (action.serviceId !== COURT_OBSERVE_ID && customObservation)
        throw new Error('普通地点服务不接受自定义时长或知识奖励。');
      if (action.serviceId === COURT_OBSERVE_ID) {
        if ((action.minutes === undefined) !== (action.knowledgeGain === undefined))
          throw new Error('自定义旁听时长必须同时提交知识奖励。');
        if (action.minutes !== undefined) {
          courtObservationServiceForMinutes(action.minutes);
          if (!Number.isSafeInteger(action.knowledgeGain) || action.knowledgeGain! < 0 ||
            action.knowledgeGain! > courtObservationKnowledgeCap(action.minutes))
            throw new Error('法院旁听知识奖励不是有效的整数，或超过安全上限。');
        }
      }
      const quote = getLocationServiceQuote(next, action.serviceId, worldAuthority, action.minutes, equipmentOwner);
      if (quote.blockedReason || !quote.service) throw new Error(quote.blockedReason ?? '不存在的地点活动。');
      const before = { ...next.player };
      const status = getLocationStatus(next.locationId, next.clock)!;
      const startDay = next.clock.day;
      const visitCommit = quote.livehouse?.commit ?? null;
      const hotel = hotelForService(action.serviceId);
      const hotelReceipt = hotel && applyHotelDesk(next, hotel, action.serviceId, equipmentOwner);
      if (quote.service.id === PRO200_CLAIM_SERVICE_ID) {
        const owned = next.inventory.find(entry => entry.itemId === PRO200_GAME_ITEM_ID);
        if (owned) owned.quantity += 1;
        else next.inventory.push({ itemId: PRO200_GAME_ITEM_ID, quantity: 1 });
        next.california = { claims: { ...(next.california?.claims ?? {}), [activeProtagonistId(next, worldAuthority)]: next.clock.day } };
      }
      if (quote.service.id === PRO200_RESELL_SERVICE_ID) {
        const index = next.inventory.findIndex(entry => entry.itemId === PRO200_GAME_ITEM_ID);
        if (index < 0) throw new Error('背包中没有可出售的 Pro200 凭证。');
        if (next.inventory[index].quantity === 1) next.inventory.splice(index, 1);
        else next.inventory[index].quantity -= 1;
      }
      advance(next, quote.minutes);
      // The quote already includes elapsed nutrition; replace, never apply twice.
      // Day-change weather is reapplied because this replacement discards the clock step.
      next.player = applyWeatherForElapsedDays(quote.playerAfter, startDay, next.clock.day);
      if (visitCommit) applyLivehouseVisit(next, visitCommit);
      let knowledgeReceipt = '';
      if(quote.service.id==='park-rest')restEffects(next,quote.minutes,false,false);
      if (quote.service.id === 'gym-strength' || quote.service.id === 'gym-cardio') {
        finishTraining(next,state.clock.day);
        next.gymTraining = recordGymTraining(next, equipmentOwner);
        const progress = gymTrainingProgress(next, equipmentOwner);
        knowledgeReceipt = progress.active
          ? '「规律训练」已生效，坚持训练可延长效果。'
          : `近七天训练 ${progress.days}/${TRAINING_DAYS_REQUIRED} 天，同一天只记一次。`;
      }
      if (quote.service.id === COURT_OBSERVE_ID) {
        const owner = activeProtagonistId(next, worldAuthority);
        const knowledge = next.courtroom?.observationKnowledge;
        const previous = knowledge?.[owner] ?? 0;
        const awarded = Math.min(action.knowledgeGain ?? 10, 1000000 - previous);
        if (next.courtroom) {
          next.courtroom.observationKnowledge = {
            ...(knowledge ?? Object.fromEntries(PROTAGONISTS.map(id=>[id,0])) as Record<(typeof PROTAGONISTS)[number],number>),
            [owner]: previous + awarded,
          };
        }
        knowledgeReceipt = `法庭见闻 +${awarded} 点。`;
      }
      if (quote.service.id === COURT_OBSERVE_ID && next.academics) {
        const subjectId = 'law-advocacy';
        let progress = next.academics.subjects.find(entry => entry.subjectId === subjectId);
        const session = studyEfficiencyAtEnd(next, quote.minutes);
        recordStudyEfficiency(next.academics, session);
        const gain = Math.min(studyEfficiencyPoints(action.knowledgeGain ?? 10, quote.minutes, session.weight), MAX_ACADEMIC_POINTS - (progress?.points ?? 0));
        if (gain > 0 && (progress || next.academics.subjects.length < 24)) {
          if (!progress) {
            progress = { subjectId, points: 0 };
            next.academics.subjects.push(progress);
          }
          progress.points += gain;
          const at = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
          next.academics.lastGain = { ...studyEfficiencyReceipt(quote.minutes, session.weight), subjectId, minutes: quote.minutes, points: gain, totalPoints: progress.points,
            at, outcome: 'normal', channel: 'court-hearing', interactionId: null,
            energyConsumed: Math.max(0, -quote.service.effects.energy),
            moraleChange: next.player.morale - before.morale, stressChange: next.player.stress - before.stress };
          knowledgeReceipt += `法庭论证学习进度 +${gain} 点。`;
        }
      }
      const settlement = quote.service.id === PRO200_RESELL_SERVICE_ID ? `出售收藏凭证，收入 ${quote.payout} 日元`
        : quote.payout ? `领取工资 ${quote.payout} 日元` : quote.price ? `支付 ${quote.price} 日元` : '无需付款';
      const transition = detectIllnessTransition(before, next.player);
      const transitionNote = transition.transitionNote ? ` ${transition.transitionNote}` : '';
      if (hotelReceipt) {
        note(next, hotelReceipt);
      } else if (quote.service.id === 'clinic-counseling') {
        const week = getGameWeek(next.clock);
        const owner = activeProtagonistId(next, worldAuthority);
        next.fengjinClinic = recordFengjinCounseling(worldAuthority ?? next, next.clock, worldAuthority);
        next.player.stress = 0;
        next.player.energy = 100;
        const stableId = `fengjin-counseling:${owner}:week-${week}`;
        note(next, `在${status.label}风堇的谈心调理，无需付款，耗时 ${quote.minutes} 分钟。风堇带着妈妈般无微不至的包容与温柔倾听抚慰你的疲惫与烦恼，重压烟消云散。精力恢复至 100，压力已清空为 0。${transitionNote}`, stableId);
      } else {
        note(next, `在${status.label}${quote.service.label}，${settlement}，耗时 ${quote.minutes} 分钟。${quote.service.completionDescription ?? quote.service.description}${knowledgeReceipt}${activityChangeNote(before, next.player)}${quote.weatherLog ? ` ${quote.weatherLog}` : ''}${transitionNote}`);
      }
      break;
    }
    case 'novel_travel': {
      if (action.mode === 'taxi') return settleNovelTaxi(next, action.locationId, action.taxiQuoteId, worldAuthority, equipmentOwner);
      const vehicleId = travelVehicle(next.locationId, action.locationId, action.vehicleId);
      const planned = action.mode === 'tram' ? planTokyoLocal(next, action.locationId, 'tram', worldAuthority, equipmentOwner)
        : action.mode === 'walk' || action.mode === 'bike'
        ? planNovelSelfPowered(next, action.locationId, vehicleId, worldAuthority, action.mode, equipmentOwner)
        : planNovelTravel(next, action.locationId, vehicleId, worldAuthority, true, equipmentOwner);
      if (planned.quote.blockedReason) throw new Error(planned.quote.blockedReason);
      if(!planned.quote.alreadyThere && !(coastalTransfer(state.locationId) || coastalTransfer(action.locationId)) && planned.quote.minutes>0 && !isOverseasLocation(action.locationId) && !isOverseasLocation(state.locationId)){
        rememberTrip(planned.next,streetOrigin(state),action.locationId,action.mode!=='tram'&&action.mode!=='bike'&&!planned.quote.rides.length,
          planned.quote.rides.some(r=>r.vehicleId==='btr82a'));
      }
      completeMysteryOfficeVisit(planned.next, state.locationId, equipmentOwner);
      return parseStateCore(planned.next, true);
    }
    case 'novel_approach': {
      if (!next.interior) throw new Error('请先进入室内。');
      const room = getCampusInterior(next.interior.roomId)!;
      const interaction = room.interactions.find(item => item.id === action.interactionId);
      if (!interaction) throw new Error('这项设施不属于当前房间。');
      next.interior = { ...next.interior, ...interiorCoordinates(room.id, interaction.x, interaction.z, next.interior.yaw) };
      clearIndoorEncounter(next);
      break;
    }
    case 'encounter': {
      next.scene ??= worldScenePresence(next);
      if (!next.scene) throw new Error('只有在同一地点或同一房间的人才能搭话。');
      // Preview the selected encounter before roster validation. Registered residents in
      // the protagonist's city are projected here only for this encounter; others fail.
      const authorityState: WorldState = {
        ...next,
        protagonists: worldAuthority?.protagonists,
        scene: { ...next.scene, encounterId: action.personId },
      };
      const person = worldScenePeople(authorityState).find(person => person.id === action.personId);
      if (!person) throw new Error(residentEncounterCityBlock(authorityState, action.personId) ?? '这位行人不属于当前场景。');
      if (!worldSceneRoster(authorityState).some(({ person: row, canTalk }) => row.id === action.personId && canTalk))
        throw new Error('只有在同一地点或同一房间的人才能搭话。');
      next.scene.encounterId = person.id;
      break;
    }
    case 'end_encounter': {
      if (next.scene) next.scene.encounterId = null;
      break;
    }
    case 'ride_transit': {
      const currentStop = getBoardingStop(next);
      if (!currentStop) throw new Error('请先前往有交通站的地点，再选择乘车。');
      const vehicle = transitVehicles.find(vehicle => vehicle.id === action.vehicleId);
      if (!vehicle) throw new Error('请选择都营巴士或东京Metro接驳线路。');
      const route = getTransitRoutes(currentStop.id, vehicle.id).find(route => route.stop.id === action.stopId);
      if (!route) throw new Error('当前站点没有直达班次，请选择相连的站点换乘。');
      if (next.player.balance < route.fare) throw new Error(`余额不足，本程需要 ${route.fare} 日元。`);
      if (next.transit.sequence >= TRANSIT_SEQUENCE_LIMIT) throw new Error('乘车记录已达到上限，本次未扣费。');
      const sequence = next.transit.sequence + 1;
      const rideId = `transit-ride-${sequence}`;
      if (next.journal.some(entry => entry.id === rideId)) throw new Error('乘车记录 ID 冲突，本次未扣费。');
      const coordinates = sceneCoordinates(route.stop.x, route.stop.z, route.stop.yaw);
      advance(next, route.minutes);
      next.player.balance -= route.fare;
      next.scene = { ...coordinates, seed: next.scene?.seed ?? 'novel-world-v1', encounterId: null };
      rememberTrip(next,currentStop.locationId,route.stop.locationId,false,vehicle.id==='btr82a');
      next.locationId = route.stop.locationId;
      const at = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
      next.transit = { sequence, lastRide: { id: rideId, vehicleId: vehicle.id, fromStopId: currentStop.id, toStopId: route.stop.id, minutes: route.minutes, fare: route.fare, at } };
      note(next, `搭乘 ${vehicle.label} 从${currentStop.label}前往${route.stop.label}，耗时 ${route.minutes} 分钟，车费 ${route.fare} 日元；已下车到达。`, rideId,
        vehicle.id === 'btr82a' ? { bus: { from: currentStop.label, to: route.stop.label,
          departureHour: state.clock.hour, weather: resolveWeather(state).id } } : undefined);
      break;
    }
    case 'enter_interior': {
      if (next.interior) throw new Error('请先离开当前房间。');
      const room = getCampusInterior(action.roomId);
      const hotel = hotelForRoom(action.roomId);
      if (hotel) {
        if (action.roomId !== hotel.lobbyId) throw new Error('请从旅馆大堂进入客房。');
        walkHotelEntrance(next, hotel, true);
        break;
      }
      if (!room || isHiddenHomeRoom(room.id)) throw new Error('请经相连的房门前往。');
      if (room.privateHome && hereResidentialDoor(next)?.id !== room.id) {
        throw new Error('请先到这处住宅的门口。');
      }
      if (room.id === GYM_ID) {
        const status = getLocationStatus(GYM_ID, next.clock);
        if (!status?.isOpen) throw new Error(`健身房已关闭，开放时间 ${status?.hoursLabel ?? '未设定'}。`);
      }
      if (room.id === 'clinic' && !getLocationStatus('clinic', next.clock)?.isOpen) throw new Error('门诊开放时间为 08:00–22:00。');
      if (room.id === 'court-hearing') {
        if (next.courtroom?.active) throw new Error('正式庭审进行中，旁听入口暂不可用。');
        const closed = getCourtClosureReason(next.clock);
        if (closed) throw new Error(closed);
      }
      if (room.id === EDOGAWA && !shopIsOpen(next.clock)) throw new Error('江户川乐器店已打烊，营业时间 10:30–19:30。');
      if (room.id === MARGO_CAFE_ROOM_ID && !getLocationStatus(MARGO_CAFE_LOCATION_ID, next.clock)?.isOpen) throw new Error('玛格的咖啡馆已打烊，营业时间 10:00–次日 02:00。');
      if (isCircleVenueRoom(room.id)) {
        const status = getLocationStatus(room.id, next.clock);
        if (!status?.isOpen) throw new Error(status ? `当前${status.label}${status.statusLabel}，开放时间 ${status.hoursLabel}。` : '当前地点没有已设定的开放安排。');
      }
      if (next.locationId !== room.parentLocationId) throw new Error('请先前往建筑所在的地点，再进入室内。');
      // Going in means walking up to the door; leaving later returns to this exact spot.
      const outside = worldScenePresence(next);
      next.scene = outside && (room.privateHome || !hereResidentialDoor(next)) &&
        Math.hypot(outside.x - room.entrance.x, outside.z - room.entrance.z) <= INTERIOR_ENTRANCE_RANGE
        ? outside : { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw), seed: outside?.seed ?? 'novel-world-v1', encounterId: null };
      const arrival = room.id === SOYO_HOME ? getCampusInterior(SOYO_FOYER)! : room;
      next.interior = { roomId: arrival.id, ...arrival.spawn, activityId: null, lastRest: null, lastStudy: null };
      next.locationId = arrival.id;
      next.scene.encounterId = null;
      note(next, `进入${arrival.label}。`);
      break;
    }
    case 'leave_interior': {
      if (!next.interior) return next;
      const room = getCampusInterior(next.interior.roomId)!;
      const hotel = hotelForRoom(room.id);
      if (hotel) {
        walkHotelEntrance(next, hotel, false);
        break;
      }
      const trailExit = tokyoWalkRestriction(room.id, room.parentLocationId);
      if (trailExit?.canWalk) {
        const planned = planTokyoLocal(next, room.parentLocationId, 'trail', worldAuthority, equipmentOwner);
        if (planned.quote.blockedReason) throw new Error(planned.quote.blockedReason);
        return parseStateCore(planned.next, true);
      }
      next.interior = null;
      next.scene!.encounterId = null;
      next.locationId = sceneLocationId(next.scene!.areaId);
      note(next, `离开${room.label}，回到原来的室外入口位置。`);
      break;
    }
    case 'interior_interact': {
      if (!next.interior) throw new Error('请先进入室内。');
      const room = getCampusInterior(next.interior.roomId)!;
      const original = room.interactions.find(item => item.id === action.interactionId);
      if (!original) throw new Error('这项交互不属于当前房间。');
      const interaction=campusActivityEffects[original.id]?.training?{...original,
        energyDelta:exerciseDelta(next,original.energyDelta,original.minutes,false,true)}:original;
      const hotelBlock = hotelActivityBlocked(next, interaction.minutes, equipmentOwner);
      if (hotelBlock) throw new Error(hotelBlock);
      const presenceState = worldAuthority?.protagonists ? { ...next, protagonists: worldAuthority.protagonists } : next;
      if (interaction.id === sakikoPianoPractice.id && equipmentOwner !== 'sakiko') {
        throw new Error('这是祥子的钢琴练习。');
      }
      if (interaction.id !== sakikoPianoPractice.id && !isInteriorInteractionAvailable(presenceState, interaction.id)) {
        throw new Error(interaction.id === 'soyo-mother-chat' ? '妈妈现在不在客餐厅，暂时不能一起喝茶。' : '这项社团活动当前不开放，请查看房间的借用时间。');
      }
      if (action.practiceMode !== undefined && (interaction.id !== soyoBassPractice.id ||
        (action.practiceMode !== 'score' && action.practiceMode !== 'fingering'))) throw new Error('无效的练琴方式。');
      if (room.id === MARGO_CAFE_ROOM_ID) {
        const venue = getLocationStatus(MARGO_CAFE_LOCATION_ID, next.clock)!;
        if (!venue.isOpen || (venue.minutesUntilClose !== null && interaction.minutes > venue.minutesUntilClose)) throw new Error('这项活动无法在咖啡馆打烊前完成。');
      }
      if (Math.hypot(next.interior.x - interaction.x, next.interior.z - interaction.z) > INTERIOR_INTERACTION_RANGE) throw new Error('请先走到对应设施附近再交互。');
      const schoolMusic = highSchoolStudy(interaction.id) && !isCampusStudyActivity(interaction.id);
      if (schoolMusic && (!next.academics || studyEfficiency(next) === STUDY_EFFICIENCY_MIN))
        throw new Error(next.academics ? STUDY_EXHAUSTED : '请先选择专业，再开始练习。');
      const musicEfficiency = schoolMusic ? quoteStudyEfficiency(next,interaction.minutes) : null;
      if (isCampusStudyActivity(interaction.id) && !next.academics) throw new Error('请先选择专业，再开始学习。');
      const practice = independentStudySubject(next,interaction.id);
      if (practice || courseAction(interaction.id)) {
        const course = campusCourseQuote(presenceState,interaction.id);
        if (course && (!course.task || course.reason)) throw new Error(course.reason ?? '当前无法参加。');
        const task = course?.task;
        const settled = applyLegacyStoryActions(next, [{ type:'study', subjectId: task?.record.subjectId ?? practice!, minutes: task?.minutes ?? interaction.minutes }],
          'university-course', worldAuthority, equipmentOwner, undefined, practice ? interaction.id : undefined,task?.record.kind);
        registerCampusWork(settled,interaction.id,task?.record);
        if (task) (settled.academics!.coursework ??= []).push(task.record);
        settled.interior!.activityId = interaction.id;
        const musical = interaction.id === 'faculty-music-studio-practice';
        const practiceResult = musical ? settleInstrumentPractice(settled, worldAuthority ?? settled, equipmentOwner, interaction) : interaction.result;
        note(settled, task ? task.label + '。' : practiceResult);
        return parseStateCore(settled, true);
      }
      if (interaction.bedSleep) throw new Error('请选择睡眠时长。');
      if (isStudyInteraction(interaction.id)) throw new Error('请选择学习时长。');
      if (interaction.id === 'livehouse-booking' || interaction.id === 'livehouse-create-band') {
        const who = (worldAuthority?.protagonists ? activeProtagonist(worldAuthority) : (next.protagonists ? activeProtagonist(next) : 'soyo'));
        const check = canManageLivehouseAndBand(next, who);
        if (!check.allowed) throw new Error(check.reason);
      }
      const formalLivehouse = interaction.id === 'livehouse-booking' || interaction.id === 'livehouse-create-band';
      if (formalLivehouse && !prepareLivehouseInteraction(next, action, worldAuthority ?? next)) return next;
      const workBlockedReason = getMlmWorkBlockedReason(interaction, next.player.stress);
      if (workBlockedReason) throw new Error(workBlockedReason);
      if (interaction.energyDelta < 0 && next.player.energy < -interaction.energyDelta) throw new Error('精力不足，请先休息。');
      if (interaction.balanceDelta && interaction.balanceDelta < 0 && next.player.balance < -interaction.balanceDelta) throw new Error(`余额不足，${interaction.label}需要 ${-interaction.balanceDelta} 日元。`);
      if (interaction.balanceDelta && next.player.balance + interaction.balanceDelta > 20_000_000) throw new Error('余额超过存档上限，本轮未结算。');
      if (interaction.minutes === 0 && interaction.energyDelta === 0 && !interaction.balanceDelta && !interaction.stressDelta && !interaction.moraleDelta && next.interior.activityId === interaction.id) return next;
      const playerBefore = { ...next.player };
      advance(next, interaction.minutes);
      next.player.energy = adjustEnergy(next.player.energy, interaction.energyDelta);
      if (interaction.balanceDelta) next.player.balance += interaction.balanceDelta;
      if (interaction.healthDelta) next.player.health = Math.max(0, Math.min(100, next.player.health + interaction.healthDelta));
      if (interaction.stressDelta) next.player.stress = Math.max(0, Math.min(100, next.player.stress + interaction.stressDelta));
      if (interaction.moraleDelta) next.player.morale = Math.max(0, Math.min(100, next.player.morale + interaction.moraleDelta));
      if (musicEfficiency && next.academics) recordStudyEfficiency(next.academics,musicEfficiency);
      const campusEffect = campusActivityEffects[interaction.id];
      registerCampusWork(next,interaction.id);
      let campusTrainingNote = '';
      if (campusEffect?.training) {
        finishTraining(next,state.clock.day);
        next.gymTraining = recordGymTraining(next, equipmentOwner);
        const progress = gymTrainingProgress(next, equipmentOwner);
        campusTrainingNote = progress.active ? '「规律训练」已生效。' : `近七天训练 ${progress.days}/${TRAINING_DAYS_REQUIRED} 天。`;
      }
      if (interaction.id === 'dorm-desk') applyActivityEffects(next, 'desk', interaction.minutes);
      if (interaction.id === 'study-shelf') applyActivityEffects(next, 'bookshelf', interaction.minutes);
      if (interaction.id === 'nikaido-kendo-practice') applyActivityEffects(next, 'practice', interaction.minutes);
      if (isHygieneInteraction(room.id, interaction.id)) {
        const before = hygieneProgress(next, equipmentOwner).grantedAt;
        next.hygiene = recordHygiene(next, equipmentOwner);
        if (before === null && hygieneProgress(next, equipmentOwner).grantedAt !== null) note(next, '获得民族精神：清洁卫士。');
      }
      next.interior.activityId = interaction.id;
      next.interior.lastRest = null;
      next.interior.lastStudy = null;
      const balanceNote = interaction.balanceDelta ? `余额${interaction.balanceDelta > 0 ? '+' : ''}${interaction.balanceDelta} 日元。` : '';
      const transition = detectIllnessTransition(playerBefore, next.player);
      const transitionNote = transition.transitionNote ? ` ${transition.transitionNote}` : '';
      const result = interaction.id === soyoBassPractice.id
        ? settleBassPractice(next, worldAuthority ?? next, equipmentOwner, action.practiceMode ?? 'fingering', playerBefore)
        : interaction.id === sakikoPianoPractice.id || interaction.id === studioPracticeId || campusEffect?.instrument
          ? settleInstrumentPractice(next, worldAuthority ?? next, equipmentOwner, interaction, musicEfficiency ? musicEfficiency.weight / (interaction.minutes*100) : 1)
        : formalLivehouse ? livehouseReceipt(worldAuthority ? { ...next, protagonists: worldAuthority.protagonists } : next, action) : interaction.result + campusTrainingNote;
      note(next, `${result}${interaction.minutes ? `耗时 ${interaction.minutes} 分钟，${interaction.energyDelta > 0 ? `恢复至多 ${interaction.energyDelta}` : `消耗 ${-interaction.energyDelta}`} 点精力。${balanceNote}${activityChangeNote(playerBefore, next.player)}` : (balanceNote ? ` ${balanceNote}${activityChangeNote(playerBefore, next.player)}` : '未消耗时间或精力。')}${transitionNote}`);
      break;
    }
    case 'interior_rest': {
      if ('minutes' in action) {
        const quote = bedSleepQuote(next, action.minutes, action.roomId, equipmentOwner);
        if (quote.blockedReason || !quote.room || !quote.activity || !next.interior) {
          throw new Error(quote.blockedReason ?? '此处没有可用的床。');
        }
        const before = { ...next.player };
        next.interior = { ...next.interior, ...interiorCoordinates(quote.room.id, quote.activity.x, quote.activity.z, next.interior.yaw) };
        advance(next, quote.minutes);
        next.player.energy = quote.bedEnergyAfter;
        if (quote.rhythmBonus) useToday(next, 'rhythm');
        // The home bonus is included in the preview. Other sleep effects only apply on commit.
        restEffects(next, quote.minutes, true, false);
        applyActivityEffects(next, 'rest', quote.minutes);
        if (quote.minutes >= LONG_SLEEP_MINUTES) next.player.health = Math.min(100, next.player.health + 10);
        next.interior.activityId = BED_SLEEP_ID;
        next.interior.lastRest = { optionId: BED_SLEEP_ID, minutes: quote.minutes, energyRecovered: quote.bedEnergyRecovered };
        next.interior.lastStudy = null;
        const transition = detectIllnessTransition(before, next.player).transitionNote;
        note(next, `在${quote.room.label}睡了 ${quote.minutes} 分钟。${activityChangeNote(before, next.player)}${transition ? ' ' + transition : ''}`);
        break;
      }
      const guestRoom = isHotelGuestRoom(next.locationId);
      if (!next.interior || (next.interior.roomId !== 'dorm-room' && !guestRoom)) throw new Error('请先到宿舍或已入住的客房，在床边选择休息时长。');
      const option = bedRestOptions.find(item => item.id === action.optionId);
      if (!option) throw new Error('请选择有效的休息时长。');
      if (Math.hypot(next.interior.x - option.x, next.interior.z - option.z) > INTERIOR_INTERACTION_RANGE) throw new Error('请先走到床边附近再休息。');
      const blocked = hotelActivityBlocked(next, option.minMinutes, equipmentOwner);
      if (blocked) throw new Error(blocked);
      const max = guestRoom ? Math.min(option.maxMinutes, activeHotelStay(next, undefined, equipmentOwner)!.expiresAt - gameMinute(next)) : option.maxMinutes;
      const sample = Math.random();
      if (!Number.isFinite(sample) || sample < 0 || sample > 1) throw new Error('休息时长生成失败，本次休息未结算，请重试。');
      const minutes = option.minMinutes + Math.min(max - option.minMinutes, Math.floor(sample * (max - option.minMinutes + 1)));
      const energyBefore = next.player.energy;
      const playerBefore = { ...next.player };
      const debuffs = getIllnessDebuffs(next.player);
      const baseRecovery = option.id === 'dorm-rest-long' ? 100 : Math.floor(minutes * 0.4);
      const recovery = Math.max(1, Math.round(baseRecovery * debuffs.bedRestEnergyMultiplier));
      const startDay = next.clock.day;
      advance(next, minutes);
      next.player.energy = dailyEnergyAfter(adjustEnergy(energyBefore, recovery), startDay, next.clock.day);
      applyActivityEffects(next, 'rest', minutes);
      if (option.id === 'dorm-rest-long') {
        next.player.health = Math.min(100, next.player.health + 10);
      }
      restEffects(next,minutes,option.id==='dorm-rest-long',!guestRoom);
      next.interior.activityId = option.id;
      next.interior.lastRest = { optionId: option.id, minutes, energyRecovered: energyDifference(next.player.energy, energyBefore) };
      next.interior.lastStudy = null;
      const transition = detectIllnessTransition(playerBefore, next.player);
      const transitionNote = transition.transitionNote ? ` ${transition.transitionNote}` : '';
      note(next, getInteriorActivity(getCampusInterior(next.interior.roomId)!, option.id, next.interior.lastRest)!.result + activityChangeNote(playerBefore, next.player) + transitionNote);
      break;
    }
    case 'interior_study':
    case 'read_subject': {
      const quote = getAcademicStudyQuote(next, { subjectId: action.subjectId, optionId: action.optionId,
        ...(action.type === 'interior_study' ? { interactionId: action.interactionId } : {}) }, equipmentOwner);
      if (quote.blockedReason || !quote.option || !quote.subject || !next.academics) throw new Error(quote.blockedReason ?? '无法开始学习。');
      const option = quote.option;
      const sample = Math.random();
      if (!Number.isFinite(sample) || sample < 0 || sample > 1) throw new Error('学习时长生成失败，本次学习未结算，请重试。');
      const minutes = option.minMinutes + Math.min(option.maxMinutes - option.minMinutes, Math.floor(sample * (option.maxMinutes - option.minMinutes + 1)));
      let outcome = quote.outcomes[0];
      if (quote.isCrossMajor) {
        const result = Math.random();
        if (!Number.isFinite(result) || result < 0 || result > 1) throw new Error('阅读结果生成失败，本次学习未结算，请重试。');
        outcome = quote.outcomes[result < .25 ? 0 : result < .5 ? 1 : 2];
      }
      const energyConsumed = getStudyEnergyCost(minutes) + outcome.extraEnergy;
      const equipment = academicEquipment(next, equipmentOwner, action.subjectId, !quote.isCrossMajor);
      const equipmentId = r27et1Equipped(next) ? R27ET1_ITEM_ID : null;
      const session = quoteStudyEfficiency(next, minutes);
      const basePoints = studyEfficiencyPoints(studyPointsWithEquipment(next, minutes * outcome.pointsMultiplier * equipment.multiplier), minutes, session.weight);
        const talentBonus=studyExtra(next,action.subjectId,action.type==='read_subject'?'bookshop':next.interior!.roomId as 'classroom'|'study-room',basePoints,quote.isCrossMajor,'study',true);
        const points=basePoints+talentBonus;
      if ((next.academics.subjects.find(item => item.subjectId === action.subjectId)?.points ?? 0) + points > MAX_ACADEMIC_POINTS) throw new Error('学习进度已到达存档上限。');
      const playerBefore = { ...next.player };
      advance(next, minutes);
      recordStudyEfficiency(next.academics, session);
      next.player.energy = adjustEnergy(next.player.energy, -energyConsumed);
      const mental = getActivityEffects('study', minutes);
      next.player.morale = Math.min(100, Math.max(0, next.player.morale + mental.morale + outcome.morale));
      next.player.stress = Math.min(100, Math.max(0, next.player.stress + mental.stress + outcome.stress));
      const channel = action.type === 'read_subject' ? 'bookshop' : next.interior!.roomId as 'classroom' | 'study-room';
      if (action.type === 'interior_study') {
        next.interior!.activityId = action.interactionId;
        next.interior!.lastRest = null;
        next.interior!.lastStudy = { interactionId: action.interactionId, optionId: option.id, minutes, energyConsumed };
      }
      let subject = next.academics.subjects.find(item => item.subjectId === action.subjectId);
      if (!subject) { subject = { subjectId: action.subjectId, points: 0 }; next.academics.subjects.push(subject); }
      subject.points = (subject.points * 2 + points * 2) / 2;
      const at = `第 ${next.clock.day} 天 ${String(next.clock.hour).padStart(2, '0')}:${String(next.clock.minute).padStart(2, '0')}`;
      next.academics.lastGain = { ...(talentBonus?{talentBonus}:{}), ...studyEfficiencyReceipt(minutes, session.weight), ...(equipment.equipmentProfile ? { equipmentProfile: equipment.equipmentProfile } : {}), ...(equipmentId ? { equipmentId } : {}), subjectId: subject.subjectId, minutes, points, totalPoints: subject.points, at,
        outcome: outcome.id, channel, interactionId: action.type === 'interior_study' ? action.interactionId : null, energyConsumed, moraleChange: next.player.morale - playerBefore.morale, stressChange: next.player.stress - playerBefore.stress };
      const place = channel === 'bookshop' ? (getLocationStatus(bookReadingVenueAt(next) ?? 'bookshop', next.clock)?.label ?? '书店') : getCampusInterior(channel)!.label;
      note(next, `在${place}学习${quote.subject.name} ${minutes} 分钟，消耗 ${energyConsumed} 点精力。${quote.isCrossMajor ? `跨专业阅读：${outcome.label}。` : ''}${activityChangeNote(playerBefore, next.player)}${quote.subject.name}学习进度 +${points}，累计 ${subject.points} 点。`);
      break;
    }
    case 'cook_begin': {
      applyCookingBegin(next, action.recipeId, activeProtagonist(worldAuthority ?? next));
      break;
    }
    case 'cook_cancel': {
      applyCookingCancel(next, action.sessionId, activeProtagonist(worldAuthority ?? next));
      break;
    }
    case 'cook_settle': {
      applyCookingSettle(next, action.sessionId, action.position, activeProtagonist(worldAuthority ?? next), advance, note);
      break;
    }
    case 'handset_store': {
      if (action.operation !== 'watch') throw new Error('无效的手机活动。');
      const playerBefore = { ...next.player };
      advance(next, TIKTOK_MINUTES);
      next.player.stress = Math.max(0, next.player.stress - TIKTOK_STRESS_RELIEF);
      note(next, `刷了 ${TIKTOK_MINUTES} 分钟 TikTok。${activityChangeNote(playerBefore, next.player)}`);
      break;
    }
    case 'wait': {
      if (!Number.isInteger(action.minutes) || action.minutes < 1 || action.minutes > 120) throw new Error('等待时间必须是 1–120 的整数分钟。');
      const playerBefore = { ...next.player };
      advance(next, action.minutes); next.player.energy = adjustEnergy(next.player.energy, Math.floor(action.minutes / 15) * 2);
      applyActivityEffects(next, 'wait', action.minutes);
      note(next, `休息等待 ${action.minutes} 分钟。${activityChangeNote(playerBefore, next.player)}`);
      break;
    }
    case 'read_phone': {
      const message = next.phone.find(message => message.id === action.id);
      if (!message) throw new Error('找不到这条消息。');
      if (message.read) return next;
      message.read = true;
      note(next, `读了${next.contacts.find(contact => contact.id === message.npcId)!.name}的消息。`);
      break;
    }
    case 'complete_schedule': {
      const item = next.schedule.find(item => item.id === action.id);
      if (!item) throw new Error('找不到这项日程。');
      if (item.done) return next;
      if (next.locationId !== item.locationId) throw new Error('请先到达日程地点。');
      const [hour, minute] = item.time.split(':').map(Number);
      if (next.clock.hour * 60 + next.clock.minute < hour * 60 + minute) throw new Error('尚未到日程时间。');
      item.done = true; note(next, `完成日程：${item.title}。`);
      break;
    }
    default: throw new Error('不支持的行动。');
  }
  return next;
}

function syncDebugLocation(next: WorldState, locationId: string): void {
  if (!locations.some(item => item.id === locationId)) throw new Error('未知的目标地点。');
  const room = getCampusInterior(locationId);
  const seed = next.scene?.seed ?? 'debug-teleport';
  const hotel = hotelForRoom(locationId);
  if (room && hotel) {
    if (isPrivateHotelRoom(room.id) && !activeHotelStay(next, hotel.id)) throw new Error('请先到旅馆前台办理入住。');
    next.locationId = room.id;
    next.scene = null;
    next.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
    return;
  }
  if (room) {
    next.locationId = room.id;
    next.scene = { ...sceneCoordinates(room.entrance.x, room.entrance.z, room.entrance.yaw), seed, encounterId: null };
    next.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
    return;
  }
  next.interior = null;
  next.locationId = locationId;
  if (coastalStops.some(p => p.id === locationId) || isInternationalLocation(locationId) || isBeijingLocation(locationId)) {
    next.scene = null;
    return;
  }
  const stop = transitStops.find(item => item.locationId === locationId);
  const landmark = sceneLandmarks.find(item => sceneLocationId(item.id) === locationId);
  const area = sceneAreas.find(item => sceneLocationId(item.id) === locationId);
  const candidates = [
    stop ? { x: stop.x, z: stop.z, yaw: stop.yaw } : null,
    landmark ? { x: landmark.x, z: landmark.z, yaw: 0 } : null,
    area ? { x: (area.minX + area.maxX) / 2, z: (area.minZ + area.maxZ) / 2, yaw: 0 } : null,
  ].filter((pt): pt is { x: number; z: number; yaw: number } => pt !== null);
  next.scene = null;
  for (const pt of candidates) {
    try {
      const coords = sceneCoordinates(pt.x, pt.z, pt.yaw);
      if (sceneLocationId(coords.areaId) === locationId) {
        next.scene = { ...coords, seed, encounterId: null };
        break;
      }
    } catch {
      // Try next anchor if box center collides with a scene prop.
    }
  }
}

function rewindDebugClockState(next: WorldState, targetMin: number): void {
  if (next.lodging) {
    for (const key of Object.keys(next.lodging) as ProtagonistId[]) {
      const stay = next.lodging[key]!;
      if (stay.checkedInAt > targetMin || stay.checkedOutAt !== undefined) delete next.lodging[key];
    }
  }
  if (next.gymTraining) next.gymTraining.receipts = next.gymTraining.receipts.filter(row => row.at <= targetMin);
  if (next.hygiene) next.hygiene.receipts = next.hygiene.receipts.filter(row => row.at <= targetMin);
  if (next.interactionEventRate) {
    next.interactionEventRate.checks = next.interactionEventRate.checks.filter(item => item.at <= targetMin);
  }
  if (next.autonomousSms) {
    next.autonomousSms.history = next.autonomousSms.history.filter(row => row.at <= targetMin);
    if (next.autonomousSms.pending && next.autonomousSms.pending.at > targetMin) next.autonomousSms.pending = null;
    if (next.autonomousSms.nextAt > targetMin + 120) next.autonomousSms.nextAt = targetMin + 120;
  }
  if (next.margoCafeDaily) {
    next.margoCafeDaily.receipts = next.margoCafeDaily.receipts.filter(row => row.day <= next.clock.day && row.at <= targetMin);
    if (next.margoCafeDaily.pending && (next.margoCafeDaily.pending.day > next.clock.day || next.margoCafeDaily.pending.at > targetMin)) {
      delete next.margoCafeDaily.pending;
    }
    if (next.margoCafeDaily.specials) {
      next.margoCafeDaily.specials = next.margoCafeDaily.specials.filter(row => row.day <= next.clock.day);
    }
  }
  if (next.transit.lastRide) {
    const match = /^第 ([1-9]\d{0,5}) 天 ([01]\d|2[0-3]):([0-5]\d)$/.exec(next.transit.lastRide.at);
    const rideTotal = match ? (Number(match[1]) - 1) * 1440 + Number(match[2]) * 60 + Number(match[3]) : Number.MAX_SAFE_INTEGER;
    if (rideTotal > targetMin) next.transit = createTransitState();
  }
  if (next.academics?.studyEfficiency && next.academics.studyEfficiency.day > next.clock.day) delete next.academics.studyEfficiency;
  if (next.academics?.lastGain) {
    const match = /^第 (\d+) 天 /.exec(next.academics.lastGain.at);
    if (match && Number(match[1]) > next.clock.day) next.academics.lastGain = null;
  }
  if (next.livehouse) {
    next.livehouse.bands = next.livehouse.bands.filter(b => b.createdAt <= targetMin);
    const validBandIds = new Set(next.livehouse.bands.map(b => b.id));
    next.livehouse.bookings = next.livehouse.bookings.filter(b => b.createdAt <= targetMin && validBandIds.has(b.bandId));
    next.livehouse.invitations = next.livehouse.invitations.filter(i => i.at <= targetMin && validBandIds.has(i.bandId));
  }
  const p = next.protagonists;
  if (!p) return;
  p.weeklyMemory = createWeeklyMemory(targetMin);
  if (p.otherSideHistory) p.otherSideHistory = p.otherSideHistory.filter(row => row.at <= targetMin);
  if (p.otherSideNpc) {
    for (const [id, row] of Object.entries(p.otherSideNpc)) {
      if (row.at > targetMin || row.until <= targetMin) delete p.otherSideNpc[id];
    }
  }
  if (p.socialInvitations) p.socialInvitations = p.socialInvitations.filter(inv => inv.createdAt <= targetMin);
  if (p.strategy) {
    p.strategy.cursor = targetMin;
    p.strategy.history = p.strategy.history.filter(row => row.at <= targetMin);
    for (const person of Object.values(p.strategy.people)) {
      person.spirits = person.spirits.filter(s => s.grantedAt <= targetMin);
      for (const [k, at] of Object.entries(person.decisionUsedAt)) {
        if (at > targetMin) delete person.decisionUsedAt[k];
      }
    }
  }
  if (p.society) {
    p.society.circles = p.society.circles.filter(c => c.formedAt <= targetMin);
    const circleIds = new Set(p.society.circles.map(c => c.id));
    p.society.unions = p.society.unions.filter(u => u.formedAt <= targetMin);
    const unionIds = new Set(p.society.unions.map(u => u.id));
    p.society.invitations = p.society.invitations.filter(i => i.at <= targetMin && circleIds.has(i.circleId));
    p.society.applications = p.society.applications.filter(a => a.at <= targetMin && unionIds.has(a.unionId));
    const validBandIds = next.livehouse ? new Set(next.livehouse.bands.map(b => b.id)) : null;
    if (validBandIds) p.society.advisors = p.society.advisors.filter(a => validBandIds.has(a.bandId));
    if (p.society.contests) {
      p.society.contests = p.society.contests.filter(c => c.openedAt <= targetMin).map(c => {
        const lastContributionAt = { ...c.lastContributionAt };
        for (const [who, at] of Object.entries(lastContributionAt) as [keyof typeof lastContributionAt, number][]) {
          if (typeof at === 'number' && at > targetMin) delete lastContributionAt[who];
        }
        const stillResolved = c.resolvedAt !== null && c.resolvedAt <= targetMin;
        return {
          ...c,
          lastContributionAt,
          status: stillResolved ? c.status : 'open',
          winner: stillResolved ? c.winner : null,
          resolvedAt: stillResolved ? c.resolvedAt : null,
        };
      });
    }
    p.society.history = p.society.history.filter(h => h.at <= targetMin);
  }
}

function applyDebugUpdate(before: WorldState, action: Extract<WorldAction, { type: 'debug_update' }>): WorldState {
  const prepared = action.calendar && !before.protagonists ? enableProtagonists(before) : before;
  let next: WorldState = JSON.parse(JSON.stringify(prepared));
  const owner = activeProtagonist(next);

  if (action.player) {
    const p = next.player;
    const clampInt = (val: unknown, fallback: number, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, Math.round(val))) : fallback;
    const clampDec = (val: unknown, fallback: number, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.round(Math.max(min, Math.min(max, val)) * 100) / 100 : fallback;
    const prevBalanceCents = Math.round(p.balance * 100);
    p.energy = clampDec(action.player.energy, p.energy, 0, 100);
    p.health = clampInt(action.player.health, p.health, 0, 100);
    p.satiety = clampInt(action.player.satiety, p.satiety, 0, 100);
    p.foodEnergy = clampInt(action.player.foodEnergy, p.foodEnergy, 0, 3000);
    p.morale = clampInt(action.player.morale, p.morale, 0, 100);
    p.stress = clampInt(action.player.stress, p.stress, 0, 100);
    p.balance = clampDec(action.player.balance, p.balance, 0, 20_000_000);
    const deltaCents = Math.round(p.balance * 100) - prevBalanceCents;
    if (next.protagonists && deltaCents !== 0) {
      const pw = next.protagonists;
      const rev = pw.revision++;
      if (deltaCents > 0) {
        pw.accounts = applyCardTransaction(pw.accounts, {
          id: `debug:${rev}:credit`, actor: owner, card: 'gpt', deltaCents, note: '调试调整余额',
        });
      } else {
        let remaining = -deltaCents;
        for (const card of FICTIONAL_CARDS) {
          const debit = Math.min(remaining, pw.accounts.people[owner].cards[card]);
          if (!debit) continue;
          pw.accounts = applyCardTransaction(pw.accounts, {
            id: `debug:${rev}:${card}`, actor: owner, card, deltaCents: -debit, note: '调试调整余额',
          });
          remaining -= debit;
        }
      }
    }
  }

  if (action.locationId && action.locationId !== next.locationId) {
    syncDebugLocation(next, action.locationId);
  }

  if (action.schedule) {
    next.schedule = action.schedule.slice(0, 100).map(item => ({
      id: item.id,
      title: String(item.title ?? '').trim().slice(0, 200),
      locationId: item.locationId,
      time: item.time,
      done: Boolean(item.done),
    }));
  }

  if (action.calendar && next.protagonists) {
    const targetOwner = action.calendar.protagonistId;
    if (next.protagonists.devices[targetOwner]) {
      next.protagonists.devices[targetOwner].calendar = action.calendar.events.slice(0, 100).map(ev => ({
        ...ev,
        title: String(ev.title ?? '').trim().slice(0, 100),
      }));
    }
  }

  if (action.clock) {
    const day = typeof action.clock.day === 'number' && Number.isFinite(action.clock.day)
      ? Math.max(1, Math.min(365_000, Math.round(action.clock.day))) : next.clock.day;
    const hour = typeof action.clock.hour === 'number' && Number.isFinite(action.clock.hour)
      ? Math.max(0, Math.min(23, Math.round(action.clock.hour))) : next.clock.hour;
    const minute = typeof action.clock.minute === 'number' && Number.isFinite(action.clock.minute)
      ? Math.max(0, Math.min(59, Math.round(action.clock.minute))) : next.clock.minute;
    const beforeMin = (next.clock.day - 1) * 1440 + next.clock.hour * 60 + next.clock.minute;
    const targetMin = (day - 1) * 1440 + hour * 60 + minute;
    if (targetMin !== beforeMin) {
      const beforeClockSnapshot: WorldState = JSON.parse(JSON.stringify(next));
      advanceBookReading(next, beforeMin, targetMin);
      if (targetMin > beforeMin && targetMin - beforeMin <= 1440 * 7 && next.protagonists) {
        next.clock = { day, hour, minute };
        next.weather = weatherForDay(day);
        next = finishPersonalChange(beforeClockSnapshot, next, '调试调整时间');
      } else {
        next.clock = { day, hour, minute };
        next.weather = weatherForDay(day);
        if (targetMin < beforeMin) rewindDebugClockState(next, targetMin);
        if (next.protagonists) {
          if (targetMin > beforeMin) {
            settleStockWorld(beforeClockSnapshot, next);
            settleEquippedReading(beforeClockSnapshot, next);
          }
          else if (next.protagonists.stockAccounts) {
            for (const acct of Object.values(next.protagonists.stockAccounts)) {
              if (acct) acct.minute = targetMin;
            }
          }
          next.protagonists.backgroundLife = initializeBackgroundLife(next);
          if (next.protagonists.strategy) next.protagonists.strategy.cursor = targetMin;
          next.protagonists.revision++;
        }
      }
    }
  }

  return next;
}

/** Stage all four views and the shared clock; only the bridge can persist the result. */
export function commitWeekSkip(state: WorldState, preview: WeekSkipPreview, id: string): WorldState {
  const before = parseState(state), window = weekWindow(before);
  const end = preview.end;
  if (window.fromMinute !== preview.window.fromMinute || window.toMinute !== preview.window.toMinute ||
      !Number.isSafeInteger(end) || end <= window.fromMinute || end > window.toMinute)
    throw Error('这段时间的安排已经变了，请重新查看。');
  const calendarMinute = end % 1440;
  const clock = { day: 1 + Math.floor(end / 1440), hour: Math.floor(calendarMinute / 60), minute: calendarMinute % 60 };
  // An ellipsis is not a seven-day starvation action for the foreground player.
  // Existing world routines still settle background life, weather, reminders, money and scheduled systems.
  const advanced = { ...parseState(before), clock, weather: weatherForDay(clock.day) };
  advanceBookReading(advanced, window.fromMinute, end);
  const next = finishPersonalChange(before, advanced, '快进一周');
  for (const owner of enabledProtagonists(next)) {
    const personal = personState(next, owner);
    if (personal.scene?.encounterId) personal.scene = { ...personal.scene, encounterId: null };
    const view = preview.draft.viewpoints[owner];
    if (!view) throw Error('回顾缺少当前存档的主角，时间未推进。');
    const events = preview.draft.events.filter(event => event.present.includes(owner));
    const blocks = [`【${weekMinuteLabel(window.fromMinute)} 至 ${weekMinuteLabel(end)}】`];
    const recap = events.map(event => event.title + '：' + event.summary);
    for (const event of events) {
      blocks.push(`【${weekMinuteLabel(event.at)} · ${event.title}】
${event.summary}`,
        ...event.dialogue.map(line => `|${protagonistName(next, line.speaker)}|平静|${line.text}|`));
    }
    if (view.update) { blocks.push(view.update); recap.push(view.update); }
    if (view.next) { blocks.push('接下来：' + view.next); recap.push('接下来：' + view.next); }
    const stop = preview.draft.stop;
    if (stop?.owner === owner) { blocks.push('待处理：' + stop.reason); recap.push('待处理：' + stop.reason); }
    if (!recap.length) { blocks.push('这几天照常度过。'); recap.push('这几天照常度过。'); }
    const entry = { id: `week-skip:${id}:${owner}`, role: 'assistant' as const,
      text: blocks.join('\n\n'), summary: normalizeTurnSummary([weekMinuteLabel(end), ...(view.update ? [view.update] : []),
        ...(stop?.owner === owner ? [stop.reason] : view.next ? [view.next] : []), ...recap].join('｜')) };
    personal.story = retainStoryHistory([...personal.story, entry]);
    recordWeeklyStory(next, owner, entry.id, entry.text);
  }
  const saved=parseState(next);
  notifyTalentChanges(state,saved);
  return saved;
}

/** Public reducers keep the active legacy view as a compatibility projection only. */
export function reduceState(state:WorldState,action:WorldAction,ownerOverride?:ProtagonistId):WorldState {
  // A direct entry from the gate must settle the same footpath as a map tap.
  // The trail planner itself enters the room via the internal reducer after the walk.
  if (action.type === 'enter_interior' && state.locationId === estate.id && !state.interior
    && getCampusInterior(action.roomId)?.parentLocationId === estate.id) {
    action = { type: 'novel_travel', locationId: action.roomId, mode: 'walk' };
  }
  const result=reduceWorldAction(state,action,ownerOverride);
  if(!ownerOverride && action.type!=='debug_update'){
    if(action.type==='talent_use')notifyNewPersonalSpirits(state,result);
    notifyTalentChanges(state,result);
  }
  return result;
}
function reduceWorldAction(state: WorldState, action: WorldAction, ownerOverride?: ProtagonistId): WorldState {
  const parsed = parseState(state, ownerOverride);
  const startsReadingWorld = !ownerOverride && ((action?.type === 'buy_item' && !!getBook(action.itemId))
    || parsed.inventory.some(row => !!getBook(row.itemId)));
  const before = (action?.type === 'interior_interact' && ['livehouse-create-band', 'livehouse-booking'].includes(action.interactionId))
    || (!parsed.protagonists && (startsReadingWorld || giftNeedsPersonalInventory(parsed, [action])
      || action?.type === 'leisure' || (action?.type === 'location_service' && hotelForService(action.serviceId)))) ? enableProtagonists(parsed) : parsed;
  if (isCourtInSession(before) && !['switch_protagonist','phone_app','courtroom','read_phone','debug_update'].includes(action.type))
    throw new Error('当前正在庭审，结案前不能离开法庭或进行其他活动。');
  if ((action.type === 'talent_edit' || action.type === 'talent_use' || action.type === 'talent_note')
    && (ownerOverride || action.owner !== activeProtagonist(before)))
    throw Error('请重新打开当前角色的天赋树。');
  if (action.type === 'talent_edit') {
    const previous = before.talents?.unlocked.length ?? 0;
    editTalents(before, action.command);
    if (before.protagonists && previous !== before.talents?.unlocked.length) before.protagonists.revision++;
    return parseState(before);
  }
  if (action?.type === 'handset_store') {
    if (activeProtagonist(before) !== action.owner) throw new Error('请使用当前主角自己的手机。');
    const device = before.protagonists?.devices[action.owner];
    if ((action.operation === 'watch' || action.operation === 'like' || action.operation === 'refresh_feed') && !device?.tiktok)
      throw new Error('这部手机还没安装 TikTok。');
    if (action.operation !== 'watch') {
      const next = enableProtagonists(before);
      const target = next.protagonists!.devices[action.owner];
      switch (action.operation) {
        case 'install':
        case 'uninstall': {
          // Older installs and uninstalls have no app key and always concern TikTok.
          const app = action.app === undefined ? 'tiktok' : action.app;
          if (!OPTIONAL_APPS.includes(app)) throw new Error('找不到这款应用。');
          if (action.operation === 'uninstall') {
            if (!target[app]) return before;
            delete target[app];
          } else {
            if (target[app]) return before;
            if (app === 'radio') target.radio = true;
            else if (app === 'snapbook') target.snapbook = {photos: []};
            else target.tiktok = {liked: []};
          }
          break;
        }
        case 'save_photo': {
          if (!target.snapbook) throw new Error('这部手机还没安装拍立记。');
          if (!isSnapScene(action.scene)) throw new Error('找不到这张照片。');
          if (typeof action.note !== 'string' || action.note.length > 120 || /[\u0000-\u001f]/.test(action.note)) throw new Error('备注最多 120 字，请写在一行内。');
          if (target.snapbook.photos.length >= PHOTO_LIMIT) throw new Error('相册已满。');
          target.snapbook.photos.unshift({scene:action.scene, at:gameMinute(before), note:action.note.trim()});
          break;
        }
        case 'refresh_feed': {
          const installed = target.tiktok!;
          installed.feed = action.feed;
          installed.liked = installed.liked.filter(id => isTikTokClip(id) || action.feed.some(row => row.id === id));
          break;
        }
        case 'like': {
          const installed = target.tiktok!;
          const id = action.clipId;
          if (!isTikTokClip(id) && !installed.feed?.some(row => row.id === id)) throw new Error('找不到这条短视频。');
          installed.liked = installed.liked.includes(id) ? installed.liked.filter(clip=>clip!==id) : [...installed.liked,id];
          break;
        }
        default: throw new Error('无效的应用商店操作。');
      }
      next.protagonists!.revision++;
      return parseState(next, ownerOverride);
    }
  }
  if (action?.type === 'debug_update') return parseState(applyDebugUpdate(before, action), ownerOverride);
  if (action?.type === 'wardrobe_choose') {
    const person = activeProtagonist(before);
    if (person !== 'soyo' && person !== 'sakiko') throw new Error('当前主角没有可用的 Live2D 衣柜。');
    const pack = live2dPack()?.status();
    const outfit = pack?.enabled && pack.models.find(row => row.id === action.outfitId && row.person === person);
    if (!outfit) throw new Error('这件服装暂时无法穿上。');
    return parseState({ ...before, wardrobe: { ...before.wardrobe,
      [person]: { ...before.wardrobe?.[person], outfitId: outfit.id, category: wardrobeCategory(outfit) } } });
  }
  if (action?.type === 'strategy') {
    const prepared = enableProtagonists(before);
    return notifyNewPersonalSpirits(prepared, parseState(commitStrategyCommand(prepared, action.requestId, action.command)));
  }
  if (action?.type === 'society') {
    const prepared = enableProtagonists(before);
    return parseState(commitSocietyCommand(prepared, action.requestId, action.command));
  }
  if (action?.type === 'courtroom') {
    const prepared = enableProtagonists(before);
    const feeQuote = action.phase === 'confirm-filing' ? prepared.courtroom?.filing : null;
    const next = courtAction(prepared, action);
    // Court debt payments already mutate the two-sided Appie Pay ledger atomically.
    // Do not feed them into the legacy single-account mirror a second time.
    if (action.phase === 'pay-term' || action.phase === 'collect-term') return parseState(next);
    if (action.phase === 'accept-preset' || action.phase === 'confirm-filing' || action.phase === 'migrate-legacy') advance(next, 10);
    if (action.phase === 'sherry') {
      advance(next, Math.min(15, Math.max(0, 1439 - next.clock.hour * 60 - next.clock.minute)));
      const rescued = next.courtroom?.results.at(-1);
      const sherry = next.npcProfessions?.people['majo-sherry'];
      if (rescued?.solvedBy === 'sherry' && sherry)
        sherry.careerExperience = Math.min(10_000_000, sherry.careerExperience + Math.round(rescued.experience * 1.5));
    }
    const paid = finishPersonalChange(prepared, next, '法庭业务');
    if (feeQuote && paid.courtroom?.active) {
      const payer = { kind:'protagonist' as const, id:feeQuote.claimant, name:protagonistNames[feeQuote.claimant] };
      if (feeQuote.lawyer && feeQuote.lawyerFeeYen) applyPartyTransfer(paid, 'court:' + paid.courtroom.active.id + ':lawyer', payer,
        { kind:'protagonist', id:feeQuote.lawyer, name:protagonistNames[feeQuote.lawyer] }, feeQuote.lawyerFeeYen * 100, '律师代理费用');
      if (feeQuote.sherry && feeQuote.sherryFeeYen) applyPartyTransfer(paid, 'court:' + paid.courtroom.active.id + ':sherry', payer,
        { kind:'npc', id:'majo-sherry', name:'橘雪莉' }, feeQuote.sherryFeeYen * 100, '法律协助费用');
    }
    return parseState(paid);
  }
  if (action?.type === 'fortune_kiosk') {
    const result = fortuneKioskCommand(before, action, activeProtagonist(before));
    if (!result) return before;
    const prepared = before.protagonists ? before : enableProtagonists(before);
    const next = parseState(prepared);
    next.fortuneKiosk = result.ledger;
    next.player.balance = Math.round((next.player.balance + result.delta) * 100) / 100;
    note(next, result.journal);
    return notifyNewPersonalSpirits(prepared, parseState(finishPersonalChange(prepared, next, result.reason)));
  }
  if (action?.type === 'receive_cafe_gift') return parseState(finishPersonalChange(before, applyMargoCafeGift(before, action.offerId), '咖啡馆赠礼'));
  if (action?.type === 'add_custom_protagonist') {
    if (before.courtroom?.active) throw new Error('先结束当前庭审，再创建自定义主角。');
    const next = addCustomProtagonist(before, action.profile);
    captureNewJournalEvidence(before, next);
    return parseState(clearDepartedProtagonistEncounters(next));
  }
  if (action?.type === 'switch_protagonist' || action?.type === 'phone_app') {
    const next = action.type === 'switch_protagonist'
      ? deliverCourtRecap(reduceProtagonistAction(abandonTrialOnSwitch(before), action))
      : reduceProtagonistAction(before, action);
    if(action.type==='phone_app'&&action.command.type==='event_check_in'){
      const c=action.command,previous=before.protagonists?.phoneEvents?.bookings.find(b=>b.owner===action.owner&&b.eventId===c.eventId&&b.start===c.start);
      if(previous?.status==='reserved' && next.protagonists?.phoneEvents?.bookings.some(b=>b.owner===action.owner&&b.eventId===c.eventId&&b.start===c.start&&b.status==='attended')){
        const listing=PHONE_EVENT_LISTINGS[c.eventId], duration=c.start+listing.duration-gameMinute(next);
        const after=structuredClone(legacyView(next));advance(after,duration);note(after,'参加「'+listing.title+'」 · '+listing.venue+'，在现场度过 '+duration+' 分钟。');
        return parseState(clearDepartedProtagonistEncounters(finishPersonalChange(next,after,listing.title)));
      }
    }
    captureNewJournalEvidence(before, next);
    settleWeeklyMemory(next);
    return parseState(clearDepartedProtagonistEncounters(next));
  }
  const next = reduceLegacyState(legacyView(before), action, before, ownerOverride);
  if(gameMinute(next)>gameMinute(before))morningRefund(next,before.player.energy,gameMinute(before));
  const candidate = clearDepartedProtagonistEncounters(finishPersonalChange(before, next, action.type === 'leisure'
    ? (action.kind === 'watch' ? '星映电影院' : action.kind === 'room' ? '月隐 · 客房服务' : '东池袋电竞漫画网吧')
    : action.type === 'novel_travel' && action.mode === 'taxi' ? '出租车车费'
    : `世界行动：${action.type}`, undefined, ownerOverride));
  if (action.type === 'leisure' && action.kind === 'reflect') {
    return parseState(applySocialSkillTurn(candidate, [action], 'cinema:' + activeProtagonist(before) + ':' + action.at, before), ownerOverride);
  }
  if (action.type === 'gift_item') deliverInstruments(candidate, [action]);
  if (action.type === 'interior_interact' && action.booking) syncPerformanceCalendars(candidate, action.booking.id);
  return parseState(action.type === 'encounter' && !(candidate.protagonists && isProtagonistEncounter(action.personId))
    ? recordNpcMeetings(candidate, [npcMeetingAtEncounter(candidate, action.personId)]) : candidate, ownerOverride);
}
/** Verify the actual NPC reply by identity and exact spoken line, not a text keyword heuristic. */
function normalizeConsentText(raw: string): string {
  return raw.normalize('NFKC').replace(/[\s"'“”‘’「」『』（）()【】\[\]，,。.！!？?、；;：:~～…—\-]/gu, '').toLowerCase();
}
function matchesConsentText(spoken: string, quoted: string): boolean {
  if (spoken.trim() === quoted.trim()) return true;
  const a = normalizeConsentText(spoken), b = normalizeConsentText(quoted);
  return b.length >= 2 && (a.includes(b) || b.includes(a));
}
function verifySocialConsentEvidence(person: { name: string; candidateName: string }, statement: string | undefined, reply: GeneratedStory): void {
  if (!statement || !parseNovelDialogue(reply.text).some(line =>
    (line.speaker === person.name || line.speaker === person.candidateName) && matchesConsentText(line.text, statement)))
    throw new Error('交换联系方式或当面邀约缺少对方本轮明确说出的回应；本轮没有修改状态。');
}

/** Free-text messages use the same canonical phone actions as the manual phone UI. */
function commitNarrativeMessaging(state: WorldState, actions: readonly StoryAction[], turnId: string): WorldState {
  let next = state;
  for (const [index, action] of actions.entries()) {
    if (action.type === 'group_chat') {
      // Same phone operation, replay-safe through its stable request ID.
      const { op, groupId, name, memberIds } = action;
      next = reduceProtagonistAction(next, { type: 'phone_app', requestId: narrativeOperationId(turnId, index), owner: activeProtagonist(next),
        command: { type: 'group_manage', op, groupId, name, memberIds } });
      continue;
    }
    const targetId = action.type === 'send_sms' ? action.targetId : action.type === 'social_invite' && action.source === 'sms' ? action.targetId : null;
    if (!targetId) continue;
    const text = action.type === 'send_sms' ? action.text : action.type === 'social_invite' ? action.message : '';
    const contact = next.contacts.find(row => row.id === targetId || row.sourcePersonId === targetId);
    const owner = activeProtagonist(next);
    if (!contact && action.type === 'send_sms' && ownPhoneGroups(next).some(group => group.id === targetId)) {
      const messageId = narrativeMessageId(turnId, index, false);
      if (next.protagonists?.npcPhone?.messages.some(row => row.id === messageId)) continue;
      const outgoing: WorldState = JSON.parse(JSON.stringify(next));
      applyNpcPhoneCommand(outgoing, owner, { type: 'send_group_message', groupId: targetId, text }, narrativeOperationId(turnId, index));
      next = outgoing;
      continue;
    }
    if (!contact) throw new Error('必须先交换联系方式才能发送短信。');
    const receiver = enabledProtagonists(next).find(id => contact.id === 'protagonist-' + id ||
      contact.id === protagonistSceneId(id) || contact.sourcePersonId === protagonistSceneId(id));
    const requestId = narrativeOperationId(turnId, index);
    if (receiver) {
      const messageId = narrativeMessageId(turnId, index, true);
      if (next.protagonists?.conversations?.some(row => row.id === messageId)) continue;
      next = reduceProtagonistAction(next, { type: 'phone_app', requestId, owner,
        command: { type: 'send_message', to: receiver, text } });
    } else {
      const messageId = narrativeMessageId(turnId, index, false);
      if (next.protagonists?.npcPhone?.messages.some(row => row.id === messageId)) continue;
      const outgoing: WorldState = JSON.parse(JSON.stringify(next));
      applyNpcPhoneCommand(outgoing, owner, { type: 'send_npc_message', npcId: contact.sourcePersonId ?? contact.id, text }, requestId);
      next = outgoing;
    }
  }
  return next;
}

/** A talk with no move before it opens the turn, exactly as if the talk button had been pressed first. */
function leadingTalk(actions: readonly StoryAction[]): string | null {
  for (const action of actions) {
    // A person created this turn only stands here once the actions settle in order.
    if (action.type === 'travel' || action.type === 'go_home' || action.type === 'enter_interior' || action.type === 'create_npc') return null;
    if (action.type === 'talk') return action.personId;
  }
  return null;
}
function openStoryTalk(state: WorldState, actions: readonly StoryAction[], ownerOverride?: ProtagonistId): WorldState {
  const personId = leadingTalk(actions);
  return personId && state.scene?.encounterId !== personId ? reduceState(state, { type: 'encounter', personId }, ownerOverride) : state;
}

function storyUsesLodgingOrLeisure(actions: readonly StoryAction[]): boolean {
  return actions.some(action => action.type === 'leisure' || action.type === 'service' && hotelForService(action.serviceId));
}

function storyUsesBooks(state: WorldState, actions: readonly StoryAction[]): boolean {
  return state.inventory.some(row => !!getBook(row.itemId)) ||
    actions.some(action => 'itemId' in action && (action.type === 'buy' || action.type === 'npc_give') && !!getBook(action.itemId));
}

function instrumentGiftRecipient(state: WorldState, contactId: string) {
  const contact = state.contacts.find(row => row.id === contactId);
  return enabledProtagonists(state).find(owner => contact && (contact.id === 'protagonist-' + owner ||
    contact.id === protagonistSceneId(owner) || contact.sourcePersonId === protagonistSceneId(owner)));
}

function giftNeedsPersonalInventory(state: WorldState, actions: readonly (WorldAction | StoryAction)[]) {
  return actions.some(action => (action.type === 'gift' || action.type === 'gift_item') &&
    isGiftInstrument(action.itemId) && !!instrumentGiftRecipient(state, action.npcId));
}

function deliverInstruments(state: WorldState, actions: readonly (WorldAction | StoryAction)[]) {
  for (const action of actions) {
    if ((action.type !== 'gift' && action.type !== 'gift_item') || !isGiftInstrument(action.itemId)) continue;
    const recipient = instrumentGiftRecipient(state, action.npcId);
    if (!recipient) continue;
    if (recipient === activeProtagonist(state)) throw new Error('请选择另一位收礼人。');
    const bag = personState(state, recipient).inventory;
    const held = bag.find(row => row.itemId === action.itemId);
    if ((held?.quantity ?? 0) + action.quantity > INVENTORY_ITEM_LIMIT) throw new Error('收礼人的背包中同款乐器已满。');
    if (held) held.quantity += action.quantity;
    else bag.push({ itemId: action.itemId, quantity: action.quantity });
  }
}

// Only the background scheduler supplies this context. It is not a story action or a course attendance.
export function settleBackgroundSelfStudy(state: WorldState, owner: ProtagonistId, subjectId: string, minutes: number, activityId: string): WorldState {
  return applyLegacyStoryActions(state, [{ type: 'study', subjectId, minutes }], activityId,
    undefined, owner, undefined, undefined, 'background-self-study');
}

export function applyStoryActions(state: WorldState, actions: readonly StoryAction[], turnId = 'preview', ownerOverride?: ProtagonistId): WorldState {
  const parsed = parseState(state, ownerOverride);
  const needsWorld = (!parsed.protagonists && (storyUsesLodgingOrLeisure(actions) || (!ownerOverride && storyUsesBooks(parsed, actions)) || giftNeedsPersonalInventory(parsed, actions))) || actions.some(action => ['social_skill','social_invite','social_agenda','send_sms','group_chat','exchange_contact','talk','talent_use','talent_award'].includes(action.type));
  const before = openStoryTalk(needsWorld ? enableProtagonists(parsed) : parsed, actions, ownerOverride);
  const talks = new Map<string, NpcMeeting>();
  const after = finishPersonalChange(before, applyLegacyStoryActions(legacyView(before), actions, turnId, before, ownerOverride, { talks }), '剧情行动', undefined, ownerOverride);
  deliverInstruments(after, actions);
  const withSkills = applySocialSkillTurn(recordNpcMeetings(clearDepartedProtagonistEncounters(after), talks.values()), actions, turnId, before);
  const sent = commitNarrativeMessaging(withSkills, actions, turnId);
  const invited = recordSocialInvitations(sent, actions, turnId,
    id => worldScenePeople(sent).find(person => person.id === id)?.name ?? null);
  const withAgenda = applySocialAgendaActions(invited,actions,turnId);
  const withGiftDaily = acknowledgeNpcGiftDaily(before, withAgenda, actions, turnId);
  const withTransfers = acknowledgeCourtTransfers(applyStoryTransferLegs(withGiftDaily, actions, turnId), actions, turnId, withGiftDaily);
  return parseState(withTransfers, ownerOverride);
}
export function commitStoryTurn(state: WorldState, input: string, result: GeneratedStory, ids: {userId: string; assistantId: string}, now = Date.now(), onTravel?: StoryTravelObserver): WorldState {
  const parsed = parseState(state);
  const needsWorld = (!parsed.protagonists && (storyUsesLodgingOrLeisure(result.worldActions ?? []) || storyUsesBooks(parsed, result.worldActions ?? []) || giftNeedsPersonalInventory(parsed, result.worldActions ?? []))) || !!(result.otherSide?.length ||
    result.worldActions?.some(action => ['social_skill','social_invite','social_agenda','send_sms','group_chat','exchange_contact','talk','talent_use','talent_award'].includes(action.type)));
  const before = needsWorld ? enableProtagonists(parsed) : parsed;
  // The legacy single-protagonist reducer cannot validate a world-level weekly
  // summary; commit its ordinary story/actions first, then atomically apply the
  // validated omniscient report to the dual-protagonist candidate snapshot.
  const alreadyCommitted = before.story.some(row => row.id === ids.assistantId && row.role === 'assistant');
  // A replay is checked against the stored, signed side-effect receipt rather
  // than re-rolling the probability gate against a state that already advanced.
  // The chronicle receipt is supplied by the bridge, not the LLM output
  // protocol: keep it out of the strict story parser on BOTH commit paths.
  const { worldChronicleReceipt, wardrobeBootstrap, ...modelResult } = result;
  // Saved turns cannot re-roll an exhausted opportunity, but their exact
  // structured effects must still match the original narrative receipt.
  const { otherSide: requestedSide, returnStory: requestedReturn, ...withoutSide } = modelResult;
  const validated: GeneratedStory = alreadyCommitted
    ? { ...validateGeneratedStory(withoutSide, before, ids.assistantId),
      ...(requestedSide !== undefined ? { otherSide: requestedSide } : {}),
      ...(requestedReturn !== undefined ? { returnStory: requestedReturn } : {}) }
    : validateGeneratedStory(modelResult, before);
  const { weeklySummary, contactRequests, phoneDecision, otherSide, returnStory,
    wardrobeUpdates, notebookPages: _notebookPages, innerThoughts, turnSummary, ...legacyResult } = validated;
  if (alreadyCommitted && wardrobeUpdates?.some(update => before.wardrobe?.[update.person]?.changedTurnId !== ids.assistantId))
    throw new Error('重复剧情 ID 不得补写新的衣着变化');
  const narrativeActions = legacyResult.worldActions ?? [];
  const reservedOtherSide = new Set((otherSide ?? []).flatMap(event => event.protagonists));
  // Saying "I go and talk to her" settles like pressing the talk button: a leading talk opens
  // the turn so this turn's dialogue is already face to face; replays keep the saved state.
  const turnStart = alreadyCommitted ? before : openStoryTalk(before, narrativeActions);
  const talks = new Map<string, NpcMeeting>();
  const committed = clearDepartedProtagonistEncounters(finishPersonalChange(turnStart, commitLegacyStoryTurn(legacyView(turnStart), input, legacyResult, ids, talks, now, turnStart, onTravel), '剧情结算', reservedOtherSide));
  if (!alreadyCommitted) deliverInstruments(committed, narrativeActions);
  const finished = recordNpcMeetings(committed, talks.values());
  const withSkills = applySocialSkillTurn(finished, narrativeActions, ids.assistantId, turnStart);
  // The player's own texts this turn come first; texts the story delivers follow them in the thread.
  const sent = recordStoryTexts(commitNarrativeMessaging(withSkills, narrativeActions, ids.assistantId), ids.assistantId, validated.phoneMessages);
  const invited = recordSocialInvitations(sent, narrativeActions, ids.assistantId,
    id => worldScenePeople(sent).find(person => person.id === id)?.name ?? null);
  const withAgenda = applySocialAgendaActions(invited,narrativeActions,ids.assistantId);
  const settled = acknowledgeCourtTransfers(applyStoryTransferLegs(withAgenda, narrativeActions, ids.assistantId), narrativeActions, ids.assistantId, withAgenda);
  // A leading talk may bump the revision. Use the same pre-action state that authorized the side story.
  const sideCommitted = commitOtherSideEvents(before, settled, otherSide ?? [], ids.assistantId, returnStory);
  const next = commitNpcDialogue(before, recordProtagonistNarrative(turnStart, sideCommitted, validated, ids.assistantId), input, validated, ids.assistantId, talks);
  recordWeeklyStory(next, activeProtagonist(next), ids.assistantId, validated.text + (returnStory ? '\n' + returnStory : ''));
  captureNewJournalEvidence(finished, next);
  applyWeeklySummary(next, result.weeklySummary);
  acknowledgeAgendaNarration(turnStart,next);
  const withChronicle = acknowledgeWorldChronicle(turnStart, next, alreadyCommitted ? undefined : worldChronicleReceipt);
  const withGiftDaily = acknowledgeNpcGiftDaily(turnStart, withChronicle, narrativeActions, ids.assistantId, alreadyCommitted ? ids.assistantId : undefined);
  // A replay keeps the thoughts saved with the original turn.
  if (!alreadyCommitted && innerThoughts?.length) {
    const entry = withGiftDaily.story.find(row => row.id === ids.assistantId && row.role === 'assistant');
    if (entry) entry.innerThoughts = innerThoughts.map(row => ({ ...row }));
  }
  // Likewise the summary: a replay keeps the saved (possibly player-edited) one.
  if (!alreadyCommitted && turnSummary) {
    const entry = withGiftDaily.story.find(row => row.id === ids.assistantId && row.role === 'assistant');
    if (entry) entry.summary = turnSummary;
  }
  const final=parseState(commitWardrobeUpdates(seedWardrobe(withGiftDaily, alreadyCommitted ? undefined : wardrobeBootstrap),
    alreadyCommitted ? [] : wardrobeUpdates ?? [], ids.assistantId));
  if(!alreadyCommitted){
    const request=narrativeActions.find(a=>a.type==='talent_award');
    if (request) awardTalent(final, ids.assistantId, request.reason, narrativeActions, turnStart);
    completeCompanionship(turnStart,final);
    notifyTalentChanges(turnStart,final);
  }
  return notifyNewPersonalSpirits(turnStart,final);
}



