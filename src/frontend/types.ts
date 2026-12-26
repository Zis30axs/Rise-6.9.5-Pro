export interface ScenePresence {
  x: number;
  z: number;
  yaw: number;
  areaId: string;
  seed: string;
  encounterId: string | null;
}

/** Local room pose; the outdoor scene is retained separately for leaving. */
export interface InteriorRestRecord {
  optionId: string;
  minutes: number;
  energyRecovered: number;
}

export interface InteriorStudyRecord {
  interactionId: string;
  optionId: string;
  minutes: number;
  energyConsumed: number;
}

export interface InteriorPresence {
  roomId: string;
  x: number;
  z: number;
  yaw: number;
  activityId: string | null;
  lastRest: InteriorRestRecord | null;
  lastStudy: InteriorStudyRecord | null;
}

export interface TransitRide {
  id: string;
  vehicleId: 'btr82a' | 'zbd04a';
  fromStopId: string;
  toStopId: string;
  minutes: number;
  fare: number;
  at: string;
}

export interface JourneyDetails {
  from: string;
  to: string;
  departureHour: number;
  weather: import('../runtime/weather').WeatherId | null;
}

export interface TaxiJourney extends JourneyDetails {
  minutes: number;
  fare: number;
}

export interface TransitJourney extends JourneyDetails {
  kind: keyof typeof import('./travel-art/route').vehicleLabels;
  scene?: import('./travel-art/route').TravelScene;
  indoor?: import('./travel-art/indoor').IndoorWalk;
  via?: string;
}

export interface JourneyReceipt {
  id: string;
  journey: TransitJourney;
}

export interface TransitState {
  sequence: number;
  lastRide: TransitRide | null;
}

export interface PlayerState {
  /** Immediate energy, 0..100 in exact hundredths. */
  energy: number;
  /** Legacy-compatible projection; in 1.12 Appie Pay is authoritative. */
  balance: number;
  health: number;
  stress: number;
  morale: number;
  satiety: number;
  /** Game food reserve, in kcal; separate from immediate energy. */
  foodEnergy: number;
}

export interface AcademicGain {
  subjectId: string;
  /** Effect used at settlement, independent of the current equipment. */
  equipmentProfile?: import('../runtime/equipment').EquipmentProfileId;
  minutes: number;
  points: number;
  totalPoints: number;
  at: string;
  /** Null means a 1.9 historical record without outcome evidence. */
  outcome: 'normal' | 'inspiration' | 'confusion' | null;
  channel: 'classroom' | 'study-room' | 'bookshop' | 'background-self-study' | 'court-hearing' | 'soyo-house' | 'talent' | null;
  interactionId: string | null;
  energyConsumed: number | null;
  moraleChange: number | null;
  stressChange: number | null;
  /** Recorded stationery used for this completed study session. */
  equipmentId?: string;
  /** Weighted percent-minutes for a session with reduced learning efficiency. */
  talentBonus?: number;
  efficiencyWeight?: number;
}
export interface CourseRecord {
  subjectId: string;
  day: number;
  kind: 'class' | 'practical' | 'homework' | 'group' | 'exam';
  partner?: { id: string; name: string };
  /** Class date for homework. */
  assigned?: number;
  score?: number;
}
export interface AcademicState {
  /** Saved only between stamping a personal registration and pocketing that student's card. */
  studentCardPending?: true;
  studyEfficiency?: { day: number; minutes: number };
  coursework?: CourseRecord[];
  majorId: string;
  /** Historical save metadata for retained points without a last study result. */
  correction?: { previousMajorId: string; keepProgress: boolean };
  /** Per-subject progress uses exact quarter points; unequipped study retains its original formula. */
  subjects: { subjectId: string; points: number }[];
  lastGain: AcademicGain | null;
}

export type CharacterPortraitId = import('./character-appearance').NpcCharacterModelId;

export type ConfessionStatus = 'pending' | 'declined' | 'dating';

