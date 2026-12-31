<script setup lang="ts">
import { STUDY_EXHAUSTED, STUDY_EFFICIENCY_MIN, studyEfficiency } from '../runtime/study-efficiency';
import { highSchoolCgKey, highSchoolStudy } from '../runtime/high-schools';
import { courseAction, independentStudySubject, isCampusStudyActivity } from '../runtime/university-coursework';
import { schoolCompletionCg, universityCompletionCg } from './university-completion-cg';
import { exerciseDelta } from '../runtime/talent-effects';
import { campusActivityEffects } from '../runtime/university-campus';
import CampusLife from './CampusLife.vue';
import HomeFloorPlan from './HomeFloorPlan.vue';
import { leisureTitles } from '../runtime/leisure-data';
import LeisurePanel from './LeisurePanel.vue';
import HotelDesk from './HotelDesk.vue';
import { hotelEntry, hotelRoomBlock, quickLocationServices } from './hotel-desk';
import BedSleep from './BedSleep.vue';
import { activeHotelStay } from '../runtime/lodging';
import { homeRoom, homeFloorRoute, sameHome } from '../runtime/home-floor-plan';
import WeekSkipDialog from './WeekSkipDialog.vue';
import type { WeekSkipPreview } from '../runtime/week-skip';
import ReceiptClose from './ReceiptClose.vue';
import SoyoBassPractice, { isSoyoHomeActivity, nextBassPracticeLine, nextSoyoHomeLine, nextSakikoPianoLine, type BassPracticeEntry } from './SoyoBassPractice.vue';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import { consumableEffectForRoomActivity } from './consumable-effect';
import { activityStatSummary, buildActivityReceipt, MAX_RECEIPT_CHIPS, moneyChip, signedReceiptNumber, playerStatDeltas, receiptText, type ReceiptChip, type ReceiptContent } from './activity-receipt';
import { useReceipt } from './use-receipt';
import { TURN_SUMMARY_LIMIT } from '../runtime/turn-summary';
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch } from 'vue';
import NovelLive2DPortrait from './NovelLive2DPortrait.vue';
import { live2dContext } from './live2d-context';
import { createLive2dPortraitCache, live2dPortraitCacheKey } from './live2d-portrait-cache';
import { live2dIdentity, live2dNames } from '../runtime/live2d-identity';
import { live2dPack } from '../runtime/live2d-pack';
import { visibleLive2dOutfit } from '../runtime/live2d-wardrobe';
import { WARDROBE_DETAIL_LABELS, wardrobeCategoryLabel, wardrobeIdentity, type WardrobeDetailKey } from '../runtime/wardrobe-state';
import NovelBackdrop from './NovelBackdrop.vue';
import NovelDialogue from './NovelDialogue.vue';
import ReadingSettings from './ReadingSettings.vue';
import { providePortraitViews } from './portrait-framing';
import { readingKey, readingStyle, speakerKey, useReadingPreferences } from './reading-preferences';
import type { MapAvatarIdentity } from './map-character-avatar';
import StoryText from './StoryText';
import StoryEntryContent from './StoryEntryContent.vue';
import Handset from './phone/Handset.vue';
import PhonePerspectiveReader from './PhonePerspectiveReader.vue';
import RejectedReplyEditor from './RejectedReplyEditor.vue';
import NovelNpcPortrait from './NovelNpcPortrait.vue';
import NovelInvitationPortraits from './NovelInvitationPortraits.vue';
import NovelConversationPortraits from './NovelConversationPortraits.vue';
import { novelStageCapacity, type NovelReadingStage } from './novel-portrait-focus';
import SoyoLive2D from './SoyoLive2D.vue';
import ProtagonistPhonePose from './ProtagonistPhonePose.vue';
import ProtagonistSwitchOverlay from './ProtagonistSwitchOverlay.vue';
import type { ProtagonistSwitchLease } from './protagonist-switch';
import { resolveNovelNpcPortrait, standingSpeaker } from './novel-npc-portraits';
import { isSoyoSpeaker } from './live2d-soyo-assets';
import { mainStoryEntries, PHONE_SCENE_PREFIX, phoneStageForEntry } from '../runtime/phone-scene';
import { isSakikoSpeaker } from './sakiko-art-policy';
import { isAnonSpeaker } from './anon-art-policy';
import { isMutsumiSpeaker } from './mutsumi-art-policy';
import { isRaanaSpeaker } from './raana-art-policy';
import { isTakiSpeaker } from './taki-art-policy';
import { isTomoriSpeaker } from './tomori-art-policy';
import { isNagasakiMotherSpeaker } from './nagasaki-mother-art-policy';
import { resolveMajoSpeaker } from './majo-art';
import { resolveWatanareSpeaker } from './watanare-art';
import { resolveFengjinSpeaker } from './fengjin-art';
import { isMarinaSpeaker } from './marina-art';
import { isUikaSpeaker } from './uika-art';
import { isUmiriSpeaker } from './umiri-art';
import { isNyamuSpeaker } from './nyamu-art';
import { hasProtagonistPhonePose } from './protagonist-phone-art';
import type { NovelSegment, NovelSpeakerDetails } from './novel-dialogue';
import { novelSpeakerProfile } from './novel-speaker-profile';
import { innerThoughtFor } from '../runtime/inner-thoughts';
import { resolveNovelInvitationPortraitPair, type NovelInvitationPortraitFocus } from './novel-invitation-portraits';
import { bindShellLayout, type ShellLayoutLease } from './shell-layout';
import MapView from './MapView.vue';
import type { MapBrowseMemory } from './flat-map/browse-memory';
import RoutePanel from './RoutePanel.vue';
import TalentTree from './TalentTree.vue';
import { available as talentPoints, freshTalents } from '../runtime/talent-state';
import MePanel, { type MeNoteView, type MeTab } from './MePanel.vue';
import Live2dPackSettings, { live2dPackBusy } from './Live2dPackSettings.vue';
import StoryEngineSettings from './StoryEngineSettings.vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import { formatGameNumber } from './format-game-number';
import WorldPanels from './WorldPanels.vue';
import ToolDock from './ToolDock.vue';
import InvitationBook from './InvitationBook.vue';
import NotebookPanel from './NotebookPanel.vue';
import { invitationCards } from './invitation-book';
import TransitPanel from './TransitPanel.vue';
import ConvenienceStore from './ConvenienceStore.vue';
import FoodCounter from './FoodCounter.vue';
import { atMealTable,currentTableMeal } from '../runtime/table-meal';
import { hasDiningCounter, recheckOrder, tableSeat, type TableOrder } from './dining-order';
import { opensDiningMenu, teaRoomDishes } from '../runtime/dining';
import StationeryStore from './StationeryStore.vue';
import InventoryPanel from './InventoryPanel.vue';
import InstrumentBench from './instruments/InstrumentBench.vue';
import { EDOGAWA } from '../runtime/edogawa';
import LocationServices from './LocationServices.vue';
import SunshineAquarium from './SunshineAquarium.vue';
import LawCareerPanel from './LawCareerPanel.vue';
import { hereResidentialDoor, ownsResidentialDoor, residentialDoorLabel } from '../runtime/residential-doors';
import PlaceActions from './PlaceActions.vue';
import CookingMinigame from './CookingMinigame.vue';
import LivehousePanel from './LivehousePanel.vue';
import RingStage from './RingStage.vue';
import { isRingRoom, RING_STUDIO_ID } from '../runtime/ring-venue';
import IdentityCardPanel from './IdentityCardPanel.vue';
import PersonRelationsPanel from './PersonRelationsPanel.vue';
import DebugPanel from './DebugPanel.vue';
import InteractionOverlay from './InteractionOverlay.vue';
import TransitArrival from './TransitArrival.vue';
import PickupStation from './PickupStation.vue';
import { runInteraction } from './interaction-action';
import { completeLocationService, packageLocationService } from './location-service-action';
import { CONSTRUCTION_BACKEND_JOB_ID, isCounterService, getLocationServiceQuote, getLocationStatus, getTakeawayQuote } from '../runtime/location-services';
import { atMargoCafe } from '../runtime/margo-cafe-menu';
import ParcelOpening from './ParcelOpening.vue';
import { activeEnrollmentDesk } from '../runtime/parcel-opening';
import { academicMajors, bookReadingVenueAt, getAcademicOverview, getAcademicProgress, getAcademicStudyQuote, getAcademicSubjectById } from '../runtime/academics';
import { getStoreAvailability } from '../runtime/convenience-store';
import { r27et1Equipped } from '../runtime/equipment';
import { getActivityEffects } from '../runtime/activity-effects';
import { getNovelTravelQuote, locations } from '../runtime/model';
import { PRO200_RESELL_SERVICE_ID, travelLocalClock } from '../runtime/california';
import { LAW_OFFICE_ID } from '../runtime/law-career';
import { advisorDecisionAdjustments } from '../runtime/npc-traits';
import { DECISION_CATALOG, checkCondition, createGameStrategyState } from '../runtime/strategy';
import { MYSTERY_VISITOR_ID, MYSTERY_VISITOR_NAME, SECOND_MYSTERY_VISITOR_ID, SECOND_MYSTERY_VISITOR_NAME, mysteryVisitorPresent, secondMysteryVisitorPresent } from '../runtime/mystery-visitor';
import mysteryVisitorPortrait from '../../assets/npc-portraits/mystery-visitor.webp?inline';
import secondMysteryVisitorPortrait from '../../assets/npc-portraits/mystery-visitor-anthropic.webp?inline';
import { activeProtagonist, enabledProtagonists, protagonistName } from '../runtime/protagonist-world';
import { agendaTargetProtagonist, agreedMinute, socialMinute } from '../runtime/social-agenda';
import type { SocialInvitation } from '../runtime/natural-interactions';
import { isCourtInSession } from '../runtime/courtroom';
import { formatGameDate, gameCalendar } from '../runtime/game-calendar';
import { resolveWeather, WEATHER_EFFECTS } from '../runtime/weather';
import { gameCalendarOccasions } from '../runtime/japan-calendar-events';
import { getAdjacentLocations } from '../runtime/location-links';
import { getScenePeople, hiddenProtagonistPersons, isSameScenePlace, sceneLocationId, scenePersonLabel } from '../runtime/scene-context';
import { campusCourseQuote, isInteriorInteractionAvailable, worldScenePeople, worldScenePosition, worldSceneRoster, type WorldScenePerson } from '../runtime/world-presence';
import type { PlayerState, ShellActions, ShellModel } from './types';
import FortuneKioskScene from './FortuneKioskScene.vue';
import FortuneKioskPanel from './FortuneKioskPanel.vue';
import { fortuneKiosk } from '../runtime/fortune-kiosk-data';
import { atFortuneKiosk, fortuneKioskOpen } from '../runtime/fortune-kiosk';
import type { CustomProtagonistProfile } from '../runtime/custom-protagonist-profile';
import { type ProtagonistId } from '../runtime/dual-protagonists';
import { studioPracticeId } from '../runtime/home-room-activities';
import { instrumentSkill } from '../runtime/livehouse-visit';
import { sakikoPianoPractice, soyoBassPractice, type BassPracticeMode, canManageLivehouseAndBand, getCampusInterior, getInteriorActivity, getMlmWorkBlockedReason, studyDurationOptions, isStudyInteraction, getStudyEnergyCost } from '../runtime/campus-interiors';
import { kitchenAt } from '../runtime/cooking';
import { getBoardingStop, residentialTransitStop, transitStops, transitVehicles } from '../runtime/transit';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
const currentProtagonist = computed(() => activeProtagonist(props.model.state));
const playableCast = computed(() => enabledProtagonists(props.model.state));
const nameOf = (id: ProtagonistId) => protagonistName(props.model.state, id);
const avatarOf = (id: ProtagonistId) => id === 'custom' ? props.model.state.protagonists?.customProfile?.avatar : undefined;
const personaReview = ref<CustomProtagonistProfile | null>(null);
function readCustomPersona() {
  const imported = props.actions.readPersona?.() ?? null;
  personaReview.value = imported ? { ...imported } : { name: '', description: '' };
}
function confirmCustomPersona() {
  if (!personaReview.value) return;
  const trimmedName = personaReview.value.name.trim();
  if (!trimmedName) {
    props.model.notice = '请先填写自定义主角的姓名。';
    return;
  }
  if (props.actions.addCustomProtagonist?.({ ...personaReview.value, name: trimmedName })) personaReview.value = null;
}

const switchingLease = shallowRef<ProtagonistSwitchLease | null>(null);
const switchOverlay = ref<{ skip(): Promise<void> }>();
const pendingCourtSwitch = ref<ProtagonistId | null>(null);
const debugOpen = ref(false);
const talentsOpen = ref(false);
const menuOpen = ref(false);
const weekOpen = ref(false);
const weekLoading = ref(false);
const weekError = ref('');
const weekPreview = shallowRef<WeekSkipPreview | null>(null);
const weekDialog = ref<HTMLElement>();
let weekTicket = 0;
function closeWeek() {
  weekTicket++;
  props.actions.cancelWeek?.();
  weekOpen.value = false;
  weekLoading.value = false;
  weekPreview.value = null;
  weekError.value = '';
  void nextTick(() => shell.value?.querySelector<HTMLButtonElement>('.tb-more')?.focus({ preventScroll: true }));
}
async function openWeek() {
  const request = ++weekTicket;
  menuOpen.value = false;
  weekOpen.value = true;
  weekLoading.value = true;
  weekPreview.value = null;
  weekError.value = '';
  void nextTick(() => weekDialog.value?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }));
  try {
    if (!props.actions.previewWeek) throw Error('当前无法快进。');
    const preview = await props.actions.previewWeek();
    if (request === weekTicket) weekPreview.value = preview;
  } catch (error) {
    if (request === weekTicket) weekError.value = error instanceof Error ? error.message : '未能生成这一周的回顾。';
  } finally { if (request === weekTicket) weekLoading.value = false; }
}
function applyWeek() {
  try { props.actions.confirmWeek?.(); closeWeek(); }
  catch (error) { weekError.value = error instanceof Error ? error.message : '未能保存，时间没有推进。'; }
}

type FontScale = 's' | 'm' | 'l';
function readFontScale(): FontScale {
  try {
    const v = globalThis.localStorage?.getItem('unread-city-font-scale');
    if (v === 's' || v === 'm' || v === 'l') return v;
  } catch { /* ignore */ }
  return 'm';
}
const fontScale = ref<FontScale>(readFontScale());
function setFontScale(scale: FontScale) {
  fontScale.value = scale;
  try { globalThis.localStorage?.setItem('unread-city-font-scale', scale); } catch { /* ignore */ }
}
function commitProtagonistSwitch(target: ProtagonistId) {
  if (!playableCast.value.includes(target) || currentProtagonist.value === target ||
    switchingLease.value || props.model.busy || props.model.interaction) return;
  if (!props.actions.beginProtagonistSwitch) {
    props.actions.dispatch({ type: 'switch_protagonist', target });
    return;
  }
  switchingLease.value = props.actions.beginProtagonistSwitch(target);
}
function requestProtagonistSwitch(target: ProtagonistId) {
  if (pendingCourtSwitch.value || !playableCast.value.includes(target) || target === currentProtagonist.value ||
    switchingLease.value || props.model.busy || props.model.interaction) return;
  if (isCourtInSession(props.model.state)) {
    pendingCourtSwitch.value = target;
    void nextTick(() => shell.value?.querySelector<HTMLButtonElement>('[data-court-switch-cancel]')?.focus({preventScroll:true}));
    return;
  }
  commitProtagonistSwitch(target);
}
function confirmCourtSwitch() {
  const target = pendingCourtSwitch.value;
  pendingCourtSwitch.value = null;
  if (target) commitProtagonistSwitch(target);
}
function selectProtagonist(event: Event) {
  const input = event.target as HTMLSelectElement;
  const target = input.value as ProtagonistId;
  input.value = currentProtagonist.value;
  requestProtagonistSwitch(target);
}
/** Side-story viewpoints use the same active-trial warning as the main selector. */
function switchToOtherSide(target: ProtagonistId) {
  requestProtagonistSwitch(target);
}
watch(() => props.model.switchingProtagonist, pending => {
  if (pending === false && switchingLease.value) switchingLease.value = null;
});
watch(currentProtagonist, protagonist => {
  talentsOpen.value=false;
  props.model.transitArrivals = [];
  menuOpen.value = false;
  props.model.phoneSceneJump = undefined;
  cancelStoryEdit();
  pendingCourtSwitch.value = null;
  cookOpen.value = false;
  if (activeWindow.value === 'me' && props.model.state.academics) {
    // Reopen the overview for the new owner without retaining the previous person's subview.
    meInitialTab.value = 'body';
    meInitialNoteView.value = 'book';
    notebookExpanded.value = false;
    meTabNonce.value++;
  } else closeWindow(false);
  draft.value = '';
  localActivityReceipt.value = null;
  novelHistory.value = false;
  heldPortrait.value = null;
  invitationPortraitFocus.value = null;
  conversationStage.value = null;
  novelSegment.value = { speaker: nameOf(protagonist), emotion: '平静', text: '' };
});
type WindowPanel = 'ring' | 'phone' | 'map' | 'route' | 'me' | 'settings' | 'schedule' | 'inventory' | 'status' | 'abilities' | 'idcard' | 'relations' | 'transit' | 'store' | 'counter' | 'stationery' | 'location' | 'law' | 'invitations' | 'society' | 'notebook' | 'stock' | 'instruments' | 'leisure' | 'fortune';
type NavId = 'story' | 'saves' | 'map' | 'phone' | 'talents' | 'inventory' | 'me';
type ReadingMode = 'compact' | 'expanded';
const atEstate = computed(() => props.model.state.locationId.startsWith('tsurumaki-'));
const activeWindow = ref<WindowPanel | null>(null);
const atRing = computed(() => isRingRoom(props.model.state.locationId));
watch([() => props.model.state.locationId, currentProtagonist, () => props.model.memoryScope], () => {
  if (activeWindow.value === 'ring') closeWindow(false);
});
const fortuneObject = ref<'ticket' | 'sign'>('ticket');
const atKiosk = computed(() => atFortuneKiosk(props.model.state));
watch(atKiosk, at => { if (!at && activeWindow.value === 'fortune') closeWindow(false); });
function openFortuneObject(mode: 'ticket' | 'sign') {
  if (!atKiosk.value || props.model.busy || props.model.switchingProtagonist || props.model.interaction || activeWindow.value) return;
  fortuneObject.value = mode;
  openWindow('fortune');
  nextTick(() => shell.value?.querySelector<HTMLElement>('[data-window="fortune"] h1')?.focus({ preventScroll: true }));
}
const meInitialTab = ref<MeTab>('body');
const meActiveTab = ref<MeTab>('body');
const meInitialNoteView = ref<MeNoteView>('book');
const meTabNonce = ref(0);
const meNotebookDocked = ref(false);
const mobileSnap = ref<'peek' | 'half' | 'full'>('half');
const drawerDragHeight = ref<number | null>(null);
const toolDock = ref<{ close(restoreFocus?: boolean): boolean }>();
const activeIdentityPersonId = ref<string>('bang-mutsumi');
function openIdentityCard(personId = 'bang-mutsumi') {
  activeIdentityPersonId.value = personId;
  activeWindow.value = 'idcard';
}
function openRelations(personId?: string) {
  activeIdentityPersonId.value = personId ?? '';
  activeWindow.value = 'relations';
}
const phoneExpanded = ref(false);
const notebookExpanded = ref(false);
const readingMode = ref<ReadingMode>('compact');
const layoutEditing = ref(false);
let layoutLease: ShellLayoutLease | undefined;
function toggleLayoutEditing() {
  layoutEditing.value = !layoutEditing.value;
  layoutLease?.setEditing(layoutEditing.value);
}
function resetLayout() {
  layoutLease?.reset();
  resetPortraitViews();
}
const graphicsRevision = ref(0);
const novelHistory = ref(false);
const live2dReady = ref(false);
let cancelLive2dStartup: (() => void) | undefined;
const novelSegment = ref<NovelSegment & { entryId?: string; viewpoint?: string }>({ speaker: '', emotion: '平静', text: '' });
provide(live2dContext, () => ({
  session: props.model.memoryScope, state: props.model.state, enabled: true,
  dialogueEntryId: novelSegment.value.viewpoint === nameOf(currentProtagonist.value)
    ? novelSegment.value.entryId : undefined,
}));
const live2dCache = createLive2dPortraitCache();
provide(live2dPortraitCacheKey, live2dCache);
let trackedLive2dPack = live2dPack()?.status()?.pack;
let trackedLive2dGeneration = live2dPack()?.status()?.generation;
const stopLive2dPackCacheSync = live2dPack()?.subscribe(() => {
  const status = live2dPack()?.status();
  if (!status?.enabled || status.pack !== trackedLive2dPack || status.generation !== trackedLive2dGeneration) {
    live2dCache.clear();
  }
  trackedLive2dPack = status?.pack;
  trackedLive2dGeneration = status?.generation;
});
watch(graphicsRevision, () => live2dCache.clear());
const segmentSpeaker = computed(() => standingSpeaker(novelSegment.value.speaker, nameOf(currentProtagonist.value)));
const novelDialogue = ref<InstanceType<typeof NovelDialogue>>();
const { preferences: readingPrefs, sessionOnly } = useReadingPreferences();
provide(readingKey, readingPrefs);
const readingSettings = ref<InstanceType<typeof ReadingSettings>>();
function showReadingSettings() {
  novelDialogue.value?.stopAuto();
  readingSettings.value?.show(novelDialogue.value?.readSpeakers() ?? []);
}
watch([activeWindow, currentProtagonist, () => props.model.memoryScope], () => readingSettings.value?.close());
const heldPortrait = ref<{ speaker: string; emotion: string; dimmed: boolean } | null>(null);
const shell = ref<HTMLElement>();
const stageCapacity = ref<1 | 2 | 3>(2);
let stageResizeObserver: ResizeObserver | undefined;
const conversationStage = ref<NovelReadingStage | null>(null);
const storyList = ref<HTMLElement>();
const composer = ref<HTMLTextAreaElement>();
const phoneSlot = ref<HTMLElement>();
const draft = ref('');
const composerError = ref('');
const soyoScene = shallowRef<BassPracticeEntry | null>(null);
let lastBassLine = '';
const lastSoyoHomeLine = { tea: '', sofa: '' };
let lastSakikoPianoLine = '';
let pendingSceneActivity = false;
// The active account changes mid-flight. Let the switch land before mounting or focusing a form.
const enrollmentDesk = computed(() => switchingLease.value || props.model.switchingProtagonist
  ? null : activeEnrollmentDesk(props.model.state));
