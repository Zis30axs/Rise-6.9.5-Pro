import { ucPair, ucSame, ucReplay, ucCheckpoint, ucTextReply, ucLabel, ucLegacyContext, type Snapshot } from '../runtime/save-slots.js';
import { STORY_STEP_KEY } from '../runtime/story-reroll';
import { ucShowShelf } from './save-panel.js';
import shelfCss from './save-panel.css?inline';
import { activeEnrollmentDesk, reduceParcelOpening } from '../runtime/parcel-opening';
import { isReplyOnlyNetworkAccount, isVerifiedIssuer } from '../runtime/network-identities';
import { readWeekDraft, WEEK_SKIP_SYSTEM, weekContext, weekWindow, type WeekSkipPreview } from '../runtime/week-skip';
import {parsePeekDraft} from './phone/peek-draft';
import {continueNpcPeekPages} from '../runtime/npc-peek-pages';
import {demoPeekPages} from './phone/demo-peek';
import { readShortVideos, SHORT_VIDEO_TEMPLATE } from '../runtime/short-video-feed';
import { shortVideoContext } from '../runtime/short-video-context';
import {parseNetworkDrafts} from '../runtime/network-feed';
import {networkPhotoLabels, sceneryPhotoLabels} from '../runtime/network-media';
import { bandInvitationForMessage, applyBandReply } from '../runtime/livehouse';
import { activeProtagonist, enabledProtagonists, gameMinute, protagonistName, protagonistNames } from '../runtime/protagonist-world';
import { createProtagonistSwitchController } from './protagonist-switch';
import { createWorldPhoneApi } from './world-phone';
import { applyNpcPhoneReply, groupUnread, npcReplySource } from '../runtime/npc-phone';
import { applyPhoneReply } from '../runtime/protagonist-world';
import { applySocialInvitationReply } from '../runtime/natural-interactions';
import { withOptionalPhoneReplyScene } from '../runtime/phone-scene';
import { createApp, reactive, watch, toRaw, type App as VueApp } from 'vue';
import App from './App.vue';
import css from './shell.css?inline';
import { acknowledgePhoneRead, commitWeekSkip, locations, parseState, reduceState } from '../runtime/model';
import { notebookPageFromDraft, writeNotebook, clipScrapArtifactToNotebook } from '../runtime/notebook';
import { makeStoryCheckpoint, type StoryTurnCheckpoint } from '../runtime/story-reroll';
import { editStoryEntry as editSavedStoryEntry, editStorySummary as editSavedStorySummary } from '../runtime/story-editor';
import type { Bridge, GeneratedStory, InteractionOptions, TransitJourney, ShellActions, ShellModel, WorldAction, WorldState } from './types';
import { unreadByContact } from './phone/inbox';
import { peekHistory } from './phone/phone-history';
import { errorMessage as message } from './error-message';
import { validateContactProfileDraft } from '../runtime/characters';
import { isStreetTrip, playTravel } from './travel-art/shots';
import { diningMenu, teaRoomDishes } from '../runtime/dining';
import { afterTableBite, tableSeat } from './dining-order';
import { retireFinishedMeal } from '../runtime/table-meal';
import { consumableEffectForService, consumableEffectForRoomActivity, isMealInteraction, MEAL_PLAYBACK_MS } from './consumable-effect';
import { planMeeting, sightingStops, SIGHTING_MS, type Sighting } from './travel-art/encounters';
import type { Slot } from './travel-art/residents';
import { arrivalsAfterSave, movement, storyWithTravel, type TripViews } from './travel-art/receipts';
import { newTransitJourneys, interactionLabel, INTERACTION_DURATION_MS, INTERACTION_EVENT_PROBABILITY, isGameplayInteraction, mergeInteractionReceipts } from './interaction-controller';
import { canCheckInteractionEvent, recordInteractionEventCheck } from '../runtime/interaction-event-rate';
import { hotelForRoom } from '../runtime/hotels';
import { hotelForService } from '../runtime/lodging';
import { stageAutonomousSms, applyAutonomousSms } from '../runtime/autonomous-sms';
import { dismissMargoCafeOffer, getMargoCafeOffer, stageMargoCafeOffer, type MargoCafeOffer } from '../runtime/margo-cafe';
import { RejectedReplyError, checkPhoneText, replySource, type ReplySource } from '../runtime/rejected-reply';

export interface ShellHandle {
  dispose(reason?: string): void;
  model: ShellModel;
  actions: ShellActions;
}