export interface CharacterContact {
  id: string;
  name: string;
  tag: string;
  summary: string;
  affinity: number;
  status: string;
  portraitId: CharacterPortraitId;
  /** Stable pedestrian identity, retained after the player leaves the scene. */
  sourcePersonId: string | null;
  isMain: boolean;
  /** Established relationship fact, such as an agreed romance. Absent for strangers and old saves. */
  relationNote?: string;
  confession?: ConfessionStatus;
}

export interface ContactProfileInput {
  id: string;
  name: string;
  portraitId: CharacterPortraitId;
  summary: string;
  sourcePersonId?: string | null;
}
export type ContactProfileDraft = Omit<ContactProfileInput, 'id'> & { id?: string };

export interface InteractionEventRateState {
  version: 1;
  /** Hidden, bounded per-protagonist random-event checks; not story or journal entries. */
  checks: {
    owner: import('../runtime/dual-protagonists').ProtagonistId;
    at: number;
    locationId: string;
    arrival: boolean;
    offered: boolean;
  }[];
}

export interface WorldState {
  /** Persistent world currency; absent only in pre-Tokyo saves. */
  currency?: 'JPY';
  schema_version: '1.11.0' | '1.12.0' | '1.13.0';
  /** Shared daily forecast. Old saves receive it from the civil date on load. */
  weather?: import('../runtime/weather').WeatherState;
  /** GMT+8 real-world history dispatch; shared by all protagonists. */
  worldChronicle?: import('../runtime/world-chronicle').WorldChronicleState;
  /** Added lazily when a dual-protagonist feature is first used. */
  protagonists?: import('../runtime/protagonist-world').ProtagonistWorld;
  clock: { day: number; hour: number; minute: number };
  locationId: string;
  scene: ScenePresence | null;
  interior: InteriorPresence | null;
  transit: TransitState;
  /** Absent in old saves; populated after the first eligible event check. */
  interactionEventRate?: InteractionEventRateState;
  /** Hidden SMS-agent checks and reserved tasks; time is the game clock. */
  autonomousSms?: import('../runtime/autonomous-sms').AutonomousSmsState;
  /** Authored cafe offers and per-protagonist daily gift receipts. */
  margoCafeDaily?: import('../runtime/margo-cafe').MargoCafeState;
  /** Shared confirmed bands, invitations and performance bookings; absent in older saves. */
  livehouse?: import('../runtime/livehouse').LivehouseState;
  /** Tickets already used and instrument practice. Absent on old saves; skill starts at 0. */
  livehouseVisit?: import('../runtime/livehouse-visit').LivehouseVisitState;
  /** Shared profession cases and rewards, keyed by the responsible protagonist. */
  lawCareer?: import('../runtime/law-career').LawCareerState;
  /** Shared court docket, active trial, filings and saved verdicts; absent in older saves. */
  courtroom?: import('../runtime/courtroom').CourtroomState;
  /** Shared NPC major / career records, excluding controlled protagonists. */
  npcProfessions?: import('../runtime/npc-professions').NpcProfessions;
  /** Shared counseling records with Dr. Fengjin; weekly per protagonist. */
  fengjinClinic?: import('../runtime/fengjin-clinic').FengjinClinicState;
  /** Personal training receipts keyed by owner; old saves omit this. */
  gymTraining?: import('../runtime/neighborhood-gym').GymTraining;
  hygiene?: import('../runtime/hygiene').HygieneState;
  /** Shared kiosk receipts and one daily fortune per protagonist. */
  fortuneKiosk?: import('../runtime/fortune-kiosk').FortuneKioskState;
  /** Started dine-in plates; one per owner, shared by the windows of this save. */
  tableMeals?: import('../runtime/table-meal').TableMeal[];
  /** Per-protagonist cooking sessions. Absent until someone starts a dish. */
  cooking?: import('../runtime/cooking').CookingState;
  /** Each protagonist keeps one hotel receipt; expiry uses the shared world clock. */
  leisure?: import('../runtime/leisure').LeisureState;
  lodging?: import('../runtime/lodging').LodgingState;
  /** Shared claim receipts; absent from legacy saves. */
  california?: import('../runtime/california').CaliforniaState;
  /** Rare visitor receipts are shared across character switches. */
  mysteryVisitor?: import('../runtime/mystery-visitor').MysteryVisitorState;
  /** Independent receipts for the second mysterious visitor. */
  anthropicVisitor?: import('../runtime/mystery-visitor').MysteryVisitorState;
  /** Per-protagonist daily meeting & trait gift receipts; absent in older saves. */
  npcGiftDaily?: import('../runtime/npc-gift-traits').NpcGiftDailyState;
  /** Canonical clothing details and selected Live2D look, shared across viewpoints. */
  wardrobe?: import('../runtime/wardrobe-state').WardrobeState;
  /** Story-created people and every NPC's belongings, shared across viewpoints. */
  npcWorld?: import('../runtime/npc-world').NpcWorldState;
  player: PlayerState;
  /** Quantities count individual uses, not purchased packages. */
  storyItems?: import('../runtime/story-items').RegisteredStoryItem[];
  inventory: { itemId: string; quantity: number; equipped?: boolean | import('../runtime/equipment').EquipmentSlot }[];
  /** Accumulated equipped reading and completion receipts for this protagonist. */
  soyoBass?: import('../runtime/edogawa').BassState;
  talents?: import('../runtime/talent-state').TalentProfile;
  bookReading?: import('../runtime/book-reading').BookReadingState;
  academics: AcademicState | null;
  phone: { id: string; npcId: string; text: string; read: boolean; at: string }[];
  contacts: CharacterContact[];
  schedule: { id: string; title: string; locationId: string; time: string; done: boolean }[];
  journal: { id: string; text: string; at: string; tram?: JourneyDetails; bus?: JourneyDetails; taxi?: TaxiJourney }[];
  story: { id: string; role: 'user' | 'assistant'; text: string; participantIds?: string[];
    /** Read-only SMS side-scene visual snapshot, captured by the simulation. */
    phoneStage?: import('../runtime/phone-stage').PhoneStageSnapshot;
    /** Dedicated viewing beats; never mistaken for dialogue the current hero witnessed. */
    otherSideBeats?: { protagonists: import('../runtime/dual-protagonists').ProtagonistId[]; text: string }[];
    /** Continuation of the current viewpoint following the simultaneous beat. */
    returnStory?: string;
    /** Unspoken thoughts of the speakers in this entry; readers see them on the person card. */
    innerThoughts?: import('../runtime/inner-thoughts').InnerThought[];
    /** Fixed-format recap of this reply; the player may edit it. Older turns reach the model only through it. */
    summary?: string;
  }[];
}