const parcelOpening = computed(() => !!enrollmentDesk.value);
const shellBlocked = computed(() => parcelOpening.value || !props.model.state.academics || !!switchingLease.value || !!pendingCourtSwitch.value || debugOpen.value);
const navigationBlocked = computed(() => shellBlocked.value || !!props.model.interaction || weekOpen.value || !!props.model.phoneSceneJump);
const sceneBlocked = computed(() => navigationBlocked.value || talentsOpen.value);
// Table settlement lives inside the counter. Keep navigation inert, but its own choices interactive.
const panelBlocked = computed(() => activeWindow.value==='counter' && props.model.interaction?.tableSettlement
  ? shellBlocked.value || weekOpen.value || talentsOpen.value : sceneBlocked.value);
const readerBlocked = computed(() => talentsOpen.value || shellBlocked.value || !!props.model.phoneSceneJump || (!!props.model.interaction && soyoScene.value?.phase !== 'playing'));
const bedRestPicker = ref<string | null>(null);
const cookOpen = ref(false);
const livehouseMode = ref<'register' | 'book' | null>(null);
const studyInteractionId = ref('');
const bookReadingPicker = ref(false);
const studySubjectId = ref('');
const studyAttempted = ref(false);
const studyDialog = ref<HTMLElement>();
const localActivityReceipt = shallowRef<ReceiptContent | null>(null);
// One animation belongs to the surface on which it settled, even when the text is mirrored.
const localEffectSurface = ref<'counter' | 'location' | null>();
watch(activeWindow, panel => {
  if (panel !== localEffectSurface.value) localEffectSurface.value = undefined;
}, { flush: 'sync' });
function showLocalActivityReceipt(receipt: ReceiptContent | null, surface: 'counter' | 'location' | null) {
  localEffectSurface.value = receipt && typeof receipt !== 'string' && receipt.consumableEffect && activeWindow.value === surface
    ? surface : undefined;
  localActivityReceipt.value = receipt;
}
const mysteryDialog = ref<null | 'original' | 'second'>(null);
const mysteryGiftReceipt = ref('');
const mysterySpeaker = computed(() => mysteryDialog.value === 'second' ? SECOND_MYSTERY_VISITOR_NAME : MYSTERY_VISITOR_NAME);
const mysteryGiftClaimed = computed(() => !!(mysteryDialog.value === 'second'
  ? props.model.state.anthropicVisitor : props.model.state.mysteryVisitor)?.claimedBy[currentProtagonist.value]);
// Keep the complete saved population available when reading an earlier scene indoors.
const portraitPeople = computed(() => {
  const seed = props.model.state.scene?.seed ?? 'novel-world-v1';
  return getScenePeople({ x: 0, z: 18, yaw: 0, areaId: 'promenade', seed, encounterId: null }, props.model.state.contacts, props.model.state.clock, hiddenProtagonistPersons(props.model.state));
});
const scenePeople = computed(() => worldScenePeople(props.model.state));
const invitationPortraitPair = computed(() => resolveNovelInvitationPortraitPair(props.model.state, scenePeople.value));
const invitationPortraitFocus = ref<NovelInvitationPortraitFocus | null>(null);
/** A saved invitation alone is not enough: the live scene and the currently read
 *  line must both concern the co-present pair. Older entries cannot borrow
 *  the future/current world's presence to display people in their past. */
const visibleInvitationStage = computed(() => {
  const pair = invitationPortraitPair.value, focus = invitationPortraitFocus.value;
  // A real scheduled invitation retains its fixed two-person composition.
  // A generic dialogue encounter should not replace the actual multi-speaker
  // stage with a synthetic protagonist/last-encounter pair.
  if (pair?.invitationId.startsWith('encounter:') && (conversationStage.value?.slots.length ?? 0) >= 2) return null;
  return !novelHistory.value && !activeWindow.value &&
    pair && focus?.invitationId === pair.invitationId &&
    focus.entryId === (props.model.state.story.at(-1)?.id ?? '') &&
    focus.viewpoint === nameOf(currentProtagonist.value) &&
    !focus.unrelatedSpeaker ? { pair, focus } : null;
});
const encounterPerson = computed(() => {
  const state = props.model.state;
  if (!state.scene?.encounterId) return null;
  const targetLocationId = state.interior?.roomId ?? sceneLocationId(state.scene.areaId);
  return scenePeople.value.find(person => person.id === state.scene?.encounterId && isSameScenePlace(person, targetLocationId, !!state.interior)) ?? null;
});
// Click-selected dialogue is authoritative in the novel reader.
const portraitSpeaker = computed(() => heldPortrait.value?.speaker ?? segmentSpeaker.value);
// Keep the portrait cached behind a full-screen talent tree, but pause the hidden renderer.
const portraitStageActive = computed(() => !props.model.phoneSceneJump && !talentsOpen.value && !novelHistory.value && activeWindow.value !== 'phone' && activeWindow.value !== 'map'
  && !(activeWindow.value === 'settings' && live2dPackBusy.value));
const portraitActive = computed(() => portraitStageActive.value
  || (!props.model.phoneSceneJump && !talentsOpen.value && !novelHistory.value && activeWindow.value === 'phone' && !hasProtagonistPhonePose(currentProtagonist.value)));
const novelNpcContext = computed(() => ({
  contacts: props.model.state.contacts,
  scenePeople: [...new Map([...portraitPeople.value, ...scenePeople.value].map(person => [person.id, person])).values()],
  encounterId: props.model.state.scene?.encounterId,
}));
// The nameplate, framing and Live2D selector already accept exact short names.
// Keep the same actor when a later line uses the short form instead of the full name.
function dialoguePortraitId(speaker: string) {
  const direct = resolveNovelNpcPortrait(speaker, novelNpcContext.value);
  if (direct !== null) return direct;
  const person = live2dIdentity(speaker);
  return person && live2dNames[person] !== speaker
    ? resolveNovelNpcPortrait(live2dNames[person], novelNpcContext.value) : null;
}
const npcPortraitId = computed(() => dialoguePortraitId(portraitSpeaker.value));
const visibleConversationStage = computed(() => {
  const stage = conversationStage.value;
  if (!stage || stage.slots.length < 2 || stage.entryId !== novelSegment.value.entryId
    || stage.viewpoint !== novelSegment.value.viewpoint || visibleInvitationStage.value
    || novelHistory.value || activeWindow.value || soyoScene.value) return null;
  return stage.slots.map(slot => ({ ...slot, portraitId: dialoguePortraitId(slot.speaker) }));
});
// Keep the mobile/desktop stage plus dormant cache within three retained
// Live2D slots during a multi-person scene. The ordinary single-person
// cache retains the existing capacity.
watch(visibleConversationStage, stage => live2dCache.setMaxParked(stage ? Math.max(0, 3 - stage.length) : 3), { flush: 'sync' });

function personLabel(person: WorldScenePerson) { return person.id === MYSTERY_VISITOR_ID ? MYSTERY_VISITOR_NAME : person.id === SECOND_MYSTERY_VISITOR_ID ? SECOND_MYSTERY_VISITOR_NAME : person.protagonistId ? nameOf(person.protagonistId) : scenePersonLabel(person); }
const portraitEmotion = computed(() => heldPortrait.value?.emotion ?? novelSegment.value.emotion);
const portraitDimmed = computed(() => !!heldPortrait.value?.dimmed);
function recognizesNovelSpeaker(speaker: string): boolean {
  return isSoyoSpeaker(speaker) || isSakikoSpeaker(speaker) || isMutsumiSpeaker(speaker) || isAnonSpeaker(speaker) || isRaanaSpeaker(speaker) || isTakiSpeaker(speaker) || isTomoriSpeaker(speaker) || isNagasakiMotherSpeaker(speaker) || !!resolveMajoSpeaker(speaker)
    || !!resolveWatanareSpeaker(speaker) || !!resolveFengjinSpeaker(speaker) || isUikaSpeaker(speaker) || isUmiriSpeaker(speaker) || isNyamuSpeaker(speaker) || isMarinaSpeaker(speaker)
    || dialoguePortraitId(speaker) !== null;
}

function novelSpeakerAvatar(speaker: string, viewpoint: string): MapAvatarIdentity {
  const label = speaker === '我' ? viewpoint : speaker;
  const live2d = live2dIdentity(label);
  const majo = resolveMajoSpeaker(label);
  const watanare = resolveWatanareSpeaker(label);
  const name = live2d ? live2dNames[live2d] : label;
  const protagonistId = playableCast.value.find(id => nameOf(id) === name
    || label === id || label === `protagonist-${id}`)
    ?? (majo === 'majo-emma' ? 'emma' : watanare === 'watanare-renako' ? 'renako' : null);
  if (protagonistId) return { name: nameOf(protagonistId), protagonistId, customAvatar: avatarOf(protagonistId) };

  const personId = majo ?? watanare;
  if (personId || live2d) return { name, personId };
  return { name, portraitId: resolveNovelNpcPortrait(label, novelNpcContext.value) };
}

function readNovelSpeakerOutfit(speaker: MapAvatarIdentity, latest: boolean): Pick<NovelSpeakerDetails, 'outfit'> {
  const { state, memoryScope } = props.model;
  // The wardrobe stores the current look. Earlier entries and parallel viewpoints need their own records.
  if (!latest) return {};
  const person = wardrobeIdentity(speaker.protagonistId ?? speaker.personId ?? speaker.name, state.npcWorld);
  const saved = person ? state.wardrobe?.[person] : undefined;
  if (saved?.details) {
    const outfit = (Object.keys(WARDROBE_DETAIL_LABELS) as WardrobeDetailKey[]).flatMap(key => {
      const text = saved.details?.[key];
      return text ? [{ label: WARDROBE_DETAIL_LABELS[key], text }] : [];
    });
    if (outfit.length) return { outfit };
  }
  if (saved?.category) return { outfit: [{ label: '衣装', text: wardrobeCategoryLabel(saved.category) }] };
  const outfit = visibleLive2dOutfit(memoryScope, state, speaker.name);
  return outfit ? { outfit: [{ label: outfit.label, text: outfit.description }] } : {};
}

function readNovelSpeakerDetails(speaker: MapAvatarIdentity, entryId: string, viewpoint: string, label: string): NovelSpeakerDetails {
  const { state } = props.model;
  const innerThought = innerThoughtFor(state.story.find(entry => entry.id === entryId)?.innerThoughts, label, speaker.name);
  const viewer = playableCast.value.find(id => nameOf(id) === viewpoint) ?? null;
  const latest = state.story.at(-1)?.id === entryId && viewer === currentProtagonist.value;
  const profile = novelSpeakerProfile(state, {
    speaker,
    activeProtagonist: currentProtagonist.value,
    viewpoint: viewer,
    ...(latest ? { present: { people: scenePeople.value, place: currentRoom.value ? currentRoom.value.label : currentLocation.value.name } } : {}),
  });
  return { ...profile, ...readNovelSpeakerOutfit(speaker, latest), ...(innerThought ? { innerThought } : {}) };
}

function readDialogueSegment(segment: NovelSegment) { novelSegment.value = segment; }
const followsLatest = ref(true);
const hasNewContent = ref(false);
let requestedPhoneSlot: HTMLElement | undefined;
let phoneMountRevision = 0;
let unmounting = false;
let drag: { id: number; x: number; y: number; left: number; top: number; width: number; height: number; element: HTMLElement } | undefined;
let savedReadingScroll = 0;

const gameStrategyMinute = computed(() => (props.model.state.clock.day - 1) * 1440 + props.model.state.clock.hour * 60 + props.model.state.clock.minute);
const strategyState = computed(() => props.model.state.protagonists?.strategy ?? createGameStrategyState(gameStrategyMinute.value));
const strategyProfile = computed(() => strategyState.value.people[currentProtagonist.value]);
const readyDecisionCount = computed(() => {
  const profile = strategyProfile.value;
  if (profile.controller !== 'manual') return 0;
  return DECISION_CATALOG.filter(d => {
    if (d.owner !== currentProtagonist.value) return false;
    const cost = advisorDecisionAdjustments(props.model.state, currentProtagonist.value, d).energyCost;
    if (props.model.state.player.energy < cost) return false;
    if (!checkCondition(d.available, { state: strategyState.value, owner: currentProtagonist.value })) return false;
    const last = profile.decisionUsedAt[d.id];
    if (last === undefined) return true;
    return !!d.cooldownMinutes && gameStrategyMinute.value - last >= d.cooldownMinutes;
  }).length;
});
const pendingInviteCount = computed(() =>
  invitationCards(props.model.state).filter(i => i.shelf === 'pending' || i.shelf === 'upcoming').length,
);

let strategySerial = 0;
function toggleDecisionLock() {
  if (props.model.busy) return;
  const next = strategyProfile.value.controller === 'auto' ? 'manual' : 'auto';
  props.actions.dispatch({
    type: 'strategy',
    requestId: `shell-strategy:${Date.now().toString(36)}:${++strategySerial}`,
    command: { type: 'set_control', owner: currentProtagonist.value, controller: next },
  });
}

function openTalents() {
  if (sceneBlocked.value || props.model.busy || props.model.switchingProtagonist) return;
  menuOpen.value = false;
  talentsOpen.value = true;
}
function closeTalents() {
  talentsOpen.value = false;
  void nextTick(() => {
    const trigger = activeWindow.value === 'me' ? '[data-me-talents]' : '[data-nav-item="talents"]';
    shell.value?.querySelector<HTMLButtonElement>(trigger)?.focus({ preventScroll: true });
  });
}

