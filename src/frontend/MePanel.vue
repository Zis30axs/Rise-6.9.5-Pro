<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import MeGlyph from './MeGlyph.vue';
import MeCoverArt from './MeCoverArt.vue';
import soyoSummerProfile from '../../assets/profile-portraits/soyo-summer.webp?inline';
import { resolveProtagonistPhonePose } from './protagonist-phone-art';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import AcademicProgress from './AcademicProgress.vue';
import AcademicCorrection from './AcademicCorrection.vue';
import AcademicTimetable from './AcademicTimetable.vue';
import SocialSkills from './SocialSkills.vue';
import InventoryPanel from './InventoryPanel.vue';
import WardrobePanel from './WardrobePanel.vue';
import InvitationBook from './InvitationBook.vue';
import SocietyPanel from './SocietyPanel.vue';
import NotebookPanel from './NotebookPanel.vue';
import { invitationCards } from './invitation-book';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import { locations, getNovelTravelQuote } from '../runtime/model';
import { getAcademicOverview } from '../runtime/academics';
import { studyEfficiency } from '../runtime/study-efficiency';
import { getStoreAvailability } from '../runtime/convenience-store';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { protagonistRecap } from '../runtime/protagonist-narrative';
import { formatGameDate, formatGameStamp, gameCalendar } from '../runtime/game-calendar';
import { gameCalendarOccasions, upcomingGameCalendarOccasions } from '../runtime/japan-calendar-events';
import { diagnosePlayerIllnesses } from '../runtime/illness';
import { lawCases, lawOwner } from '../runtime/law-career';
import { instrumentSkill, INSTRUMENT_SKILL_CAP } from '../runtime/livehouse-visit';
import { FOCUS_CATALOG, TRAIT_CATALOG, SPIRIT_CATALOG, createGameStrategyState } from '../runtime/strategy';
import { transitStops, transitVehicles } from '../runtime/transit';
import { available, freshTalents } from '../runtime/talent-state';
import type { ShellActions, ShellModel } from './types';

export type MeTab = 'body' | 'carry' | 'wardrobe' | 'assets' | 'rel' | 'note';
export type MeNoteView = 'book' | 'journal';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  initialTab?: MeTab;
  initialNoteView?: MeNoteView;
  tabNonce?: number;
  notebookExpanded?: boolean;
  nearbyPersonIds?: string[];
  placeLabel?: string;
  localTime?: string;
  weatherLabel?: string;
  playableCast?: readonly ProtagonistId[];
  switchingLocked?: boolean;
  canImportPersona?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  talents: [];
  settings: [];
  switchProtagonist: [id: ProtagonistId];
  importPersona: [];
  phone: [];
  stock: [code?: string];
  notebook: [];
  notebookModeChange: [active: boolean];
  tabChange: [tab: MeTab];
  toggleNotebookExpand: [];
  idcard: [personId: string];
  relations: [];
  store: [];
  transit: [];
  travelled: [];
  route: [];
  composeInvitation: [text: string];
  travelInvitation: [id: string];
}>();