export type WorldAction =
  | import('../runtime/leisure').LeisureAction
  | import('../runtime/handset-store').HandsetStoreAction
  | { type: 'receive_cafe_gift'; offerId: string }
  | import('../runtime/fortune-kiosk').FortuneKioskAction
  | { type: 'claim_mystery_gift' }
  | { type: 'claim_second_mystery_gift' }
  | { type: 'wardrobe_choose'; outfitId: string }
  | { type: 'switch_protagonist'; target: import('../runtime/dual-protagonists').ProtagonistId }
  | { type: 'phone_app'; requestId: string; owner: import('../runtime/dual-protagonists').ProtagonistId; command: import('../runtime/protagonist-world').PhoneCommand }
  | { type: 'talent_edit'; owner: import('../runtime/dual-protagonists').ProtagonistId; command: import('../runtime/talent-state').TalentEdit }
  | { type: 'talent_note'; owner: import('../runtime/dual-protagonists').ProtagonistId; book: string; text: string }
  | (import('../runtime/talent-world').TalentUse & { owner: import('../runtime/dual-protagonists').ProtagonistId })
  | { type: 'strategy'; requestId: string; command: import('../runtime/strategy').StrategyCommand }
  | { type: 'society'; requestId: string; command: import('../runtime/society').SocietyCommand }
  | ({ type: 'save_contact' } & ContactProfileInput)
  | { type: 'choose_academics'; majorId: string }
  | { type: 'buy_item'; itemId: string; quantity: number }
  | { type: 'pack_item'; itemId: string; quantity: number }
  | { type: 'pack_service'; serviceId: string; quantity: number }
  | { type: 'gift_item'; itemId: string; quantity: number; npcId: string; affinityDelta: number; reason: string }
  | { type: 'equip_item' | 'unequip_item'; itemId: string; slot?: import('../runtime/equipment').EquipmentSlot | null }
  | { type: 'use_item'; itemId: string }
  | { type: 'cook_begin'; recipeId: string }
  | { type: 'cook_cancel'; sessionId: string }
  | { type: 'cook_settle'; sessionId: string; position: number }
  | import('../runtime/edogawa').WorkshopOrder
  | { type: 'location_service'; serviceId: string; minutes?: number; knowledgeGain?: number }
  | { type: 'law_case'; phase: 'accept' | 'investigate' | 'present' | 'sherry'; caseId?: string; evidenceId?: string }
  | { type: 'courtroom'; phase: 'filter' | 'accept-preset' | 'confirm-filing' | 'migrate-legacy' | 'sherry' | 'enroll-law' | 'accept-settlement' | 'reject-settlement' | 'withdraw' | 'pay-term' | 'collect-term' | 'fulfill-term' | 'return-office'; offerId?: string; termId?: string; categories?: import('../runtime/courtroom').CourtCategory[] }
  | { type: 'novel_travel'; locationId: string; vehicleId?: string; mode?: 'walk' | 'bike' | 'tram' | 'taxi'; taxiQuoteId?: string }
  | { type: 'novel_approach'; interactionId: string }
  | { type: 'enter_interior'; roomId: string }
  | { type: 'leave_interior' }
  | { type: 'interior_interact'; interactionId: string; practiceMode?: import('../runtime/campus-interiors').BassPracticeMode; registration?: import('../runtime/livehouse').BandRegistrationInput; booking?: import('../runtime/livehouse').BookingInput }
  | { type: 'interior_rest'; optionId: string }
  | { type: 'interior_rest'; roomId: string; minutes: number }
  | { type: 'interior_study'; interactionId: string; optionId: string; subjectId: string }
  | { type: 'read_subject'; subjectId: string; optionId: string }
  | { type: 'ride_transit'; vehicleId: string; stopId: string }
  | { type: 'encounter'; personId: string }
  /** Stop talking face to face; the person stays where they are. */
  | { type: 'end_encounter' }
  | { type: 'wait'; minutes: number }
  | { type: 'add_custom_protagonist'; profile: import('../runtime/custom-protagonist-profile').CustomProtagonistProfile }
  | { type: 'add_custom_protagonist'; profile: import('../runtime/custom-protagonist-profile').CustomProtagonistProfile }
  | { type: 'read_phone'; id: string }
  | { type: 'complete_schedule'; id: string }
  | {
      type: 'debug_update';
      player?: Partial<PlayerState>;
      clock?: Partial<WorldState['clock']>;
      locationId?: string;
      schedule?: WorldState['schedule'];
      calendar?: {
        protagonistId: import('../runtime/dual-protagonists').ProtagonistId;
        events: import('../runtime/protagonist-world').CalendarEvent[];
      };
    };

