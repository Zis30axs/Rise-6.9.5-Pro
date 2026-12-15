<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { academicMajors, getAcademicMajor, getAcademicProgress, getAcademicStudyQuote } from '../runtime/academics';
import { bookReadingProgress, bookRewardText, getBook, MYGO_RAIN_BOOK_ID } from '../runtime/book-reading';
import { getStudyEnergyCost, studyDurationOptions } from '../runtime/campus-interiors';
import { getPurchaseQuote, type ShopFront } from '../runtime/convenience-store';
import { equippedItem } from '../runtime/equipment';
import { getLocationServiceQuote, getLocationServices, getLocationStatus } from '../runtime/location-services';
import { activeProtagonist } from '../runtime/protagonist-world';
import { formatGameNumber } from './format-game-number';
import { receiptText, signedReceiptNumber } from './activity-receipt';
import { completeLocationService, serviceEffects } from './location-service-action';
import InventoryPanel from './InventoryPanel.vue';
import { runInteraction } from './interaction-action';
import type { ShellActions, ShellModel, WorldAction } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const stamp = useId() + '-jin-';
const paint = (name: string) => 'url(#' + stamp + name + ')';
const money = (amount: number) => '¥' + amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const pad = (value: number) => String(value).padStart(2, '0');
const time = computed(() => pad(props.model.state.clock.hour) + ':' + pad(props.model.state.clock.minute));
const status = computed(() => getLocationStatus(props.shop.locationId, props.model.state.clock));
const reader = computed(() => JSON.stringify([props.model.memoryScope, activeProtagonist(props.model.state),
  props.model.state.locationId, props.model.state.interior?.roomId]));