const navItems = computed((): readonly { id: NavId; title: string; path: string; badge?: number }[] => [
  { id: 'story', title: '故事', path: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Zm0 14A2.5 2.5 0 0 1 6.5 17H19' },
  ...(props.model.mode === 'tavern' ? [{ id: 'saves' as const, title: '存档', path: 'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 0v6h9V3M7 21v-8h10v8' }] : []),
  { id: 'map', title: '地图', path: 'm3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14' },
  { id: 'phone', title: '手机', path: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm4 17h2' },
  { id: 'talents', title: '天赋', path: 'M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7L12 2ZM19 2v4m-2-2h4', badge: talentPoints(props.model.state.talents ?? freshTalents()) },
  { id: 'inventory', title: '背包', path: 'M9 6V5a3 3 0 0 1 6 0v1M7 6h10a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a3 3 0 0 1 3-3Zm1 8h8v4H8Zm1-4h6' },
  { id: 'me', title: '我', path: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0', badge: pendingInviteCount.value },
]);
const activeNavId = computed<NavId>(() => {
  if (talentsOpen.value) return 'talents';
  const w = activeWindow.value;
  if (!w) return 'story';
  if (w === 'map' || w === 'transit') return 'map';
  if (w === 'phone') return 'phone';
  if (w === 'inventory' || (w === 'me' && meActiveTab.value === 'carry')) return 'inventory';
  if (['me', 'status', 'invitations', 'abilities', 'society', 'schedule', 'notebook', 'idcard', 'relations'].includes(w)) return 'me';
  return 'story';
});
function shortProtagonistName(id: ProtagonistId): string {
  const short: Partial<Record<ProtagonistId, string>> = { soyo: '素世', sakiko: '祥子', emma: '艾玛', renako: '玲奈子' };
  return short[id] ?? nameOf(id);
}

let drawerGesture: { id: number; startY: number; startH: number; moved: boolean } | undefined;
function startDrawerDrag(e: PointerEvent) {
  if (e.button !== 0 || !shell.value) return;
  if (shell.value.clientWidth > 760) {
    setReadingMode(readingMode.value === 'expanded' ? 'compact' : 'expanded');
    return;
  }
  const reader = (e.currentTarget as HTMLElement).closest<HTMLElement>('.reading-layer');
  if (!reader) return;
  drawerGesture = { id: e.pointerId, startY: e.clientY, startH: reader.getBoundingClientRect().height, moved: false };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  e.preventDefault();
}
function moveDrawerDrag(e: PointerEvent) {
  if (!drawerGesture || drawerGesture.id !== e.pointerId || !shell.value) return;
  const dy = drawerGesture.startY - e.clientY;
  if (Math.abs(dy) > 5) drawerGesture.moved = true;
  if (!drawerGesture.moved) return;
  const maxH = Math.max(220, shell.value.clientHeight - 118);
  drawerDragHeight.value = Math.max(150, Math.min(maxH, drawerGesture.startH + dy));
  e.preventDefault();
}
function endDrawerDrag(e: PointerEvent) {
  if (!drawerGesture || drawerGesture.id !== e.pointerId || !shell.value) return;
  const g = drawerGesture;
  drawerGesture = undefined;
  if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  }
  if (!g.moved) {
    mobileSnap.value = mobileSnap.value === 'peek' ? 'half' : mobileSnap.value === 'half' ? 'full' : 'peek';
    drawerDragHeight.value = null;
    return;
  }
  const h = drawerDragHeight.value ?? g.startH;
  // Match the stops in shell.css and letter-home.css, including short-phone limits.
  const vh = shell.value.clientHeight;
  const peek = letterHome.value ? Math.min(340, Math.max(228, vh * .27)) : Math.min(340, Math.max(216, vh * .27));
  const half = letterHome.value ? Math.min(406, Math.max(267, vh * .37)) : Math.min(480, Math.max(280, vh * .43));
  const reader = (e.currentTarget as HTMLElement).closest<HTMLElement>('.reading-layer');
  const full = reader ? parseFloat(getComputedStyle(reader).maxHeight) || vh - 128 : vh - 128;
  mobileSnap.value = h < (peek + half) / 2 ? 'peek' : h > (half + full) / 2 ? 'full' : 'half';
  drawerDragHeight.value = null;
}

const currentLocation = computed(() => locations.find(item => item.id === props.model.state.locationId) ?? locations[0]);
const showStreetMap = ref(false);
const mapBrowseMemory: MapBrowseMemory = {};
const currentRoom = computed(() => getCampusInterior(props.model.state.interior?.roomId));
// Page changes only close the map; a real new room/viewpoint resets its indoor/outdoor choice.
watch([() => props.model.memoryScope, currentProtagonist, () => props.model.state.locationId, () => currentRoom.value?.id], () => { showStreetMap.value = false; });
const hereHotel = computed(() => hotelEntry(props.model.state));
async function openHotel() {
  const entry = hereHotel.value;
  if (!entry || props.model.busy || props.model.interaction || props.model.switchingProtagonist) return;
  if (!entry.inside) {
    const scope = props.model.memoryScope, owner = currentProtagonist.value;
    const arrived = await runInteraction(props.model, props.actions, { type: 'novel_travel', locationId: entry.hotel.lobbyId });
    if (!arrived || unmounting || props.model.memoryScope !== scope || currentProtagonist.value !== owner ||
        props.model.state.interior?.roomId !== entry.hotel.lobbyId) return;
  }
  showStreetMap.value = false;
  if (activeWindow.value !== 'map') openWindow('map');
  await nextTick();
  shell.value?.querySelector<HTMLElement>('[data-hotel-desk]')?.scrollIntoView?.({ block: 'nearest' });
}
const homeDoor = computed(() => hereResidentialDoor(props.model.state));
const ownHomeDoor = computed(() => !!homeDoor.value && ownsResidentialDoor(currentProtagonist.value, homeDoor.value.id));
function useHomeDoor() {
  const door = homeDoor.value;
  if (!door || props.model.busy || props.model.interaction || props.model.switchingProtagonist) return;
  props.actions.dispatch({type: 'enter_interior',roomId:door.id});
  if (props.model.notice) return;
  if (homeRoom(props.model.state.interior?.roomId)) {
    showStreetMap.value = false;
    if (activeWindow.value !== 'map') openWindow('map');
    void setReadingMode('compact');
  } else if (props.model.state.interior?.roomId===door.id) {
    closeWindow(false);
    void setReadingMode('compact');
  }
}
const availableRoomInteractions = computed(() => (currentRoom.value?.interactions ?? [])
  .filter(item => !teaRoomDishes(item.id) && isInteriorInteractionAvailable(props.model.state, item.id, scenePeople.value)));
const floorActivities = computed(() => availableRoomInteractions.value.map(item => ({
  id: item.id, label: courseLabel(item), minutes: item.bedSleep ? 0 : campusCourseQuote(props.model.state,item.id,scenePeople.value)?.task?.minutes ?? item.minutes, disabled: hereActivityDisabled(item.id),
})));
const academicOverview = computed(() => getAcademicOverview(props.model.state.academics));
const academicProgress = computed(() => getAcademicProgress(props.model.state.academics, studySubjectId.value));
const bookReadingAvailable = computed(() => !!bookReadingVenueAt(props.model.state));
const stationeryAvailable = computed(() => !props.model.state.interior && props.model.state.locationId === 'bookshop');
const hereStore = computed(() => getStoreAvailability(props.model.state));
const storeAvailable = computed(() => hereStore.value.available);
const kitchenAvailable = computed(() => kitchenAt(props.model.state));
const hereLocationStatus = computed(() => getLocationStatus(props.model.state.locationId, props.model.state.clock));
// Food and drink are ordered from the counter window; only other activities stay as chips.
const quickServices = computed(() => quickLocationServices(props.model.state));
const hereServices = computed(() => quickServices.value.map(service => ({ service, quote: getLocationServiceQuote(props.model.state, service.id) })));
const hereTakeaways = computed(() => quickServices.value.map(service => ({ service, quote: getTakeawayQuote(props.model.state, service.id) })).filter(item => item.quote.item));
const counterLabel = computed(()=>{
  const held=currentTableMeal(props.model.state);
  return !held?'点单':atMealTable(props.model.state,held)?'回到餐桌':'查看未结餐单';
});
const counterAvailable = computed(() => hasDiningCounter(props.model.state));
// This transient detour also supports unforked, as-yet untasted Xitter photos. Started plates restore from WorldState.
const heldTable = shallowRef<TableOrder>();
watch(() => tableSeat(props.model), () => { heldTable.value = undefined; }, {flush:'sync'});
watch(activeWindow, panel => { if (panel !== 'phone' && panel !== 'counter') heldTable.value = undefined; });
function returnToTable() {
  const order = heldTable.value;
  if (!order || !recheckOrder(props.model,order)) { heldTable.value = undefined; return false; }
  phoneExpanded.value = false;
  activeWindow.value = 'counter';
  return true;
}
async function shareTable(order: TableOrder, text: string) {
  const photo = order.photo;
  if (!photo || !props.actions.openDiningPost || !recheckOrder(props.model,order)) return;
  heldTable.value = order;
  openWindow('phone');
  await nextTick();
  if (unmounting || activeWindow.value !== 'phone' || heldTable.value !== order) return;
  openEmbeddedPhone();
  props.actions.openDiningPost(text, photo);
}
const counterVenue = computed(() => atMargoCafe(props.model.state) ? '玛格咖啡馆' : hereLocationStatus.value?.label ?? currentLocation.value.name);
const hereAdjacent = computed(() => getAdjacentLocations(props.model.state)
  .filter(place => hereHotel.value?.inside || place.id !== hereHotel.value?.hotel.lobbyId)
  .map(place => ({ place, quote: getNovelTravelQuote(props.model.state, place.id) })));
function hereActivityBlockedReason(id: string): string | null {
  if (isCampusStudyActivity(id) || highSchoolStudy(id)) {
    if (!props.model.state.academics) return '请先选择专业';
    if (highSchoolStudy(id) && studyEfficiency(props.model.state) === STUDY_EFFICIENCY_MIN) return STUDY_EXHAUSTED;
    const activity = currentRoom.value?.interactions.find(item => item.id === id);
    if (activity && props.model.state.player.energy < getStudyEnergyCost(activity.minutes)) return '精力不足';
  }
  const course = campusCourseQuote(props.model.state,id,scenePeople.value);
  if (course) return course.reason;
  if (id === 'livehouse-booking' || id === 'livehouse-create-band') {
    const check = canManageLivehouseAndBand(props.model.state, currentProtagonist.value);
    if (!check.allowed) return check.reason ?? '未选修音乐专业';
  }
  const item = currentRoom.value?.interactions.find(activity => activity.id === id);
  return item ? hotelRoomBlock(props.model.state, item) ?? getMlmWorkBlockedReason(item, props.model.state.player.stress) : null;
}
function courseLabel(item: {id:string; label:string}) {
  return campusCourseQuote(props.model.state,item.id,scenePeople.value)?.label ?? item.label;
}
function hereActivityDisabled(id: string): boolean {
  const item = currentRoom.value?.interactions.find(activity => activity.id === id);
  if (item?.bedSleep) return props.model.busy || !!hotelRoomBlock(props.model.state, item);
  const closed = hereLocationStatus.value && (!hereLocationStatus.value.isOpen || (hereLocationStatus.value.minutesUntilClose !== null && !!item && item.minutes > hereLocationStatus.value.minutesUntilClose));
  const cost=item? -exerciseDelta(props.model.state,item.energyDelta,item.minutes,false,!!campusActivityEffects[id]?.training):0;
  if (props.model.busy || !!closed || !!(item && !isStudyInteraction(id) && cost>0 && props.model.state.player.energy < cost) || !!(item && item.balanceDelta && item.balanceDelta < 0 && props.model.state.player.balance < -item.balanceDelta)) return true;
  return Boolean(hereActivityBlockedReason(id));
}
const nearbyTransitStop = computed(() => getBoardingStop(props.model.state));
const homeTransitStop = computed(() => residentialTransitStop(props.model.state));
const sceneRoster = computed(() => worldSceneRoster(props.model.state, scenePeople.value));
const nearbyPeople = computed<{ person: WorldScenePerson; distance: number }[]>(() => {
  const position = worldScenePosition(props.model.state);
  const ordinary = sceneRoster.value.filter(row => row.canTalk);
  // Rare outdoor visitor is computed locally, including overseas places.
  const rare: { person: WorldScenePerson; distance: number }[] = [];
  if (mysteryVisitorPresent(props.model.state)) {
    rare.push({ person: {
      id: MYSTERY_VISITOR_ID, name: MYSTERY_VISITOR_NAME, candidateName: MYSTERY_VISITOR_NAME,
      identity: 'OpenAI 首席执行官', tags: ['奇遇', '稀有'], description: '穿深色针织衫的山姆奥特曼，似乎有话想说。',
      x: position?.x ?? 0, z: position?.z ?? 0, color: 0x363d50,
      portraitId: 'claude', contactId: null, isMain: false,
    }, distance: 2.5 });
  }
  if (secondMysteryVisitorPresent(props.model.state)) {
    rare.push({ person: {
      id: SECOND_MYSTERY_VISITOR_ID, name: SECOND_MYSTERY_VISITOR_NAME, candidateName: SECOND_MYSTERY_VISITOR_NAME,
      identity: 'Anthropic 首席执行官', tags: ['奇遇', '稀有'], description: '戴着眼镜、穿深蓝外套的达里奥·阿莫迪，似乎正思考什么。',
      x: position?.x ?? 0, z: position?.z ?? 0, color: 0x42516a,
      portraitId: 'claude', contactId: null, isMain: false,
    }, distance: 3.0 });
  }
  return [...rare, ...ordinary];
});
const locationPeople = computed(() => [
  ...nearbyPeople.value.filter(row => !sceneRoster.value.some(item => item.person.id === row.person.id))
    .map(row => ({ ...row, kind: 'person' as const, canTalk: true })),
  ...sceneRoster.value,
]);
const lastRoomActivity = computed(() => currentRoom.value ? getInteriorActivity(currentRoom.value, props.model.state.interior?.activityId, props.model.state.interior?.lastRest, props.model.state.interior?.lastStudy) : undefined);
const persistedRoomReceipt = computed((): ReceiptContent => {
  const activity = lastRoomActivity.value;
  if (!activity) return '';
  const study = props.model.state.interior?.lastStudy;
  const gain = props.model.state.academics?.lastGain;
  const subject = gain ? getAcademicSubjectById(gain.subjectId) : undefined;
  // A legacy study has no saved gain: selecting a subject never re-awards it.
  return study && gain && subject && gain.channel === currentRoom.value?.id && gain.interactionId === study.interactionId && props.model.state.interior?.activityId === study.interactionId && gain.minutes === study.minutes
    ? buildActivityReceipt({
      title: activity.result,
      highlights: [studyPointsChip(subject.name, gain.points)],
      details: [studyOutcome(gain.outcome), `${subject.name}累计 ${gain.totalPoints} 学习点`],
    })
    : activity.result;
});
const persistedBookReceipt = computed((): ReceiptContent => {
  const gain = props.model.state.academics?.lastGain;
  const subject = gain ? getAcademicSubjectById(gain.subjectId) : null;
  if (!bookReadingAvailable.value || gain?.channel !== 'bookshop' || !subject) return '';
  return buildActivityReceipt({
    title: `${hereLocationStatus.value?.label ?? '书店'}阅读完成`,
    minutes: gain.minutes,
    highlights: [studyPointsChip(subject.name, gain.points)],
    stats: {
      ...(gain.energyConsumed === null ? {} : { energy: -gain.energyConsumed }),
      ...(gain.moraleChange === null ? {} : { morale: gain.moraleChange }),
      ...(gain.stressChange === null ? {} : { stress: gain.stressChange }),
    },
    details: [studyOutcome(gain.outcome), `${subject.name}累计 ${gain.totalPoints} 学习点`, `结束于 ${gain.at}`],
  });
});
const { visible: activityReceiptVisible, dismiss: dismissActivityReceipt } = useReceipt(
  // Persisted receipts are rebuilt on every state change; watch their text so an unchanged receipt does not reappear.
  () => receiptText(localActivityReceipt.value || persistedRoomReceipt.value || persistedBookReceipt.value),
);
const { visible: noticeVisible, dismiss: dismissNotice } = useReceipt(() => props.model.notice, 0);
const studyInteraction = computed(() => currentRoom.value?.interactions.find(item => item.id === studyInteractionId.value));
const studyPickerOpen = computed(() => !!studyInteraction.value || bookReadingPicker.value);
const studySubjectGroups = computed(() => currentRoom.value?.id === 'classroom' && !bookReadingPicker.value
  ? academicMajors.filter(major => major.id === academicOverview.value?.major.id) : academicMajors);
const studyQuotes = computed(() => studyDurationOptions.map(option => ({ option, quote: getAcademicStudyQuote(props.model.state, {
  subjectId: studySubjectId.value, optionId: option.id, ...(bookReadingPicker.value ? {} : { interactionId: studyInteractionId.value }),
}) })));
function studyPointsChip(subjectName: string, points: number): ReceiptChip {
  return { label: subjectName, text: `+${points} 学习点`, tone: points > 0 ? 'good' : 'neutral' };
}
function studyOutcome(outcome: string | null) {
  return outcome === 'inspiration' ? '灵感涌现' : outcome === 'confusion' ? '理解受挫' : outcome === 'normal' ? '平稳学习' : '历史学习记录';
}
const time = computed(() => `${String(props.model.state.clock.hour).padStart(2, '0')}:${String(props.model.state.clock.minute).padStart(2, '0')}`);
const weatherNow = computed(() => resolveWeather(props.model.state));
const weatherLabel = computed(() => WEATHER_EFFECTS[weatherNow.value.id].label);
const civilDateLabel = computed(() => {
  const day = props.model.state.clock.day;
  const occasions = gameCalendarOccasions(day);
  const occasion = occasions.find(item => item.dayOff) ?? occasions[0];
  return `${formatGameDate(day)} · ${gameCalendar(day).weekdayLabel}${occasion ? ' · ' + occasion.name : ''}`;
});
const civilShortDateLabel = computed(() => {
  const { month, date, weekdayLabel } = gameCalendar(props.model.state.clock.day);
  return `${month}月${date}日 ${weekdayLabel}`;
});
const storyPlace = computed(() => currentRoom.value?.label ??
  (homeDoor.value ? residentialDoorLabel(homeDoor.value) : currentLocation.value.name));
const atAquarium = computed(() => props.model.state.locationId === 'aquarium' && currentRoom.value?.id === 'aquarium');
const hereSheet = ref<HTMLDialogElement>();
function openHereSheet(event: MouseEvent) {
  if (atAquarium.value) {
    openWindow('location');
    nextTick(() => shell.value?.querySelector<HTMLElement>('[data-aquarium-glass]')?.focus({ preventScroll: true }));
    return;
  }
  if (!hereSheet.value || hereSheet.value.open) return;
  (event.currentTarget as HTMLButtonElement).focus({ preventScroll: true });
  hereSheet.value.showModal();
}
function closeHereSheet() {
  if (!hereSheet.value?.open) return false;
  hereSheet.value.close();
  return true;
}
function closeOnHereChoice(event: MouseEvent) {
  // Leave touches on the gaps and disabled choices alone. Close before dispatching
  // an enabled action so the next window or the composer can receive focus.
  if ((event.target as Element | null)?.closest('button:enabled')) closeHereSheet();
}
watch([currentProtagonist, activeWindow, storyPlace, () => props.model.memoryScope, readerBlocked], closeHereSheet);
const leisureTitle = computed(() => leisureTitles[props.model.state.locationId]);
const hasHereActions = computed(() => !!leisureTitle.value || atKiosk.value ||
  Boolean(
    (props.model.state.locationId === 'court-hearing' && props.model.state.courtroom?.active) ||
    nearbyPeople.value.length ||
    availableRoomInteractions.value.length || homeDoor.value || hereHotel.value ||
    currentRoom.value?.id === LAW_OFFICE_ID ||
    (!currentRoom.value && props.model.state.locationId === 'courthouse') ||
    kitchenAvailable.value ||
    counterAvailable.value || stationeryAvailable.value || currentRoom.value?.id === EDOGAWA ||
    hereServices.value.length ||
    hereTakeaways.value.length ||
    !!hereStore.value.shop ||
    bookReadingAvailable.value ||
    nearbyTransitStop.value || homeTransitStop.value ||
    hereAdjacent.value.length,
  ),
);
const windowTitle = computed(() => {
  switch (activeWindow.value) {
    case 'leisure': return leisureTitle.value ?? '休闲';
    case 'instruments': return '江户川琴行';
    case 'fortune': return fortuneKiosk.name + (fortuneObject.value === 'ticket' ? ' · 刮卡' : ' · 签筒');
    case 'store': return hereStore.value.shop?.label ?? '商店';
    case 'counter': return `${counterVenue.value} · 点单`;
    case 'stationery': return '文具店';
    case 'transit': return '城市交通';
    case 'idcard': return '学生证与通行证';
    case 'relations': return '人物关系';
    case 'ring': return currentRoom.value?.label ?? 'Livehouse RiNG';
    case 'notebook': return '手账本';
    case 'settings': return '叙事与界面设置';
    case 'location': return currentRoom.value ? currentRoom.value.label : currentLocation.value.name;
    case 'law': return props.model.state.locationId === 'court-hearing' ? '法院 · 案件' : '律师事务所 · 案件';
    case 'route': return '日常决议';
    case 'me': return '我';
    case 'map': return '地图';
    case 'phone': return '手机';
    default: return '';
  }
});
const demoPhone = computed(() => !props.model.externalPhoneAvailable && props.model.mode === 'demo');
const embeddedPhone = computed(() => activeWindow.value === 'phone' && !demoPhone.value);
const unread = computed(() => demoPhone.value ? props.model.state.phone.filter(item => !item.read).length : props.model.phoneUnread);
const storyEntries = computed(() => mainStoryEntries(props.model.state.story));
const phonePerspective = computed(() => {
  const target = props.model.phoneSceneJump;
  const entry = target && props.model.state.story.find(row =>
    row.role === 'assistant' && row.id === target.id && row.id.startsWith(PHONE_SCENE_PREFIX));
  return entry && target?.viewpoint ? { entry, viewpoint: target.viewpoint, stage:phoneStageForEntry(props.model.state,entry) } : null;
});
function closePhonePerspective() { props.model.phoneSceneJump = undefined; }
const editingStoryId = ref<string | null>(null);
const editingStoryOriginal = ref('');
const editingStoryDraft = ref('');
const editingStoryRole = ref<'user' | 'assistant'>('assistant');
const editingStoryError = ref('');
function beginStoryEdit(entry: ShellModel['state']['story'][number]) {
  if (props.model.busy || props.model.switchingProtagonist || props.model.interaction || switchingLease.value) return;
  editingStoryId.value = entry.id;
  editingStoryOriginal.value = entry.text;
  editingStoryDraft.value = entry.text;
  editingStoryRole.value = entry.role;
  editingStoryError.value = '';
  void nextTick(() => shell.value?.querySelector<HTMLTextAreaElement>('[data-story-edit-input]')?.focus({ preventScroll: true }));
}
function beginStoryEditById(entryId: string) {
  const entry = storyEntries.value.find(row => row.id === entryId);
  if (entry) beginStoryEdit(entry);
}
function cancelStoryEdit() {
  editingStoryId.value = null;
  editingStoryOriginal.value = '';
  editingStoryDraft.value = '';
  editingStoryError.value = '';
}
function saveStoryEdit() {
  const id = editingStoryId.value;
  if (!id || props.model.busy || props.model.switchingProtagonist || props.model.interaction) return;
  if (props.actions.editStoryEntry?.(id, editingStoryOriginal.value, editingStoryDraft.value)) {
    cancelStoryEdit();
  } else {
    editingStoryError.value = props.model.notice || '保存失败，请重新打开编辑器重试。';
  }
}
const editingSummaryId = ref<string | null>(null);
const editingSummaryOriginal = ref('');
const editingSummaryDraft = ref('');
const editingSummaryError = ref('');
function beginSummaryEdit(entry: ShellModel['state']['story'][number]) {
  if (entry.role !== 'assistant' || props.model.busy || props.model.switchingProtagonist || props.model.interaction || switchingLease.value) return;
  editingSummaryId.value = entry.id;
  editingSummaryOriginal.value = entry.summary ?? '';
  editingSummaryDraft.value = entry.summary ?? '';
  editingSummaryError.value = '';
  void nextTick(() => shell.value?.querySelector<HTMLTextAreaElement>('[data-summary-edit-input]')?.focus({ preventScroll: true }));
}
function beginSummaryEditById(entryId: string) {
  const entry = storyEntries.value.find(row => row.id === entryId);
  if (entry) beginSummaryEdit(entry);
}
function cancelSummaryEdit() {
  editingSummaryId.value = null;
  editingSummaryOriginal.value = '';
  editingSummaryDraft.value = '';
  editingSummaryError.value = '';
}
function saveSummaryEdit() {
  const id = editingSummaryId.value;
  if (!id || props.model.busy || props.model.switchingProtagonist || props.model.interaction) return;
  if (props.actions.editStorySummary?.(id, editingSummaryOriginal.value, editingSummaryDraft.value)) {
    cancelSummaryEdit();
  } else {
    editingSummaryError.value = props.model.notice || '保存失败，请重新打开后重试。';
  }
}
const dismissedMeetingPrompts = ref<string[]>([]);
const meetingPrompt = computed(() => {
  const state=props.model.state, now=socialMinute(state);
  return (state.protagonists?.socialInvitations ?? []).slice().reverse().find(invite =>
    (invite.owner===currentProtagonist.value || agendaTargetProtagonist(state,invite)===currentProtagonist.value) && invite.status==='accepted' &&
    !dismissedMeetingPrompts.value.includes(invite.id) &&
    now>=agreedMinute(invite)-45 && now<=agreedMinute(invite)+180 && state.locationId!==invite.locationId) ?? null;
});
function hideMeetingPrompt(id:string){
  if(!dismissedMeetingPrompts.value.includes(id))dismissedMeetingPrompts.value.push(id);
}
async function travelToMeeting(invite:SocialInvitation){
  if(props.model.busy)return false;
  if(await runInteraction(props.model,props.actions,{type:'novel_travel',locationId:invite.locationId})) {
    hideMeetingPrompt(invite.id);
    return true;
  }
  return false;
}
async function travelFromInvitationBook(id: string) {
  const visible = invitationCards(props.model.state).find(item => item.id === id);
  const invite = props.model.state.protagonists?.socialInvitations?.find(item => item.id === id);
  if (!invite || visible?.status !== 'accepted' || visible.shelf !== 'upcoming') return;
  if (await travelToMeeting(invite)) closeWindow(false);
}
async function prepareInvitationAction(text: string) {
  const combined = [draft.value.trim(), text].filter(Boolean).join('\n');
  if (combined.length > 2000) { props.model.notice = '正文草稿太长，请先整理后再添加。'; return; }
  await prepareAction(combined);
}

function releasePhone() {
  if (!requestedPhoneSlot) return;
  requestedPhoneSlot = undefined;
  props.actions.closePhone();
}
function closeWindow(restoreFocus = true) {
  const previous = activeWindow.value;
  releasePhone();
  if (previous === 'phone' && restoreFocus && returnToTable()) return;
  heldTable.value = undefined;
  activeWindow.value = null; phoneExpanded.value = false; notebookExpanded.value = false; meNotebookDocked.value = false; drag = undefined;
  if (restoreFocus && previous) nextTick(() => {
    const selector = previous === 'fortune' ? '[data-fortune-object="' + fortuneObject.value + '"]' : previous === 'stationery' ? '[data-stationery-entry]' : previous === 'store' ? '[data-store-entry]' : previous === 'counter' ? '[data-counter-entry]' : `[data-nav-item="${previous === 'phone' ? 'phone' : previous === 'map' ? 'map' : previous === 'route' ? 'route' : previous === 'me' ? 'me' : 'story'}"]`;
    const target = shell.value?.querySelector<HTMLElement>((previous === 'location' || previous === 'counter') && atAquarium.value ? '[data-here-open]' : selector);
    if (previous === 'fortune' && target && getComputedStyle(target).visibility === 'hidden')
      shell.value?.querySelector<HTMLElement>('[data-fortune-access="' + fortuneObject.value + '"]')?.focus({ preventScroll: true });
    else target?.focus({ preventScroll: true });
  });
}
function openStore() {
  if (props.model.busy) return;
  if (!storeAvailable.value) return;
  openWindow('store');
}
function openCounter() {
  if (props.model.busy) return;
  if (!counterAvailable.value) return;
  openWindow('counter');
}
function showCounterReceipt(receipt: ReceiptContent | null) {
  // Clear first so the same text twice still restarts the receipt timer.
  localActivityReceipt.value = null;
  showLocalActivityReceipt(receipt, 'counter');
}
function openStationery() {
  if (props.model.busy) return;
  if (!stationeryAvailable.value) return;
  openWindow('stationery');
}
function openBookReading() {
  if (props.model.busy || !props.model.state.academics) return;
  if (!bookReadingAvailable.value) return;
  closeWindow(false);
  localActivityReceipt.value = null;
  studyInteractionId.value = '';
  studySubjectId.value = '';
  studyAttempted.value = false;
  bookReadingPicker.value = true;
  void nextTick(() => studyDialog.value?.querySelector<HTMLSelectElement>('select')?.focus({ preventScroll: true }));
}
function onMeNotebookModeChange(active: boolean) {
  meNotebookDocked.value = active;
  if (!active) notebookExpanded.value = false;
}
function openWindow(rawPanel: WindowPanel) {
  menuOpen.value = false;
  if (rawPanel === 'stock') {
    void openStockWorkbench('');
    return;
  }
  let panel = rawPanel;
  let routedToMe = false;
  if (panel === 'status' || panel === 'abilities') {
    meInitialTab.value = 'body';
    routedToMe = true;
    panel = 'me';
  } else if (panel === 'inventory') {
    meInitialTab.value = 'carry';
    routedToMe = true;
    panel = 'me';
  } else if (panel === 'invitations' || panel === 'society') {
    meInitialTab.value = 'rel';
    routedToMe = true;
    panel = 'me';
  } else if (panel === 'schedule') {
    meInitialTab.value = 'note';
    meInitialNoteView.value = 'journal';
    routedToMe = true;
    panel = 'me';
  } else if (panel === 'notebook') {
    meInitialTab.value = 'note';
    meInitialNoteView.value = 'book';
    routedToMe = true;
    panel = 'me';
  }
  if (routedToMe) meTabNonce.value++;
  bedRestPicker.value = null;
  bookReadingPicker.value = false;
  studyInteractionId.value = '';
  cookOpen.value = false;
  if (activeWindow.value === panel) {
    if (routedToMe) return;
    closeWindow();
    return;
  }
  releasePhone(); phoneExpanded.value = panel === 'phone'; notebookExpanded.value = false; if (panel !== 'me') meNotebookDocked.value = false; activeWindow.value = panel;
}
function selectNav(id: NavId) {
  if (navigationBlocked.value) return;
  if (id === 'saves') { menuOpen.value = false; props.actions.openShelf?.(); return; }
  menuOpen.value = false;
  if (id === 'talents') {
    if (talentsOpen.value) closeTalents();
    else openTalents();
    return;
  }
  if (talentsOpen.value) {
    talentsOpen.value = false;
    // Reveal the requested panel if it was already open behind the talent tree.
    if (id !== 'story' && activeNavId.value === id) return;
  }
  if (id === 'story') {
    closeWindow(false);
    return;
  }
  if (id === 'me' && (activeWindow.value !== 'me' || meActiveTab.value === 'carry')) {
    openMeTab('body');
    return;
  }
  openWindow(id);
}
async function openMeModelSettings() {
  openWindow('settings');
  await nextTick();
  const settings = shell.value?.querySelector<HTMLElement>('[data-window="settings"] [data-story-api-settings]');
  settings?.scrollIntoView?.({ block: 'start' });
  settings?.querySelector<HTMLSelectElement>('[data-story-api-mode]')?.focus({ preventScroll: true });
}
function openMeTab(tab: MeTab) {
  menuOpen.value = false;
  meInitialTab.value = tab;
  meTabNonce.value++;
  if (activeWindow.value !== 'me') openWindow('me');
}
async function openLocationActivities() {
  await nextTick();
  const activity = shell.value?.querySelector<HTMLElement>('[data-window="location"] [data-place-activity]');
  activity?.scrollIntoView({ block: 'nearest' });
  activity?.focus({ preventScroll: true });
}
async function quickLocationService(serviceId: string) {
  if (props.model.busy) return;
  if (isCounterService(serviceId)) { openCounter(); return; }
  if (serviceId === CONSTRUCTION_BACKEND_JOB_ID) {
    if (activeWindow.value !== 'location') openWindow('location');
    await nextTick();
    const listing = shell.value?.querySelector<HTMLElement>(`[data-location-service="${CONSTRUCTION_BACKEND_JOB_ID}"]`);
    listing?.scrollIntoView({ block: 'center' });
    listing?.querySelector<HTMLButtonElement>('[data-use-location-service]')?.focus({ preventScroll: true });
    return;
  }
  const surface = activeWindow.value === 'location' ? 'location' : null;
  localActivityReceipt.value = null;
  const receipt = await completeLocationService(props.model, props.actions, serviceId);
  if (receipt) showLocalActivityReceipt(receipt, surface);
}
async function quickPackageService(serviceId: string) {
  if (props.model.busy) return;
  localActivityReceipt.value = null;
  const receipt = await packageLocationService(props.model, props.actions, serviceId);
  if (receipt) localActivityReceipt.value = receipt;
}
async function travelAdjacent(locationId: string) {
  if (props.model.busy) return;
  if (!getAdjacentLocations(props.model.state).some(place => place.id === locationId)) return;
  const quote = getNovelTravelQuote(props.model.state, locationId);
  if (quote.blockedReason) return;
  if (!await runInteraction(props.model, props.actions, { type: 'novel_travel', locationId })) return;
  closeWindow(false);
}
async function moveOnFloorPlan(locationId: string) {
  if (props.model.busy || props.model.interaction || props.model.switchingProtagonist) return;
  const from = props.model.state.interior?.roomId;
  const home = homeRoom(from);
  if (!home || !from) return;
  const exit = currentRoom.value?.parentLocationId === locationId;
  if (exit) {
    const entry = home.plan.floors.flatMap(floor => floor.rooms).find(room => room.key === 'entry');
    if (!entry || !homeFloorRoute(from, entry.id, currentProtagonist.value, activeHotelStay(props.model.state)?.hotelId)) return;
  }
  if (!exit && !sameHome(from, locationId)) return;
  if (getNovelTravelQuote(props.model.state, locationId).blockedReason) return;
  await runInteraction(props.model, props.actions, { type: 'novel_travel', locationId });
}
function exitFloorPlan() {
  if (currentRoom.value) void moveOnFloorPlan(currentRoom.value.parentLocationId);
}
function openCooking() {
  if (props.model.busy || props.model.interaction || !kitchenAt(props.model.state)) return;
  closeWindow(false);
  cookOpen.value = true;
}
function mapTravelled() {
  closeWindow(false);
}
/** Choosing a listed activity also walks over to it, through the same saved position rules. */
function approachNovelActivity(interactionId: string): boolean {
  const roomId = props.model.state.interior?.roomId;
  const point = currentRoom.value?.interactions.find(item => item.id === interactionId);
  if (!point || !roomId) return false;
  props.actions.dispatch({ type: 'novel_approach', interactionId });
  const saved = props.model.state.interior;
  return !props.model.notice && saved?.roomId === roomId && Math.hypot(saved.x - point.x, saved.z - point.z) < .01;
}
async function togglePhoneSize() {
  phoneExpanded.value = !phoneExpanded.value;
  await nextTick();
  if (activeWindow.value === 'phone' && requestedPhoneSlot && props.model.externalPhoneOpen) props.actions.openPhone(requestedPhoneSlot);
}
function adjustPhoneView(command: 'front' | 'back') {
  phoneSlot.value?.dispatchEvent(new CustomEvent('unread-city-phone-view', { detail: command }));
}
async function approachTransitStop() {
  if (props.model.busy) return;
  const stop = homeTransitStop.value;
  await runInteraction(props.model, props.actions, stop
    ? { type: 'novel_travel', locationId: stop.locationId, mode: 'walk' }
    : { type: 'novel_travel', locationId: 'bus-stop' });
}
async function takeTransit(vehicleId: 'btr82a' | 'zbd04a', stopId: string) {
  if (props.model.busy) return;
  const playerBefore = { ...props.model.state.player };
  const started = clockMinutes();
  if (!await runInteraction(props.model, props.actions, { type: 'ride_transit', vehicleId, stopId })) return;
  const destination = transitStops.find(stop => stop.id === stopId);
  const vehicle = transitVehicles.find(vehicle => vehicle.id === vehicleId);
  closeWindow(false);
  await setReadingMode('compact');
  const fare = Number((props.model.state.player.balance - playerBefore.balance).toFixed(2));
  localActivityReceipt.value = buildActivityReceipt({
    title: `乘坐${vehicle?.label ?? '城市交通'}到${destination?.label ?? '目的地'}`,
    minutes: clockMinutes() - started,
    highlights: fare ? [moneyChip('车费', fare)] : [],
    stats: playerStatDeltas(playerBefore, props.model.state.player),
    details: [`当前余额 ¥${props.model.state.player.balance.toFixed(2)}`],
  });
}
function openEmbeddedPhone() {
  if (!phoneSlot.value || activeWindow.value !== 'phone') return;
  requestedPhoneSlot = phoneSlot.value;
  props.actions.openPhone(phoneSlot.value);
}
function retryEmbeddedPhone() {
  openEmbeddedPhone();
  props.actions.retryPhoneSync();
}
// 东都证券只有手机里这一份：随身、工具栏和日程里的入口都打开手机上的同一个应用。
async function openStockWorkbench(code: string) {
  if (activeWindow.value !== 'phone') openWindow('phone');
  await nextTick();
  if (unmounting || activeWindow.value !== 'phone') return;
  openEmbeddedPhone();
  props.actions.openPhoneStock?.(code);
}
async function openContact(npcId: string) {
  if (activeWindow.value !== 'phone') openWindow('phone');
  await nextTick();
  if (unmounting || activeWindow.value !== 'phone') return;
  openEmbeddedPhone();
  await props.actions.openPhoneContact(npcId);
}
async function saveEncounterContact(sourcePersonId: string) {
  if (props.model.busy || !nearbyPeople.value.some(item => item.person.id === sourcePersonId)) return;
  if (activeWindow.value !== 'phone') openWindow('phone');
  await nextTick();
  if (unmounting || activeWindow.value !== 'phone') return;
  openEmbeddedPhone();
  await props.actions.openPhoneContactEditor?.(sourcePersonId);
}
watch([activeWindow, phoneSlot, () => props.model.externalPhoneAvailable], async ([panel, anchor]) => {
  const revision = ++phoneMountRevision;
  if (panel !== 'phone' || !anchor) { releasePhone(); return; }
  await nextTick();
  if (unmounting || revision !== phoneMountRevision || anchor !== phoneSlot.value || requestedPhoneSlot === anchor) return;
  openEmbeddedPhone();
}, { flush: 'post' });
watch(() => props.model.externalPhoneOpen, (open, wasOpen) => {
  if (wasOpen && !open && activeWindow.value === 'phone') { requestedPhoneSlot = undefined; if (!returnToTable()) activeWindow.value = null; }
});

function onStoryScroll() {
  const list = storyList.value;
  if (!list || !novelHistory.value) return;
  savedReadingScroll = list.scrollTop;
  followsLatest.value = list.scrollHeight - list.scrollTop - list.clientHeight < 44;
  if (followsLatest.value) hasNewContent.value = false;
}
watch(() => props.model.memoryScope, closePhonePerspective);
watch([() => props.model.memoryScope, currentProtagonist], () => {
  lastSoyoHomeLine.tea = ''; lastSoyoHomeLine.sofa = ''; lastSakikoPianoLine = '';
}, { flush: 'sync' });
watch([() => props.model.memoryScope, currentProtagonist, () => currentRoom.value?.id], () => { soyoScene.value = null; }, { flush: 'sync' });
watch(activeWindow, panel => { if (panel && soyoScene.value?.phase !== 'playing') soyoScene.value = null; });
function jumpToLatest() {
  const list = storyList.value;
  if (!list || !novelHistory.value) return;
  list.scrollTop = list.scrollHeight;
  savedReadingScroll = list.scrollTop;
  followsLatest.value = true; hasNewContent.value = false;
}
async function setReadingMode(mode: ReadingMode) {
  const scroll = novelHistory.value ? storyList.value?.scrollTop ?? 0 : savedReadingScroll;
  savedReadingScroll = scroll;
  const wasFollowing = followsLatest.value;
  if (mode === 'compact') novelHistory.value = false;
  readingMode.value = mode;
  await nextTick();
  if (wasFollowing && !hasNewContent.value) jumpToLatest();
  else if (storyList.value) storyList.value.scrollTop = scroll;
}
async function readEarlier() {
  novelHistory.value = true;
  readingMode.value = 'expanded';
  await nextTick();
  if (storyList.value) storyList.value.scrollTop = 0;
  onStoryScroll();
}
watch(() => storyEntries.value.at(-1)?.id, async () => {
  const follow = followsLatest.value && novelHistory.value;
  await nextTick();
  if (unmounting) return;
  if (follow) jumpToLatest(); else hasNewContent.value = true;
});
let interactionStoryId = '';
let interactionGenerated = false;
watch(() => props.model.interaction?.phase, async (phase, previous) => {
  if (phase && !previous) {
    interactionStoryId = props.model.state.story.at(-1)?.id ?? '';
    interactionGenerated = false;
  }
  if (phase === 'generating') interactionGenerated = true;
  if (phase || !previous) return;
  const latest = props.model.state.story.at(-1);
  const hasSavedEvent = interactionGenerated && latest?.role === 'assistant' && latest.id !== interactionStoryId;
  interactionStoryId = ''; interactionGenerated = false;
  if (!hasSavedEvent || unmounting) return;
  closeWindow(false);
  bedRestPicker.value = null;
  bookReadingPicker.value = false;
  studyInteractionId.value = '';
  novelHistory.value = false;
  followsLatest.value = true;
  await setReadingMode('compact');
  if (!unmounting) jumpToLatest();
});
async function sendText(text: string) {
  if (props.model.busy || !text.trim() || text.length > 2000) return;
  composerError.value = '';
  novelHistory.value = false;
  await setReadingMode('compact');
  try { await props.actions.send(text.trim()); }
  catch (error) { composerError.value = error instanceof Error ? error.message : '发送失败，请重试。'; }
}
async function submit() {
  const text = draft.value;
  if (props.model.busy || !text.trim()) return;
  await sendText(text);
  if (!composerError.value && !props.model.notice && draft.value === text) draft.value = '';
}
async function prepareAction(text: string) {
  draft.value = text;
  closeWindow(false);
  await nextTick(); composer.value?.focus({ preventScroll: true });
}
function clockMinutes() { const clock = props.model.state.clock; return clock.day * 1440 + clock.hour * 60 + clock.minute; }
function localActivityResult(label: string, minutes: number, before: PlayerState, highlights: ReceiptChip[] = [], details: string[] = [], illustration?: string) {
  const after = props.model.state.player;
  const local = hereHotel.value?.inside && travelLocalClock(hereHotel.value.hotel.locationId, props.model.state.clock);
  const endedAt = local ? '当地时间 ' + String(local.hour).padStart(2, '0') + ':' + String(local.minute).padStart(2, '0')
    : civilDateLabel.value + ' ' + time.value;
  return buildActivityReceipt({
    title: `${label}完成`,
    minutes,
    highlights,
    illustration,
    stats: playerStatDeltas(before, after),
    details: [...details, `当前精力 ${formatGameNumber(after.energy)}`, `结束于${endedAt}`],
  });
}
function activityImpact(kind: 'study' | 'rest' | 'desk' | 'bookshelf', minMinutes: number, maxMinutes: number) {
  const low = getActivityEffects(kind, minMinutes), high = getActivityEffects(kind, maxMinutes);
  return (['morale', 'stress', 'health'] as const).filter(key => low[key] || high[key]).map(key => {
    const min = Math.abs(low[key]), max = Math.abs(high[key]);
    return `${{ morale: '精神', stress: '压力', health: '健康' }[key]} ${high[key] > 0 ? '+' : '−'}${min === max ? min : `${min}–${max}`}`;
  }).join(' · ');
}
async function enterInterior(roomId: string) {
  if (props.model.busy) return;
  if (!await runInteraction(props.model, props.actions, { type: 'enter_interior', roomId })) return;
  closeWindow(false);
  await setReadingMode('compact');
}
function closeBassPractice() {
  const entry = soyoScene.value;
  const activityId = entry?.phase === 'piano' ? sakikoPianoPractice.id : entry?.phase === 'result' && entry.homeActivity ? entry.homeActivity : soyoBassPractice.id;
  soyoScene.value = null;
  dismissActivityReceipt();
  void nextTick(() => shell.value?.querySelector<HTMLButtonElement>(`[data-here-strip] [data-place-activity="${activityId}"]`)?.focus({ preventScroll: true }));
}
async function finishBassPractice(practiceMode: BassPracticeMode) {
  const entry = soyoScene.value;
  const interaction = currentRoom.value?.interactions.find(item => item.id === soyoBassPractice.id);
  if (entry?.phase !== 'intro' || !interaction || props.model.busy) return;
  const playing = { line: entry.line, phase: 'playing' } as const;
  soyoScene.value = playing;
  const before = { ...props.model.state.player };
  const started = clockMinutes();
  const skillBefore = instrumentSkill(props.model.state);
  const theoryBefore = getAcademicProgress(props.model.state.academics, 'music-theory')?.points ?? 0;
  const saved = await runInteraction(props.model, props.actions, { type: 'interior_interact', interactionId: interaction.id, practiceMode });
  if (unmounting || soyoScene.value !== playing) return;
  if (!saved) {
    if (props.model.notice) soyoScene.value = entry;
    else closeBassPractice();
    return;
  }
  dismissActivityReceipt();
  const after = props.model.state.player;
  const skillGain = instrumentSkill(props.model.state) - skillBefore;
  const progress: ReceiptChip[] = [{ label: '乐器熟练度', text: signedReceiptNumber(skillGain), tone: skillGain ? 'good' : 'neutral' }];
  if (practiceMode === 'score') {
    const theoryGain = (getAcademicProgress(props.model.state.academics, 'music-theory')?.points ?? 0) - theoryBefore;
    progress.push({ label: '基础乐理', text: signedReceiptNumber(theoryGain), tone: theoryGain ? 'good' : 'neutral' });
  }
  const effects = activityStatSummary(playerStatDeltas(before, after), MAX_RECEIPT_CHIPS - progress.length);
  soyoScene.value = {
    line: entry.line,
    phase: 'result',
    minutes: clockMinutes() - started,
    changes: { primary: [...progress, ...effects.primary], secondary: effects.secondary },
    practiceMode,
    energy: formatGameNumber(after.energy),
    endedAt: `${civilDateLabel.value} ${time.value}`,
  };
}
async function quickRoomActivity(interactionId: string) {
  if (soyoScene.value || pendingSceneActivity || props.model.busy) return;
  if (opensDiningMenu(interactionId)) { openCounter(); return; }
  const interaction = availableRoomInteractions.value.find(item => item.id === interactionId);
  if (!interaction) return;
  if (interaction.bedSleep) {
    if (!currentRoom.value || hotelRoomBlock(props.model.state, interaction)) return;
    closeWindow(false);
    bedRestPicker.value = currentRoom.value.id;
    return;
  }
  if (isStudyInteraction(interactionId) && !props.model.state.academics) {
    props.model.notice = '先选择专业，再开始学习。';
    return;
  }
  if (atAquarium.value && hereActivityDisabled(interactionId)) return;
  if (!approachNovelActivity(interactionId)) return;
  if (!atAquarium.value || activeWindow.value !== 'location') closeWindow(false);
  if (interactionId === 'livehouse-create-band' || interactionId === 'livehouse-booking') {
    livehouseMode.value = interactionId === 'livehouse-create-band' ? 'register' : 'book';
    return;
  }
  if (isStudyInteraction(interactionId)) {
    localActivityReceipt.value = null;
    bookReadingPicker.value = false;
    studySubjectId.value = '';
    studyAttempted.value = false;
    studyInteractionId.value = interactionId;
    void nextTick(() => studyDialog.value?.querySelector<HTMLSelectElement>('select')?.focus({ preventScroll: true }));
    return;
  }
  localActivityReceipt.value = null;
  if (interactionId === soyoBassPractice.id) {
    dismissActivityReceipt();
    novelHistory.value = false;
    if (mobileSnap.value === 'peek') mobileSnap.value = 'half';
    lastBassLine = nextBassPracticeLine(lastBassLine);
    soyoScene.value = { line: lastBassLine, phase: 'intro' };
    return;
  }
  const playerBefore = { ...props.model.state.player };
  const started = clockMinutes();
  const originRoomId = currentRoom.value?.id;
  const facultyPractice = independentStudySubject(props.model.state, interactionId);
  const homeActivity = currentProtagonist.value === 'soyo' && homeRoom(originRoomId)?.plan.address === 'soyo-house' &&
    isSoyoHomeActivity(interactionId) ? interactionId : null;
  const isSakikoPiano = currentProtagonist.value === 'sakiko' && currentRoom.value?.id === 'toyokawa-house' &&
    interactionId === sakikoPianoPractice.id;
  const campusEffect = campusActivityEffects[interactionId];
  const isStudioPractice = interactionId === studioPracticeId || !!campusEffect?.instrument || interactionId === 'faculty-music-studio-practice';
  const skillBefore = isSakikoPiano || isStudioPractice ? instrumentSkill(props.model.state) : 0;
  const scope = props.model.memoryScope;
  const activityOwner = currentProtagonist.value;
  pendingSceneActivity = !!homeActivity || isSakikoPiano;
  try {
    if (!await runInteraction(props.model, props.actions, { type: 'interior_interact', interactionId })) return;
  } finally {
    pendingSceneActivity = false;
  }
  if (isSakikoPiano) {
    if (unmounting || props.model.memoryScope !== scope || currentProtagonist.value !== 'sakiko' ||
      currentRoom.value?.id !== 'toyokawa-house' || activeWindow.value ||
      props.model.state.interior?.activityId !== sakikoPianoPractice.id) return;
    dismissActivityReceipt();
    novelHistory.value = false;
    if (mobileSnap.value === 'peek') mobileSnap.value = 'half';
    lastSakikoPianoLine = nextSakikoPianoLine(lastSakikoPianoLine);
    const after = props.model.state.player;
    const gain = instrumentSkill(props.model.state) - skillBefore;
    const effects = activityStatSummary(playerStatDeltas(playerBefore, after), MAX_RECEIPT_CHIPS - 1);
    soyoScene.value = {
      phase: 'piano', line: lastSakikoPianoLine, minutes: clockMinutes() - started,
      changes: { primary: [{ label: '乐器熟练度', text: signedReceiptNumber(gain), tone: gain ? 'good' : 'neutral' }, ...effects.primary], secondary: effects.secondary },
      energy: formatGameNumber(after.energy), endedAt: `${civilDateLabel.value} ${time.value}`,
    };
    return;
  }
  if (homeActivity) {
    if (unmounting || props.model.memoryScope !== scope || currentProtagonist.value !== 'soyo' ||
      currentRoom.value?.id !== originRoomId || props.model.state.interior?.activityId !== homeActivity) return;
    dismissActivityReceipt();
    novelHistory.value = false;
    if (mobileSnap.value === 'peek') mobileSnap.value = 'half';
    const linePool = homeActivity === 'soyo-sofa-rest' ? 'sofa' : 'tea';
    const line = nextSoyoHomeLine(homeActivity, lastSoyoHomeLine[linePool]);
    lastSoyoHomeLine[linePool] = line;
    soyoScene.value = {
      phase: 'result', line, homeActivity,
      minutes: clockMinutes() - started,
      changes: activityStatSummary(playerStatDeltas(playerBefore, props.model.state.player), MAX_RECEIPT_CHIPS),
      energy: formatGameNumber(props.model.state.player.energy),
      endedAt: `${civilDateLabel.value} ${time.value}`,
    };
    return;
  }
  if (courseAction(interactionId) || facultyPractice) {
    if (unmounting || props.model.memoryScope !== scope || currentProtagonist.value !== activityOwner ||
      currentRoom.value?.id !== originRoomId || props.model.state.interior?.activityId !== interactionId) return;
    const gain = props.model.state.academics?.lastGain;
    const subject = gain ? getAcademicSubjectById(gain.subjectId) : null;
    localActivityReceipt.value = localActivityResult(interaction.label,clockMinutes()-started,playerBefore,
      [...(gain && subject ? [studyPointsChip(subject.name,gain.points)] : []), ...(isStudioPractice ? [{ label:'乐器熟练度', text:signedReceiptNumber(instrumentSkill(props.model.state)-skillBefore), tone:'good' as const }] : [])],
      [gain && subject ? subject.name + '累计 ' + gain.totalPoints + ' 学习点' : '', ...(facultyPractice && gain ? [studyOutcome(gain.outcome)] : []), props.model.state.journal.at(-1)?.text ?? interaction.label].filter(Boolean),
      highSchoolCgKey(interactionId) ? schoolCompletionCg(interactionId) : gain ? universityCompletionCg(gain.subjectId) : undefined);
    return;
  }
  const consumableEffect = consumableEffectForRoomActivity(interactionId);
  if (consumableEffect) {
    if (!unmounting && props.model.memoryScope === scope && currentProtagonist.value === activityOwner &&
      currentRoom.value?.id === originRoomId && props.model.state.interior?.activityId === interactionId) {
      showLocalActivityReceipt({ ...localActivityResult(interaction.label, clockMinutes() - started, playerBefore),
        consumableEffect }, null);
    }
    return;
  }
  if (interaction.minutes > 0) {
    const highlights: ReceiptChip[] = [];
    if (isStudioPractice) {
      const gain = instrumentSkill(props.model.state) - skillBefore;
      highlights.push({ label: '乐器熟练度', text: signedReceiptNumber(gain), tone: gain ? 'good' : 'neutral' });
    }
    localActivityReceipt.value = localActivityResult(interaction.label, clockMinutes() - started, playerBefore, highlights, campusEffect?.training ? [props.model.state.journal.at(-1)?.text ?? '完成训练'] : [], schoolCompletionCg(interactionId));
    return;
  }
  localActivityReceipt.value = interaction.result;
}
function closeBedRestPicker() {
  bedRestPicker.value = null;
  void nextTick(() => shell.value?.querySelector<HTMLButtonElement>('[data-here-open], [data-nav-item="story"]')?.focus({ preventScroll: true }));
}
function recordBedRest(before: Readonly<PlayerState>, minutes: number) {
  localActivityReceipt.value = localActivityResult('睡眠', minutes, { ...before });
}
watch([currentProtagonist, () => props.model.memoryScope], () => { bedRestPicker.value = null; });
function closeStudyPicker() {
  studyInteractionId.value = '';
  bookReadingPicker.value = false;
  studySubjectId.value = '';
}
async function chooseStudy(optionId: string) {
  if (!studyPickerOpen.value || props.model.busy || !academicProgress.value) return;
  const option = studyDurationOptions.find(item => item.id === optionId);
  const quote = studyQuotes.value.find(item => item.option.id === optionId)?.quote;
  if (!option || !quote || quote.blockedReason) return;
  const interaction = studyInteraction.value;
  const playerBefore = { ...props.model.state.player };
  const started = clockMinutes();
  studyAttempted.value = true;
  const subjectId = studySubjectId.value;
  const success = bookReadingPicker.value
    ? await runInteraction(props.model, props.actions, { type: 'read_subject', subjectId, optionId })
    : interaction ? await runInteraction(props.model, props.actions, { type: 'interior_study', interactionId: interaction.id, optionId, subjectId }) : false;
  if (!success) return;
  const gain = props.model.state.academics?.lastGain;
  const subjectName = getAcademicSubjectById(subjectId)?.name ?? '学习';
  const counted = gain?.subjectId === subjectId ? gain : null;
  localActivityReceipt.value = localActivityResult(interaction?.label ?? '书店阅读', clockMinutes() - started, playerBefore,
    counted ? [studyPointsChip(subjectName, counted.points)] : [],
    counted ? [studyOutcome(counted.outcome), `${subjectName}累计 ${counted.totalPoints} 学习点`] : []);
  closeStudyPicker();
}
function durationPickerKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab') return;
  const buttons = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled)'));
  if (!buttons.length) return;
  const first = buttons[0], last = buttons[buttons.length - 1];
  if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
}
watch(() => props.model.state.locationId, (place, previous) => {
  if (activeWindow.value !== 'leisure' || place === previous) return;
  closeWindow(false);
  if (previous === 'hotel-lune-room' && place === 'hotel-lune-lobby') {
    props.model.notice = '已到退房时间，房卡已失效。你回到了月隐大堂。';
  }
});
watch([() => props.model.state.locationId, () => currentProtagonist.value], () => { mysteryDialog.value = null; mysteryGiftReceipt.value = ''; livehouseMode.value = null; bedRestPicker.value = null; cookOpen.value = false; bookReadingPicker.value = false; studyInteractionId.value = ''; studySubjectId.value = ''; localActivityReceipt.value = null; });
function sceneEncounter(personId: string) {
  if (props.model.busy) return;
  if (personId === MYSTERY_VISITOR_ID || personId === SECOND_MYSTERY_VISITOR_ID) {
    if (!(personId === MYSTERY_VISITOR_ID ? mysteryVisitorPresent(props.model.state) : secondMysteryVisitorPresent(props.model.state))) return;
    mysteryGiftReceipt.value = '';
    mysteryDialog.value = personId === MYSTERY_VISITOR_ID ? 'original' : 'second';
    return;
  }
  if (!scenePeople.value.some(item => item.id === personId)) return;
  props.actions.dispatch({ type: 'encounter', personId });
  if (props.model.state.scene?.encounterId !== personId) return;
  // Choosing whom to face is the whole action; what to say stays the player's own words.
  void focusComposer();
}
async function focusComposer() {
  closeWindow(false);
  await nextTick(); composer.value?.focus({ preventScroll: true });
}
/** The strip chip toggles: first press faces the person, a second press ends the conversation. */
function toggleTalk(personId: string) {
  if (props.model.busy) return;
  if (encounterPerson.value?.id !== personId) { sceneEncounter(personId); return; }
  props.actions.dispatch({ type: 'end_encounter' });
}
function claimMysteryGift() {
  if (props.model.busy || !mysteryDialog.value || mysteryGiftClaimed.value) return;
  const second = mysteryDialog.value === 'second';
  const present = second ? secondMysteryVisitorPresent(props.model.state) : mysteryVisitorPresent(props.model.state);
  if (!present) return;
  props.actions.dispatch({ type: second ? 'claim_second_mystery_gift' : 'claim_mystery_gift' });
  const awarded = second ? props.model.state.anthropicVisitor : props.model.state.mysteryVisitor;
  if (awarded?.claimedBy[currentProtagonist.value]) {
    mysteryGiftReceipt.value = second
      ? '收到 Max 20x ×1、KYC ×1、Last Decision ×1。奖励已放入当前主角背包。'
      : '收到 Full Reset ×10、Pro 500 ×1。奖励已放入当前主角背包。';
  }
}
// Keep activity panels and full history in their native layouts.
const letterHome = computed(() => !activeWindow.value && !soyoScene.value && !novelHistory.value);
const cleanScene = ref(false);
const resetPortraitViews = providePortraitViews(speaker => {
  if (!letterHome.value || cleanScene.value || !speaker) return '';
  const person = speakerKey(speaker, novelSegment.value.viewpoint || nameOf(currentProtagonist.value));
  return person ? (visibleInvitationStage.value ? 'pair:' : visibleConversationStage.value ? 'conversation:' : 'single:') + person : '';
});
const hideControl = ref<HTMLButtonElement>();
const restoreControl = ref<HTMLButtonElement>();
const readingInterrupted = computed(() => !letterHome.value || readerBlocked.value || menuOpen.value
  || weekOpen.value || !!mysteryDialog.value || !!phonePerspective.value || !!editingStoryId.value
  || !!editingSummaryId.value || !!bedRestPicker.value || studyPickerOpen.value || cookOpen.value
  || !!livehouseMode.value || !!props.model.externalPhoneOpen || layoutEditing.value);