export interface Location {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  x: number;
  y: number;
}

/** Validated narrative output. IDs, timestamps and read state are assigned by the runtime. */
export type StoryAction =
  | { type:'talent_award'; reason:string }
  | import('../runtime/talent-world').TalentUse
  | import('../runtime/leisure').LeisureAction
  | { type: 'go_home' }
  | { type: 'enter_interior'; roomId: string }
  /** Walk up to a present person and start talking face to face; same settlement as the talk button. */
  | { type: 'talk'; personId: string }
  | { type: 'exchange_contact'; npcId: string; consentQuote: string }
  | { type: 'send_sms'; targetId: string; text: string }
  /** Same settlement as the phone's 群聊设置: create, rename, add, remove or leave a group. */
  | { type: 'group_chat'; op: 'create' | 'rename' | 'add' | 'remove' | 'leave'; groupId: string | null; name: string | null; memberIds: string[] }
  | { type: 'social_invite'; targetId: string; source: 'meeting' | 'sms'; locationId: string; day: number; time: string; message: string;
      outcome: 'pending' | 'accepted' | 'declined'; responseQuote?: string;
      agenda?: import('../runtime/social-agenda').SocialAgendaDraft }
  | { type: 'social_agenda'; invitationId: string; decision: 'plan' | 'revise' | 'cancel' | 'no_show';
      triggerId: string; reason: string; agenda?: import('../runtime/social-agenda').SocialAgendaDraft }
  | { type: 'travel'; locationId: string; mode?: 'walk' | 'bike' | 'tram' | 'taxi' }
  | { type: 'rest'; minutes: number; kind: 'sleep' | 'rest' | 'wait' }
  // Court observation can use any integer duration; the narrator chooses its knowledge grant.
  | import('../runtime/edogawa').WorkshopOrder
  | { type: 'service'; serviceId: string; minutes?: number; knowledgeGain?: number }
  | { type: 'buy'; itemId: string; quantity: number }
  | { type: 'pack'; itemId: string; quantity: number }
  | { type: 'takeaway'; serviceId: string; quantity: number }
  | { type: 'gift'; itemId: string; quantity: number; npcId: string; affinityDelta: number; reason: string }
  | { type: 'create_item'; itemId: string; quantity: number; reason: string; definition?: import('../runtime/story-items').StoryItemDetails }
  | ({ type: 'campus_bond' } & import('../runtime/npc-world').CampusBondChange)
  | { type: 'create_npc'; npcId: string; reason: string; definition?: import('../runtime/npc-world').StoryNpcDetails }
  | { type: 'npc_give'; npcId: string; itemId: string; quantity: number; reason: string }
  | { type: 'receive_scene_gift'; npcId: string; itemId: string }
  | { type: 'npc_trait_gift'; npcId: string; itemId: string; quantity: number; traitId: string; reason: string }
  | { type: 'equip' | 'unequip'; itemId: string; slot?: import('../runtime/equipment').EquipmentSlot | null }
  | { type: 'use'; itemId: string }
  | { type: 'interact'; interactionId: string; practiceMode?: import('../runtime/campus-interiors').BassPracticeMode }
  | { type: 'study'; subjectId: string; minutes: number }
  | { type: 'schedule'; title: string; locationId: string; time: string }
  | { type: 'complete_schedule'; id: string }
  | { type: 'promote_relationship'; npcId: string; reason: string }
  | { type: 'confession'; npcId: string; outcome: ConfessionStatus; quote: string }
  | { type: 'relationship'; npcId: string; delta: number; reason: string }
  | { type: 'social_skill'; skillId: import('../runtime/social-skills').SocialSkillId; deviation: import('../runtime/social-skills').SocialDeviation; reason: string; npcId?: string }
  | { type: 'transfer'; from: string; to: string; cents: number; reason: string }
  | { type: 'court_docket'; offers: import('../runtime/courtroom').CourtOffer[] }
  | { type: 'court_special'; offer: import('../runtime/courtroom').CourtOffer }
  | { type: 'court_open'; offerId: string; respondent: string; white: string; evidence: import('../runtime/courtroom').CourtEvidence[] }
  | { type: 'court_quote'; defendant: string; reason: string; risk: string; category: import('../runtime/courtroom').CourtCategory; lawyer: import('../runtime/dual-protagonists').ProtagonistId | null; sherry: boolean; courtFeeYen: number; lawyerFeeYen: number; sherryFeeYen: number }
  | { type: 'court_step'; key: string; kind: 'testimony' | 'insight' | 'contradiction'; summary: string }
  | { type: 'court_assist'; who: 'sherry' }
  | { type: 'court_settlement'; summary: string; defendantConsented: boolean; terms: import('../runtime/court-legal-effects').CourtTermDraft[] }
  | { type: 'court_fulfill'; termId: string; description: string }
  | { type: 'court_finish'; verdict: 'win' | 'loss' | 'settled' | 'withdrawn'; summary: string; order?: import('../runtime/courtroom').CourtJudgmentOrder }
  | { type: 'activity'; label: string; minutes: number; effects: { energy: number; morale: number; stress: number; health: number; balance: number; satiety: number; foodEnergy: number } };