const tabs = [
  { id: 'shop', label: '书架', icon: 'M3 4h4v16H3zM9 3h4v17H9zM15 6l4-1 3 14-4 1zM3 8h4m2 8h4' },
  { id: 'desk', label: '临窗阅读', icon: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9q2-1 4 0m6 0q2-1 4 0' },
  { id: 'job', label: '兼职', icon: 'M3 7h18v13H3zM8 7V4h8v3M3 13h18M10 11v4h4v-4z' },
  { id: 'bag', label: '背包', icon: 'M8 6a4 4 0 0 1 8 0M4 11a8 6 0 0 1 16 0v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM8 17v-4h8v4M8 9h8' },
] as const;
type Tab = typeof tabs[number]['id'];
const catalogJob = 'major-job-lit-catalog';
const offersJob = computed(() => getLocationServices(props.model.state).some(service => service.id === catalogJob));
const visibleTabs = computed(() => tabs.filter(tab => tab.id !== 'job' || offersJob.value));
const job = computed(() => getLocationServiceQuote(props.model.state, catalogJob));
const required = computed(() => getAcademicProgress(props.model.state.academics, job.value.service?.requiredSubject?.id ?? ''));
const workReceipt = ref('');
async function catalogue() {
  if (inactive.value || !offersJob.value || job.value.blockedReason) return;
  const who = reader.value;
  pending.value = true;
  failure.value = workReceipt.value = '';
  try {
    const result = await completeLocationService(props.model, props.actions, catalogJob);
    if (who !== reader.value) return;
    if (result) workReceipt.value = receiptText(result);
    else failure.value = props.model.notice || '这次没能整理书目。';
    await revealResult();
  } finally {
    pending.value = false;
  }
}

const page = ref<Tab>('shop');
const scroll = ref<HTMLElement>();
const selected = ref(0);
const quantity = ref(1);
const back = ref(false);
const pending = ref(false);
const receipt = ref('');
const readReceipt = ref('');
const failure = ref('');
const inactive = computed(() => pending.value || props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);

// The shelf owns artwork only. Title, stock, price, duration, progress and rewards belong to the game.
const shelf = computed(() => props.shop.items.flatMap(item => {
  const book = getBook(item.id);
  if (!book) return [];
  const name = book.name.replace(/^《|》$/gu, '');
  const split = book.id === MYGO_RAIN_BOOK_ID ? name.lastIndexOf(' ') : -1;
  return [{ book, series: split > 0 ? name.slice(0, split) : '', title: name.slice(split + 1) }];
}));
const volume = computed(() => shelf.value[selected.value]);
const current = computed(() => volume.value.book);
const quote = computed(() => getPurchaseQuote(props.model.state, current.value.id, quantity.value));
const progress = computed(() => bookReadingProgress(props.model.state, current.value.id));
const readMinutes = computed(() => props.model.state.bookReading?.[current.value.id]?.minutes ?? 0);
const progressText = computed(() => {
  if (progress.value?.complete) return '已读完';
  const hasStarted = !!readMinutes.value || progress.value?.equipped;
  const minutes = readMinutes.value % 60;
  return hasStarted
    ? (progress.value?.equipped ? '在读 ' : '已读 ') + (progress.value?.hours ?? 0) + '时' + (minutes ? minutes + '分' : '') + ' / ' + current.value.readingHours + '时'
    : '阅读 ' + current.value.readingHours + ' 小时';
});
const vacant = computed(() => (['permanent-1', 'permanent-2'] as const).find(slot => !equippedItem(props.model.state, slot)));
const slotText = computed(() => vacant.value === 'permanent-1' ? '常驻栏一' : '常驻栏二');

function choose(index: number) {
  if (pending.value) return;
  if (index !== selected.value) {
    selected.value = index;
    quantity.value = 1;
    back.value = false;
    receipt.value = failure.value = '';
  }
}
function changePage(tab: Tab) {
  if (pending.value) return;
  page.value = tab;
  failure.value = '';
  if (scroll.value) scroll.value.scrollTop = 0;
}
function openBag() {
  changePage('bag');
  void nextTick(() => {
    const card = scroll.value?.querySelector<HTMLElement>('[data-inventory-product="' + current.value.id + '"]');
    card?.scrollIntoView?.({ block: 'center' });
  });
}
function turnShelf(event: KeyboardEvent) {
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!delta || inactive.value) return;
  event.preventDefault();
  choose((selected.value + delta + shelf.value.length) % shelf.value.length);
  (event.currentTarget as HTMLElement).querySelectorAll('button')[selected.value]?.focus({ preventScroll: true });
}
async function commit(action: WorldAction) {
  if (inactive.value) return false;
  const who = reader.value;
  failure.value = '';
  pending.value = true;
  try {
    const done = await runInteraction(props.model, props.actions, action);
    if (reader.value !== who) return false;
    if (!done) failure.value = props.model.notice || '这次没能办好，请再试一次。';
    return done;
  } finally {
    pending.value = false;
  }
}
async function revealResult() {
  await nextTick();
  if (scroll.value) scroll.value.scrollTop = scroll.value.scrollHeight;
}
async function buy() {
  const bill = getPurchaseQuote(props.model.state, current.value.id, quantity.value);
  if (bill.blockedReason || !bill.item || inactive.value) return;
  receipt.value = '';
  if (await commit({ type: 'buy_item', itemId: bill.item.id, quantity: bill.quantity })) {
    receipt.value = bill.item.name + ' × ' + bill.quantity + ' 本，已放入背包。共 ' + money(bill.totalPrice) + '。';
  }
  await revealResult();
}
function toggleReading() {
  if (!quote.value.owned || inactive.value || (progress.value?.complete && !progress.value.equipped)) return;
  const slot = progress.value?.equipped ? null : vacant.value;
  if (slot === undefined) return openBag();
  // Equipment is an instantaneous inventory change, not an animated gameplay interaction.
  const itemId = current.value.id;
  props.actions.dispatch({ type: 'equip_item', itemId, slot });
  const actual = props.model.state.inventory.find(row => row.itemId === itemId)?.equipped ?? null;
  failure.value = actual === slot ? '' : props.model.notice || '没能换书，请再试一次。';
}