watch([readingInterrupted, currentProtagonist, storyPlace, () => props.model.memoryScope,
  () => storyEntries.value.at(-1)?.id, () => props.model.busy], () => { cleanScene.value = false; });

function showSceneOnly(hide: boolean) {
  if (hide && readingInterrupted.value) return;
  cleanScene.value = hide;
  nextTick(() => (hide ? restoreControl : hideControl).value?.focus({ preventScroll: true }));
}
function interruptReading(event: Event) {
  if (!(event.target as Element | null)?.closest?.('.story-auto')) novelDialogue.value?.stopAuto();
}

function dismissOverlay() {
  if (readingSettings.value?.close()) return true;
  if (cleanScene.value) { showSceneOnly(false); return true; }
  if (talentsOpen.value) { closeTalents(); return true; }
  if (weekOpen.value) { closeWeek(); return true; }
  if (soyoScene.value && soyoScene.value.phase !== 'playing' && !activeWindow.value) { closeBassPractice(); return true; }
  if (closeHereSheet() || novelDialogue.value?.closeTurnSheet() || novelDialogue.value?.closeSpeakerDetails()) return true;
  if (debugOpen.value) { debugOpen.value = false; return true; }
  if (editingStoryId.value) { cancelStoryEdit(); return true; }
  if (editingSummaryId.value) { cancelSummaryEdit(); return true; }
  if (menuOpen.value) { menuOpen.value = false; return true; }
  if (toolDock.value?.close(true)) return true;
  if (mysteryDialog.value) { mysteryDialog.value = null; return true; }
  if (pendingCourtSwitch.value) { pendingCourtSwitch.value=null; return true; }
  if (switchingLease.value) { void switchOverlay.value?.skip(); return true; }
  if (props.model.interaction?.meeting) { props.actions.answerTraveler?.(false); return true; }
  if (props.model.interaction) { props.actions.cancelInteraction?.(); return true; }
  if (studyPickerOpen.value) { closeStudyPicker(); return true; }
  if (livehouseMode.value) { livehouseMode.value = null; return true; }
  if (cookOpen.value) { cookOpen.value = false; return true; }
  if (bedRestPicker.value) { closeBedRestPicker(); return true; }
  if (activeWindow.value) { closeWindow(); return true; }
  if (novelHistory.value) { novelHistory.value = false; void setReadingMode('compact'); return true; }
  if (readingMode.value === 'expanded') { void setReadingMode('compact'); return true; }
  if (shell.value && shell.value.clientWidth <= 760 && mobileSnap.value === 'full') { mobileSnap.value = 'half'; return true; }
  return false;
}