/** A validated, persisted event in one non-controlled protagonist's viewpoint. */
export interface OtherSideEvent {
  /** A co-located group has exactly one event and one narrative, never duplicate tags. */
  protagonists: import('../runtime/dual-protagonists').ProtagonistId[];
  text: string;
  /** Optional shared destination. Omitting it preserves each person's position. */
  locationId?: string;
  /** Per-character relative changes only; no wallet, inventory, time or arbitrary patches. */
  variables?: Partial<Record<import('../runtime/dual-protagonists').ProtagonistId,
    Partial<Pick<PlayerState, 'energy' | 'health' | 'stress' | 'morale' | 'satiety' | 'foodEnergy'>>>>;
  /** Only currently co-located, eligible NPCs; never a switchable viewpoint. */
  npcs?: { id: string; locationId?: string; status?: string; affinityDelta?: number }[];
  /** Canonical two-sided off-screen SMS; sender must be part of this event. */
  messages?: { from: import('../runtime/dual-protagonists').ProtagonistId; to: import('../runtime/dual-protagonists').ProtagonistId; text: string }[];
}

export interface GeneratedStory {
  /** Unspoken thoughts of this turn's speakers, saved on the story entry for the person card. */
  innerThoughts?: import('../runtime/inner-thoughts').InnerThought[];
  /** Fixed-format recap of this turn, saved on the story entry. */
  turnSummary?: string;
  /** Structured in-scene clothing changes. These are committed atomically with the story. */
  wardrobeUpdates?: import('../runtime/wardrobe-state').WardrobeUpdate[];
  /** Optional character-authored pages; not world actions or character knowledge grants. */
  notebookPages?: import('../runtime/notebook').NotebookDraft[];
  otherSide?: OtherSideEvent[];
  returnStory?: string;
  text: string;
  phoneMessages: { npcId: string; text: string }[];
  worldActions?: StoryAction[];
  contactRequests?: import('../runtime/npc-phone').ContactProposal[];
  phoneDecision?: 'silence';
  /** An NPC/other-protagonist SMS may decide one previously sent invitation. */
  inviteDecision?: import('../runtime/natural-interactions').SocialInvitationDecision;
  /** SMS can suggest a duration. Only the local scheduler owns the itinerary. */
  inviteAgenda?: import('../runtime/sms-visit').VisitPreference;
  /** Optional off-screen novel passage accompanying a manually requested SMS reply. */
  phoneSceneText?: string;
  autonomousSmsText?: string | null;
  bandDecision?: import('../runtime/livehouse').BandDecision;
  weeklySummary?: { week: number; text: string };
  /** Internal runtime delivery receipt; never produced by, or sent to, the LLM. */
  worldChronicleReceipt?: import('../runtime/world-chronicle').WorldChronicleReceipt;
  /** First confirmed visual outfit, captured by the bridge and never produced by the model. */
  wardrobeBootstrap?: import('../runtime/wardrobe-state').WardrobeState;
}