const tab = ref<MeTab>(props.initialTab ?? 'body');
const panelBody = ref<HTMLElement>();
const spread = ref<HTMLElement>();
const tablist = ref<HTMLElement>();
const tabUid = useId();
const sections = [
  { id: 'body', label: '身心', icon: 'pulse' },
  { id: 'carry', label: '背包', icon: 'bag' },
  { id: 'wardrobe', label: '衣柜', icon: 'shirt' },
  { id: 'assets', label: '资产', icon: 'wallet' },
  { id: 'rel', label: '关系', icon: 'people' },
  { id: 'note', label: '手账', icon: 'book' },
] as const satisfies ReadonlyArray<{ id: MeTab; label: string; icon: string }>;
const chooser = ref(false);
const switchButton = ref<HTMLButtonElement>();
const castShelf = ref<HTMLElement>();
const skillsOpen = ref(false);
const portraitFailed = ref(false);
function checkPortrait(event: Event) {
  // A media-light preview can legitimately resolve absent artwork to a transparent pixel.
  const img = event.target as HTMLImageElement;
  if (img.naturalWidth <= 1 || img.naturalHeight <= 1) portraitFailed.value = true;
}
function moveTab(event: KeyboardEvent) {
  const index = sections.findIndex(section => section.id === tab.value);
  const delta = event.key === 'ArrowRight' ? 1 : -1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1
    : (index + delta + sections.length) % sections.length;
  tab.value = sections[next]!.id;
  void nextTick(() => tablist.value?.querySelector<HTMLElement>('[data-me-tab="' + tab.value + '"]')?.focus());
}
function setChooser(open: boolean, restoreFocus = true) {
  chooser.value = open;
  if (open) void nextTick(() => castShelf.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus());
  else if (restoreFocus) switchButton.value?.focus();
}
function chooseProtagonist(id: ProtagonistId) {
  setChooser(false);
  emit('switchProtagonist', id);
}
async function goToJournal() {
  tab.value = 'note';
  noteView.value = 'journal';
  await nextTick();
  panelBody.value?.focus({ preventScroll: true });
}
function meterFill(value: number, max: number) {
  return Math.max(0, Math.min(100, value / max * 100));
}
const noteView = ref<MeNoteView>(props.initialNoteView ?? 'book');
watch([() => props.initialTab, () => props.tabNonce], ([next]) => {
  if (next) tab.value = next;
});
watch([() => props.initialNoteView, () => props.tabNonce], ([next]) => {
  if (next) noteView.value = next;
});
watch(tab, next => emit('tabChange', next), { immediate: true });
watch([tab, noteView, () => props.tabNonce], () => {
  if (panelBody.value) panelBody.value.scrollTop = 0;
  if (spread.value) spread.value.scrollTop = 0;
}, { flush: 'post' });
const notebookActive = computed(() => tab.value === 'note' && noteView.value === 'book');
watch(notebookActive, active => emit('notebookModeChange', active), { immediate: true });
onBeforeUnmount(() => emit('notebookModeChange', false));

const protagonist = computed(() => activeProtagonist(props.model.state));
const displayName = computed(() => protagonistName(props.model.state, protagonist.value));
const currentLocation = computed(() => locations.find(item => item.id === props.model.state.locationId)?.name ?? '未知地点');
const customAvatar = (id: ProtagonistId) => id === 'custom' ? props.model.state.protagonists?.customProfile?.avatar : undefined;
const portrait = computed(() => protagonist.value === 'soyo'
  ? { src: soyoSummerProfile }
  : resolveProtagonistPhonePose(protagonist.value, { locationId: props.model.state.locationId }));
watch(() => portrait.value?.src, () => { portraitFailed.value = false; });
watch(protagonist, () => {
  chooser.value = false;
  if (panelBody.value) panelBody.value.scrollTop = 0;
  if (spread.value) spread.value.scrollTop = 0;
}, { flush: 'post' });
const academicOverview = computed(() => getAcademicOverview(props.model.state.academics));
const minute = computed(() => (props.model.state.clock.day - 1) * 1440 + props.model.state.clock.hour * 60 + props.model.state.clock.minute);
const strategy = computed(() => props.model.state.protagonists?.strategy ?? createGameStrategyState(minute.value));
const strategyProfile = computed(() => strategy.value.people[protagonist.value]);
const activeFocus = computed(() => FOCUS_CATALOG.find(f => f.id === strategyProfile.value.active?.id) ?? null);
const traits = computed(() => strategyProfile.value.traits.flatMap(id => TRAIT_CATALOG.filter(row => row.id === id)));
const spirits = computed(() => strategyProfile.value.spirits.flatMap(item => SPIRIT_CATALOG.filter(row => row.id === item.id)));

const meters = computed(() => [
  { id: 'energy', label: '精力', value: props.model.state.player.energy, max: 100, color: '#f2d29b' },
  { id: 'morale', label: '精神', value: props.model.state.player.morale, max: 100, color: '#97d3c9' },
  { id: 'stress', label: '压力', value: props.model.state.player.stress, max: 100, color: '#eca493' },
  { id: 'health', label: '健康', value: props.model.state.player.health, max: 100, color: '#a7bce9' },
]);

const activeIllnesses = computed(() => diagnosePlayerIllnesses(props.model.state.player));
const instrument = computed(() => instrumentSkill(props.model.state));
const storeAvailability = computed(() => getStoreAvailability(props.model.state));

const invitations = computed(() => invitationCards(props.model.state));
const pendingInviteCount = computed(() => invitations.value.filter(i => i.shelf === 'pending' || i.shelf === 'upcoming').length);