// On-site study uses the same discipline and duration quotes as the main location picker.
// Previewing a jacket never starts study, consumes time or equips a book.
const homeSubject = () => getAcademicMajor(props.model.state.academics?.majorId ?? '')?.subjects[0].id ?? '';
const subject = ref(homeSubject());
const duration = ref(studyDurationOptions[0].id);
const course = computed(() => getAcademicProgress(props.model.state.academics, subject.value));
const study = computed(() => getAcademicStudyQuote(props.model.state, { subjectId: subject.value, optionId: duration.value }));
const durationText = (min: number, max: number) => min >= 60 ? min / 60 + '–' + max / 60 + ' 小时' : min + '–' + max + ' 分钟';
async function readHere() {
  if (!course.value || inactive.value || study.value.blockedReason) return;
  readReceipt.value = '';
  const title = course.value.subject.name;
  if (!await commit({ type: 'read_subject', subjectId: subject.value, optionId: duration.value })) return revealResult();
  const gain = props.model.state.academics?.lastGain;
  if (!gain || gain.channel !== 'bookshop' || gain.subjectId !== subject.value) return;
  const result = study.value.outcomes.find(outcome => outcome.id === gain.outcome);
  readReceipt.value = title + ' · ' + gain.minutes + ' 分钟' + (study.value.isCrossMajor && result ? ' · ' + result.label : '')
    + '，学习点 +' + gain.points + (gain.energyConsumed !== null ? '，精力 −' + gain.energyConsumed : '') + '。';
  await revealResult();
}
watch(reader, () => {
  page.value = 'shop';
  selected.value = 0;
  quantity.value = 1;
  back.value = false;
  receipt.value = readReceipt.value = workReceipt.value = failure.value = '';
  subject.value = homeSubject();
  duration.value = studyDurationOptions[0].id;
  if (scroll.value) scroll.value.scrollTop = 0;
});
watch(offersJob, available => { if (!available && page.value === 'job') changePage('shop'); });
watch([subject, duration], () => { readReceipt.value = failure.value = ''; });
</script>