export type StoryGenerationOptions = {
  kind: 'autonomous_sms';
  ticketId: string;
} | {
  kind: 'phone_reply' | 'npc_phone_reply' | 'band_invitation_reply';
  messageId: string;
} | {
  kind: 'interaction_event';
  interaction: { label: string; action: WorldAction };
} | {
  kind: 'contact_introduction';
  contact: { id?: string; name: string; portraitId: CharacterPortraitId; sourcePersonId: string | null; summary: string };
} | {
  kind: 'notebook_compose';
  personId: string;
  spreadIndex: number;
  targetSide: 'left' | 'right';
  instruction?: string;
};

export interface InteractionOptions {
  /** The player already animated the last bite locally. Canonical action is still the normal service. */
  presentation?: 'table-settlement';
  tableStarted?: number;
}

export interface InteractionPresentation {
  phase: 'progress' | 'sighting' | 'choice' | 'generating' | 'error';
  eating?: boolean;
  tableSettlement?: boolean;
  tableEvent?: boolean;
  diningEffect?: import('./consumable-effect').ConsumableEffect;
  diningId?: string;
  travelSightings?: readonly import('./travel-art/encounters').Sighting[];
  spotlight?: import('./travel-art/encounters').Sighting;
  meeting?: import('./travel-art/encounters').Meeting;
  journey?: TransitJourney;
  /** Visual clock is complete even if an optional event is waiting at 75%. */
  travelProgress?: number;
  travelSpeed?: import('./travel-art/shots').TravelSpeed;
  label: string;
  progress: number;
  error?: string;
  detail?: string;
}