/** The native chat DOM is covered, never removed or replaced. */
export function mountShell(
  hostWindow: Window,
  ownerWindow: Window,
  bridge: Bridge,
  onExit: (reason: string) => void,
): ShellHandle {
  const doc = hostWindow.document;
  const session = bridge.session();
  if (!session) throw new Error('请先打开《未读之城》的单人聊天。');
  // Load and validate before touching native UI, including overflow and focus.
  const state = bridge.load();
  const previousFocus = doc.activeElement as HTMLElement | null;
  const previousOverflow = doc.body.style.getPropertyValue('overflow');
  const previousPriority = doc.body.style.getPropertyPriority('overflow');
  const ownerFrame = ownerWindow === hostWindow ? null : ownerWindow.frameElement;
  const host = doc.createElement('div');
  host.setAttribute('data-unread-city-root', '');
  host.setAttribute('role', 'dialog');
  host.setAttribute('aria-label', '未读之城沉浸界面');
  host.setAttribute('aria-modal', 'true');
  host.style.cssText = 'position:fixed;inset:0;height:100dvh;z-index:2147483000;isolation:isolate;';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = css + shelfCss;
  const mount = doc.createElement('div');
  mount.id = 'unread-city-app';
  shadow.append(style, mount);


  const model = reactive<ShellModel>({ mode: bridge.kind, memoryScope: session, state, busy: false, phoneReplyFor: null, interaction: null, notice: '', connection: bridge.label, externalPhoneAvailable: true, externalPhoneOpen: false, phoneStatus: 'ready', phoneError: '', phoneSource: 'native', phoneLinkStatus: 'ready', phoneLinkError: '', phoneUnread: 0, phoneContactUnread: [], notebookRevision: 0, rejectedReply: null });
  let app: VueApp | undefined;
  let dead = false;
  let epoch = 0;
  let stopSession: (() => void) | undefined;
  let timer: number | undefined;
  let smsTimer: number | undefined;
  let smsWorking = false;
  // A completed model decision is retained through failed writes. Retrying local
  // persistence must not repeatedly spend a model call or change the proposed SMS.
  let smsResult: { id: string; text: string | null } | undefined;
  let observer: MutationObserver | undefined;
  let appliedOverflowPriority: string | undefined;
  let phoneAnchor: HTMLElement | undefined;
  let phoneSequence = 0;
  let phoneCommandId = 0;
  let dismissOverlay: (() => boolean) | undefined;
  let profileRequest: number | undefined;
  const storyIdPrefix = `story-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  let storySequence = 0;
  const storyId = () => globalThis.crypto?.randomUUID?.() ?? `${storyIdPrefix}-${++storySequence}`;
  interface PendingInteraction {
    request: number;
    action: WorldAction;
    label: string;
    original: WorldState;
    prepared: WorldState;
    eventState?: WorldState;
    eventTrips?: TripViews;
    eventIds?: { userId: string; assistantId: string };
    cafeOffer?: MargoCafeOffer;
    journey?: TransitJourney;
    displayedRideIds: string[];
    stop?: { person: Sighting; remainingMs: number; faced?: WorldState };
    stopPlayback?: () => void;
    arrival: WorldState;
    hasEvent: boolean;
    tableSeat?: string;
    skipTravel?: boolean;
    declinedMeeting?: boolean;
    timer?: number;
    working: boolean;
    resolve(result: boolean): void;
  }
  let pendingInteraction: PendingInteraction | undefined;

  /** The player gave up on a refused reply; the message is the last refusal reason. */
  class ReplyEditClosed extends Error { override name = 'ReplyEditClosed'; }
  /** The world moved on (chat switched, phone closed…). Never offered for editing; empty message = silent. */
  class StaleReply extends Error { override name = 'StaleReply'; }
  const STORY_TEMPLATE = '<story>\n\n</story>';
  /** At most one refused reply is open at a time. */
  let rejected: { attempt(text: string): Promise<void>; dismiss(): void } | undefined;
  function closeRejected() {
    const entry = rejected;
    rejected = undefined;
    model.rejectedReply = null;
    entry?.dismiss();
  }
  /** Show a refused reply and wait until a corrected version passes `attempt`, or the player gives up. */
  function reviseReply<T>(title: string, raw: string, reason: string, template: string, attempt: (text: string) => T | Promise<T>): Promise<T> {
    closeRejected();
    return new Promise<T>((resolve, reject) => {
      let lastReason = reason;
      rejected = {
        async attempt(text) {
          try { const value: unknown = await attempt(text); resolve(value as T); }
          catch (error) {
            if (error instanceof StaleReply) reject(error);
            else lastReason = message(error);
            throw error;
          }
        },
        dismiss() { reject(new ReplyEditClosed(lastReason)); },
      };
      model.rejectedReply = { title, reason, text: raw.trim() ? raw : template, scratch: !raw.trim(), working: false };
    });
  }
  /**
   * Request a model reply and settle it with `use`. When the bridge's parser or
   * any check in `use` refuses it, the player may edit the original text; the
   * edit goes through the bridge's same parser and the same `use`, unchanged.
   */
  async function settleReply<R, T>(title: string, template: string, live: () => boolean,
    request: () => Promise<R>, use: (reply: R) => T | Promise<T>): Promise<T> {
    let reply: R;
    try { reply = await request(); }
    catch (error) {
      if (!(error instanceof RejectedReplyError) || !live()) throw error;
      const source = error as RejectedReplyError<R>;
      return reviseReply(title, source.raw, message(error), template, text => use(source.reparse(text)));
    }
    try { return await use(reply); }
    catch (error) {
      const source: ReplySource<R> | undefined = typeof reply === 'string'
        ? { raw: reply, reparse: text => checkPhoneText(text) as R } : replySource(reply);
      if (!source || error instanceof StaleReply || !live()) throw error;
      return reviseReply(title, source.raw, message(error), template, text => use(source.reparse(text)));
    }
  }

  function dispose(reason = '已恢复原生界面。') {
    if (dead) return;
    dead = true; epoch++;
    const cleanups = [
      () => closeRejected(),
      () => protagonistSwitch.release(),
      () => cancelInteraction(),
      () => stopBadges(),
      () => stopTableSeat(),
      () => closePhone(),
      () => { dismissOverlay = undefined; },
      () => stopSession?.(),
      () => bridge.cancel(),
      () => bridge.dispose(),
      () => app?.unmount(),
      () => observer?.disconnect(),
      () => timer !== undefined && hostWindow.clearInterval(timer),
      () => smsTimer !== undefined && hostWindow.clearInterval(smsTimer),
      () => doc.removeEventListener('keydown', keydown, true),
      () => doc.removeEventListener('focusin', focusin, true),
      () => ownerWindow.removeEventListener('pagehide', pagehide),
      () => host.remove(),
    ];
    for (const cleanup of cleanups) {
      try { cleanup(); } catch (error) { console.error('[UnreadCity] cleanup', error); }
    }
    // Do not overwrite an overflow change another extension made after mounting.
    if (appliedOverflowPriority !== undefined && doc.body.style.getPropertyValue('overflow') === 'hidden' && doc.body.style.getPropertyPriority('overflow') === appliedOverflowPriority) {
      if (previousOverflow) doc.body.style.setProperty('overflow', previousOverflow, previousPriority);
      else doc.body.style.removeProperty('overflow');
    }
    try {
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    } catch { /* A native element may become non-focusable while exiting. */ }
    onExit(reason);
  }

  const stillCurrent = (request: number) => !dead && epoch === request && bridge.session() === session;
  const snapshot = () => parseState(toRaw(model.state));
  function publishSavedState(before: WorldState, saved: WorldState, displayedRideIds: readonly string[] = [], trips?: TripViews) {
    model.state = saved;
    const arrivals = arrivalsAfterSave(before, saved, displayedRideIds, trips);
    if (arrivals.length) (model.transitArrivals ??= []).push(...arrivals);
  }
  const hotelAction = (state: WorldState, action: WorldAction): boolean =>
    (action.type === 'location_service' && !!hotelForService(action.serviceId))
    || (action.type === 'enter_interior' && !!hotelForRoom(action.roomId))
    || (action.type === 'novel_travel' && !!hotelForRoom(action.locationId))
    || (!!hotelForRoom(state.locationId) && ['novel_travel', 'leave_interior', 'interior_rest', 'interior_interact'].includes(action.type));
  function saveWithSms(next: WorldState, displayedRideIds: readonly string[] = [], localOnly = false, trips?: TripViews, orderPickup = false, dining = false): WorldState {
    const before = snapshot();
    // Retire a stale SMS ticket without reserving generation during a self-contained action.
    const prepared = stageAutonomousSms(localOnly ? next : before, next);
    bridge.save(prepared, orderPickup ? { orderPickup: true } : dining ? { dining: true } : undefined);
    publishSavedState(before, prepared, displayedRideIds, trips);
    return prepared;
  }
  function loadStoryCheckpoint(): StoryTurnCheckpoint | null {
    try { return bridge.loadStoryCheckpoint?.() ?? null; } catch { return null; }
  }
  function projectStoryNotebooks() {
    void bridge.drainStoryNotebooks?.().then(changed => {
      if (changed && !dead && bridge.session() === session) model.notebookRevision = (model.notebookRevision ?? 0) + 1;
    }).catch(() => { /* Durable queue will retry on the next save or notebook open. */ });
  }

  /** Never compete with the main generation. A persisted reservation survives busy turns. */
  async function tickAutonomousSms() {
    // Defer starting an automatic request while away. A request already in flight
    // belongs to its chat and ticket even if the player switches tabs.
    if (smsWorking || dead || doc.hidden || shadow.querySelector('[data-uc-shelf]') || activeEnrollmentDesk(model.state) || model.busy || model.switchingProtagonist || pendingInteraction || bridge.session() !== session) return;
    // No queued SMS: the idle timer must not parse/copy four protagonists and their history.
    if (!model.state.autonomousSms?.pending) { smsResult = undefined; return; }
    const initial = snapshot();
    const task = initial.autonomousSms!.pending!;
    if (task.at !== gameMinute(initial) || task.owner !== activeProtagonist(initial)) {
      smsResult = undefined;
      try {
        const retired = stageAutonomousSms(initial, initial);
        bridge.save(retired); model.state = retired;
      } catch { /* Retry only local retirement, never generate from stale context. */ }
      return;
    }
    if (smsResult?.id !== task.id) smsResult = undefined;
    smsWorking = true;
    const request = ++epoch;
    // Keep the main UI responsive. A player generation preempts this request.
    // If a completed decision cannot be saved, later ticks only retry the write.
    try {
      if (!smsResult) {
        try {
          const reply = await bridge.generate('', snapshot(), { kind: 'autonomous_sms', ticketId: task.id });
          if (!stillCurrent(request)) return;
          if (reply.text || reply.phoneMessages.length || reply.worldActions?.length || reply.contactRequests?.length || reply.weeklySummary || reply.bandDecision || reply.phoneDecision ||
              reply.autonomousSmsText !== null && typeof reply.autonomousSmsText !== 'string') throw new Error('主动短信子任务包含了额外内容');
          smsResult = { id: task.id, text: reply.autonomousSmsText };
        } catch {
          // A failed background call is silent. Persist its completed decision so
          // a broken provider cannot trap the player in automatic model retries.
          if (!stillCurrent(request)) return;
          smsResult = { id: task.id, text: null };
        }
      }
      if (!stillCurrent(request)) return;
      const current = snapshot();
      // Game-time advancement and protagonist switches can retire the ticket
      // while the low-priority request is in flight. Never apply it to a new one.
      if (current.autonomousSms?.pending?.id !== task.id) { smsResult = undefined; return; }
      const next = applyAutonomousSms(current, task.id, smsResult.text);
      bridge.save(next);
      model.state = next;
      smsResult = undefined;
      worldPhone.notify();
    } catch {
      // No inbox, notification or canonical thread is published before the write.
      // Keep the decision cached until a later tick can save it successfully.
    } finally {
      smsWorking = false;
    }
  }
  const currentInteraction = (pending: PendingInteraction) => pendingInteraction === pending && stillCurrent(pending.request)
    && (pending.tableSeat===undefined || pending.tableSeat===tableSeat(model));
  // Flush after a successful commit has retired its own pending ticket. A different table can never reuse a held event.
  const stopTableSeat = watch(() => tableSeat(model), seat => {
    if (pendingInteraction?.tableSeat !== undefined && pendingInteraction.tableSeat !== seat) cancelInteraction();
  });
  function clearInteractionTimer(pending: PendingInteraction) {
    pending.stopPlayback?.();
    pending.stopPlayback = undefined;
    if (pending.timer !== undefined) hostWindow.clearInterval(pending.timer);
    pending.timer = undefined;
  }
  function cancelInteraction() {
    const pending = pendingInteraction;
    if (!pending) return;
    pendingInteraction = undefined;
    clearInteractionTimer(pending);
    epoch++;
    if (model.interaction?.phase === 'generating') {
      try { bridge.cancel(); } catch { /* Recovery must not depend on generation cancellation. */ }
    }
    model.interaction = null; model.busy = false;
    pending.resolve(false);
  }
  function interactionFailure(pending: PendingInteraction, error: unknown) {
    if (!currentInteraction(pending)) return;
    clearInteractionTimer(pending);
    pending.working = false;
    const errorText = message(error);
    model.interaction = { phase: 'error', label: pending.label, journey: pending.journey, progress: 75, error: errorText, detail: pending.cafeOffer?.preview,
      tableSettlement: !!pending.tableSeat, tableEvent: pending.hasEvent };
    model.notice = errorText;
  }
  function publishInteraction(pending: PendingInteraction, next: WorldState, trips?: TripViews) {
    if (!currentInteraction(pending)) return;
    const a = pending.action;
    const dining = a.type === 'location_service' ? diningMenu.has(a.serviceId)
      : a.type === 'interior_interact' ? teaRoomDishes(a.interactionId)
        : a.type === 'pack_service' || (a.type === 'buy_item' && a.itemId.startsWith('cafe-'));
    saveWithSms(next, pending.displayedRideIds, hotelAction(pending.original, a), trips, false, dining);
    clearInteractionTimer(pending);
    pendingInteraction = undefined;
    model.interaction = null; model.busy = false; model.notice = '';
    // Interrupted trips must not advance arrival-only tasks such as an invitation.
    pending.resolve(!pending.stop?.faced || pending.stop.person.slot === 'destination');
    worldPhone.notify();
  }
  async function resolveInteraction(accept: boolean) {
    const pending = pendingInteraction;
    if (!pending || pending.working || !currentInteraction(pending)) return;
    pending.working = true; model.notice = '';
    try {
      if (!accept) {
        const next = dismissMargoCafeOffer(mergeInteractionReceipts(pending.prepared, pending.original, snapshot()));
        publishInteraction(pending, next);
        return;
      }
      if (pending.cafeOffer) {
        pending.eventState ??= reduceState(mergeInteractionReceipts(pending.prepared, pending.original, snapshot()), { type: 'receive_cafe_gift', offerId: pending.cafeOffer.id });
        publishInteraction(pending, mergeInteractionReceipts(pending.eventState, pending.original, snapshot()));
        return;
      }
      model.interaction = { phase: 'generating', label: pending.label, journey: pending.journey, progress: 80, tableSettlement: !!pending.tableSeat };
      pending.timer = hostWindow.setInterval(() => {
        if (!currentInteraction(pending)) { cancelInteraction(); return; }
        if (model.interaction?.phase === 'generating') model.interaction.progress = Math.min(95, model.interaction.progress + .7);
      }, 100);
      if (!pending.eventState) {
        const eventInput = `在“${pending.label}”的过程中，我决定继续查看那件不寻常的事。请继续描写这次突发事件。`;
        const prepared = mergeInteractionReceipts(pending.prepared, pending.original, snapshot());
        // Keep a valid result through save retries so random event actions and
        // paid generation are not performed again after a failed write.
        pending.eventState = await settleReply('突发事件', STORY_TEMPLATE, () => currentInteraction(pending),
          () => bridge.generate(eventInput, prepared, { kind: 'interaction_event', interaction: { label: pending.label, action: pending.action } }),
          reply => {
            if (!currentInteraction(pending)) throw new StaleReply();
            const currentPrepared = mergeInteractionReceipts(pending.prepared, pending.original, snapshot());
            pending.eventIds ??= { userId: storyId(), assistantId: storyId() };
            const candidate = storyWithTravel(currentPrepared, eventInput, reply, pending.eventIds);
            pending.eventTrips = candidate.trips;
            return candidate.next;
          });
      }
      const next = mergeInteractionReceipts(pending.eventState, pending.original, snapshot());
      publishInteraction(pending, next, pending.eventTrips);
    } catch (error) { interactionFailure(pending, error); }
  }
  function openTraveler(person: Sighting, called: boolean) {
    const pending = pendingInteraction;
    const scene = pending?.journey?.scene;
    const view = model.interaction;
    if (!pending || !scene || !currentInteraction(pending) || view?.phase !== 'progress' ||
        pending.skipTravel || pending.declinedMeeting || scene.residents?.[person.slot] !== person.id) return;
    const stop: NonNullable<PendingInteraction['stop']> = { person, remainingMs: 0 };
    try {
      const { meeting, faced } = planMeeting(pending.original, pending.arrival, scene, person);
      stop.faced = faced;
      view.meeting = { ...meeting, call: called ? meeting.call : undefined };
    } catch (error) {
      // An unreachable detour should never interrupt the player unprompted.
      if (called) return;
      view.meeting = { ...person, call: undefined, unavailable: true, question: '没能赶上' + person.name + '。', detail: message(error) };
    }
    // An actual encounter replaces the unrelated tentative random event
    // and its check. Merely passing someone changes nothing.
    pending.stop = stop;
    view.spotlight = person;
    pending.prepared = pending.arrival;
    pending.hasEvent = false;
    pending.cafeOffer = undefined;
    view.phase = 'sighting';
  }
  function inspectTraveler(id: string, slot?: Slot) {
    const held = pendingInteraction?.stop?.person;
    if (held?.id === id && (!slot || held.slot === slot)) {
      openTraveler(held, false);
      return;
    }
    const scene = pendingInteraction?.journey?.scene;
    if (!slot || !scene || model.interaction?.journey?.indoor || !isStreetTrip(scene.mode)) return;
    const person = model.interaction?.travelSightings?.find(person => person.id === id && person.slot === slot);
    if (person) openTraveler(person, false);
  }
  function answerTraveler(accept: boolean): boolean {
    const pending = pendingInteraction;
    const view = model.interaction;
    if (!pending?.stop || !currentInteraction(pending) || view?.phase !== 'sighting') return false;
    if (!accept) {
      pending.stop = undefined;
      pending.declinedMeeting = true;
      view.travelSightings = undefined;
      view.phase = 'progress';
      view.meeting = undefined;
      view.spotlight = undefined;
      view.error = undefined;
      model.notice = '';
      return false;
    }
    if (!pending.stop.faced) return false;
    try {
      publishInteraction(pending, mergeInteractionReceipts(pending.stop.faced, pending.original, snapshot()));
      return true;
    } catch (error) {
      // Retain the validated candidate for a retry, or let the player carry on.
      view.error = message(error);
      return false;
    }
  }
  async function interact(action: WorldAction, options?: InteractionOptions): Promise<boolean> {
    if (dead || model.busy || model.switchingProtagonist || bridge.session() !== session) return false;
    if (!isGameplayInteraction(action)) return false;
    let original: WorldState, prepared: WorldState, arrival: WorldState;
    let hasEvent = false;
    let cafeOffer: MargoCafeOffer | undefined;
    try {
      original = snapshot();
      // All duration and study rolls happen once, before any visible progress.
      // Prepare both steps against a copy, so cancelling an indoor tea order also cancels the approach.
      const mealBase = options?.presentation==='table-settlement'
        ? retireFinishedMeal(original,action.type==='location_service'?action.serviceId:action.type==='interior_interact'?action.interactionId:'', options.tableStarted)
        : original;
      const seated = action.type === 'interior_interact' && teaRoomDishes(action.interactionId)
        ? reduceState(mealBase, {type:'novel_approach',interactionId:action.interactionId}) : mealBase;
      arrival = reduceState(seated, action);
      prepared = arrival;
      if (action.type !== 'leisure' && !(action.type === 'interior_rest' && 'minutes' in action) && !hotelAction(original, action) && canCheckInteractionEvent(prepared, action)) {
        hasEvent = Math.random() < INTERACTION_EVENT_PROBABILITY;
        prepared = recordInteractionEventCheck(prepared, action, hasEvent);
        if (hasEvent) {
          cafeOffer = getMargoCafeOffer(prepared, action) ?? undefined;
          if (cafeOffer) prepared = stageMargoCafeOffer(prepared, cafeOffer);
        }
      }
    } catch (error) { model.notice = message(error); return false; }
    const { journey, covered } = action.type === 'novel_travel' || action.type === 'ride_transit' || action.type === 'enter_interior' || action.type === 'leave_interior'
      ? movement(original, prepared, action) : { journey: undefined, covered: [] };
    const label = journey?.indoor ? '走到' + journey.to : interactionLabel(action, original);
    const scene = journey?.scene;
    const stops = sightingStops(scene);
    model.busy = true; model.notice = '';
    const diningId = action.type === 'location_service' && diningMenu.has(action.serviceId) ? action.serviceId
      : action.type === 'interior_interact' && teaRoomDishes(action.interactionId) ? action.interactionId : undefined;
    const diningEffect = diningId && (teaRoomDishes(diningId) ? consumableEffectForRoomActivity(diningId) : consumableEffectForService(diningId));
    const tableSettlement = !!diningId && options?.presentation==='table-settlement';
    const eating = !tableSettlement && (!!diningId || isMealInteraction(original, action));
    model.interaction = { phase: 'progress', label, progress: 0, journey, eating, diningId, tableSettlement, diningEffect: eating ? diningEffect || undefined : undefined,
      travelSightings: scene && isStreetTrip(scene.mode) && stops.length ? stops.map(({ person }) => person) : undefined };
    return new Promise<boolean>(resolve => {
      const pending: PendingInteraction = {
        request: ++epoch, action: { ...action }, label, original, prepared, arrival, hasEvent,
        cafeOffer, journey, displayedRideIds: covered, working: true, resolve, tableSeat: tableSettlement ? tableSeat(model) : undefined,
      };
      pendingInteraction = pending;
      const finish = () => {
        if (!currentInteraction(pending)) { cancelInteraction(); return; }
        clearInteractionTimer(pending);
        pending.working = false;
        if (pending.hasEvent) {
          // A completed entrance must not jump back to the street for an arrival event.
          const arrived = scene?.entry ? { ...journey!, scene: undefined, indoor: scene.entry } : journey;
          model.interaction = { phase: 'choice', label, journey: arrived, progress: 75, detail: pending.cafeOffer?.preview, tableSettlement, tableEvent:true };
        }
        else void resolveInteraction(false);
      };
      if (tableSettlement) { finish(); return; }
      const playback = journey?.indoor ?? scene?.mode;
      if (playback) {
        pending.stopPlayback = playTravel(hostWindow, playback, {
          read(delta) {
            if (!currentInteraction(pending)) { cancelInteraction(); return; }
            const view = model.interaction;
            if (view?.phase !== 'progress') return;
            if (pending.skipTravel) return { speed: 1, skip: true };
            // Keep the tap window in real time, even at 4×. A choice pauses indefinitely.
            if (pending.stop && (pending.stop.remainingMs -= delta) > 0) return;
            pending.stop = undefined;
            view.spotlight = undefined;
            return { speed: view.travelSpeed ?? 1, stopAt: pending.declinedMeeting ? undefined : stops[0]?.at };
          },
          paint(position, threshold) {
            const view = model.interaction!;
            if (threshold) {
              if (!view.journey?.indoor) {
                view.journey = { ...journey!, scene: undefined, indoor: threshold };
                view.label = threshold.edge === 'exit' ? '走到门口' : '进入' + journey!.to;
              }
              view.travelProgress = position * 100;
              return;
            }
            if (scene && view.journey?.indoor) { view.journey = journey; view.label = label; }
            view.progress = Math.round(position * (pending.hasEvent ? 75 : 100));
            view.travelProgress = position * 100;
            const stop = stops[0];
            if (!stop || pending.declinedMeeting || position < stop.at) return;
            stops.shift();
            if (stop.person.call) openTraveler(stop.person, true);
            else {
              pending.stop = { person: stop.person, remainingMs: SIGHTING_MS };
              view.spotlight = stop.person;
            }
          },
          finish,
        }, scene);
        return;
      }
      // One full meal cycle plays before settlement, using only presentation time.
      const reduceMotion = hostWindow.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const duration = action.type === 'interior_rest' && 'minutes' in action
        ? (reduceMotion ? 160 : 2800)
        : eating && !reduceMotion ? (diningEffect === 'tea' ? 4800 : diningEffect === 'cat' ? 5200
          : diningEffect === 'spring' ? 5000 : MEAL_PLAYBACK_MS) : INTERACTION_DURATION_MS;
      const start = Date.now();
      pending.timer = hostWindow.setInterval(() => {
        if (!currentInteraction(pending)) { cancelInteraction(); return; }
        const elapsed = Math.min(1, Math.max(0, Date.now() - start) / duration);
        if (model.interaction) model.interaction.progress = Math.round(elapsed * (pending.hasEvent ? 75 : 100));
        if (elapsed === 1) finish();
      }, 40);
    });
  }
  function closePhone() {
    if (profileRequest !== undefined) {
      profileRequest = undefined; epoch++; model.busy = false;
      try { bridge.cancel(); } catch { /* Closing the form discards a late introduction. */ }
    }
    phoneAnchor = undefined;
    phoneSequence++; model.externalPhoneOpen = false; model.phoneRoute = undefined;
    worldPhone.clearStockShortcut();
    worldPhone.endInspection();
  }
  function requireOpen() {
    if (dead || bridge.session() !== session || model.busy || model.switchingProtagonist || !model.externalPhoneOpen) throw Error('请在当前手机中操作。');
  }
  /** A bounded turn: one DM reply or at most three saved group decisions. */
  let activePhoneReply: string | null = null;
  const replyingTo = (id: string | null) => { activePhoneReply = id; model.phoneReplyFor = id; };
  let phoneSceneJumpToken = 0;
  async function requestPhoneReply(messageId: string): Promise<void> {
    if (dead || bridge.session() !== session) throw new Error('请在当前游戏聊天中重试短信回复');
    if (model.busy || model.switchingProtagonist || activePhoneReply) throw new Error('上一项剧情、短信回复或角色切换仍在处理');
    const saved = snapshot();
    const npc = messageId.startsWith('npc:');
    const invitation = bandInvitationForMessage(saved, messageId);
    if (invitation && invitation.status !== 'pending') return;
    if (npc) {
      if (npcReplySource(saved, messageId).status !== 'pending') return;
    } else {
      const source = saved.protagonists?.conversations?.find(row=>row.id===messageId);
      if (!source || !source.expectsReply || source.from !== activeProtagonist(saved)) throw new Error('短信回复来源与当前主角不一致');
      if (saved.protagonists?.conversations?.some(row=>row.replyTo===messageId)) return;
    }
    const request=++epoch;
    replyingTo(messageId); model.busy=true; model.notice='';
    try {
      for (let step=0;step<(npc?3:1);step++) {
        if (!stillCurrent(request)) return;
        const current=snapshot(), source=npc?npcReplySource(current,messageId):null;
        if(source && source.status!=='pending') break;
        const actorId=source?.responderId ?? undefined;
        const template = invitation
          ? `<band_reply>{"decision":"accept","text":""}</band_reply>`
          : `<phone_reply>{"text":""}</phone_reply>`;
        await settleReply(invitation ? '乐队邀请回复' : '短信回复', template, () => stillCurrent(request),
          () => bridge.generate('请根据收到的短信和当前人物资料回复对方。',current,{kind:invitation?'band_invitation_reply':npc?'npc_phone_reply':'phone_reply',messageId}),
          reply => {
            if (!stillCurrent(request)) throw new StaleReply();
            // Commit every decision before asking the next group member, so a
            // partial failure resumes without replaying any completed messages.
            if (reply.phoneMessages.length || reply.worldActions?.length || reply.contactRequests?.length) throw new Error('短信回复包含了额外行动');
            const replied=invitation ? applyBandReply(snapshot(),messageId,reply.text,reply.bandDecision!) : npc ? applyNpcPhoneReply(snapshot(),messageId,reply.phoneDecision === 'silence' ? null : reply.text,actorId) : applyPhoneReply(snapshot(),messageId,reply.text);
            const answered=applySocialInvitationReply(replied,messageId,reply.inviteDecision,reply.phoneDecision === 'silence' ? null : reply.text,reply.inviteAgenda);
            let next = answered;
            if (reply.phoneSceneText && !invitation) {
              if (reply.phoneDecision === 'silence') {
                if (actorId) next = withOptionalPhoneReplyScene(answered, messageId, reply.phoneSceneText, actorId);
              } else {
                const received = npc
                  ? answered.protagonists?.npcPhone?.messages.find(row => row.replyTo === messageId && row.speakerId === actorId)
                  : answered.protagonists?.conversations?.find(row => row.replyTo === messageId);
                next = withOptionalPhoneReplyScene(answered, received?.id, reply.phoneSceneText);
              }
            }
            bridge.save(next);
            model.state=next;
            // Saved already: a notification hiccup must not reopen the reply for a second commit.
            try { worldPhone.notify(); } catch (error) { model.notice = message(error); }
          });
      }
    } catch(error) {
      if (error instanceof StaleReply) return;
      if(stillCurrent(request)) model.notice=`短信回复请求失败，原短信已保存；可在手机中手动重试：${message(error)}`;
      throw error;
    } finally {
      if(activePhoneReply===messageId) replyingTo(null);
      if(stillCurrent(request)) model.busy=false;
    }
  }

  const worldPhone = createWorldPhoneApi({
    session, current: () => !dead && bridge.session() === session,
    // Projections only read committed state. Mutating commands still parse, reduce and save before publication.
    busy: () => model.busy || !!model.switchingProtagonist, state: () => toRaw(model.state),
    requestReply: requestPhoneReply,
    openStory(id, viewpoint) { model.phoneSceneJump = { id, viewpoint, token: ++phoneSceneJumpToken }; },
    commit(action) {
      if (model.switchingProtagonist) throw new Error('正在切换主角，请稍候。');
      const next = saveWithSms(reduceState(snapshot(), action), [], false, undefined,
        action.type === 'phone_app' && action.command.type === 'receive_order',
        action.type === 'phone_app' && action.command.type === 'network_publish' && !!action.command.photo?.startsWith('dish:'));
      worldPhone.notify();
      return next;
    },
  });
  const stopBadges = watch(() => model.state, s => {
    model.phoneContactUnread = unreadByContact(s.phone, groupUnread(s));
    model.phoneUnread = model.phoneContactUnread.reduce((n, row) => n + row.unread, 0);
    model.rerollStoryId = loadStoryCheckpoint()?.assistantId;
    projectStoryNotebooks();
  }, {immediate:true, flush:'sync'});

  const protagonistSwitch = createProtagonistSwitchController({
    state: snapshot,
    current: () => !dead && bridge.session() === session,
    blocked: () => !!pendingInteraction || !!rejected,
    pending(value) { model.switchingProtagonist = value; },
    cancelWork() {
      epoch++;
      try { bridge.cancel(); } catch { /* Late work is already invalidated. */ }
      replyingTo(null);
      closePhone();
      model.busy = false;
      model.notice = '';
    },
    commit(target) {
      let next: WorldState;
      try {
        next = reduceState(snapshot(), { type: 'switch_protagonist', target });
        next = saveWithSms(next);
      } catch (error) { model.notice = message(error); return false; }
      model.notice = `已切换到${protagonistName(next, target)}，可在状态页回顾这段时间的日常。`;
      try { worldPhone.notify(); }
      catch (error) { model.phoneLinkStatus = 'error'; model.phoneLinkError = message(error); }
      return true;
    },
  });

  type WeekWork = { request: number; source: WorldState; before: WorldState; draft?: WeekSkipPreview };
  let weekWork: WeekWork | undefined;
  if (bridge.loadWeekCheckpoint) {
    try { model.weekCheckpointAvailable = !!bridge.loadWeekCheckpoint(); } catch { /* A damaged backup does not block play. */ }
  }
  function cancelWeek() {
    const work = weekWork;
    if (!work) return;
    weekWork = undefined;
    if (!stillCurrent(work.request)) return;
    if (!work.draft) { try { bridge.cancel(); } catch { /* Late output has already been invalidated. */ } }
    model.busy = false;
  }
  const actions: ShellActions = {
    commitParcelOpening(action) {
      if (dead || bridge.session() !== session || model.busy || model.switchingProtagonist)
        throw new Error('请重新进入这个聊天，再继续办理入学。');
      const before = snapshot();
      const nativePersona = action.type === 'open' && action.recipient === 'custom' ? bridge.readPersona?.() : undefined;
      const next = reduceParcelOpening(before, action, nativePersona);
      // No story turn, time advance, SMS reservation or additional request.
      bridge.save(next, { parcelOpening: true });
      model.notice = '';
      publishSavedState(before, next);
      try { worldPhone.notify(); } catch { /* The signed receipt was already saved. */ }
    },
    async previewWeek() {
      if (dead || bridge.session() !== session || model.busy || smsWorking || model.switchingProtagonist ||
          model.externalPhoneOpen || pendingInteraction || rejected || weekWork)
        throw Error('先完成正在进行的事情，再快进。');
      if (!bridge.generatePhoneText) throw Error('此处还不能生成一周回顾，请在已连接辅助模型的角色卡中使用。');
      const before = snapshot(), window = weekWindow(before);
      const work: WeekWork = { request: ++epoch, before, source: model.state };
      weekWork = work;
      model.busy = true;
      try {
        const context = weekContext(before, window, id => locations.find(place => place.id === id)?.name ?? id);
        const raw = await bridge.generatePhoneText(WEEK_SKIP_SYSTEM, JSON.stringify(context));
        if (weekWork !== work || !stillCurrent(work.request) || model.state !== work.source)
          throw Error('这一周的起点变了，请重新查看。');
        const draft = readWeekDraft(raw, window, enabledProtagonists(before));
        work.draft = { window, end: draft.stop?.at ?? window.toMinute, draft };
        return work.draft;
      } finally {
        if (weekWork === work && !work.draft) {
          weekWork = undefined;
          if (stillCurrent(work.request)) model.busy = false;
        }
      }
    },
    confirmWeek() {
      const work = weekWork;
      if (!work?.draft || !stillCurrent(work.request) || model.state !== work.source)
        throw Error('当前进度已经改变，请重新查看一周回顾。');
      const next = commitWeekSkip(work.before, work.draft, storyId());
      bridge.save(next, { weekCheckpoint: work.before });
      weekWork = undefined;
      model.state = next;
      model.busy = false;
      model.notice = '';
      model.weekCheckpointAvailable = !!bridge.loadWeekCheckpoint;
      try { worldPhone.notify(); } catch { /* The committed week is already saved. */ }
    },
    cancelWeek,
    exportWeekCheckpoint() {
      try {
        const state = bridge.loadWeekCheckpoint?.();
        if (!state) throw Error('还没有快进前的存档。');
        const blob = new Blob([JSON.stringify({ unread_city: state }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = doc.createElement('a');
        link.href = url;
        link.download = '未读之城-快进前存档.json';
        doc.body.append(link);
        try { link.click(); } finally { link.remove(); hostWindow.setTimeout(() => URL.revokeObjectURL(url), 1500); }
      } catch (error) { model.notice = message(error); }
    },
    beginProtagonistSwitch(target) {
      try { return protagonistSwitch.begin(target); }
      catch (error) { model.notice = message(error); return null; }
    },
    interact,
    resolveInteraction,
    setTravelSpeed(speed) {
      if (pendingInteraction?.stopPlayback && model.interaction?.phase === 'progress')
        model.interaction.travelSpeed = speed;
    },
    skipTravel() {
      if (pendingInteraction?.stopPlayback && model.interaction?.phase === 'progress') {
        pendingInteraction.skipTravel = true;
        model.interaction.travelSightings = undefined;
        model.interaction.spotlight = undefined;
      }
    },
    inspectTraveler,
    answerTraveler,
    cancelInteraction,
    saveTableBite(order) {
      if (dead || model.busy || model.switchingProtagonist || bridge.session()!==session) return false;
      try {
        const next=afterTableBite({...model,state:snapshot()},order);
        bridge.save(next,{dining:true});
        model.state=next; model.notice='';
        return true;
      } catch(error) { model.notice=message(error); return false; }
    },
    dispatch(action) {
      if (dead || bridge.session() !== session || model.switchingProtagonist) return;
      if (action.type === 'switch_protagonist') {
        const lease = actions.beginProtagonistSwitch?.(action.target);
        if (lease) { try { lease.commit(); } finally { lease.release(); } }
        return;
      }
      if (model.busy) return;
      try {
        const current = snapshot();
        const next = reduceState(current, action);
        if (action.type === 'debug_update' && gameMinute(next) < gameMinute(current)) {
          bridge.save(next);
          model.state = next;
        } else if (action.type === 'talent_edit' || action.type === 'talent_note' || action.type === 'talent_use') {
          const prepared = stageAutonomousSms(next, next);
          bridge.save(prepared, { talents: true });
          publishSavedState(current, prepared, []);
        } else if (action.type === 'fortune_kiosk') {
          // Commit the ticket/sign with its wallet change before showing the result.
          // Kiosk play does not advance time or enqueue narration.
          bridge.save(next, { fortuneKiosk: true });
          publishSavedState(current, next, []);
        } else {
          let trips: TripViews | undefined;
          if (action.type === 'novel_travel' || action.type === 'ride_transit' || action.type === 'enter_interior' || action.type === 'leave_interior') {
            const { journey, covered } = movement(current, next, action);
            if (journey?.scene || journey?.indoor) trips = { covered, receipts: [{ id: next.journal.at(-1)?.id ?? 'trip-' + gameMinute(next), journey }] };
          }
          saveWithSms(next, [], hotelAction(current, action), trips, action.type === 'phone_app' && action.command.type === 'receive_order');
        }
        worldPhone.notify();
        model.notice = '';
      } catch (error) { model.notice = message(error); }
    },
    async send(text, mode = 'story') {
      const trimmed = text.trim();
      if (dead || model.busy || model.switchingProtagonist || !trimmed) return;
      if (trimmed.length > 2000) { model.notice = '行动请控制在 2000 字以内。'; return; }
      const request = ++epoch;
      model.busy = true; model.notice = '';
      const settle = async (reply: GeneratedStory) => {
        if (!stillCurrent(request)) throw new StaleReply();
        // Read receipts may have arrived while generation was in flight. Merge
        // the validated turn into the latest state, then save before delivery.
        // The courtroom result was already settled by law_case. Its optional
        // character scene may narrate the evidence but never re-book money,
        // time, contact actions, off-screen events, SMS or any other side effect.
        const safeReply = mode === 'law_narration'
          ? { text: reply.text, phoneMessages: [], worldChronicleReceipt: reply.worldChronicleReceipt }
          : reply;
        const ids = { userId: storyId(), assistantId: storyId() };
        const before = snapshot();
        const turn = storyWithTravel(before, trimmed, safeReply, ids);
        const next = parseState(stageAutonomousSms(before, turn.next));
        const pages = mode === 'story' ? (reply.notebookPages ?? []).map((draft, i) =>
          notebookPageFromDraft(draft, next, ids.assistantId, i)) : [];
        const checkpoint = mode === 'story' && bridge.loadStoryCheckpoint
          ? makeStoryCheckpoint(before, next, trimmed, ids, pages) : null;
        bridge.save(next, checkpoint ? { storyTurn: checkpoint } : undefined);
        publishSavedState(before, next, [], turn.trips);
        // Saved already: nothing after this point may reopen the reply for a second commit.
        try { worldPhone.notify(); } catch (error) { model.notice = message(error); }
        if (!checkpoint && pages.length) {
          try {
            await writeNotebook(session, pages);
            model.notebookRevision = (model.notebookRevision ?? 0) + 1;
          } catch (error) {
            if (stillCurrent(request)) model.notice = '剧情已保存，但手账归档失败：' + message(error);
          }
        }
      };
      try {
        await settleReply('剧情回复', STORY_TEMPLATE, () => stillCurrent(request),
          () => bridge.generate(trimmed, snapshot()), settle);
      } catch (error) {
        if (stillCurrent(request) && !(error instanceof StaleReply)) model.notice = message(error);
      } finally {
        if (stillCurrent(request)) model.busy = false;
      }
    },
    // The user reviews the active native Persona before writing anything.
    readPersona: bridge.readPersona?.bind(bridge),
    addCustomProtagonist(profile) {
      if (dead || model.busy || model.externalPhoneOpen || model.switchingProtagonist
        || pendingInteraction || smsWorking || activePhoneReply || rejected || bridge.session() !== session) return false;
      try {
        const before = snapshot();
        const next = reduceState(before, { type: 'add_custom_protagonist', profile });
        bridge.save(next);
        model.state = next;
        model.notice = protagonistName(next, 'custom') + '已入住神田川沿岸的单身公寓。';
        return true;
      } catch (error) { model.notice = message(error); return false; }
    },
    openShelf(entry) {
      if (!bridge.shelf || dead || model.switchingProtagonist)
        return;
      if (model.busy || pendingInteraction || activePhoneReply || rejected || smsWorking) {
        model.notice = '请等当前操作结束。';
        return;
      }
      if (shadow.querySelector('[data-uc-shelf]'))
        return;
      const locked = () => !!(dead || model.busy || model.switchingProtagonist || pendingInteraction || activePhoneReply || rejected || smsWorking || model.externalPhoneOpen || bridge.session() !== session);
      ucShowShelf(doc, shadow, bridge.shelf, entry, snapshot(), locked, () => { dispose(''); bridge.reopen?.(); });
    },
    async rerollStory(id) {
      if (dead || model.busy || model.switchingProtagonist || model.externalPhoneOpen || pendingInteraction || activePhoneReply || rejected || bridge.session() !== session)
        return;
      // An SMS job uses the shared model adapter. Invalidate it before taking the adapter.
      if (smsWorking) {
        epoch++;
        bridge.cancel();
        smsResult = void 0;
      }
      const req = ++epoch, valid = () => stillCurrent(req);
      model.busy = true;
      model.rerollingStory = true;
      model.notice = '';
      try {
        const live = snapshot(), current = loadStoryCheckpoint();
        let selected = current?.assistantId === id ? current : null;
        let archive: Snapshot | null = null;
        if (!selected && bridge.shelf) {
          try {
            archive = await bridge.shelf.turn(id);
          }
          catch { }
          const data = archive?.data.vars;
          if (data)
            selected = ucCheckpoint(data[STORY_STEP_KEY], parseState(data.unread_city));
          if (selected?.assistantId !== id)
            selected = null;
        }
        if (!valid())
          return;
        const cp = selected, record = archive;
        const pair = ucPair(live, id);
        if (!pair)
          throw Error('未找到当前剧情。');
        const recovered = cp && archive && !current && pair.i === pair.list.length - 1;
        const past = !!cp && !!archive && !recovered && id !== current?.assistantId;
        const src = cp || ucLegacyContext(live, id);
        const original = cp?.settled ?? (archive ? parseState(archive.data.vars.unread_city) : live);
        const input = pair.user?.text || src.input;
        const guard = () => valid() && ucSame(snapshot(), live);
        await settleReply('重写剧情', STORY_TEMPLATE, guard, () => bridge.generate(input, src.before, undefined, past), async (reply) => {
          if (!guard())
            throw new StaleReply;
          const onlyText = (message: string) => {
            const state = ucTextReply(live, id, reply);
            bridge.save(state, { ucTextRewrite: true });
            model.state = state;
            model.notice = message;
          };
          if (!cp) {
            onlyText('这一轮没有旧结算记录，已重写正文，保留当前世界数据。');
            return;
          }
          const ids = { userId: cp.userId, assistantId: storyId() }, result = storyWithTravel(cp.before, input, reply, ids);
          const pure = parseState(stageAutonomousSms(cp.before, result.next));
          const pages = (reply.notebookPages ?? []).map((page, i) => notebookPageFromDraft(page, pure, ids.assistantId, i));
          const newCp = makeStoryCheckpoint(cp.before, pure, input, ids, pages);
          if (!newCp)
            throw Error('新剧情未能通过校验，原进度不变。');
          if (past && record && bridge.shelf) {
            const vars = { ...record.data.vars, unread_city: pure, [STORY_STEP_KEY]: newCp };
            const fork = { ...record, data: { ...record.data, vars } };
            if (!guard())
              throw new StaleReply;
            await bridge.shelf.switchTo(fork, 'fork', '重写 · ' + ucLabel(pure), live);
            dispose('');
            bridge.reopen?.();
            return;
          }
          let next: WorldState;
          try {
            next = ucSame(original, live) ? pure : ucReplay(original, pure, live, cp, ids.assistantId);
          }
          catch (err) {
            console.warn('[UnreadCity] 保留后续操作', err);
            onlyText('新结算与后续操作冲突，已只重写正文，保留现有进度。');
            return;
          }
          if (cp.settled || !ucSame(next, pure))
            newCp.settled = pure;
          if (!guard())
            throw new StaleReply;
          bridge.save(next, { storyTurn: newCp, replaceStoryId: id, ucRecovered: recovered ? { ...cp, settled: original } : null });
          if (model.transitArrivals?.length)
            model.transitArrivals = model.transitArrivals.filter(t => !t.id.startsWith(id + ':trip:'));
          publishSavedState(live, next, [], ucSame(live, original) ? result.trips : void 0);
          try {
            worldPhone.notify();
          }
          catch (err) {
            model.notice = message(err);
          }
        });
      }
      catch (err) {
        if (valid())
          model.notice = err instanceof StaleReply ? '进度已经改变，未替换原剧情。' : message(err);
      }
      finally {
        model.rerollingStory = false;
        if (valid())
          model.busy = false;
      }
    },
    async prepareStoryNotebook() {
      await bridge.drainStoryNotebooks?.();
      if (loadStoryCheckpoint()?.pages?.length)
        model.notice = '本轮手账将在下一轮剧情提交时归档，可先重写本轮。';
    },
    editStoryEntry(entryId, expectedText, revisedText) {
      if (dead || model.busy || model.switchingProtagonist ||
        pendingInteraction || smsWorking || activePhoneReply || rejected || bridge.session() !== session) {
        model.notice = '当前有未完成的剧情或后台操作，暂时不能编辑，请稍后重试。';
        return false;
      }
      try {
        const current = snapshot();
        const edited = editSavedStoryEntry(current, entryId, expectedText, revisedText);
        if (edited !== current) {
          // Save the edited transcript directly. Do not stage SMS, advance time,
          // rerun narrative actions or regenerate the original assistant reply.
          const validated = parseState(edited);
          bridge.save(validated);
          model.state = validated;
        }
        model.notice = '消息已修改。以前发生的行动和其他记录保持不变。';
        return true;
      } catch (error) {
        model.notice = message(error);
        return false;
      }
    },
    editStorySummary(entryId, expectedSummary, revisedSummary) {
      if (dead || model.busy || model.switchingProtagonist ||
        pendingInteraction || smsWorking || activePhoneReply || rejected || bridge.session() !== session) {
        model.notice = '当前有未完成的剧情或后台操作，暂时不能编辑，请稍后重试。';
        return false;
      }
      try {
        const current = snapshot();
        const edited = editSavedStorySummary(current, entryId, expectedSummary, revisedSummary);
        if (edited !== current) {
          // Only the recap changes; nothing is replayed or regenerated.
          const validated = parseState(edited);
          bridge.save(validated);
          model.state = validated;
        }
        model.notice = revisedSummary.trim() ? '本轮总结已保存。' : '本轮总结已清空。';
        return true;
      } catch (error) {
        model.notice = message(error);
        return false;
      }
    },
    async submitRejectedReply(text) {
      const entry = rejected, view = model.rejectedReply;
      if (!entry || !view || view.working || dead || bridge.session() !== session) return false;
      if (typeof text !== 'string' || !text.trim()) { view.reason = '回复不能为空。'; return false; }
      view.working = true;
      try {
        await entry.attempt(text);
        if (rejected === entry) { rejected = undefined; model.rejectedReply = null; }
        return true;
      } catch (error) {
        if (rejected !== entry) return false;
        if (error instanceof StaleReply) { rejected = undefined; model.rejectedReply = null; return false; }
        view.reason = message(error);
        return false;
      } finally {
        if (model.rejectedReply && rejected === entry) model.rejectedReply.working = false;
      }
    },
    dismissRejectedReply() {
      if (model.rejectedReply?.working) return;
      closeRejected();
    },
    exit: () => dispose(),
    switchChat: () => dispose('已退出沉浸模式，请在酒馆原生界面选择聊天，再点“进入未读之城”。'),
    phoneApi: worldPhone,
    async draftPeekPages(npcId,keep=true) {
      requireOpen();
      const view=worldPhone.read(), peek=worldPhone.peek(), person=peek.people.find(p=>p.id===npcId);
      if (!person) throw Error('找不到这部手机了。');
      const previous=keep?peek.pages.find(p=>p.npcId===npcId)?.pages:undefined;
      if (bridge.kind==='demo') return continueNpcPeekPages(demoPeekPages(npcId,previous),previous);
      if (!bridge.generatePhoneText) throw Error('暂时无法查看新的记录。');
      const request=++epoch,seq=phoneSequence;profileRequest=request;model.busy=true;
      const generatePhoneText=bridge.generatePhoneText.bind(bridge);
      const live = () => stillCurrent(request) && seq === phoneSequence && model.externalPhoneOpen;
      try {
        return await settleReply('手机记录','{"chats":[],"notes":[],"searches":[],"cart":[],"photos":[]}',live,()=>generatePhoneText('写一部虚构人物手机中的日常记录。提供 previous 时接着上次的内容，没有时独立写一份。不替任何人执行行动。只返回 JSON 对象 {chats:[{peer,lines:[{from,text}]}],notes:[],searches:[],cart:[],photos:[]}。机主用过 ChatGPT 时可加 chatgpt:[{question,answer}]，写一两组简短日常问答。手机也有支付功能，不编造余额或交易。chats 是与其他普通人物的私聊，不能包含四位主角（包括别名），from 只能是 owner 或 peer。最多两段对话，每段两三条短句；备忘录、搜索词、尚未下单的购物车每类零到三条短文本，photos 只从给定场景键选零到两张。不要编造主角短信、购买或位置；不必填满每一栏。',JSON.stringify({name:person.name,about:person.about,date:view.calendarDate.iso,previous,photos:sceneryPhotoLabels,excluded:Object.values(protagonistNames)})),raw=>{
          if (!live() || worldPhone.read().binding !== view.binding || (model.state.protagonists?.revision ?? 0) !== view.revision) throw new StaleReply('手机状态已改变，请重新查看。');
          let rows:unknown;try {rows=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));} catch {throw Error('未能读出这部手机的记录，请重试。');}
          return continueNpcPeekPages(rows,previous);
        });
      } finally {if(profileRequest===request)profileRequest=undefined;if(stillCurrent(request))model.busy=false;}
    },
    async draftPeekChat(npcId) {
      requireOpen();
      const view = worldPhone.read(), c = view.npcPhone.contacts.find(row=>row.id===npcId);
      if (!c || !worldPhone.peek().people.some(p=>p.contact && p.id===npcId)) throw Error('尚未和这位联系人交换号码。');
      const history = peekHistory(view,c.id).slice(-20);
      if (bridge.kind==='demo') {
        const alternate=history.at(-1)?.text==='好，晚点聊。';
        return [{speaker:'protagonist',text:alternate?'刚才的照片收到了吗？':'现在方便说话吗？'},{speaker:'npc',text:alternate?'收到了，光线真好。':'好，晚点聊。'}];
      }
      if (!bridge.generatePhoneText) throw Error('暂时无法续写对话。');
      const context = { protagonist:view.name, contact:c.name, profile:snapshot().contacts.find(p=>p.id===c.contactId)?.summary,
        thread:history.map(({speaker,text})=>({speaker,text})), recentLife:view.peekContext };
      const seq=phoneSequence, request=++epoch; profileRequest=request; model.busy=true;
      const generatePhoneText=bridge.generatePhoneText.bind(bridge);
      const live = () => stillCurrent(request) && seq === phoneSequence && model.externalPhoneOpen;
      try {
        return await settleReply('续写短信','["",""]',live,()=>generatePhoneText('为这两位游戏人物写一至三轮新的日常短信。每轮主角先说、联系人后答。私下经历不等于对方知情；不能重放旧短信、替玩家作重大决定或声称发生交易、旅行和邀约。只返回 JSON 字符串数组，例如 ["在忙吗？","刚结束排练。"]，每项不超过180字；程序按主角、联系人交替分配发言人。',JSON.stringify(context)),raw=>{
          if (!live() || (model.state.protagonists?.revision ?? 0) !== view.revision) throw new StaleReply('手机状态已改变，请重新查看。');
          return parsePeekDraft(raw, history);
        });
      } finally { if(profileRequest===request)profileRequest=undefined; if(stillCurrent(request))model.busy=false; }
    },
    async requestTikTokFeed() {
      requireOpen();
      if (bridge.kind === 'demo' || !bridge.generatePhoneText) throw Error('请在已连接模型的角色卡中刷新推荐。');
      const state = snapshot(), owner = activeProtagonist(state);
      if (!state.protagonists?.devices[owner].tiktok) throw Error('这部手机还没安装短视频应用。');
      const request = ++epoch, seq = phoneSequence;
      profileRequest = request;
      model.busy = true;
      try {
        const reply = await bridge.generatePhoneText(SHORT_VIDEO_TEMPLATE, shortVideoContext(state));
        if (!stillCurrent(request) || seq !== phoneSequence || !model.externalPhoneOpen || activeProtagonist(model.state) !== owner) return [];
        return readShortVideos(reply);
      } finally {
        if (profileRequest === request) profileRequest = undefined;
        if (stillCurrent(request)) model.busy = false;
      }
    },
    async refreshNetwork(parentId) {
      requireOpen(); if(!bridge.generatePhoneText)throw Error('当前没有可用的动态服务。');
      const publicView=worldPhone.network(), before=model.state, owner=activeProtagonist(before), revision=before.protagonists?.revision??0;
      const posts=before.protagonists?.internet?.posts??[], parent=parentId?posts.find(p=>p.id===parentId&&p.parent===null):null;
      if(parentId&&!parent)throw Error('原动态不存在。');
      const request=++epoch, seq=phoneSequence; profileRequest=request; model.busy=true;
      const generatePhoneText=bridge.generatePhoneText.bind(bridge);
      const live = () => stillCurrent(request) && seq === phoneSequence && model.externalPhoneOpen;
      try {await settleReply('动态','[]',live,()=>generatePhoneText('你在虚构的 Xitter 上写公开动态。只返回 JSON 数组，0–4 条，每条 {author,text}，主帖需要配图时，可从 photos 选匹配的本地 photo 键名；没有合适本地图时可选 image_search（不超过100字符的公开图片搜索关键词，例如“日本便利店 饭团 商品摄影”），主题不限，按正文选具体物品、地点、景色、游戏等。photo 与 image_search 二选一；不需要配图时两者都省略。只写搜索词，不写网址、私人信息、真实人物住址、图片数据或推断人物真实位置。合适时可在正文带 #校园话题#。爱音、灯可以按各自的公开简介发图文，也要保留其他人物和随机路人的日常，不固定发帖人或条数。评论不带 photo 或 image_search。每条可选 likes，列出 0–8 个 accounts 中真实出现过的公开账号 ID，不重复，不填本人或发帖人，不使用数字凑量。新主帖可选 comments，列出 0–3 条针对该帖的简短评论（每条 {author,text}，最多120字），有人交流时才写，不要每帖机械填满；查看原帖回复时不要再嵌套 comments。author 用已有公开账号 ID 或新路人昵称。不能代当前主角发言，不得激活休眠账号。公开新闻参考 context，不编造未发生的新闻或私密内容。没有新动态可返回 []；若给定原帖，仅写评论。',JSON.stringify({accounts:publicView.accounts.filter(a=>!a.dormant&&!isVerifiedIssuer(a.id)&&a.id!==publicView.ownerId&&(parent||!isReplyOnlyNetworkAccount(a.id))).map(({id,nickname,username,bio})=>({id,nickname,username,bio})),context:publicView.publicFacts.map(({text})=>text),...(!parent?{photos:sceneryPhotoLabels}:{}),original:parent?{author:parent.author,text:parent.text,...(parent.photo?{caption:networkPhotoLabels[parent.photo]}:{})}:null,recent:posts.filter(p=>parent?p.parent===parent.id:p.parent===null).slice(-12).map(({author,text})=>({author,text})),mode:parent?'评论':'动态'})),raw=>{
          if (!live()) throw new StaleReply();
          let rows:unknown;try{rows=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));}catch{throw Error('动态内容不是有效的 JSON。');}
          const items=parseNetworkDrafts(rows);
          if(!items.length)return;
          if((model.state.protagonists?.revision??0)!==revision)throw new StaleReply('动态已更新，请重新刷新。');
          const next=reduceState(snapshot(),{type:'phone_app',owner,requestId:storyId(),command:{type:'network_update',items,parent:parentId??null}});bridge.save(next);model.state=next;
        });
      }catch(error){if(error instanceof StaleReply&&!error.message)return;throw error;}finally{if(profileRequest===request)profileRequest=undefined;if(stillCurrent(request))model.busy=false;}
    },
    openPhone(anchor) {
      if (dead || model.switchingProtagonist || !anchor?.isConnected || !shadow.contains(anchor)) return;
      phoneAnchor = anchor; model.externalPhoneOpen = true;
    },
    closePhone,
    openDiningPost(text, photo) {
      if (!model.externalPhoneOpen || model.busy || model.switchingProtagonist || !Object.hasOwn(networkPhotoLabels,photo)) return;
      model.phoneRoute={page:'forum',target:text,photo,sequence:++phoneSequence,binding:JSON.stringify([session,activeProtagonist(model.state)])};
    },
    openPhoneStock(code) { if (model.externalPhoneOpen) model.phoneRoute={page:'stock',target:code,sequence:++phoneSequence}; },
    async openPhoneContact(npcId) { if (model.externalPhoneOpen) model.phoneRoute={page:'messages',target:npcId,sequence:++phoneSequence}; },
    async openPhoneContactEditor(sourcePersonId) { if (model.externalPhoneOpen) model.phoneRoute={page:'editor',target:sourcePersonId ?? '',sequence:++phoneSequence}; },
    readHandsetThread(binding, contactId, ids) {
      if(dead || doc.hidden || !model.externalPhoneOpen || model.switchingProtagonist || bridge.session()!==session || binding!==JSON.stringify([session,activeProtagonist(model.state)])) return;
      const saved=snapshot(), requested=new Set(ids);
      const candidates=contactId.startsWith('group:') ? groupUnread(saved) : saved.phone.filter(m=>!m.read);
      const receipts=candidates.filter(m=>m.npcId===contactId && requested.has(m.id)).map(m=>m.id).slice(0,200);
      if(receipts.length){ const next=acknowledgePhoneRead(saved,receipts); bridge.save(next); model.state=next; }
    },
    savePhoneContact(raw) {
      requireOpen(); const draft=validateContactProfileDraft(raw);
      const id=draft.id ?? draft.sourcePersonId ?? `person-${storyId()}`;
      const next=reduceState(snapshot(),{...draft,id,type:'save_contact'}); bridge.save(next); model.state=next;
    },
    async generatePhoneIntro(raw) {
      requireOpen(); const draft=validateContactProfileDraft(raw), sequence=phoneSequence, request=++epoch; profileRequest=request; model.busy=true;
      try {
        return await settleReply('人物介绍', STORY_TEMPLATE, ()=>stillCurrent(request)&&phoneSequence===sequence&&model.externalPhoneOpen,
          ()=>bridge.generate('请根据已有出场记录写一段人物介绍。', snapshot(), {kind:'contact_introduction',contact:{...draft,sourcePersonId:draft.sourcePersonId??null}}),
          reply=>{
            if (!stillCurrent(request)||phoneSequence!==sequence||!model.externalPhoneOpen) throw new StaleReply('手机已关闭，介绍未保存。');
            return reply.text;
          });
      } finally { if(profileRequest===request) profileRequest=undefined; if(stillCurrent(request)) model.busy=false; }
    },
    performPhoneCommand(owner, command) {
      if (dead || bridge.session() !== session || model.busy || model.switchingProtagonist) {
        return { ok: false, error: '当前有其他操作正在进行，请稍候再试。' };
      }
      try {
        const requestId = `st-${Date.now().toString(36)}-${(++phoneCommandId).toString(36)}`;
        const next = reduceState(snapshot(), { type: 'phone_app', requestId, owner, command });
        saveWithSms(next, [], false, undefined, command.type === 'receive_order');
        worldPhone.notify();
        model.notice = '';
        return { ok: true };
      } catch (error) {
        const err = message(error);
        model.notice = err;
        return { ok: false, error: err };
      }
    },
    async clipNotebookItem(artifact) {
      if (dead || bridge.session() !== session || model.switchingProtagonist) return false;
      try {
        const current = snapshot();
        const owner = activeProtagonist(current);
        await clipScrapArtifactToNotebook(session, current, owner, protagonistNames[owner], artifact);
        model.notebookRevision = (model.notebookRevision ?? 0) + 1;
        return true;
      } catch (error) {
        model.notice = '手账收录失败：' + message(error);
        return false;
      }
    },
    retryPhoneSync() { /* World saves are already the inbox. */ },
    async composeNotebookPage(options) {
      if (dead || model.busy || model.switchingProtagonist || pendingInteraction || smsWorking || activePhoneReply || bridge.session() !== session) {
        model.notice = '当前正在处理其他剧情或操作，请稍后再代写这一页。';
        return null;
      }
      const request = ++epoch;
      model.busy = true; model.notice = '';
      try {
        return await settleReply('手账代写', STORY_TEMPLATE, () => stillCurrent(request),
          () => bridge.generate(
            options.instruction?.trim()
              ? `请结合当下情境为该人物手账写一页并搭配贴纸装饰：${options.instruction.trim().slice(0, 200)}`
              : '请结合当前人物性格与近期经历，为该人物手账写一页并搭配贴纸装饰。',
            snapshot(),
            { kind: 'notebook_compose', ...options },
          ),
          reply => {
            if (!stillCurrent(request)) throw new StaleReply();
            const draft = reply.notebookPages?.[0] ?? null;
            if (!draft) throw new Error('未能生成有效的手账页内容，请重试。');
            return draft;
          });
      } catch (error) {
        if (error instanceof StaleReply) return null;
        if (stillCurrent(request)) model.notice = message(error);
        return null;
      } finally {
        if (stillCurrent(request)) model.busy = false;
      }
    },
    setDismissHandler(handler) { dismissOverlay = handler; },
  };

  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      // While focus is in an opt-in native subdialog, let it dismiss and trap
      // focus before the shell's capture listener handles those same keys.
      const nativeDialog = shadow.querySelector('dialog[data-shell-native-dialog][open]');
      if (nativeDialog && event.composedPath().includes(nativeDialog)) return;
    }
    if ((event.key === 'Escape' || event.key === 'Tab') &&
        event.composedPath().some(node => (node as Element).hasAttribute?.('data-parcel-opening'))) return;
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault(); event.stopPropagation();
      if (model.rejectedReply) actions.dismissRejectedReply?.();
      else if (model.externalPhoneOpen) {
        const back = new CustomEvent('handset-back', {cancelable:true});
        if (phoneAnchor?.dispatchEvent(back)) actions.closePhone();
      }
      else if (model.interaction?.phase === 'sighting') answerTraveler(false);
      else if (pendingInteraction) cancelInteraction();
      else if ((model.transitArrivals?.[0]?.journey.scene || model.transitArrivals?.[0]?.journey.indoor)
          && !model.switchingProtagonist) model.transitArrivals.shift();
      else if (!dismissOverlay?.()) dispose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = [...shadow.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(el => el.getClientRects().length && !el.closest('[inert]'));
    const first = focusables[0]; const last = focusables.at(-1);
    const focused = shadow.activeElement ?? doc.activeElement;
    if (event.shiftKey && (focused === first || !focusables.includes(focused as HTMLElement))) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && (focused === last || !focusables.includes(focused as HTMLElement))) {
      event.preventDefault(); first?.focus();
    }
  }
  function focusin(event: FocusEvent) {
    if (dead) return;
    const target = event.target as Node | null;
    if (target === host || host.contains(target)) return;
    (shadow.querySelector<HTMLElement>('[data-parcel-opening]') ?? shadow.querySelector<HTMLElement>('button:not(:disabled):not([inert] *)'))?.focus({ preventScroll: true });
  }
  function pagehide() { dispose('角色脚本已关闭，已恢复原生界面。'); }

  try {
    app = createApp(App, { model, actions });
    app.config.errorHandler = (error) => { console.error('[UnreadCity]', error); dispose('界面发生错误，已恢复酒馆。'); };
    doc.body.append(host);
    doc.body.style.setProperty('overflow', 'hidden', 'important');
    appliedOverflowPriority = doc.body.style.getPropertyPriority('overflow');
    doc.addEventListener('keydown', keydown, true);
    doc.addEventListener('focusin', focusin, true);
    ownerWindow.addEventListener('pagehide', pagehide);
    stopSession = bridge.onSessionChange(() => dispose('聊天已切换，已恢复原生界面。'));
    const integrity = () => {
      if (!host.isConnected || (ownerFrame && !ownerFrame.isConnected)) {
        dispose('界面或角色脚本已卸载，已恢复酒馆。');
      } else if (bridge.session() !== session) dispose('聊天已切换，已恢复原生界面。');
    };
    observer = new (hostWindow as Window & typeof globalThis).MutationObserver(integrity);
    observer.observe(doc.body, { childList: true, subtree: false });
    timer = hostWindow.setInterval(integrity, 500);
    smsTimer = hostWindow.setInterval(() => { void tickAutonomousSms(); }, 1200);
    app.mount(mount);
    if (dead) throw new Error('界面启动失败，已恢复原生界面。');

    // Pending SMS remain stored until the player explicitly requests a reply.
    (shadow.querySelector<HTMLElement>('[data-parcel-opening]') ?? shadow.querySelector<HTMLElement>('button:not([inert] *)'))?.focus({ preventScroll: true });
    return { dispose, model, actions };
  } catch (error) {
    dispose('界面启动失败，已恢复原生界面。');
    throw error;
  }
}