function startWindowDrag(event: PointerEvent) {
  if (event.button !== 0 || !shell.value || shell.value.clientWidth <= 760 || !layoutEditing.value || (event.target as Element).closest('button')) return;
  const handle = event.currentTarget as HTMLElement;
  const element = handle.parentElement;
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const base = shell.value.getBoundingClientRect();
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left - base.left, top: rect.top - base.top, width: rect.width, height: rect.height, element };
  handle.setPointerCapture(event.pointerId); event.preventDefault();
}
function moveWindow(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.id || !shell.value) return;
  const rightInset = shell.value.clientWidth > 760 ? 88 : 10;
  const left = Math.min(Math.max(10, drag.left + event.clientX - drag.x), Math.max(10, shell.value.clientWidth - drag.width - rightInset));
  const top = Math.min(Math.max(56, drag.top + event.clientY - drag.y), Math.max(56, shell.value.clientHeight - drag.height - 20));
  layoutLease?.place(drag.element, { left, top, width: drag.width, height: drag.height });
}
function onShellWheel(event: WheelEvent) {
  if (event.defaultPrevented || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  let node = event.target instanceof HTMLElement ? event.target : null;
  while (node && node !== shell.value) {
    if (node.tagName === 'TEXTAREA') return;
    const style = window.getComputedStyle(node);
    const canScrollY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2;
    if (canScrollY) return;
    const canScrollX = (style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 2 && node.scrollHeight <= node.clientHeight + 6;
    if (canScrollX) {
      const canMoveLeft = event.deltaY < 0 && node.scrollLeft > 0;
      const canMoveRight = event.deltaY > 0 && node.scrollLeft + node.clientWidth < node.scrollWidth - 1;
      if (canMoveLeft || canMoveRight) {
        event.preventDefault();
        node.scrollLeft += event.deltaY;
        return;
      }
    }
    node = node.parentElement;
  }
}
function endWindowDrag() {
  if (drag) layoutLease?.save(drag.element);
  drag = undefined;
}
onMounted(async () => {
  props.actions.setDismissHandler?.(dismissOverlay);
  if (shell.value) layoutLease = bindShellLayout(shell.value, () => {
    if (requestedPhoneSlot && props.model.externalPhoneOpen) {
      void nextTick(() => {
        if (requestedPhoneSlot?.isConnected && props.model.externalPhoneOpen) props.actions.openPhone(requestedPhoneSlot);
      });
    }
  });
  await nextTick();
  if (unmounting) return;
  jumpToLatest();
  const host = shell.value?.ownerDocument.defaultView;
  if (!host) return;
  const updateStageCapacity = () => {
    if (shell.value) stageCapacity.value = novelStageCapacity(shell.value.clientWidth, shell.value.clientHeight);
  };
  updateStageCapacity();
  if (typeof ResizeObserver !== 'undefined' && shell.value) {
    stageResizeObserver = new ResizeObserver(updateStageCapacity);
    stageResizeObserver.observe(shell.value);
  }
  // Let the host paint the interactive novel shell before starting Live2D.
  let frame = host.requestAnimationFrame(() => {
    frame = host.requestAnimationFrame(() => {
      cancelLive2dStartup = undefined;
      void live2dPack()?.restore?.().catch(error => console.warn('[UnreadCity Live2D]', error));
      live2dReady.value = true;
    });
  });
  cancelLive2dStartup = () => host.cancelAnimationFrame(frame);
});
onBeforeUnmount(() => {
  cancelLive2dStartup?.();
  stageResizeObserver?.disconnect();
  stopLive2dPackCacheSync?.();
  live2dCache.dispose();
  switchingLease.value?.release();
  unmounting = true; phoneMountRevision++;
  props.actions.setDismissHandler?.(undefined);
  layoutLease?.dispose(); layoutLease = undefined;
  releasePhone();
});
</script>

<template>
  <div ref="shell" class="uc-shell"
    :class="{
      'letter-home': letterHome,
      'talents-open': talentsOpen,
      'scene-only': cleanScene,
      'is-drawer-dragging': drawerDragHeight !== null,
      'is-notebook-docked': (activeWindow === 'me' && meNotebookDocked) || activeWindow === 'notebook',
      'is-wide-panel': (activeWindow === 'location' && atAquarium) || activeWindow === 'leisure' || activeWindow === 'idcard' || activeWindow === 'relations' || activeWindow === 'instruments' || activeWindow === 'ring',
    }"
    :style="readingStyle(readingPrefs)"
    :data-clear-paper="readingPrefs.transparency >= 45 || undefined"
    :data-reading-mode="readingMode"
    :data-active-window="activeWindow ?? ''"
    :data-phone-expanded="phoneExpanded"
    :data-rest-picker="!!bedRestPicker || studyPickerOpen || cookOpen"
    :data-phone-link-status="model.phoneLinkStatus"
    :data-current-protagonist="currentProtagonist"
    :data-font-scale="fontScale"
    :data-mobile-snap="mobileSnap"
    @pointerdown.capture="interruptReading" @click.capture="interruptReading" @focusin="interruptReading" @wheel="onShellWheel">
    <button v-if="cleanScene" ref="restoreControl" type="button" class="scene-restore" aria-label="恢复界面"
      @click="showSceneOnly(false)" @keydown.esc.stop="showSceneOnly(false)"></button>

    <div v-if="pendingCourtSwitch" class="court-switch-mask" data-court-switch-warning role="alertdialog" aria-modal="true" aria-label="重大事件">
      <section class="court-switch-dialog">
        <h2>当前正在进行重大事件，是否继续？</h2>
        <p v-if="model.state.courtroom?.active?.owner==='emma' && model.state.courtroom.active.source==='commission'">庭审尚未结束。确认切换后，橘雪莉将依据已核实的案卷继续完成委托；艾玛此次职业报酬为零。</p>
        <p v-else>庭审尚未结束。确认切换后，本次参与将中止，尚未裁决的争议不会自动判定胜负；已支付的费用不退还。</p>
        <div class="court-switch-actions">
          <button type="button" data-court-switch-cancel @click="pendingCourtSwitch=null">取消切换</button>
          <button type="button" data-court-switch-confirm @click="confirmCourtSwitch">继续切换</button>
        </div>
      </section>
    </div>

    <div v-if="weekOpen" ref="weekDialog">
      <WeekSkipDialog :preview="weekPreview" :loading="weekLoading" :error="weekError"
        @close="closeWeek" @retry="openWeek" @apply="applyWeek" />
    </div>
    <!-- Omit false inert attributes on hosts without the reflected HTMLElement.inert property. -->
    <div :inert="sceneBlocked || undefined" :aria-hidden="sceneBlocked || undefined" style="display: contents">
      <NovelBackdrop v-if="!parcelOpening && !atKiosk" :location-id="model.state.locationId" :hour="travelLocalClock(model.state.locationId, model.state.clock).hour" :scene="model.state.scene" :residential-door-id="homeDoor?.id" />
      <FortuneKioskScene v-if="atKiosk && !parcelOpening" :hour="model.state.clock.hour" :open="fortuneKioskOpen(model.state.clock)"
        :blocked="!!activeWindow || menuOpen || model.busy || !!model.switchingProtagonist" @object="openFortuneObject" />
      <NovelInvitationPortraits v-if="!parcelOpening && live2dReady && visibleInvitationStage"
        :refresh-token="graphicsRevision"
        :pair="visibleInvitationStage.pair" :focus="visibleInvitationStage.focus"
        :location-id="model.state.locationId" :active="portraitActive" />
      <NovelConversationPortraits v-else-if="!parcelOpening && live2dReady && visibleConversationStage"
        :slots="visibleConversationStage" :location-id="model.state.locationId"
        :refresh-token="graphicsRevision" :active="portraitActive" />
      <NovelNpcPortrait v-if="!parcelOpening && live2dReady && !visibleInvitationStage && !visibleConversationStage && live2dIdentity(portraitSpeaker) !== 'soyo'"
        :refresh-token="graphicsRevision"
        :portrait-id="npcPortraitId" :speaker="portraitSpeaker" :emotion="portraitEmotion"
        :dimmed="portraitDimmed" :active="portraitActive" :location-id="model.state.locationId" />
      <!-- An inactive single-person Live2D remains mounted while the paired stage is shown. -->
      <NovelLive2DPortrait v-if="!parcelOpening && live2dReady && !visibleConversationStage" :speaker="live2dIdentity(portraitSpeaker) === 'soyo' ? portraitSpeaker : ''" :emotion="portraitEmotion"
        :refresh-token="graphicsRevision" :dimmed="portraitDimmed" :active="!visibleInvitationStage && portraitStageActive">
        <SoyoLive2D
          :refresh-token="graphicsRevision"
          :emotion="portraitEmotion" :speaker="portraitSpeaker" :dimmed="portraitDimmed"
          :active="!visibleInvitationStage && portraitStageActive" />
      </NovelLive2DPortrait>
      <ProtagonistPhonePose v-if="activeWindow === 'phone'" :protagonist="currentProtagonist" :location-id="model.state.locationId" />
      <div class="world-vignette" aria-hidden="true"></div>
      <PickupStation v-if="!activeWindow && !sceneBlocked && !soyoScene && !model.transitArrivals?.length"
        :model="model" :actions="actions" :place-label="storyPlace" surface="scene"
        :blocked="menuOpen || !!mysteryDialog || !!phonePerspective" />

      <!-- Keep the calendar and map separately reachable on the reading surface. -->
      <header v-show="activeWindow !== 'map'" class="world-chrome">
        <div v-if="letterHome" class="letter-place">
          <button type="button" class="letter-clock" aria-label="查看今日日程" :title="civilDateLabel" @click="openWindow('schedule')">
            <time>{{ time }}</time>
            <span class="letter-weather">
              <svg class="uc-ic" viewBox="0 0 24 24" aria-hidden="true">
                <g v-if="weatherNow.id === 'sunny' || weatherNow.id === 'hot'">
                  <circle cx="12" cy="12" r="5" fill="currentColor"/>
                  <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>
                </g>
                <g v-else>
                  <path d="M7 15a5 5 0 1 1 1-10 6 6 0 0 1 11 4 3 3 0 0 1 0 6Z"/>
                  <path v-if="weatherNow.id === 'rain'" d="M8 18 7 21m6-3-1 3m6-3-1 3"/>
                  <path v-if="weatherNow.id === 'storm'" d="m14 12-5 6h5l-3 5"/>
                  <path v-if="weatherNow.id === 'snow'" d="M7 19h.1M12 21h.1M17 19h.1" stroke-width="3"/>
                </g>
              </svg>{{ weatherLabel }}
            </span>
            <small>{{ civilShortDateLabel }}</small>
          </button>
          <button type="button" class="letter-location tb-loc" aria-label="打开地图查看地点" :title="storyPlace" @click="openWindow('map')">
            <svg class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>
            <span class="tb-place">{{ storyPlace }}</span>
          </button>
        </div>
        <button v-else type="button" class="tb-loc" aria-label="打开地图查看地点" @click="openWindow('map')">
          <span class="tb-place" :title="storyPlace">{{ storyPlace }}</span>
          <span class="tb-meta" :title="civilDateLabel"><time>{{ time }}</time><span>{{ civilShortDateLabel }}</span><span>{{ weatherLabel }}</span></span>
        </button>
        <div class="tb-sp"></div>
        <button type="button" class="chip-energy" aria-label="查看精力与身心状态" @click="openMeTab('body')">
          <svg class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" stroke="none" /></svg>
          <span>{{ formatGameNumber(model.state.player.energy) }}</span>
          <i v-if="letterHome" aria-hidden="true"><b :style="{ width: Math.max(0, Math.min(100, model.state.player.energy)) + '%' }" /></i>
        </button>
        <button v-if="letterHome" ref="hideControl" type="button" class="letter-eye" aria-label="隐藏界面" title="隐藏界面" :disabled="readingInterrupted" @click="showSceneOnly(true)">
          <svg class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button type="button" class="tb-who" aria-label="查看或切换当前主角" @click="menuOpen = !menuOpen">
          <span class="tb-who-av"><MapCharacterAvatar :name="nameOf(currentProtagonist)" :protagonist-id="currentProtagonist" :custom-avatar="avatarOf(currentProtagonist)" /></span>
          <span class="tb-who-name">{{ nameOf(currentProtagonist) }}</span>
        </button>
        <!-- Visually hidden native select kept visible to accessibility & automated switch tests -->
        <select class="sr-only" aria-label="切换主角" data-protagonist-select :value="currentProtagonist" :disabled="!!model.interaction || !!switchingLease" @change="selectProtagonist">
          <option v-for="id in playableCast" :key="id" :value="id">{{ nameOf(id) }}</option>
        </select>
        <button type="button" class="tb-more" :class="{ on: menuOpen }" aria-label="更多选项" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
          <svg v-if="letterHome" class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          <svg v-else class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none" /></svg>
        </button>
      </header>

      <!-- Consolidated ⋯ Menu (v-show keeps .graphics-refresh-button mounted in DOM) -->
      <div v-show="menuOpen" class="uc-more-layer" data-more-menu>
        <div class="uc-more-scrim" @click="menuOpen = false"></div>
        <section class="uc-more-sheet" role="menu" aria-label="更多选项">
          <div class="m-lab">切换主角</div>
          <div class="who-list">
            <button v-for="id in playableCast" :key="id" type="button" class="who-i"
              :class="{ on: id === currentProtagonist }"
              :disabled="!!model.interaction || !!switchingLease || model.busy"
              @click="menuOpen = false; requestProtagonistSwitch(id)">
              <span class="who-av"><MapCharacterAvatar :name="nameOf(id)" :protagonist-id="id" :custom-avatar="avatarOf(id)" /></span>
              <span>{{ shortProtagonistName(id) }}</span>
            </button>
            <button v-if="!model.state.protagonists?.customProfile" type="button" class="who-i"
              data-custom-protagonist :disabled="model.busy || !!switchingLease" @click="readCustomPersona">
              <span class="who-av" aria-hidden="true">＋</span><span>{{ actions.readPersona ? '导入酒馆 Persona' : '新增自定义主角' }}</span>
            </button>
          </div>

          <div class="m-sep"></div>

          <div class="mi">
            <span>正文字号</span>
            <div class="seg-s" role="group" aria-label="正文字号">
              <button type="button" :class="{ on: fontScale === 's' }" @click="setFontScale('s')">小</button>
              <button type="button" :class="{ on: fontScale === 'm' }" @click="setFontScale('m')">中</button>
              <button type="button" :class="{ on: fontScale === 'l' }" @click="setFontScale('l')">大</button>
            </div>
          </div>

          <button type="button" class="mi graphics-refresh-button" aria-label="刷新画面" @click="graphicsRevision++; menuOpen = false">
            <span>刷新立绘与背景</span>
            <small>↻</small>
          </button>

          <div class="m-sep"></div>
          <div class="m-lab">个人成长</div>
          <button type="button" class="mi" :disabled="model.busy || !!model.interaction" @click="openTalents">
            <span>天赋树</span><small>{{ talentPoints(model.state.talents ?? freshTalents()) }} 点可用</small>
          </button>
          <button v-if="currentProtagonist !== 'custom'" type="button" class="mi" data-daily-decisions
            :disabled="model.busy || !!model.interaction" @click="openWindow('route')">
            <span>日常决议</span><small>{{ readyDecisionCount }} 项可用 ›</small>
          </button>
          <button type="button" class="mi" role="switch" :aria-checked="strategyProfile.controller === 'auto'" :disabled="model.busy" @click="toggleDecisionLock">
            <span class="mi-col">
              <span>{{ currentProtagonist === 'custom' ? '暂停证券交易' : '暂停决议与证券交易' }}</span>
              <small>{{ strategyProfile.controller === 'auto' ? '证券账户仅供查看' : '关闭后可正常操作' }}</small>
            </span>
            <span class="tg" :class="{ on: strategyProfile.controller === 'auto' }"></span>
          </button>

          <div class="m-sep"></div>

          <button v-if="model.mode==='tavern'" type="button" class="mi" data-week-skip
            :disabled="model.busy || !!model.interaction || !!switchingLease" @click="openWeek">
            <span>快进一周</span>
          </button>
          <button v-if="model.weekCheckpointAvailable" type="button" class="mi"
            :disabled="model.busy" @click="menuOpen=false; actions.exportWeekCheckpoint?.()">
            <span>导出快进前存档</span>
          </button>
          <button type="button" class="mi" @click="menuOpen = false; openWindow('settings')">
            <span>叙事与界面设置</span>
            <small>连接 · 布局 ›</small>
          </button>

          <button v-if="isDev" type="button" class="mi debug-mode-button" data-debug-toggle aria-label="调试面板" @click="menuOpen = false; debugOpen = true">
            <span>调试工具</span>
            <small>›</small>
          </button>

          <button type="button" class="mi" aria-label="切换聊天并恢复原生界面" @click="menuOpen = false; actions.switchChat()">
            <span>切换聊天</span>
            <small>酒馆列表</small>
          </button>

          <button type="button" class="mi danger" aria-label="退出到酒馆" @click="menuOpen = false; actions.exit()">
            <span>退出到酒馆</span>
            <small>恢复原生界面</small>
          </button>
        </section>
      </div>

      <p v-if="noticeVisible" class="notice" role="status"><ReceiptClose @dismiss="dismissNotice" />{{ model.notice }}</p>

      <LivehousePanel v-if="livehouseMode" :key="currentProtagonist" :model="model" :actions="actions" :mode="livehouseMode" @close="livehouseMode = null" />
      <CookingMinigame v-if="cookOpen" :model="model" :actions="actions" @close="cookOpen = false" />

      <div v-if="studyPickerOpen" class="bed-rest-overlay academic-study-overlay" @click.self="closeStudyPicker">
        <section ref="studyDialog" class="bed-rest-dialog academic-study-dialog" role="dialog" aria-modal="true" aria-label="选择学习科目与时长" data-study-picker @keydown="durationPickerKeydown">
          <header><small>{{ bookReadingPicker ? `${hereLocationStatus?.label ?? '书店'} · 选书阅读` : `${currentRoom?.label} · ${studyInteraction?.label}` }}</small><h2>选择这次学习的科目</h2></header>
          <label class="study-subject-label" for="academic-study-subject">学习科目</label>
          <select id="academic-study-subject" v-model="studySubjectId" data-study-subject :disabled="model.busy"><option disabled value="">请选择科目</option><optgroup v-for="major in studySubjectGroups" :key="major.id" :label="`${major.name}${major.id === academicOverview?.major.id ? ' · 本专业' : ' · 跨专业'}`"><option v-for="subject in major.subjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option></optgroup></select>
          <p v-if="academicProgress" data-study-goal>当前目标：{{ academicProgress.goal }}<br>{{ academicProgress.stageLabel }} · 已积累 {{ academicProgress.points }} 学习点<template v-if="academicProgress.nextTarget !== null">，下一目标 {{ academicProgress.nextTarget }} 点</template></p>
          <details v-if="academicProgress && !academicProgress.isMajorSubject" class="study-cross-outcomes" data-cross-outcomes open><summary>跨专业阅读 · 可能的收获与代价</summary><p>以下变化叠加在常规学习的精力、精神和压力消耗上。</p><p v-for="outcome in studyQuotes[0].quote.outcomes" :key="outcome.id">{{ outcome.probability * 100 }}% {{ outcome.label }}：学习点 ×{{ outcome.pointsMultiplier }}<template v-if="outcome.extraEnergy">，额外精力 −{{ outcome.extraEnergy }}</template><template v-if="outcome.morale">，精神 {{ outcome.morale > 0 ? '+' : '−' }}{{ Math.abs(outcome.morale) }}</template><template v-if="outcome.stress">，压力 {{ outcome.stress > 0 ? '+' : '−' }}{{ Math.abs(outcome.stress) }}</template></p></details>
          <p v-else-if="academicProgress">本专业按实际学习分钟积累学习点，各科独立提升。<template v-if="r27et1Equipped(model.state)"> 当前 R-27ET1 学习点 +25%。</template></p>
          <div class="bed-rest-options"><button v-for="{ option, quote } in studyQuotes" :key="option.id" :data-study-option="option.id" :disabled="model.busy || !!quote.blockedReason" @click="chooseStudy(option.id)"><strong>{{ option.label }}</strong><span>{{ option.minMinutes < 60 ? `${option.minMinutes}–${option.maxMinutes} 分钟` : `${option.minMinutes / 60}–${option.maxMinutes / 60} 小时` }}</span><small>常规精力消耗 {{ getStudyEnergyCost(option.minMinutes) }}–{{ getStudyEnergyCost(option.maxMinutes) }} 点<template v-if="quote.isCrossMajor">，困惑时额外消耗 3 点</template></small><small>学科提升 +{{ quote.minPoints }}–{{ quote.maxPoints }} 点 · 当前效率 {{ quote.efficiency }}%</small><small>{{ activityImpact('study', option.minMinutes, option.maxMinutes) }}</small><small v-if="quote.blockedReason">{{ quote.blockedReason }}</small></button></div>
          <p class="bed-rest-note">确认后结算一次时长与学习结果。精力须足够完成本档时长；取消不消耗。</p>
          <p v-if="studyAttempted && model.notice" class="academic-study-error" data-study-error role="alert">{{ model.notice }}<span>学习结果尚未保存，已保留科目选择，可重试。</span></p>
          <button class="bed-rest-cancel" @click="closeStudyPicker">取消</button>
        </section>
      </div>
    </div>

    <!-- Keep the one shared dock interactive while the talent tree pauses the scene. -->
    <div :inert="navigationBlocked || undefined" :aria-hidden="navigationBlocked || undefined" style="display: contents">
      <ToolDock ref="toolDock" :items="navItems" :active="activeNavId" :unread="unread" :editing="layoutEditing" @select="selectNav" />
      <span class="sr-only" role="status" aria-live="polite">{{ unread ? `手机有 ${unread} 条未读消息` : '手机没有未读消息' }}</span>
    </div>

      <!-- Keep the same reader mounted while switching between letter and history. -->
      <section v-show="activeWindow !== 'map'"
        :inert="readerBlocked || undefined" :aria-hidden="readerBlocked || undefined" class="reading-layer" data-reading-layer aria-label="小说正文"
        :class="{ 'reading-expanded': readingMode === 'expanded', 'letter-history': novelHistory && !soyoScene }"
        :style="drawerDragHeight !== null ? { height: `${drawerDragHeight}px` } : undefined">
        <div class="reading-paper">
        <button type="button" class="reading-resize-grip" aria-label="上下拖动调整正文高度" title="拖动或点击切换抽屉高度"
          @pointerdown="startDrawerDrag" @pointermove="moveDrawerDrag" @pointerup="endDrawerDrag" @pointercancel="endDrawerDrag">
          <span aria-hidden="true"></span>
        </button>

        <header v-if="novelHistory || encounterPerson || soyoScene" class="reading-heading">
          <div v-if="encounterPerson" class="encounter-caption encounter-caption-inline" data-current-encounter :data-person-id="encounterPerson.id">
            <div>
              <strong>{{ personLabel(encounterPerson) }}</strong>
              <small>{{ encounterPerson.protagonistId ? '正在当面交谈' : encounterPerson.contactId ? '熟识人物 · 当面交谈' : '正在当面交谈' }}</small>
            </div>
            <button v-if="!encounterPerson.protagonistId" type="button" :disabled="model.busy" data-encounter-contact @click="saveEncounterContact(encounterPerson.id)">{{ encounterPerson.contactId ? '手机档案' : '存入手机' }} ↗</button>
          </div>
          <div v-else class="reading-title-wrap">
            <span class="reading-caption">{{ novelHistory ? '往期记录' : model.busy ? '故事正在继续…' : '此刻的故事' }}</span>
          </div>
          <div v-if="novelHistory || soyoScene" class="reading-actions">
            <button v-if="novelHistory" type="button" aria-haspopup="dialog" @click="showReadingSettings">阅读设置</button>
            <button v-if="novelHistory" type="button" @click="setReadingMode('compact')">逐句阅读</button>
            <button type="button" class="reading-expand-desktop" :aria-label="readingMode === 'expanded' ? '恢复标准栏宽' : '加宽阅读'" @click="setReadingMode(readingMode === 'expanded' ? 'compact' : 'expanded')">{{ readingMode === 'expanded' ? '标准栏宽' : '加宽阅读' }}</button>
          </div>
        </header>

        <div v-if="!soyoScene && activityReceiptVisible && lastRoomActivity" class="room-activity-receipt" data-room-activity-receipt role="status"><ReceiptClose @dismiss="dismissActivityReceipt" /><ActivityReceiptBody :receipt="localActivityReceipt || persistedRoomReceipt" :hide-consumable-effect="localEffectSurface !== null" /></div>
        <div v-else-if="!soyoScene && activityReceiptVisible && (localActivityReceipt || persistedBookReceipt)" class="room-activity-receipt" data-local-activity-receipt role="status"><ReceiptClose @dismiss="dismissActivityReceipt" /><ActivityReceiptBody :receipt="localActivityReceipt || persistedBookReceipt" :hide-consumable-effect="localEffectSurface !== null" /></div>

        <section v-if="!soyoScene && !novelHistory && meetingPrompt" class="novel-appointment-prompt" :data-meeting-invite="meetingPrompt.id" aria-label="今日约定">
          <p>和{{ meetingPrompt.owner === currentProtagonist ? meetingPrompt.targetName : nameOf(meetingPrompt.owner) }}约在{{ meetingPrompt.day === model.state.clock.day ? '今天' : '第'+meetingPrompt.day+'天' }} {{ meetingPrompt.time }}，地点是{{ getCampusInterior(meetingPrompt.locationId)?.label ?? locations.find(place => place.id === meetingPrompt?.locationId)?.name ?? '约定地点' }}。</p>
          <div>
            <button type="button" :disabled="model.busy" @click="travelToMeeting(meetingPrompt)">前往约定地点</button>
            <button type="button" :disabled="model.busy" @click="hideMeetingPrompt(meetingPrompt.id)">稍后再说</button>
          </div>
        </section>

        <SoyoBassPractice v-if="soyoScene" :entry="soyoScene" @confirm="finishBassPractice" @close="closeBassPractice">
          <InteractionOverlay inline :model="model" :actions="actions" @met="focusComposer" />
        </SoyoBassPractice>
        <NovelDialogue ref="novelDialogue" :class="{ 'dialogue-paper': !letterHome }" v-show="!soyoScene && !novelHistory" :protagonist="nameOf(currentProtagonist)" :protagonist-id="currentProtagonist" :memory-scope="model.memoryScope"
          :recognizes-speaker="recognizesNovelSpeaker" :speaker-avatar="novelSpeakerAvatar" :read-speaker-details="readNovelSpeakerDetails" @message="id => void openContact(id)" @profile="openRelations" :invitation-pair="invitationPortraitPair"
          @focus="heldPortrait = $event"
          @invitation-focus="invitationPortraitFocus = $event"
          :stage-capacity="stageCapacity" @stage-focus="conversationStage = $event"
          :active="!soyoScene && !novelHistory" :entries="storyEntries" :auto-blocked="readingInterrupted || cleanScene"
          :busy="model.busy" :reroll-entry-id="model.rerollStoryId" :story-branches="model.mode === 'tavern'" @fork="id => actions.openShelf?.(id)" :rerolling="model.rerollingStory"
          :reroll-disabled="!!model.interaction || !!switchingLease || !!model.externalPhoneOpen"
          @reroll="id => actions.rerollStory?.(id)" @segment="novelSegment = $event"
          @history="readEarlier" @edit="beginStoryEditById" @summary="beginSummaryEditById" @switch-side="switchToOtherSide">
          <button type="button" class="reading-expand-desktop" :aria-label="readingMode === 'expanded' ? '恢复标准栏宽' : '加宽阅读'" @click="setReadingMode(readingMode === 'expanded' ? 'compact' : 'expanded')">{{ readingMode === 'expanded' ? '标准栏宽' : '加宽阅读' }}</button>
          <button type="button" class="story-appearance" aria-label="阅读设置" aria-haspopup="dialog" title="阅读设置" @click="showReadingSettings">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
            </svg><span>设置</span>
          </button>
        </NovelDialogue>

        <div v-show="!soyoScene && novelHistory" ref="storyList" class="story-list" role="log" :aria-live="followsLatest ? 'polite' : 'off'" aria-label="故事记录" :aria-busy="model.busy" @scroll="onStoryScroll">
          <article v-for="entry in storyEntries" :key="entry.id" class="story-entry dialogue-paper" :class="{ 'story-user': entry.role === 'user' }" :data-story-id="entry.id">
            <div class="story-entry-toolbar">
              <span>{{ entry.role === 'user' ? '你的行动' : '剧情回复' }}</span>
              <button type="button" class="story-edit-button" :disabled="model.busy || !!model.interaction || !!switchingLease" :aria-label="`编辑${entry.role === 'user' ? '行动' : '剧情'}消息`" @click="beginStoryEdit(entry)">编辑</button>
              <button v-if="entry.role === 'assistant' && (model.mode === 'tavern' || entry.id === model.rerollStoryId)" type="button" class="story-edit-button" data-story-reroll
                :disabled="model.busy || !!model.interaction || !!switchingLease || !!model.externalPhoneOpen"
                aria-label="重写本轮剧情并重新结算" @click="actions.rerollStory?.(entry.id)">{{ model.rerollingStory ? '重写中…' : '重写本轮' }}</button>
              <button v-if="entry.role === 'assistant' && model.mode === 'tavern'" type="button" class="story-edit-button" data-story-fork
                :disabled="model.busy" @click="actions.openShelf?.(entry.id)">开分支</button>
            </div>
            <StoryEntryContent :text="entry.text" :role="entry.role" :protagonist="nameOf(currentProtagonist)"
              :other-side-beats="entry.otherSideBeats" :return-story="entry.returnStory"
              @segment="readDialogueSegment" @switch-side="switchToOtherSide" />
            <button v-if="entry.role === 'assistant'" type="button" class="story-summary" data-story-summary
              :class="{ 'story-summary-empty': !entry.summary }"
              :disabled="model.busy || !!model.interaction || !!switchingLease"
              :aria-label="entry.summary ? '修改本轮总结' : '添加本轮总结'" @click="beginSummaryEdit(entry)">
              <span>本轮总结</span>{{ entry.summary || '暂无，点此补写' }}
            </button>
          </article>
          <p v-if="!storyEntries.length" class="empty-story">{{ currentLocation.description }} 你想从什么开始？</p>
        </div>

        <button v-if="!soyoScene && hasNewContent && novelHistory" class="new-content" @click="jumpToLatest">有新内容 <span aria-hidden="true">↓</span></button>

        <div v-show="!soyoScene" class="story-compose-row">
          <button v-if="hasHereActions" type="button" class="story-here-open" data-here-open :data-aquarium-entry="atAquarium ? '' : undefined"
            aria-haspopup="dialog" aria-label="此处互动与相邻去处" @click="openHereSheet">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3c.6 6 2.7 8.1 8 9-5.3.9-7.4 3-8 9-.6-6-2.7-8.1-8-9 5.3-.9 7.4-3 8-9ZM19 2v6m-3-3h6"/></svg>
            互动
          </button>
          <dialog v-if="!soyoScene && hasHereActions && !atAquarium" ref="hereSheet" class="story-sheet story-here-sheet" data-here-strip
            aria-label="此处互动与相邻去处" @click.self="closeHereSheet" @cancel.prevent="closeHereSheet" @wheel.stop>
            <section>
              <header><strong>{{ storyPlace }}</strong><button type="button" autofocus aria-label="关闭此处互动" @click="closeHereSheet">×</button></header>
              <div class="here-chips" @click.capture="closeOnHereChoice">
                <span v-if="atKiosk && !parcelOpening" class="fortune-reading-actions" aria-label="福运亭柜台">
                  <button type="button" class="hchip hchip-gold" data-fortune-access="ticket" :disabled="model.busy" @click="openFortuneObject('ticket')">刮刮乐</button>
                  <button type="button" class="hchip hchip-gold" data-fortune-access="sign" :disabled="model.busy" @click="openFortuneObject('sign')">签筒</button>
                </span>
                <button v-if="atRing" type="button" class="hchip hchip-shop" data-ring-entry
                  :disabled="model.busy || !!model.interaction || !!model.switchingProtagonist" @click="openWindow('ring')">
                  RiNG · {{ model.state.locationId === RING_STUDIO_ID ? '排练室' : '今晚演出' }} ↗
                </button>
                <button v-if="hereHotel" type="button" class="hchip hchip-shop" :data-hotel-entry="hereHotel.hotel.id"
                  :title="hereHotel.hotel.name + hereHotel.walk" :disabled="model.busy || !!model.interaction" @click="openHotel">{{ hereHotel.label }}<small>{{ hereHotel.detail }}</small></button>
                <button v-if="counterAvailable" type="button" class="hchip hchip-shop" data-place-counter data-counter-entry :disabled="model.busy" @click="openCounter"><span class="hchip-icon" aria-hidden="true">☕︎</span>{{ counterLabel }}<small>{{ counterVenue }}</small></button>
                <button v-if="leisureTitle" type="button" class="hchip hchip-shop" data-leisure-entry @click="openWindow('leisure')">{{ leisureTitle }}</button>
                <button v-if="currentRoom?.id === EDOGAWA" type="button" class="hchip hchip-shop" @click="openWindow('instruments')">乐器保养与改装</button>
                <button v-if="hereStore.shop" type="button" class="hchip hchip-shop" data-place-store data-store-entry :disabled="model.busy || !storeAvailable" :title="hereStore.blockedReason ?? undefined" @click="openStore"><span class="hchip-icon" aria-hidden="true">▤</span>{{ hereStore.shop.entry }}<small>{{ storeAvailable ? '货架' : '已打烊' }}</small></button>
                <button v-if="stationeryAvailable" type="button" class="hchip hchip-shop" data-stationery-entry data-place-stationery :disabled="model.busy" @click="openStationery"><span class="hchip-icon" aria-hidden="true">✒</span>逛文具店</button>
                <button v-if="bookReadingAvailable" type="button" class="hchip hchip-shop" data-place-books data-book-reading-entry :disabled="model.busy || !hereLocationStatus?.isOpen" @click="openBookReading"><span class="hchip-icon" aria-hidden="true">▤</span>选书阅读</button>

                <button v-if="model.state.locationId === 'court-hearing' && !!model.state.courtroom?.active"
                  type="button" class="hchip hchip-gold" data-court-case-open @click="openWindow('law')">⚖ 庭审案卷</button>

                <template v-for="{ person } in nearbyPeople" :key="'talk-' + person.id">
                  <button type="button" class="hchip hchip-teal" :class="{ 'hchip-facing': encounterPerson?.id === person.id }" :data-talk-person="person.id"
                    :aria-pressed="encounterPerson?.id === person.id" :disabled="model.busy"
                    :title="encounterPerson?.id === person.id ? `结束与${personLabel(person)}的交谈` : `走到${personLabel(person)}面前搭话`"
                    @click="toggleTalk(person.id)">
                    <template v-if="encounterPerson?.id === person.id">当面 · {{ personLabel(person) }}<span class="hchip-end" aria-hidden="true">×</span></template>
                    <template v-else>和{{ personLabel(person) }}聊聊</template>
                  </button>
                </template>

                <button v-if="atEstate" type="button" class="hchip hchip-gold" @click="openWindow('map')">逛庄园</button>
                <button v-for="activity in availableRoomInteractions" :key="'act-' + activity.id"
                  type="button" class="hchip" :data-place-activity="activity.id"
                  :disabled="hereActivityDisabled(activity.id)"
                  :title="hereActivityBlockedReason(activity.id) ?? activity.description"
                  @click="quickRoomActivity(activity.id)">
                  {{ courseLabel(activity) }}
                </button>

                <button v-if="homeDoor" type="button" class="hchip hchip-gold" :data-home-door="homeDoor.id" :disabled="model.busy || !!model.interaction" @click="useHomeDoor">{{ ownHomeDoor ? '开门回家' : '进门' }}</button>
                <button v-if="currentRoom?.id === LAW_OFFICE_ID" type="button" class="hchip hchip-gold" data-place-law @click="openWindow('law')">案件卷宗</button>
                <button v-if="!currentRoom && model.state.locationId === 'courthouse'" type="button" class="hchip" data-place-court-enter :disabled="model.busy || !hereLocationStatus?.isOpen" @click="enterInterior('court-hearing')">进入公开法庭</button>
                <button v-if="kitchenAvailable" type="button" class="hchip" data-place-cook :disabled="model.busy" @click="openCooking">下厨</button>

                <button v-for="{ service, quote } in hereServices" :key="'svc-' + service.id"
                  type="button" class="hchip" :data-quick-service="service.id"
                  :disabled="model.busy || (!service.reveal && !!quote.blockedReason)"
                  :title="service.reveal ? service.description : quote.blockedReason ?? service.description"
                  @click="quickLocationService(service.id)">
                  <span>{{ service.label }}</span>
                  <small v-if="!service.reveal && !quote.blockedReason && service.id === PRO200_RESELL_SERVICE_ID">¥{{ formatGameNumber(service.payout ?? 0) }}</small>
                  <small v-else-if="!service.reveal && !quote.blockedReason && service.payout">+¥{{ formatGameNumber(service.payout) }}</small>
                  <small v-else-if="!service.reveal && !quote.blockedReason && quote.price">¥{{ formatGameNumber(quote.price) }}</small>
                </button>

                <button v-for="{ service, quote } in hereTakeaways" :key="'pack-' + service.id"
                  type="button" class="hchip" :data-quick-package-service="service.id"
                  :disabled="model.busy || !!quote.blockedReason"
                  :title="quote.blockedReason ?? '打包放入背包'"
                  @click="quickPackageService(service.id)">
                  打包{{ quote.item?.name }}
                </button>

                <button v-if="nearbyTransitStop || homeTransitStop" type="button" class="hchip" data-transit-entry :disabled="model.busy" @click="openWindow('transit')">{{ nearbyTransitStop ? '公交乘车' : '前往车站' }}</button>

                <button v-for="{ place, quote } in hereAdjacent" :key="'adj-' + place.id"
                  type="button" class="hchip hchip-move" :data-adjacent-place="place.id"
                  :disabled="model.busy || !!quote.blockedReason"
                  :title="quote.blockedReason ?? `${quote.minutes} 分钟`"
                  @click="travelAdjacent(place.id)">
                  {{ place.kind === 'enter' ? '进入' : place.kind === 'exit' ? '离开至' : '去' }}{{ place.label }} ↗
                </button>
              </div>
            </section>
          </dialog>
          <form class="composer" @submit.prevent="submit">
            <label class="sr-only" for="uc-action-input">接下来，你想做什么？</label>
            <textarea id="uc-action-input" ref="composer" v-model="draft" aria-label="接下来，你想做什么？" rows="1" maxlength="2000" :placeholder="encounterPerson ? `对${personLabel(encounterPerson)}说…` : '写下行动或对白…'" @keydown.ctrl.enter.prevent="submit"></textarea>
            <button type="submit" :disabled="model.busy || !draft.trim()" :aria-label="model.busy ? '叙事中…' : '发送'">
              <svg v-if="letterHome && !model.busy" viewBox="0 0 24 24" class="uc-ic" aria-hidden="true"><path d="m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3"/></svg>
              <span :class="{ 'sr-only': letterHome && !model.busy }">{{ model.busy ? '叙事中…' : '发送' }}</span>
            </button>
          </form>
        </div>
        <p v-if="!soyoScene && composerError" class="composer-error" role="alert">{{ composerError }}</p>
        </div>
      </section>


    <div :inert="panelBlocked || undefined" :aria-hidden="panelBlocked || undefined" style="display: contents">
      <!-- Active Panel Host (Map / Phone / Route / Me / Workbenches) -->
      <section v-if="activeWindow" :key="activeWindow" class="floating-window"
        :class="{
          'phone-window': activeWindow === 'phone',
          'map-window': activeWindow === 'map',
          'notebook-expanded': ((activeWindow === 'me' && meNotebookDocked) || activeWindow === 'notebook') && notebookExpanded,
        }"
        :data-window="activeWindow" role="dialog" :aria-label="windowTitle + '窗口'">

        <template v-if="activeWindow === 'phone'">
          <div class="phone-controls" aria-label="手机显示操作">
            <button type="button" class="phone-size-toggle" :aria-label="phoneExpanded ? '缩小手机' : '放大手机'" :title="phoneExpanded ? '缩小手机' : '放大手机'" :aria-expanded="phoneExpanded" @click="togglePhoneSize"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="phoneExpanded ? 'M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5' : 'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5'" /></svg></button>
            <button type="button" aria-label="查看手机背面" title="查看背面；长按拖动旋转，双指缩放" @click="adjustPhoneView('back')"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="10" cy="6" r="1"/><circle cx="10" cy="10" r="1"/></svg></button>
            <button type="button" aria-label="手机回正" title="回到正面并恢复大小" @click="adjustPhoneView('front')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button>
            <button type="button" aria-label="关闭手机窗口" title="收起手机" @click="closeWindow()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
          </div>
          <template v-if="embeddedPhone">
            <div v-if="model.phoneLinkStatus === 'error' && model.phoneStatus !== 'error'" class="phone-sync-error" role="status"><p>{{ model.phoneLinkError }}</p><button @click="retryEmbeddedPhone">重试同步</button></div>
            <div ref="phoneSlot" class="phone-slot" data-unread-city-phone-slot :data-phone-status="model.phoneStatus" aria-label="手机应用区域" :aria-busy="model.phoneStatus === 'loading'">
              <Handset v-if="model.externalPhoneOpen && actions.phoneApi" :key="currentProtagonist" :model="model" :actions="actions" />
            </div>
          </template>
          <div v-else class="window-content">
            <WorldPanels @practice="prepareInvitationAction" panel="phone" :model="model" :actions="actions" :refresh-token="graphicsRevision" @compose="name => prepareAction(`给${name}发消息：`)" />
          </div>
        </template>

        <HomeFloorPlan v-else-if="activeWindow === 'map' && currentRoom && homeRoom(currentRoom.id) && !showStreetMap"
          :room-id="currentRoom.id" :state="model.state" :busy="model.busy || !!model.interaction || !!model.switchingProtagonist"
          :people="sceneRoster.map(({ person }) => ({ id: person.id, name: personLabel(person) }))"
          :activities="floorActivities" :can-cook="!!kitchenAvailable" @activity="quickRoomActivity" @cook="openCooking"
          :protagonist="currentProtagonist" @street="showStreetMap = true" @move="moveOnFloorPlan" @exit="exitFloorPlan" @close="closeWindow()" >
          <PickupStation v-if="!model.transitArrivals?.length"
            :model="model" :actions="actions" :place-label="storyPlace" surface="inline" :blocked="sceneBlocked" />
          <div v-if="leisureTitle" class="floor-activities">
            <button type="button" data-room-service :disabled="model.busy" @click="openWindow('leisure')">{{ leisureTitle }} ↗</button>
          </div>
          <HotelDesk v-if="hereHotel?.inside" :model="model" :actions="actions" :hotel="hereHotel.hotel" @move="moveOnFloorPlan" />
          <CampusLife :state="model.state" @write="prepareAction" @schedule="openWindow('schedule')" />
          <div v-if="counterAvailable" class="floor-activities">
            <button type="button" data-floor-counter :disabled="model.busy" @click="openCounter">{{ counterLabel }} · {{ counterVenue }}</button>
          </div>
        </HomeFloorPlan>

        <template v-else-if="activeWindow === 'map'">
          <button v-if="currentRoom && homeRoom(currentRoom.id)" class="floor-return" type="button" @click="showStreetMap = false">返回室内地图</button>
          <MapView @estate-activity="quickRoomActivity" :model="model" :actions="actions" :view-memory="mapBrowseMemory" :refresh-token="graphicsRevision" closable
            @travelled="mapTravelled" @close="closeWindow()" @transit="openWindow('transit')" @hotel="openHotel" />
        </template>

        <RoutePanel v-else-if="activeWindow === 'route'"
          :model="model" :actions="actions"
          @close="closeWindow()" />

        <MePanel @practice="prepareInvitationAction" v-else-if="activeWindow === 'me'" :key="currentProtagonist"
          :model="model" :actions="actions"
          :initial-tab="meInitialTab" :initial-note-view="meInitialNoteView" :tab-nonce="meTabNonce"
          :notebook-expanded="notebookExpanded"
          :place-label="currentRoom ? currentRoom.label : homeDoor ? residentialDoorLabel(homeDoor) : currentLocation.name"
          :local-time="time" :weather-label="weatherLabel" :playable-cast="playableCast"
          :switching-locked="model.busy || !!model.interaction || !!switchingLease || !!pendingCourtSwitch"
          :can-import-persona="!model.state.protagonists?.customProfile"
          :nearby-person-ids="nearbyPeople.flatMap(({ person }) => [person.id, person.contactId ?? ''])"
          @close="closeWindow()"
          @talents="openTalents"
          @settings="openMeModelSettings"
          @switch-protagonist="requestProtagonistSwitch"
          @import-persona="readCustomPersona"
          @phone="openWindow('phone')"
          @stock="code => openStockWorkbench(code ?? '')"
          @notebook="openWindow('notebook')"
          @tab-change="meActiveTab = $event"
          @notebook-mode-change="onMeNotebookModeChange"
          @toggle-notebook-expand="notebookExpanded = !notebookExpanded"
          @idcard="openIdentityCard"
          @relations="openRelations"
          @store="openStore"
          @transit="openWindow('transit')"
          @travelled="mapTravelled"
          @compose-invitation="prepareInvitationAction"
          @travel-invitation="travelFromInvitationBook" />

        <template v-else>
          <header class="window-heading" @pointerdown="startWindowDrag" @pointermove="moveWindow" @pointerup="endWindowDrag" @pointercancel="endWindowDrag">
            <h1 :tabindex="activeWindow === 'fortune' ? -1 : undefined">{{ windowTitle }}</h1>
            <button type="button" :aria-label="'关闭' + windowTitle + '窗口'" @click="closeWindow()"><span aria-hidden="true">×</span></button>
          </header>
          <RingStage v-if="activeWindow === 'ring' && atRing" :model="model" :actions="actions" @more="openWindow('location')" />
          <div v-else-if="activeWindow === 'settings'" class="window-content">
            <Live2dPackSettings />
            <div class="me-kv">
              <span class="k">信纸与对白</span>
              <button type="button" class="fp-btn-line" aria-haspopup="dialog" @click="showReadingSettings">阅读设置</button>
            </div>
            <StoryEngineSettings :memory-scope="model.memoryScope || ''" />
            <div class="me-card" style="margin-top:14px">
              <div class="me-kv">
                <span class="k">自由拖拽界面模块</span>
                <button type="button" class="fp-btn-line" :aria-pressed="layoutEditing" @click="toggleLayoutEditing">{{ layoutEditing ? '完成调整' : '开始调整' }}</button>
              </div>
              <div class="me-kv">
                <span class="k">恢复默认界面排布</span>
                <button type="button" class="fp-btn-line" @click="resetLayout">恢复默认</button>
              </div>
            </div>
          </div>
          <div v-else-if="activeWindow === 'transit'" class="window-content"><TransitPanel :model="model" :stop="nearbyTransitStop" :approach-stop="homeTransitStop" @ride="takeTransit" @approach="approachTransitStop" /></div>
          <div v-else-if="activeWindow === 'notebook'" class="window-content"><NotebookPanel :model="model" :actions="actions" :expanded="notebookExpanded" @toggle-expand="notebookExpanded = !notebookExpanded" /></div>
          <div v-else-if="activeWindow === 'law'" class="window-content"><LawCareerPanel :model="model" :actions="actions" @close="closeWindow(false)" /></div>
          <div v-else-if="activeWindow === 'leisure'" class="window-content uc-leisure-view">
            <LeisurePanel v-if="leisureTitle" :key="model.state.locationId + currentProtagonist" :model="model" :actions="actions"
              @write="prepareInvitationAction" @invitations="openWindow('invitations')" />
            <p v-else>已离开活动地点。</p>
          </div>
          <div v-else-if="activeWindow === 'instruments'" class="window-content"><InstrumentBench :model="model" :actions="actions" /></div>
          <div v-else-if="activeWindow === 'store'" class="window-content"><ConvenienceStore :model="model" :actions="actions" @encounter="sceneEncounter" @instruments="openWindow('instruments')" /></div>
          <div v-else-if="activeWindow === 'counter'" class="window-content"><FoodCounter :model="model" :actions="actions" :resume="heldTable" @resumed="heldTable = undefined" @minimize="closeWindow()" @share="shareTable" :receipt="activityReceiptVisible ? localActivityReceipt : null" @receipt="showCounterReceipt" @dismiss="dismissActivityReceipt" /></div>
          <div v-else-if="activeWindow === 'stationery'" class="window-content"><StationeryStore :model="model" :actions="actions" /></div>
          <div v-else-if="activeWindow === 'idcard'" class="window-content"><IdentityCardPanel :model="model" :actions="actions" :initial-person-id="activeIdentityPersonId" /></div>
          <div v-else-if="activeWindow === 'relations'" class="window-content"><PersonRelationsPanel :model="model" :actions="actions" :initial-person-id="activeIdentityPersonId || undefined" @fill-composer="text => { closeWindow(false); void prepareAction(text); }" @close-panel="closeWindow()" @open-social-panel="openWindow('location')" /></div>
          <div v-else-if="activeWindow === 'fortune' && atKiosk" class="window-content"><FortuneKioskPanel :model="model" :actions="actions" :mode="fortuneObject" /></div>
          <div v-else-if="activeWindow === 'location'" class="window-content" :class="{ 'aquarium-floor': atAquarium }">
            <SunshineAquarium v-if="atAquarium" :key="JSON.stringify([model.memoryScope, currentProtagonist])"
              :model="model" :time="time" :activities="floorActivities" :adjacent="hereAdjacent"
              :receipt="activityReceiptVisible ? localActivityReceipt : null" @dismiss="dismissActivityReceipt"
              @service="quickLocationService" @activity="quickRoomActivity" @counter="openCounter" @map="openWindow('map')" @travel="travelAdjacent" />
            <PickupStation v-if="!model.transitArrivals?.length"
              :model="model" :actions="actions" :place-label="storyPlace" surface="inline" :blocked="sceneBlocked" />
            <CampusLife :state="model.state" @write="prepareAction" @schedule="openWindow('schedule')" />
            <PlaceActions @leisure="openWindow('leisure')" v-if="!atAquarium" :model="model" catalog @hotel="openHotel" @home-door="useHomeDoor" @enter="enterInterior" @law="openWindow('law')" @travel="travelAdjacent" @service="quickLocationService" @package="quickPackageService" @activity="quickRoomActivity" @store="openStore" @counter="openCounter" @stationery="openStationery" @books="openBookReading" @map="openWindow('map')" @cook="openCooking" />
            <section class="nearby-people" data-nearby-people>
              <h2>同地人物</h2><p v-if="!locationPeople.length">此刻这里没有其他人。</p>
              <template v-for="({person, kind, canTalk}, index) in locationPeople" :key="person.id">
                <h3 v-if="index === 0 || kind !== locationPeople[index - 1]?.kind">{{ kind === 'person' ? '人物' : '过往行人' }}</h3>
                <div :data-visible-person="person.id" :data-person-kind="kind">
                  <span><strong>{{ personLabel(person) }}</strong><small>{{ canTalk ? '同在此地' : '不在此地' }} · {{ person.contactId ? person.description : person.identity }}</small></span>
                  <button :disabled="model.busy || !canTalk" :data-talk-person="person.id"
                    :aria-pressed="atAquarium ? encounterPerson?.id === person.id : undefined"
                    @click="atAquarium ? toggleTalk(person.id) : sceneEncounter(person.id)">{{ atAquarium && encounterPerson?.id === person.id ? '结束交谈' : '交流' }}</button>
                  <button v-if="canTalk && person.id !== MYSTERY_VISITOR_ID && person.id !== SECOND_MYSTERY_VISITOR_ID" :disabled="model.busy" :data-idcard-person="person.id" @click="openIdentityCard(person.id)">证件</button>
                  <button v-if="canTalk && !person.protagonistId && person.id !== MYSTERY_VISITOR_ID && person.id !== SECOND_MYSTERY_VISITOR_ID" :disabled="model.busy" :data-save-person="person.id" @click="saveEncounterContact(person.id)">{{ person.contactId ? '档案' : '建档' }}</button>
                </div>
              </template>
            </section>
            <div v-if="!atAquarium && activityReceiptVisible && localActivityReceipt" class="location-service-receipt" role="status" data-quick-service-receipt><ReceiptClose @dismiss="dismissActivityReceipt" /><ActivityReceiptBody :receipt="localActivityReceipt" :hide-consumable-effect="localEffectSurface !== 'location'" /></div>
            <LocationServices @leisure="openWindow('leisure')" v-if="!atAquarium" @instruments="openWindow('instruments')" :model="model" :actions="actions" @home-door="useHomeDoor" @enter="enterInterior" @law="openWindow('law')" @map="openWindow('map')" @store="openStore" @counter="openCounter" @stationery="openStationery" @books="openBookReading" @activities="openLocationActivities" />
          </div>
          <div v-else-if="activeWindow === 'schedule' || activeWindow === 'status' || activeWindow === 'abilities' || activeWindow === 'society'" class="window-content">
            <WorldPanels @practice="prepareInvitationAction" :panel="activeWindow" :model="model" :actions="actions" :refresh-token="graphicsRevision" @travelled="mapTravelled" @compose="name => prepareAction(`给${name}发消息：`)" @invitations="openWindow('invitations')" @transit="openWindow('transit')" @store="openStore" @inventory="openWindow('inventory')" @phone="openWindow('phone')" @stock="openStockWorkbench" />
          </div>
        </template>
      </section>
    </div>
    <ProtagonistSwitchOverlay v-if="switchingLease" ref="switchOverlay" :lease="switchingLease" :target-label="nameOf(switchingLease.target.protagonist)" :hour="model.state.clock.hour" @finished="switchingLease = null; nextTick(() => shell?.querySelector<HTMLElement>('[data-protagonist-select]')?.focus({ preventScroll: true }))" @exit="actions.exit()" />
    <div v-if="mysteryDialog" class="mystery-visitor-mask" data-mystery-visitor-dialog role="dialog" aria-modal="true" :aria-label="mysterySpeaker">
      <section class="mystery-visitor-panel">
        <img :src="mysteryDialog === 'second' ? secondMysteryVisitorPortrait : mysteryVisitorPortrait" :alt="mysterySpeaker" draggable="false" />
        <div class="mystery-visitor-copy">
          <small>偶遇</small>
          <h2>{{ mysterySpeaker }}</h2>
          <p class="dialogue-paper"><StoryText :speaker="mysterySpeaker" :text="mysteryGiftClaimed && !mysteryGiftReceipt ? '“又见面了。最近过得怎么样？”'
            : mysteryDialog === 'second' ? '“Max 20x、KYC、Last Decision。今天它们是你的了。”' : '“我这里有一些特别的东西。你愿意收下吗？”'" /></p>
          <p v-if="mysteryGiftReceipt" data-mystery-gift-receipt role="status">{{ mysteryGiftReceipt }}</p>
          <div class="mystery-visitor-actions">
            <button v-if="!mysteryGiftReceipt && !mysteryGiftClaimed" type="button" data-claim-mystery-gift :disabled="model.busy" @click="claimMysteryGift">收下礼物</button>
            <button v-if="mysteryGiftReceipt" type="button" @click="mysteryDialog=null; openWindow('inventory')">查看背包</button>
            <button type="button" data-close-mystery-visitor @click="mysteryDialog=null">{{ mysteryGiftReceipt ? '离开' : '暂时告别' }}</button>
          </div>
        </div>
      </section>
    </div>
    <div v-if="personaReview" class="story-editor-mask" @click.self="personaReview = null">
      <section class="story-editor" role="dialog" aria-modal="true" aria-label="新增自定义主角">
        <header><strong>{{ personaReview.name.trim() || '新增第五位主角' }}</strong><button type="button" aria-label="关闭" @click="personaReview = null">×</button></header>
        <input v-model="personaReview.name" type="text" maxlength="40" placeholder="输入自定义主角姓名（必填）" aria-label="自定义主角姓名" />
        <textarea v-model="personaReview.description" aria-label="角色设定" placeholder="输入人物外观、性格与背景设定（选填；酒馆环境下会自动预填当前 Persona）" rows="6"></textarea>
        <footer><span>新增主角 · 神田川沿岸的单身公寓</span>
          <button type="button" @click="personaReview = null">取消</button>
          <button type="button" class="story-editor-save" :disabled="model.busy || !personaReview.name.trim()" @click="confirmCustomPersona">加入当前存档</button>
        </footer>
      </section>
    </div>
    <div v-if="editingStoryId" class="story-editor-mask" data-story-editor @click.self="cancelStoryEdit">
      <section class="story-editor-dialog" role="dialog" aria-modal="true" aria-label="编辑剧情消息" @keydown.ctrl.enter.prevent="saveStoryEdit">
        <header><h2>编辑{{ editingStoryRole === 'user' ? '你的行动' : '剧情回复' }}</h2><button type="button" aria-label="关闭剧情编辑" @click="cancelStoryEdit">×</button></header>
        <label for="uc-story-edit-input">正文</label>
        <textarea id="uc-story-edit-input" data-story-edit-input v-model="editingStoryDraft"
          :maxlength="editingStoryRole === 'user' ? 2000 : 6000" rows="10"
          aria-label="编辑剧情正文"></textarea>
        <p class="story-editor-advice">修改仅影响这条消息的文字。已经发生的事情及其他记录会保留原样。</p>
        <p v-if="editingStoryError" class="story-editor-error" role="alert">{{ editingStoryError }}</p>
        <footer><span>{{ editingStoryDraft.length }} / {{ editingStoryRole === 'user' ? 2000 : 6000 }} 字</span><button type="button" @click="cancelStoryEdit">取消</button><button type="button" class="story-editor-save" :disabled="model.busy || !editingStoryDraft.trim()" @click="saveStoryEdit">保存修改</button></footer>
      </section>
    </div>
    <div v-if="editingSummaryId" class="story-editor-mask" data-summary-editor @click.self="cancelSummaryEdit">
      <section class="story-editor-dialog story-summary-dialog" role="dialog" aria-modal="true" aria-label="本轮总结" @keydown.ctrl.enter.prevent="saveSummaryEdit">
        <header><h2>本轮总结</h2><button type="button" aria-label="关闭本轮总结" @click="cancelSummaryEdit">×</button></header>
        <label for="uc-summary-edit-input">总结</label>
        <textarea id="uc-summary-edit-input" data-summary-edit-input v-model="editingSummaryDraft"
          :maxlength="TURN_SUMMARY_LIMIT" rows="4" aria-label="编辑本轮总结"></textarea>
        <p class="story-editor-advice">按“时间地点｜做了什么｜人物与对话｜变化｜待办”记下这一轮，后续剧情会参照它接续。改动不影响正文和已经发生的事；留空保存即清除。</p>
        <p v-if="editingSummaryError" class="story-editor-error" role="alert">{{ editingSummaryError }}</p>
        <footer><span>{{ editingSummaryDraft.length }} / {{ TURN_SUMMARY_LIMIT }} 字</span><button type="button" @click="cancelSummaryEdit">取消</button><button type="button" class="story-editor-save" data-summary-save :disabled="model.busy || editingSummaryDraft.trim() === editingSummaryOriginal" @click="saveSummaryEdit">保存总结</button></footer>
      </section>
    </div>
    <BedSleep v-if="bedRestPicker" :key="bedRestPicker" :room-id="bedRestPicker" :model="model" :actions="actions"
      @close="closeBedRestPicker" @settled="recordBedRest" />
    <InteractionOverlay v-else-if="soyoScene?.phase !== 'playing' && !model.interaction?.tableSettlement" :model="model" :actions="actions" @met="focusComposer" />
    <TransitArrival v-if="model.transitArrivals?.length && !model.interaction && !switchingLease"
      :key="model.transitArrivals[0].id" :state="model.state" :journey="model.transitArrivals[0].journey" @finished="model.transitArrivals?.shift()" />
    <RejectedReplyEditor :model="model" :actions="actions" />
    <ParcelOpening v-if="enrollmentDesk" :key="enrollmentDesk.kind === 'parcel' ? 'parcel' : currentProtagonist"
      :desk="enrollmentDesk" :model="model" :actions="actions" />
    <ReadingSettings ref="readingSettings" :session-only="sessionOnly" />
    <TalentTree v-if="talentsOpen && !enrollmentDesk" :key="currentProtagonist" :model="model" :actions="actions"
      @close="closeTalents" @compose="text => { talentsOpen = false; void prepareAction(text); }" />
    <DebugPanel v-if="debugOpen" :model="model" :actions="actions" @close="debugOpen = false" @open-map="debugOpen = false; openWindow('map')" />
    <PhonePerspectiveReader v-if="phonePerspective" :key="phonePerspective.entry.id + ':' + model.phoneSceneJump?.token"
      :entry="phonePerspective.entry" :viewpoint="phonePerspective.viewpoint" :stage="phonePerspective.stage" :state="model.state" :memory-scope="model.memoryScope" :letter-home="letterHome" @close="closePhonePerspective" />
  </div>
</template>