const calendarDate = computed(() => gameCalendar(props.model.state.clock.day));
const calendarLabel = computed(() => `${formatGameDate(props.model.state.clock.day)} · ${calendarDate.value.weekdayLabel}`);
const dayNumber = computed(() => String(props.model.state.clock.day).padStart(2, '0'));
const upcomingPlan = computed(() => props.model.state.schedule
  .filter(plan => !plan.done)
  .sort((a, b) => a.time.localeCompare(b.time))[0]);
const todayOccasions = computed(() => gameCalendarOccasions(props.model.state.clock.day));
const upcomingOccasions = computed(() => upcomingGameCalendarOccasions(props.model.state.clock.day, 30).slice(0, 6));
const stockReviews = computed(() => props.model.state.protagonists?.devices[protagonist.value].calendar
  .filter(event => event.stockCode && Math.floor(event.start / 1440) === props.model.state.clock.day - 1)
  .sort((a, b) => a.start - b.start) ?? []);
const reviewTime = (start: number) => `${String(Math.floor(start / 60) % 24).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`;
const recentChanges = computed(() => props.model.state.journal.slice(-6).reverse());
const lifeRecap = computed(() => protagonistRecap(props.model.state));
const lawProgress = computed(() => lawOwner(props.model.state));
const locationName = (id: string) => locations.find(item => item.id === id)?.name ?? '约定地点';

async function travelToPlan(locationId: string) {
  if (await runInteraction(props.model, props.actions, { type: 'novel_travel', locationId })) emit('travelled');
}

function courseTravelBlocked(locationId: string) {
  return getNovelTravelQuote(props.model.state, locationId).blockedReason;
}
</script>