export interface Bridge {
  shelf?: import('../runtime/save-slots.js').SaveShelf;
  reopen?(): void;
  kind: 'demo' | 'tavern';
  label: string;
  session(): string | null;
  /** Read the active SillyTavern persona only when explicitly requested by the player. */
  readPersona?(): import('../runtime/custom-protagonist-profile').CustomProtagonistProfile | null;
  load(): WorldState;
  save(state: WorldState, options?: { weekCheckpoint?: WorldState; storyTurn?: import('../runtime/story-reroll').StoryTurnCheckpoint; replaceStoryId?: string; ucTextRewrite?: boolean; ucRecovered?: import('../runtime/story-reroll').StoryTurnCheckpoint | null; finalizeStory?: boolean; parcelOpening?: boolean; fortuneKiosk?: boolean; talents?: boolean; orderPickup?: boolean; dining?: boolean }): void;
  loadWeekCheckpoint?(): WorldState | null;
  loadStoryCheckpoint?(): import('../runtime/story-reroll').StoryTurnCheckpoint | null;
  drainStoryNotebooks?(): Promise<boolean>;
  onSessionChange(callback: () => void): () => void;
  generate(text: string, state: WorldState, options?: StoryGenerationOptions, historical?: boolean): Promise<GeneratedStory>;
  /** Isolated phone task. No story preset, private history or lore injection. */
  generatePhoneText?(system: string, input: string): Promise<string>;
  cancel(): void;
  dispose(): void;
}

export interface ShellModel {
  mode: Bridge['kind'];
  memoryScope?: string;
  state: WorldState;
  busy: boolean;
  weekCheckpointAvailable?: boolean;
  rerollStoryId?: string;
  rerollingStory?: boolean;
  /** Temporary presentation lock; never serialized into WorldState. */
  switchingProtagonist?: boolean;
  /** The sent message whose reply is being generated; the phone shows the other side typing. Never serialized. */
  phoneReplyFor?: string | null;
  interaction?: InteractionPresentation | null;
  transitArrivals?: JourneyReceipt[];
  notice: string;
  connection: string;
  externalPhoneAvailable: boolean;
  externalPhoneOpen: boolean;
  phoneStatus: 'idle' | 'loading' | 'ready' | 'error';
  phoneError: string;
  phoneSource: 'native' | 'none' | 'extension' | 'embedded';
  phoneRoute?: { page: 'messages' | 'editor' | 'stock'; target: string; sequence: number }
    | { page: 'forum'; target: string; sequence: number; photo: import('../runtime/dining').DishPhoto; binding: string };
  phoneLinkStatus: 'idle' | 'loading' | 'ready' | 'error';
  phoneLinkError: string;
  phoneUnread: number;
  phoneContactUnread: { npcId: string; unread: number }[];
  /** Incremented whenever a story turn commits new notebook pages so open panels refresh. */
  notebookRevision?: number;
  /** On-demand SMS viewpoint, never a main-story reading cursor jump. */
  phoneSceneJump?: { id: string; token: number; viewpoint: string };
  /** A model reply the program refused, open for the player to correct and resubmit. */
  rejectedReply?: RejectedReplyPresentation | null;
}

export interface RejectedReplyPresentation {
  /** What the reply was for, e.g. 剧情回复 or 短信回复. */
  title: string;
  /** Why it was refused; updated after each failed resubmission. */
  reason: string;
  /** The model's original text, or a fill-in shape when nothing usable came back. */
  text: string;
  /** True when nothing usable came back and the player writes the reply from scratch. */
  scratch: boolean;
  working: boolean;
}