<template>
  <section ref="scroll" class="jinbocho" data-jinbocho :data-view="page" :aria-label="shop.label">
    <div class="jb-scene" :class="{ 'jb-dusk': model.state.clock.hour >= 17 }">
      <svg aria-hidden="true" viewBox="0 0 480 148" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient :id="stamp+'window'" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="#b16837"/><stop offset=".66" stop-color="#ffdf95"/><stop offset="1" stop-color="#d78149"/>
          </linearGradient>
          <linearGradient :id="stamp+'canopy'" x1="0" x2=".08" y1="0" y2="1">
            <stop stop-color="#143836"/><stop offset=".6" stop-color="#34675b"/><stop offset="1" stop-color="#234e49"/>
          </linearGradient>
          <radialGradient :id="stamp+'glow'"><stop stop-color="#fff2b8" stop-opacity=".95"/><stop offset="1" stop-color="#ffcf76" stop-opacity="0"/></radialGradient>
          <pattern :id="stamp+'books'" width="73" height="30" patternUnits="userSpaceOnUse">
            <path fill="#3b2a23" d="M0 0h73v30H0z"/>
            <path fill="#ad5735" d="M0 4h6v23H0zM42 7h4v20h-4zM55 2h7v25h-7z"/>
            <path fill="#dbc18e" d="M6 9h4v18H6zM11 8h5v19h-5zM28 6h8v21h-8zM47 7h5v20h-5zM68 4h4v23h-4z"/>
            <path fill="#51766b" d="M17 6h4v21h-4zM22 8h4v19h-4zM36 5h5v22h-5zM63 6h4v21h-4z"/>
            <path stroke="#f6d49c" stroke-width="1.3" d="M1 9h4m-4 2h4m12-2h4m16 10h3m-3 3h3M56 6h5m-5 2h5m-5 13h5M1 24h70"/>
            <path stroke="#864e33" stroke-width="2.7" d="M0 28h73"/><path stroke="#ca945c" d="M0 27h73"/>
          </pattern>
          <g :id="stamp+'vine'">
            <path d="M0 0q-13 27 1 52M-5 18q-8 4-13 15" fill="none" stroke="#627d52" stroke-width="1.5"/>
            <path fill="#769153" d="M0 5Q-10 7-19-2-6-6 0 5M-4 18Q-3 5 9 4 10 15-4 18M-2 38Q0 30 9 29 8 37-2 38M-12 25q-1 10 9 12-2-9-9-12"/>
            <path fill="#a1aa59" d="M-3 32q-13 0-11-11 10 1 11 11M1 44q-8 4-10 11 10-1 10-11M-19 30q-6 1-5 9 9-3 5-9"/>
          </g>
        </defs>
        <path fill="#392b25" d="M0 0h480v148H0z"/>
        <path :fill="paint('books')" d="M2 24h260v124H2zM364 24h116v124H364z"/>
        <path :fill="paint('window')" d="M262 8h105v133H262z"/>
        <path fill="#644835" opacity=".6" d="M262 98h8V70h11v20h8V80h7v14h5V73h12v28h12V84h6v9h8V70h8v22h7V78h7v27h6v30H262Z"/>
        <path fill="#ffd28a" opacity=".21" d="M135 27h58l-76 107H59zM214 27h16l-76 107h-16zM315 26h19l-72 102v-23zM449 32h31l-66 96h-48z"/>
        <path stroke="#36251f" stroke-width="9" d="M12 34v112m174-113v113m73-112v112m106-112v108m74-108v108M0 136h480"/>
        <path stroke="#b67545" stroke-width="2" d="M16 34v100m174-100v100m73-100v100m106-100v100m74-100v100M0 134h480"/>
        <path stroke="#65412d" stroke-width="4" d="M265 72h99m-50-40v103"/>
        <path stroke="#341e18" d="M267 34v54m83-51v53m-82-8h82"/>
        <path fill="#171c1b" opacity=".42" d="M0 0h480v51L0 73z"/>
        <path :fill="paint('canopy')" d="M0 0h480v38H0z"/>
        <g v-for="i in 13" :key="i" :transform="'translate('+((i-1)*40-22)+' 0)'">
          <path fill="#e4cba0" d="M7 0H26L20 35H0z"/>
          <path fill="#c7aa7d" d="M0 35h20v6c0 11-20 11-20 0Z"/>
          <path fill="#1b413a" d="M20 35h20v6c0 11-20 11-20 0Z"/>
          <path stroke="#5a4430" stroke-opacity=".35" d="M26 0l-6 35v6"/>
        </g>
        <path fill="none" stroke="#f7e5b7" stroke-opacity=".6" d="M0 34h480"/>
        <g transform="translate(287,0)" class="jb-lamp">
          <path stroke="#402617" stroke-width="1.5" d="M0 39v20"/>
          <ellipse :fill="paint('glow')" cy="77" rx="45" ry="35"/>
          <path fill="#764324" d="M-4 56h8v7h-8z"/><circle fill="#fffaca" cy="70" r="6"/>
          <path fill="#3c5543" d="M-15 69Q-12 58 0 60 12 58 15 69Z"/><path stroke="#d39554" stroke-width="2" d="M-16 69h32"/>
        </g>
        <g transform="translate(184,44)"><use :href="'#'+stamp+'vine'"/><use :href="'#'+stamp+'vine'" transform="translate(23,3) scale(.75)"/></g>
        <g transform="translate(464,44)"><use :href="'#'+stamp+'vine'" transform="scale(1.5)"/><use :href="'#'+stamp+'vine'" transform="translate(-25,3) scale(.88)"/></g>
        <path fill="#85472d" d="M0 137h480v11H0z"/><path stroke="#d79653" stroke-width="3" d="M0 137h480"/>
        <g transform="translate(213,0)">
          <path fill="#273c35" d="M0 109h67v9H0zM8 127h71v9H8z"/><path fill="#87322c" d="M-3 118h69v9H-3z"/>
          <path stroke="#eed3a1" stroke-width="5" d="M6 113h60M0 122h63m-49 9h62"/>
          <path stroke="#ab8262" stroke-width="1" d="M8 113h57M2 122h58m-44 9h58"/>
        </g>
        <g transform="translate(340,112)">
          <ellipse cy="21" rx="57" ry="4" fill="#2a1817" opacity=".45"/>
          <path d="M-18 8Q-10-29 24-23C42-21 60 6 42 17Q34 23-24 18Z" fill="#f3ddb5" stroke="#53342a" stroke-width="1.5"/>
          <path fill="#d58445" d="M-8-12q10-11 25-11l-8 12-3-8-5 14-2-8-9 10zM26-21q12 2 19 16-18 10-19-16Z"/>
          <path d="M40 3Q59 22 16 19C2 18 0 9 9 8c8-1 13 8 23 2" fill="#d88b45" stroke="#85502e" stroke-width="2" stroke-linecap="round"/>
          <path stroke="#9e5730" stroke-width="3" fill="none" d="M27 11l-1 7m9-9 4 7"/>
          <path d="M-45-5l-3-15 13 8q6-2 11 1l12-9-1 18Q0 18-28 18q-34-1-17-23Z" fill="#f7e5bf" stroke="#683d2c" stroke-width="1.6"/>
          <path fill="#d78a47" d="M-45-6l-2-12 12 7 10 1 11-8-2 14-9-4-4 5-4-6-5 6-1-5z"/>
          <path stroke="#4a2b23" stroke-width="1.6" stroke-linecap="round" fill="none" d="M-42 3q4 4 8 0m7 0q4 4 8 0m-13 5h3m-24-2 9 2m-10 3 10-1m26-2 10-2m-10 4 10 1"/>
          <ellipse cx="-39" cy="17" rx="11" ry="4.5" fill="#ffeccc" stroke="#9a6548"/><ellipse cx="-17" cy="17" rx="11" ry="4.5" fill="#ffeccc" stroke="#9a6548"/>
        </g>
      </svg>
      <div class="jb-sign">
        <small>JINBOCHO</small><b>{{ status?.isOpen ? '营业中' : '已打烊' }}</b>
        <span>{{ status?.hoursLabel }}</span>
      </div>
    </div>
    <nav class="jb-nav" :class="{ 'jb-extra-tab': offersJob }" aria-label="书店">
      <button v-for="tab in visibleTabs" :key="tab.id" type="button" :data-book-tab="tab.id" :aria-pressed="page === tab.id" :disabled="pending" @click="changePage(tab.id)">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="tab.icon"/></svg>{{ tab.label }}
      </button>
      <span><small>余额</small><strong data-store-balance>{{ money(model.state.player.balance) }}</strong></span>
    </nav>
    <template v-if="page === 'shop' && volume">
      <div class="jb-shelf" role="group" aria-label="沿街书架" @keydown="turnShelf">
        <button v-for="({ book, title }, i) in shelf" :key="book.id" type="button" class="jb-volume"
          :data-product-id="book.id" :aria-label="book.name + '详情'" :aria-pressed="i === selected"
          :disabled="pending" @click="choose(i)">
          <span class="jb-spine" aria-hidden="true"><i>{{ pad(i+1) }}</i><b>{{ title }}</b><em>✦</em></span>
          <span class="jb-label">{{ money(book.price) }}</span>
        </button>
      </div>
      <article class="jb-slip" :data-cover-id="current.id">
        <div class="jb-inspection">
          <button type="button" class="jb-jacket" :key="current.id" :aria-pressed="back"
            :aria-label="(back ? '翻回封面' : '翻看封底') + current.name" @click="back = !back">
            <span class="jb-sides">
              <span class="jb-front">
                <small>{{ volume.series || current.brand }}</small>
                <b>{{ volume.title }}</b>
                <svg viewBox="0 0 150 154" aria-hidden="true">
                  <g v-if="current.id === MYGO_RAIN_BOOK_ID">
                    <circle cx="102" cy="51" r="42" fill="#f7e8b2"/>
                    <path fill="#6aa6a8" d="M0 77V62h11V45h15v21h7V31h12v31h12V43h13v28h7V58h24v23h7V44h17v12h12V33h13v100H0Z"/>
                    <path fill="#1b4858" d="M0 79h15v-8h19v26h18V76h17v12h7V71h14v10h19V66h23v16h18v72H0z"/>
                    <g stroke="#a4d4c8" stroke-width="1" opacity=".75"><path v-for="n in 17" :key="n" :d="'M'+n*11+' 12l-25 67'"/></g>
                    <path fill="#276977" d="M0 110Q70 100 150 110V154H0z"/>
                    <g fill="none" stroke="#c2e9db" stroke-width="1.2">
                      <ellipse cx="53" cy="127" rx="45" ry="5"/><ellipse cx="108" cy="138" rx="25" ry="3"/>
                      <path d="M14 119h31m28-3h36m-5 7h39m-77 19h29M29 135h21"/>
                    </g>
                    <path fill="none" stroke="#f6e9c6" stroke-width="2.7" d="M72 60v55q0 11 8 10t7-10"/>
                    <path fill="#de5642" d="M19 92Q34 49 75 58T126 102Q109 93 99 99 78 87 60 95 41 84 19 92Z"/>
                    <path fill="#ff9370" d="M19 92Q34 49 75 58 52 65 45 90 32 86 19 92M75 58q26 12 24 41-9-6-20-6 6-21-4-35"/>
                  </g>
                  <g v-else-if="current.id === 'book-night-train'">
                    <circle cx="107" cy="35" r="23" fill="#f7cb82"/>
                    <path fill="#181d33" d="M0 52h12V39h13v18h16V30h13v26h17v-7h21v14h15V50h16V32h15v13h12v109H0z"/>
                    <path fill="#ea944b" d="M6 71h144v12H6z"/><path fill="#ded0b2" d="M0 66h150v6H0zM0 84h150v5H0z"/>
                    <path v-for="n in 11" :key="n" stroke="#203144" stroke-width="3" :d="'M'+(n*14-12)+' 71v14'"/>
                    <path fill="none" stroke="#98a3a3" d="M0 96h150M24 35v60M25 41q55 22 124 3M24 44 0 51M113 45v51"/>
                    <path fill="none" stroke="#f4ad65" stroke-width="2" d="M0 154 77 100 54 154m40 0-12-54 64 54M53 14h3m-2-2v4M21 28h4m-2-2v4"/>
                  </g>
                  <g v-else-if="current.id === 'book-music-in-the-room'">
                    <path fill="#e9ac63" d="M25 13h100v119H25z"/><path fill="#f9e6bc" d="M32 20h86v83H32z"/>
                    <path stroke="#62392a" stroke-width="3" d="M75 20v83M31 54h86"/>
                    <path fill="#372534" d="M0 105h150v49H0zM0 0h54q-9 58-30 69l13 49H0zm150 0h-29q-2 41 12 66l-9 52h26z"/>
                    <g transform="rotate(17 69 108)"><path fill="#75362c" d="M70 25h10v59q16 2 10 16 1 8 6 11 12 28-22 28t-20-28q10-5 6-17-4-8 11-11Z"/>
                      <circle cx="75" cy="100" r="8" fill="#241d26"/><path stroke="#ebaf71" d="M58 123h34M73 30v93m4 0V30"/>
                    </g>
                  </g>
                  <g v-else-if="current.id === 'book-paper-wing'">
                    <circle cx="53" cy="63" r="43" fill="#edbb62"/>
                    <path fill="none" stroke="#694529" stroke-dasharray="4 3" d="M-3 136Q102 71 94 115T27 109Q15 68 73 68"/>
                    <path fill="#faf0d8" d="m17 48 120-22-63 72-16-32Z"/><path fill="#b74e36" d="m58 66 79-40-75 57Z"/>
                    <path fill="#743921" d="m62 83 6-11 6 12Z"/>
                  </g>
                  <g v-else-if="current.id === 'book-after-curtain'">
                    <path fill="#432833" d="M0 0h150v154H0z"/>
                    <path fill="#b86b4c" d="m66 7-54 121h122L81 7Z"/><ellipse fill="#f9cd8b" cx="74" cy="126" rx="60" ry="13"/>
                    <path fill="#601d29" d="M0 0h56Q53 65 31 74l21 71H0zM150 0h-55q9 67 26 73l-22 74h51Z"/>
                    <path fill="#b83b3e" d="M0 0h30L14 69l14 78H0zM150 0h-28l13 72-17 75h32Z"/>
                    <path fill="none" stroke="#39202b" stroke-width="4" d="M59 69h27v25H59zM57 98h33m-30-1v30m27-30v30"/>
                    <path fill="none" stroke="#efb958" stroke-width="3" d="m0 66 30 8m120-10-29 8"/>
                  </g>
                  <g v-else>
                    <circle cx="102" cy="32" r="24" fill="#efb770"/>
                    <path fill="#679a83" d="M0 90V51h17v18h12V39h13v28h10V53h18v16h32V50h17v14h7V40h11v15h13v92H0z"/>
                    <path fill="#a6bb9e" d="M0 95h150v59H0z"/>
                    <path fill="#23605a" d="M0 72h150v19H0zM0 91h58L0 137zm150 0h-49l49 49z"/>
                    <path fill="#c6613d" d="m85 65 8-60 9 60h7v9H78v-9z"/>
                    <path fill="none" stroke="#eecb8d" stroke-width="2" d="M73 49h39M0 77h150M0 84h150M40 141h28m7-17h31M65 99h24"/>
                    <g fill="#e9c6aa"><circle cx="32" cy="90" r="17"/><circle cx="10" cy="74" r="23"/><circle cx="24" cy="101" r="22"/><circle cx="144" cy="83" r="25"/></g>
                  </g>
                </svg>
              </span>
              <span class="jb-back"><small>{{ current.brand }}</small><strong>藏书</strong><span>{{ volume.title }}</span><i>{{ money(current.price) }} / {{ current.purchaseUnit }}</i></span>
            </span>
            <span class="jb-turn"><svg viewBox="0 0 22 16" aria-hidden="true"><path d="M4 11C-6 4 21 1 19 8c-1 3-6 4-10 4m3-3-3 3 3 3"/></svg>{{ back ? '封面' : '封底' }}</span>
          </button>
          <div class="jb-info" aria-live="polite">
            <span class="jb-index">Nº {{ pad(selected+1) }}　/　{{ pad(shelf.length) }}</span>
            <h2 :aria-label="current.name"><small v-if="volume.series">{{ volume.series }} </small>{{ volume.title }}</h2>
            <p>{{ current.description }}</p>
            <div class="jb-metrics">
              <span data-book-reading>{{ progressText }}</span><span data-product-owned>背包 {{ quote.owned }} 本</span>
            </div>
            <progress v-if="readMinutes || progress?.equipped" aria-label="阅读进度" :max="current.readingHours * 60" :value="readMinutes"></progress>
          </div>
        </div>
        <p class="jb-reward" v-if="!progress?.complete">{{ bookRewardText(current) }}</p>
        <p v-if="receipt" class="jb-receipt" data-purchase-receipt role="status">{{ receipt }}</p>
        <button v-if="quote.owned && (!progress?.complete || progress.equipped)" class="jb-equip" type="button" data-jb-equip :disabled="inactive" @click="toggleReading">
          {{ progress?.complete ? '收起已读的书' : progress?.equipped ? '收起书本，暂停阅读' : vacant ? '装备阅读 · ' + slotText : '常驻栏已满，去背包换书' }} <span aria-hidden="true">↗</span>
        </button>
        <p v-if="failure || quote.blockedReason" class="jb-error" data-store-blocked role="status">{{ failure || quote.blockedReason }}</p>
      </article>
      <footer class="jb-checkout">
        <div role="group" aria-label="购买本数">
          <button v-for="n in [1,3,5]" :key="n" type="button" :data-store-quantity="n" :disabled="pending" :aria-pressed="n === quantity"
            @click="quantity = n; receipt = failure = ''">{{ n }} 本</button>
        </div>
        <button type="button" class="jb-primary" data-jb-buy data-store-buy :aria-label="'购买' + current.name + '，' + quantity + '本，共' + quote.totalPrice + '日元'"
          :disabled="inactive || !!quote.blockedReason" @click="buy">
          <span>{{ quote.owned ? '再买' : '购买' }}</span><strong>{{ money(quote.totalPrice) }}</strong>
        </button>
      </footer>
    </template>
    <article v-else-if="page === 'desk'" class="jb-desk" data-jb-study>
      <header><h2>临窗阅读</h2><span>{{ time }} · 精力 {{ formatGameNumber(model.state.player.energy) }}</span></header>
      <template v-if="model.state.academics">
        <label>参考书架
          <select v-model="subject" data-study-subject :disabled="inactive">
            <optgroup v-for="major in academicMajors" :key="major.id" :label="major.name + (major.id === model.state.academics.majorId ? ' · 本专业' : ' · 跨专业')">
              <option v-for="item in major.subjects" :key="item.id" :value="item.id">{{ item.name }}</option>
            </optgroup>
          </select>
        </label>
        <div v-if="course" class="jb-goal" data-study-goal>
          <span>{{ course.major.name }} · {{ course.stageLabel }} · {{ course.points }} 学习点</span>
          <p>{{ course.goal }}</p>
          <progress aria-label="当前学习阶段" max="100" :value="course.percent"></progress>
        </div>
        <div class="jb-durations" role="group" aria-label="阅读时长">
          <button v-for="option in studyDurationOptions" :key="option.id" type="button" :data-study-option="option.id"
            :aria-pressed="duration === option.id" :disabled="pending" @click="duration = option.id">
            {{ durationText(option.minMinutes, option.maxMinutes) }}
          </button>
        </div>
        <div class="jb-estimate">
          <p>预计学习点 <b>+{{ study.minPoints }}–{{ study.maxPoints }}</b> · 效率 {{ study.efficiency }}%</p>
          <p>精力消耗 {{ getStudyEnergyCost(study.minMinutes) }}–{{ study.maxEnergyCost }} 点</p>
          <details v-if="study.isCrossMajor" data-cross-outcomes open>
            <summary>跨专业阅读</summary>
            <p v-for="result in study.outcomes" :key="result.id">{{ result.label }} {{ Math.round(result.probability*100) }}% · 学习点 ×{{ result.pointsMultiplier }}<template v-if="result.extraEnergy"> · 额外精力 −{{ result.extraEnergy }}</template><template v-if="result.morale"> · 精神 {{ result.morale > 0 ? '+' : '' }}{{ result.morale }}</template><template v-if="result.stress"> · 压力 {{ result.stress > 0 ? '+' : '' }}{{ result.stress }}</template></p>
          </details>
        </div>
        <p v-if="readReceipt" class="jb-receipt" role="status" data-jb-study-receipt>{{ readReceipt }}</p>
        <p v-if="failure || study.blockedReason" class="jb-error" data-store-blocked role="status">{{ failure || study.blockedReason }}</p>
        <button type="button" class="jb-primary" data-jb-read :disabled="inactive || !!study.blockedReason" @click="readHere">开始阅读 · {{ study.subject?.name }}</button>
      </template>
      <p v-else>请先选择专业，再到窗边选书阅读。</p>
    </article>
    <article v-else-if="page === 'job' && offersJob && job.service" class="jb-desk jb-job" :data-location-service="catalogJob">
      <header><h2>{{ job.service.label }}</h2><span>{{ time }}</span></header>
      <div class="jb-job-card">
        <b>招募 · {{ getAcademicMajor(job.service.majorId ?? '')?.name }}专业</b>
        <p>{{ job.service.description }}</p>
        <p v-if="job.service.requiredSubject && required">{{ required.subject.name }}　{{ required.points }} / {{ job.service.requiredSubject.points }} 学习点</p>
        <p>每班 {{ job.minutes }} 分钟　<b>{{ money(job.payout) }}</b></p>
        <div v-if="!job.blockedReason" class="jb-job-stats">
          <span v-for="effect in serviceEffects(job)" :key="effect.key">{{ effect.label }} {{ signedReceiptNumber(effect.value) }}{{ effect.unit }}</span>
        </div>
      </div>
      <p v-if="workReceipt" class="jb-receipt" role="status" data-location-service-receipt>{{ workReceipt }}</p>
      <p v-if="failure || job.blockedReason" class="jb-error" role="status">{{ failure || job.blockedReason }}</p>
      <button v-if="required && job.service.requiredSubject && required.points < job.service.requiredSubject.points" type="button"
        class="jb-equip" :disabled="inactive" @click="subject = required.subject.id; changePage('desk')">
        去窗边读{{ required.subject.name }} <span aria-hidden="true">↗</span>
      </button>
      <button type="button" class="jb-primary" :data-use-location-service="catalogJob"
        :disabled="inactive || !!job.blockedReason" @click="catalogue">整理书目 · {{ job.minutes }} 分钟</button>
    </article>
    <div v-else-if="page === 'bag'" class="jb-bag"><InventoryPanel :model="model" :actions="actions" /></div>
  </section>
</template>