<template>
  <section
    class="uc-me-view me-editorial"
    :class="{
      'is-notebook-active': notebookActive,
      'is-notebook-expanded': notebookActive && !!notebookExpanded,
    }"
    :data-me-owner="protagonist"
    :data-me-page="tab"
    data-me-panel
    aria-label="我"
    @keydown.esc="chooser && (setChooser(false), $event.stopPropagation())"
  >
    <header class="me-masthead">
      <h2 class="me-masthead-title"><MeGlyph name="brand" /> 个人档案</h2>
      <div class="me-header-actions">
        <button v-if="playableCast?.length" ref="switchButton" type="button" class="me-cast-trigger" aria-label="切换主角"
          :aria-expanded="chooser" :aria-controls="`${tabUid}-cast`" data-me-switch @click="setChooser(!chooser)">
          <span><MapCharacterAvatar :name="displayName" :protagonist-id="protagonist" :custom-avatar="customAvatar(protagonist)" /></span>
          <b>{{ tab === 'body' ? '切换主角' : displayName }}</b><MeGlyph name="down" />
        </button>
        <button type="button" class="me-icon-button" aria-label="辅助模型" title="辅助模型" data-me-model @click="emit('settings')"><MeGlyph name="settings" /></button>
        <button type="button" class="pn-close me-icon-button me-close-button" aria-label="关闭个人面板" title="关闭个人面板" @click="emit('close')"><MeGlyph name="close" /></button>
      </div>
      <div v-if="chooser" ref="castShelf" :id="`${tabUid}-cast`" class="me-cast-shelf" role="group" aria-label="选择主角">
        <button v-for="id in playableCast" :key="id" type="button" class="me-cast-option" :aria-current="id === protagonist ? 'true' : undefined"
          :data-me-switch-to="id" :disabled="id !== protagonist && !!switchingLocked" @click="id === protagonist ? setChooser(false) : chooseProtagonist(id)">
          <span class="me-cast-face"><MapCharacterAvatar :name="protagonistName(model.state, id)" :protagonist-id="id" :custom-avatar="customAvatar(id)" /></span>
          <span>{{ protagonistName(model.state, id) }}</span><small v-if="id === protagonist">当前</small><MeGlyph v-else name="arrow" />
        </button>
        <button v-if="canImportPersona" type="button" class="me-cast-option me-cast-import" :disabled="switchingLocked"
          @click="setChooser(false); emit('importPersona')"><MeGlyph name="plus" /><span>导入酒馆 Persona</span></button>
      </div>
    </header>

    <nav ref="tablist" class="me-index" role="tablist" aria-label="个人分页"
      @keydown.left.prevent="moveTab" @keydown.right.prevent="moveTab" @keydown.home.prevent="moveTab" @keydown.end.prevent="moveTab">
      <button v-for="section in sections" :id="`${tabUid}-tab-${section.id}`" :key="section.id" type="button" role="tab"
        :aria-selected="tab === section.id" :aria-controls="`${tabUid}-panel`" :tabindex="tab === section.id ? 0 : -1"
        :data-me-tab="section.id" @click="setChooser(false, false); tab = section.id">
        <MeGlyph :name="section.icon" /><span>{{ section.label }}</span>
        <i v-if="section.id === 'rel' && pendingInviteCount" :aria-label="`${pendingInviteCount} 项邀约`" class="me-index-count">{{ pendingInviteCount }}</i>
      </button>
    </nav>

    <div ref="spread" class="me-spread" @click.capture="chooser && setChooser(false, false)">
      <aside v-if="!notebookActive" class="me-profile" aria-label="当前视角">
        <article class="me-cover">
          <MeCoverArt />
          <div class="me-cover-portrait" aria-hidden="true">
            <img v-if="portrait && !portraitFailed" :key="portrait.src" :src="portrait.src" alt=""
              draggable="false" @error="portraitFailed = true" @load="checkPortrait" />
            <MapCharacterAvatar v-else :name="displayName" :protagonist-id="protagonist" :custom-avatar="customAvatar(protagonist)" />
          </div>
          <div class="me-cover-copy">
            <p class="me-cover-kicker">第 {{ dayNumber }} 天</p>
            <h3 :class="{ 'me-cover-custom': protagonist === 'custom' }">{{ displayName }}</h3>
            <p v-if="academicOverview" class="me-cover-major">{{ academicOverview.major.name }}专业</p>
            <p class="me-cover-place"><MeGlyph name="pin" />{{ placeLabel || currentLocation }}</p>
            <footer class="me-cover-date">
              <time :datetime="calendarDate.iso">{{ calendarLabel }}</time>
              <span v-if="localTime || weatherLabel"><strong>{{ localTime }}</strong>{{ weatherLabel }}</span>
            </footer>
          </div>
        </article>
        <div class="me-shortcuts">
          <button type="button" data-me-credentials @click="emit('idcard', protagonist)">
            <MeGlyph name="badge" /> 证件夹 <MeGlyph name="arrow" />
          </button>
          <button type="button" data-me-stars @click="emit('relations')">
            <MeGlyph name="stars" /> 关系星图 <MeGlyph name="arrow" />
          </button>
        </div>
      </aside>

      <div :id="`${tabUid}-panel`" ref="panelBody" class="pn-body me-page" role="tabpanel" :aria-labelledby="`${tabUid}-tab-${tab}`"
        :class="{ 'me-page-body': tab === 'body' }" tabindex="0">
      <template v-if="tab === 'body'">
        <div class="me-edition">
          <section class="me-vitals" data-status-section="body" aria-label="此刻身心">
            <div class="me-module-head">
              <h3>此刻身心</h3>
              <button type="button" class="me-rest-action" :disabled="model.busy" @click="runInteraction(model, actions, { type: 'wait', minutes: 15 })">
                <MeGlyph name="moon" /> 小憩 15 分
              </button>
            </div>
            <div class="me-meters">
              <div v-for="m in meters" :key="m.id" class="me-meter" :style="{ '--level-color': m.color }">
                <span>{{ m.label }}</span>
                <div><strong :data-player-stat="m.id">{{ formatGameNumber(m.value) }}</strong><small> / {{ m.max }}</small></div>
                <div class="me-track" aria-hidden="true"><i :style="{ width: meterFill(m.value, m.max) + '%' }"></i></div>
              </div>
            </div>
            <dl class="me-vitals-foot">
              <div><dt>饱腹</dt><dd data-player-stat="satiety">{{ formatGameNumber(model.state.player.satiety) }} <small>/ 100</small></dd></div>
              <div><dt>食物能量</dt><dd data-player-stat="foodEnergy">{{ formatGameNumber(model.state.player.foodEnergy) }} <small>kcal</small></dd></div>
              <div data-status-section="illness"><dt>身体状况</dt><dd :class="{ 'me-warning': activeIllnesses.length }">{{ activeIllnesses.length ? `${activeIllnesses.length} 项不适` : '状况良好' }}</dd></div>
            </dl>
            <div v-if="activeIllnesses.length" class="me-illness-list">
              <article v-for="illness in activeIllnesses" :key="illness.id" class="me-illness-card" :data-illness="illness.id">
                <div class="me-illness-top"><strong>{{ illness.name }}</strong><span>{{ illness.severityLabel }}</span></div>
                <p>{{ illness.description }} · {{ illness.remedyHint }}</p>
              </article>
            </div>
          </section>

          <section class="me-today" aria-label="今日一页">
            <div class="me-module-head"><h3>今日一页</h3><button type="button" class="me-text-action" data-me-journal @click="goToJournal">日程与手记 <MeGlyph name="arrow" /></button></div>
            <div v-if="upcomingPlan" class="me-today-row"><small>{{ upcomingPlan.time }}</small><p>{{ upcomingPlan.title }}</p></div>
            <div v-else class="me-today-row"><small>日程</small><p>暂无待办</p></div>
            <div v-if="recentChanges[0]" class="me-today-row"><small>最近记录</small><p>{{ recentChanges[0].text }}</p></div>
            <div v-if="traits.length || spirits.length" class="me-traits me-today-traits">
              <span v-for="t in traits" :key="t.id" class="me-trait-tag"><MeGlyph name="spark" />{{ t.title }}</span>
              <span v-for="s in spirits" :key="s.id" class="me-trait-tag me-trait-spirit"><MeGlyph name="diamond" />{{ s.title }}</span>
            </div>
          </section>

          <button v-if="activeFocus" type="button" class="me-route-ticket" @click="emit('route')">
            <MeGlyph name="route" /><span><small>正在推进</small><strong>{{ activeFocus.title }}</strong></span>
            <b>{{ Math.round((strategyProfile.active?.progress ?? 0) / activeFocus.durationMinutes * 100) }}%</b><MeGlyph name="arrow" />
          </button>

          <button type="button" class="me-route-ticket" data-me-talents :disabled="switchingLocked" @click="emit('talents')">
            <MeGlyph name="spark" /><span><small>个人成长</small><strong>天赋树</strong></span>
            <b>{{ available(model.state.talents ?? freshTalents()) }} 点可用</b><MeGlyph name="arrow" />
          </button>

          <details class="me-fold me-skills-fold" :open="skillsOpen" @toggle="skillsOpen = ($event.currentTarget as HTMLDetailsElement).open">
            <summary data-me-skills>
              <MeGlyph name="spark" />
              <span>
                <strong>技艺与学业</strong>
                <small>乐器熟练度 {{ instrument }} / {{ INSTRUMENT_SKILL_CAP }}<template v-if="academicOverview"> · 学习效率 {{ studyEfficiency(model.state) }}%</template></small>
              </span>
              <MeGlyph name="down" />
            </summary>
            <div class="me-skills-content">
              <div class="me-card" data-status-section="instrument">
                <div class="me-kv-block">
                  <div class="me-kv-row"><span class="k">乐器熟练度</span><span data-player-stat="instrument">{{ instrument }} / {{ INSTRUMENT_SKILL_CAP }}</span></div>
                  <div class="me-bar"><i :style="{ width: meterFill(instrument, INSTRUMENT_SKILL_CAP) + '%', background: 'var(--me-accent)' }"></i></div>
                </div>
              </div>
              <AcademicProgress :day="model.state.clock.day" :academics="model.state.academics" />
              <SocialSkills :state="model.state" />
              <AcademicCorrection :model="model" :actions="actions" />
            </div>
          </details>
        </div>
      </template>

      <InventoryPanel v-else-if="tab === 'carry'" :model="model" :actions="actions">
        <template #title>
          <h2>随身背包</h2>
        </template>
      </InventoryPanel>
      <WardrobePanel v-else-if="tab === 'wardrobe'" :model="model" :actions="actions" />

      <template v-else-if="tab === 'assets'">
        <h3 class="me-section-title">账户与资产</h3>
        <button type="button" class="me-balance" @click="emit('phone')">
          <span>Appie Pay · 余额</span>
          <strong>¥ {{ formatGameNumber(model.state.player.balance) }}</strong>
          <small>银行卡与转账流水 <MeGlyph name="arrow" /></small>
          <MeGlyph name="wallet" />
        </button>
        <button type="button" class="me-entry" data-idcard-entry @click="emit('idcard', protagonist)">
          <MeGlyph name="badge" />
          <span><strong>学生证与通行证</strong><small>星见丘大学学生证、Live House 出演通行证与身份证</small></span>
          <MeGlyph name="arrow" />
        </button>
        <button type="button" class="me-entry" data-stock-entry @click="emit('stock')">
          <MeGlyph name="stock" />
          <span><strong>东都证券</strong><small>股票行情、持仓与资金划转</small></span>
          <MeGlyph name="arrow" />
        </button>
        <button v-if="storeAvailability.available" type="button" class="me-entry" data-open-store :disabled="model.busy" @click="emit('store')">
          <MeGlyph name="shop" />
          <span><strong>{{ storeAvailability.shop?.entry ?? '逛商店' }}</strong><small>{{ storeAvailability.shop?.tagline ?? '选购餐食、饮品与日用品' }}</small></span>
          <MeGlyph name="arrow" />
        </button>
      </template>

      <template v-else-if="tab === 'rel'">
        <button type="button" class="me-entry me-people-entry" data-relations-entry @click="emit('relations')">
          <MeGlyph name="stars" />
          <span><strong>关系星图</strong><small>人物档案、关系网与各自的动向</small></span>
          <MeGlyph name="arrow" />
        </button>
        <div data-status-section="social">
          <InvitationBook
            :key="protagonist"
            :model="model"
            :nearby-person-ids="nearbyPersonIds ?? []"
            @compose="emit('composeInvitation', $event)"
            @travel="emit('travelInvitation', $event)"
          />
        </div>

        <div class="me-sec">乐队 · 社交圈 · 联合体</div>
        <SocietyPanel :model="model" :actions="actions" />
      </template>

      <!-- 手账 -->
      <template v-else>
        <nav class="me-note-seg" role="tablist" aria-label="手账分页">
          <button
            type="button"
            role="tab"
            :aria-selected="noteView === 'book'"
            :class="{ on: noteView === 'book' }"
            data-note-subtab="book"
            data-notebook-entry
            @click="noteView = 'book'"
          >手账本</button>
          <button
            type="button"
            role="tab"
            :aria-selected="noteView === 'journal'"
            :class="{ on: noteView === 'journal' }"
            data-note-subtab="journal"
            @click="noteView = 'journal'"
          >日程与手记</button>
        </nav>

        <NotebookPanel
          v-if="noteView === 'book'"
          :model="model"
          :actions="actions"
          :expanded="!!notebookExpanded"
          embedded
          @toggle-expand="emit('toggleNotebookExpand')"
        />

        <template v-else>
          <div class="me-section-cover"><h3 class="me-section-title">今日日程</h3><time :datetime="calendarDate.iso">{{ calendarLabel }}</time></div>
          <AcademicTimetable
            v-if="model.state.academics"
            :major-id="model.state.academics.majorId"
            :day="model.state.clock.day"
            :hour="model.state.clock.hour"
            :minute="model.state.clock.minute"
            :busy="model.busy"
            :current-location-id="model.state.locationId"
            travel-label="前往课程地点"
            :blocked-reason="courseTravelBlocked"
            @travel="travelToPlan"
          />

          <div class="me-card">
            <template v-if="model.state.schedule.length || stockReviews.length">
              <div v-for="plan in model.state.schedule" :key="plan.id" class="me-plan-row" :class="{ done: plan.done }">
                <span class="me-plan-time">{{ plan.time }}</span>
                <div class="me-plan-main">
                  <strong>{{ plan.title }}</strong>
                  <small>{{ locationName(plan.locationId) }}</small>
                </div>
                <div class="me-plan-acts">
                  <button v-if="plan.locationId !== model.state.locationId" type="button" class="fp-btn-line" :data-schedule-destination="plan.locationId" :disabled="model.busy" @click="travelToPlan(plan.locationId)">前往</button>
                  <button type="button" class="fp-btn-gold" :disabled="model.busy || plan.done" @click="runInteraction(model, actions, { type: 'complete_schedule', id: plan.id })">{{ plan.done ? '已完成' : '完成' }}</button>
                </div>
              </div>
              <div v-for="review in stockReviews" :key="review.id" class="me-plan-row" :class="{ done: review.reviewed }">
                <span class="me-plan-time">{{ reviewTime(review.start) }}</span>
                <div class="me-plan-main">
                  <strong>{{ review.title }}</strong>
                  <small>东都证券 · {{ review.duration }} 分钟</small>
                </div>
                <button v-if="review.stockCode" type="button" class="fp-btn-line" @click="emit('stock', review.stockCode)">查看</button>
              </div>
            </template>
            <p v-else class="me-empty-line">今天暂时没有特别安排。</p>
          </div>

          <details class="me-fold" data-calendar-observances>
            <summary>节假日与生日预告</summary>
            <div class="me-card" style="margin-top:8px">
              <div v-for="occasion in todayOccasions" :key="occasion.id" class="me-kv" :data-calendar-event="occasion.id">
                <span class="k">今天 · {{ occasion.name }}</span>
                <span class="v">{{ occasion.kind === 'birthday' ? '生日' : occasion.dayOff ? '假日' : '节庆' }}</span>
              </div>
              <div v-for="occasion in upcomingOccasions" :key="occasion.id" class="me-kv" :data-upcoming-calendar-event="occasion.id">
                <span class="k">{{ occasion.iso.slice(5) }} · {{ occasion.name }}</span>
                <span class="v">{{ occasion.kind === 'birthday' ? '生日' : occasion.dayOff ? '假日' : '节庆' }}</span>
              </div>
            </div>
          </details>

          <div class="me-sec">最近变化</div>
          <div class="me-card" data-status-section="recent">
            <template v-if="recentChanges.length">
              <div v-for="entry in recentChanges" :key="entry.id" class="me-log">
                <time>{{ formatGameStamp(entry.at) }}</time>
                <p>{{ entry.text }}</p>
              </div>
            </template>
            <p v-else class="me-empty-line">活动完成后会在这里留下记录。</p>
          </div>

          <div v-if="model.state.courtroom?.observationKnowledge?.[protagonist]" class="me-card" data-status-section="court-observation" style="margin-top:8px">
            <div class="me-kv">
              <span class="k">法庭旁听见闻</span>
              <span class="v" data-court-observation-total>累计 {{ formatGameNumber(model.state.courtroom?.observationKnowledge?.[protagonist] ?? 0) }} 点</span>
            </div>
          </div>

          <div v-if="lawProgress.active || lawProgress.completedCaseIds.length" class="me-card" data-status-section="law-career" style="margin-top:8px">
            <div class="me-kv">
              <span class="k">律师办案记录</span>
              <span class="v">已结案 {{ lawProgress.completedCaseIds.length }} 件 · 经验 {{ lawProgress.experience }}</span>
            </div>
            <p v-if="lawProgress.active" style="font-size:12px;color:var(--muted);margin-top:4px">正在办理：{{ lawCases.find(item => item.id === lawProgress.active?.caseId)?.title }}</p>
          </div>

          <details v-if="model.state.protagonists" class="me-fold" data-testid="protagonist-recap" :data-owner="protagonist">
            <summary>{{ displayName }} · 各自的日常（{{ lifeRecap.length }}）</summary>
            <div class="me-card" style="margin-top:8px">
              <div v-for="entry in [...lifeRecap].reverse()" :key="entry.id" class="me-log">
                <time>{{ formatGameStamp(entry.at) }}</time>
                <p>{{ entry.text }}</p>
              </div>
              <p v-if="!lifeRecap.length" class="me-empty-line">暂时没有新的个人经历。</p>
            </div>
          </details>

          <details class="me-fold">
            <summary>出行与日常手记（{{ model.state.journal.length }}）</summary>
            <div class="me-card" style="margin-top:8px">
              <div v-if="model.state.transit.lastRide" class="me-kv">
                <span class="k">{{ transitVehicles.find(v => v.id === model.state.transit.lastRide?.vehicleId)?.label }} · {{ transitStops.find(s => s.id === model.state.transit.lastRide?.fromStopId)?.label }} → {{ transitStops.find(s => s.id === model.state.transit.lastRide?.toStopId)?.label }}</span>
                <button type="button" class="fp-btn-line" @click="emit('transit')">交通线路</button>
              </div>
              <div v-for="entry in [...model.state.journal].reverse().slice(0, 20)" :key="entry.id" class="me-log">
                <time>{{ formatGameStamp(entry.at) }}</time>
                <p>{{ entry.text }}</p>
              </div>
            </div>
          </details>
        </template>
      </template>
      </div>
    </div>
  </section>
</template>