export interface ShellActions {
  commitParcelOpening?(action: import('../runtime/parcel-opening').EnrollmentAction): void;
  beginProtagonistSwitch?(target: import('../runtime/dual-protagonists').ProtagonistId): import('./protagonist-switch').ProtagonistSwitchLease | null;
  dispatch(action: WorldAction): void;
  saveTableBite?(order: import('./dining-order').TableOrder): boolean;
  interact?(action: WorldAction, options?: InteractionOptions): Promise<boolean>;
  resolveInteraction?(accept: boolean): Promise<void>;
  setTravelSpeed?(speed: import('./travel-art/shots').TravelSpeed): void;
  skipTravel?(): void;
  inspectTraveler?(id: string, slot?: import('./travel-art/residents').Slot): void;
  answerTraveler?(accept: boolean): boolean;
  cancelInteraction?(): void;
  /** Narrative-only recaps may not submit additional world effects. */
  send(text: string, mode?: 'story' | 'law_narration'): Promise<void>;
  addCustomProtagonist?(profile: import('../runtime/custom-protagonist-profile').CustomProtagonistProfile): boolean;
  readPersona?(): import('../runtime/custom-protagonist-profile').CustomProtagonistProfile | null;
  addCustomProtagonist?(profile: import('../runtime/custom-protagonist-profile').CustomProtagonistProfile): boolean;
  readPersona?(): import('../runtime/custom-protagonist-profile').CustomProtagonistProfile | null;
  openShelf?(entry?: string): void;
  rerollStory?(entryId: string): Promise<void>;
  prepareStoryNotebook?(): Promise<void>;
  previewWeek?(): Promise<import('../runtime/week-skip').WeekSkipPreview>;
  confirmWeek?(): void;
  cancelWeek?(): void;
  exportWeekCheckpoint?(): void;
  /** Only replaces the saved story body's text; no world actions are replayed. */
  editStoryEntry?(entryId: string, expectedText: string, revisedText: string): boolean;
  editStorySummary?(entryId: string, expectedSummary: string, revisedSummary: string): boolean;
  /** Re-run the same checks on a corrected reply; on success it settles exactly like a normal reply. */
  submitRejectedReply?(text: string): Promise<boolean>;
  /** Give up on the refused reply; nothing from it is written. */
  dismissRejectedReply?(): void;
  exit(): void;
  switchChat(): void;
  phoneApi?: ReturnType<typeof import('./world-phone').createWorldPhoneApi>;
  readHandsetThread?(binding: string, contactId: string, visibleIds: string[]): void;
  savePhoneContact?(draft: ContactProfileDraft): void;
  generatePhoneIntro?(draft: ContactProfileDraft): Promise<string>;
  refreshNetwork?(parentId?: string): Promise<void>;
  requestTikTokFeed?(): Promise<import('../runtime/handset-store').RecommendedClip[]>;
  draftPeekChat?(npcId: string): Promise<import('./phone/peek-draft').PeekLine[]>;
  draftPeekPages?(npcId: string, keep?: boolean): Promise<import('../runtime/npc-peek-pages').NpcPeekPages>;
  openPhone(anchor?: HTMLElement): void;
  closePhone(): void;
  openPhoneContact(npcId: string): Promise<void>;
  openPhoneStock?(code: string): void;
  openDiningPost?(text: string, photo: import('../runtime/dining').DishPhoto): void;
  openPhoneContactEditor?(sourcePersonId?: string): Promise<void>;
  performPhoneCommand?(
    owner: import('../runtime/dual-protagonists').ProtagonistId,
    command: import('../runtime/protagonist-world').PhoneCommand,
  ): { ok: true } | { ok: false; error: string };
  clipNotebookItem?(artifact: {
    itemType: 'receipt';
    presetId: string;
    caption: string;
    sourceRef: { kind: 'ledger'; id: string; day: number };
    dataPayload: Record<string, unknown>;
  }): Promise<boolean>;
  retryPhoneSync(): void;
  composeNotebookPage?(options: {
    personId: string;
    spreadIndex: number;
    targetSide: 'left' | 'right';
    instruction?: string;
  }): Promise<import('../runtime/notebook').NotebookDraft | null>;
  setDismissHandler?(handler: (() => boolean) | undefined): void;
}


