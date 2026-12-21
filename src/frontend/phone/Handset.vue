<script setup lang="ts">
import {computed,nextTick,onMounted,onBeforeUnmount,ref,toRaw,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {activeProtagonist,defaultPhoneAppearance,enableProtagonists,gameMinute,protagonistName,type PhoneAppearance} from '../../runtime/protagonist-world';
import {resolveWeather,weatherNarrative} from '../../runtime/weather';
import {agendaView} from '../agenda-view';
import {handsetClock} from '../phone-game-clock';
import {spatialPhoneLease} from '../phone-spatial';
import {phoneModels} from '../phone-spatial-model';
import {livehousePhoneView} from '../../runtime/livehouse';
import {art,icon} from './art';
import {handsetGroupAvatar} from './group-avatar';
import {unreadLockPreview} from './inbox';
import {dayLabel,minuteLabel,whenLabel} from './session';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
import Messages from './Messages.vue';
import Notifications from './Notifications.vue';
import Mailbox from './Mailbox.vue';
import {phoneNoticeUnread,phoneCalendarNoticeId} from './notification-center';
import MajorApp from './MajorApp.vue';
import {majorAppFor,majorAppIds} from './major-tools';
import Peek from './Peek.vue';
import GameApps from './GameApps.vue';
import type {ChatGptCommand} from '../../runtime/chatgpt-client';
import ChatGpt from './ChatGpt.vue';
import {phoneRequestId} from './request-id';
import Network from './Network.vue';
import Broadcast from './Broadcast.vue';
import PocketStocks from './PocketStocks.vue';
import TikTok from './TikTok.vue';
import AppStore from './AppStore.vue';
import CampusRadio from './CampusRadio.vue';
import SnapBook from './SnapBook.vue';
import Taxi from './Taxi.vue';
import type {StoreTab} from './store-catalog';
import {OPTIONAL_APPS, type OptionalApp, type SnapScene} from '../../runtime/handset-store';
import WindowWallpaper from './WindowWallpaper.vue';
import SkylineWallpaper from './SkylineWallpaper.vue';
import LaunchTile from './LaunchTile.vue';
import { appLibrary, dockApps, findHandsetApps, handsetApps, quickApps, type HandsetApp as App } from './launcher';
const props=defineProps<{model:ShellModel;actions:ShellActions}>();
type Page=App|'home';
const screen=ref<HTMLElement>(),messages=ref<InstanceType<typeof Messages>>(),page=ref<Page>('home'), target=ref(''),editing=ref(false), routeSeq=ref(0);
const linkedPages: { page: Page; key: string; editor: boolean }[] = [];
const launcherScroll=ref<HTMLElement>(), libraryJump=ref<HTMLButtonElement>(), searchBox=ref<HTMLInputElement>();
const libraryOpen=ref(false), searchText=ref('');
let launcherOffset=0, homeOffset=0;
watch(searchText,()=>{if (libraryOpen.value && launcherScroll.value) launcherScroll.value.scrollTop=0;});
const appStore = ref<InstanceType<typeof AppStore>>();
const album = ref<InstanceType<typeof SnapBook>>();
const mailbox = ref<InstanceType<typeof Mailbox>>();
const storeTab = ref<StoreTab>('today');
const storeNotice = ref('');
const chatGpt=ref<InstanceType<typeof ChatGpt>>();
const taxi=ref<InstanceType<typeof Taxi>>();
const stocks=ref<InstanceType<typeof PocketStocks>>();
const gameApps=ref<InstanceType<typeof GameApps>>();
const network=ref<InstanceType<typeof Network>>(),peek=ref<InstanceType<typeof Peek>>();
const owner=computed(()=>activeProtagonist(props.model.state));
const ownerName=computed(()=>protagonistName(props.model.state,owner.value));
const appearance=computed(()=>props.model.state.protagonists?.devices[owner.value].appearance ?? defaultPhoneAppearance(owner.value));
// Preview belongs to this handset session; the settings form still owns persistence.
const themePreview=ref<PhoneAppearance['theme']>();
const visibleTheme=computed(()=>page.value==='settings'?(themePreview.value??appearance.value.theme):appearance.value.theme);
function previewTheme(theme:PhoneAppearance['theme']){if(page.value==='settings')themePreview.value=theme;}
watch([owner,()=>props.model.memoryScope],()=>{themePreview.value=undefined;linkedPages.length=0;storeTab.value='today';storeNotice.value='';launcherOffset=0;homeOffset=0;libraryOpen.value=false;searchText.value='';});
// Screen presentation only; unlocking one's own display is not a sharing grant.
const lockedScreen=ref(appearance.value.lockOnOpen !== false);
// Major apps follow the protagonist's saved major only. The music app also carries the band,
// so it shows for anyone who can run a band (祥子, 素世, or a music major) and reads 乐队 for non-music majors.
const bandApp=computed(()=>livehousePhoneView(props.model.state.protagonists?props.model.state:enableProtagonists(toRaw(props.model.state)),owner.value).canManage);
const majorApp=computed(()=>majorAppFor(props.model.state.academics?.majorId));
const device = computed(() => props.model.state.protagonists?.devices[owner.value]);
const notificationUnread = computed(() => phoneNoticeUnread(device.value?.notifications));
const mailUnread = computed(() => phoneNoticeUnread(device.value?.notifications, 'mail'));
function optionalApp(id: App): id is OptionalApp { return OPTIONAL_APPS.some(app => app === id); }
function visibleApp(id: App) {
  if (optionalApp(id)) return !!device.value?.[id];
  return !(majorAppIds as readonly string[]).includes(id) || id === majorApp.value || (id === 'music' && bandApp.value);
}
const label=(id:App)=>id==='music'&&majorApp.value!=='music'?'乐队':handsetApps[id];
const visibleApps=computed(()=>[...quickApps, ...appLibrary.flatMap(group=>group.apps.filter(visibleApp))]);
const results=computed(()=>findHandsetApps([...visibleApps.value, ...dockApps],searchText.value));
const tileUnread=(id:App)=>id==='notifications'?notificationUnread.value:id==='mail'?mailUnread.value
  :id==='worldmessages'?props.model.phoneUnread:undefined;
function manageApp(id: OptionalApp, operation: 'install' | 'uninstall') {
  props.actions.dispatch({type:'handset_store',owner:owner.value,app:id,operation});
  const completed = !!device.value?.[id] === (operation === 'install');
  storeNotice.value = completed ? '' : props.model.notice || '当前无法完成操作。';
}
function savePhoto(scene: SnapScene, note: string) {
  props.actions.dispatch({type:'handset_store',owner:owner.value,operation:'save_photo',scene,note});
}
const windowScene = computed(() => appearance.value.wallpaper === 'signature' &&
  (owner.value === 'soyo' || owner.value === 'sakiko') ? owner.value : undefined);
const hasLockPhoto=computed(()=>!!art.wallpapers[owner.value] && !art.wallpapers[owner.value].startsWith('data:image/gif;'));
const wallpaper=computed(()=>{
  if(appearance.value.wallpaper==='plain') return 'none';
  const photo=art.wallpapers[owner.value], fallback=phoneModels[owner.value].art;
  if(hasLockPhoto.value) return `url("${photo}")`;
  return fallback ? `url("data:image/svg+xml,${encodeURIComponent(fallback)}")` : 'none';
});
const clock=computed(()=>handsetClock(props.model.state));
// The desktop widgets read only the clock, weather and this owner's own calendar, never a detailed snapshot.
const today=computed(()=>{const d=clock.value.date,w=weatherNarrative(resolveWeather(props.model.state));
  return {month:d.getUTCMonth()+1,date:d.getUTCDate(),weekday:'星期'+'日一二三四五六'[d.getUTCDay()],weather:`${w.icon} ${w.label}`,weatherId:w.id,weatherName:w.label};});
const upcoming=computed(()=>{
  const view=agendaView(props.model.state), now=view.now, first=view.next();
  if(!first)return [];
  const day=Math.floor(first.start/1440)+1;
  return view.entries(day).filter(e=>!e.tentative&&!e.done&&(e.end===undefined?e.start>=now:e.end>now))
    .slice(0,appearance.value.layout==='focus'?3:1).map(e=>({
      id:e.key,key:e.key.startsWith('calendar:')?phoneCalendarNoticeId(e):'day:'+day,title:e.title,
      when:dayLabel(e.start,now)+' '+minuteLabel(e.start),
    }));
});
// Previews on the lock screen never mark anything as read.
const previews=computed(()=>{if(!lockedScreen.value||!props.model.phoneUnread)return [];
  const state=props.model.state.protagonists?props.model.state:enableProtagonists(toRaw(props.model.state)), now=gameMinute(state);
  return unreadLockPreview(state).map(row=>({id:row.id,name:row.name,text:row.text,when:whenLabel(row.at,now),
    avatar:row.avatarKey?.startsWith('group:')?handsetGroupAvatar(row.avatarKey,art.avatars):row.avatarKey?art.avatars[row.avatarKey]:undefined}));});
function goLinked(id: Page, key = '', returnKey = target.value) {
  if (id === linkedPages.at(-1)?.page) linkedPages.pop();
  else linkedPages.push({page:page.value,key:returnKey,editor:editing.value});
  navigate(id, key);
}
function navigate(id: Page, key = '', editor = false) {
  const changed = id !== page.value;
  if (changed) {
    themePreview.value = undefined;
    if (page.value === 'home') launcherOffset = launcherScroll.value?.scrollTop ?? 0;
  }
  page.value = id; target.value = key; editing.value = editor; routeSeq.value++;
  if (changed) void nextTick(() => {
    if (lockedScreen.value || page.value !== id) return;
    if (id === 'home' && launcherScroll.value) launcherScroll.value.scrollTop = launcherOffset;
    screen.value?.focus({preventScroll:true});
  });
}
function showLibrary(){
  if (lockedScreen.value || page.value !== 'home' || libraryOpen.value) return;
  homeOffset = launcherScroll.value?.scrollTop ?? 0;
  libraryOpen.value = true;
  void nextTick(() => {
    if (launcherScroll.value) launcherScroll.value.scrollTop = 0;
    searchBox.value?.focus({preventScroll:true});
  });
}
function closeLibrary(){
  libraryOpen.value = false;
  searchText.value = '';
  launcherOffset = homeOffset;
  void nextTick(() => {
    if (launcherScroll.value) launcherScroll.value.scrollTop = homeOffset;
    libraryJump.value?.focus({preventScroll:true});
  });
}
function home(){
  if (libraryOpen.value) closeLibrary();
  go('home');
}
function openFirstMatch(e: KeyboardEvent){
  if (!e.isComposing && searchText.value.trim() && results.value[0]) go(results.value[0]);
}
// Leave the 3D lease's capture-phase long press and pinch handlers in charge.
let pull: {id:number;x:number;y:number}|undefined;
function startPull(e: TouchEvent){
  const finger = e.touches[0];
  pull = !libraryOpen.value && e.touches.length === 1 && finger && (launcherScroll.value?.scrollTop ?? 0) <= 1
    ? {id:finger.identifier,x:finger.clientX,y:finger.clientY} : undefined;
}
function finishPull(e: TouchEvent){
  const start = pull, finger = e.changedTouches[0];
  pull = undefined;
  if (!start || !finger || start.id !== finger.identifier || e.touches.length) return;
  const distance = finger.clientY - start.y;
  if (distance > 54 && Math.abs(finger.clientX - start.x) < distance * .65) showLibrary();
}
function go(id: Page, key = '', editor = false) {
  linkedPages.length = 0;
  if (id === 'appstore') { storeTab.value = 'today'; storeNotice.value = ''; }
  navigate(id, key, editor);
}
const manageChatGpt = computed(() => {
  const who = owner.value, api = props.actions.phoneApi!;
  const binding = JSON.stringify([props.model.memoryScope, who]);
  return (command: ChatGptCommand, revision: number) => api.chatGptAction({
    binding, owner: who, revision, requestId: phoneRequestId(), command,
  });
});
function back() {
  if (lockedScreen.value) return false;
  if (page.value === 'appstore' && appStore.value?.back()) return true;
  if (page.value === 'snapbook' && album.value?.back()) return true;
  if (page.value === 'mail' && mailbox.value?.back()) return true;
  if (page.value === 'chatgpt' && chatGpt.value?.back()) return true;
  if (['worldshop','worlddelivery','worldcalendar','appie','cityevents'].includes(page.value) && gameApps.value?.back()) return true;
  if (page.value === 'worldmessages' && messages.value?.back()) return true;
  if (page.value === 'forum' && network.value?.back()) return true;
  if (page.value === 'peek' && peek.value?.back()) return true;
  if (page.value === 'worldtaxi' && taxi.value?.back()) return true;
  if (page.value === 'worldstock' && stocks.value?.back()) return true;
  if (page.value === 'home' && libraryOpen.value) { closeLibrary(); return true; }
  if (page.value === 'home') return false;
  const prior = linkedPages.pop();
  navigate(prior?.page??'home',prior?.key,prior?.editor);
  return true;
}
function escape(e:Event){if(back())e.preventDefault();}
let touchY:number|undefined;
function swipeEnd(e:TouchEvent){const y=e.changedTouches[0]?.clientY;if(y!==undefined&&touchY!==undefined&&touchY-y>48)lockedScreen.value=false;touchY=undefined;}
watch(()=>page.value!=='home'&&!visibleApp(page.value as App),gone=>{if(gone)go('home');});
watch(()=>props.model.phoneRoute,r=>{if(r)go(r.page==='forum'?'forum':r.page==='stock'?'worldstock':'worldmessages',r.target,r.page==='editor');},{immediate:true});
let release: (()=>void)|undefined;
onMounted(()=>{const el=screen.value!, anchor=el.parentElement!, win=el.ownerDocument.defaultView!; const lease=spatialPhoneLease({release(){},sync(){},focus(){el.focus();}},win,anchor,owner.value); anchor.addEventListener('handset-back',escape);release=()=>{anchor.removeEventListener('handset-back',escape);lease.release();};void nextTick(()=>el.focus({preventScroll:true}));});
onBeforeUnmount(()=>release?.());
</script>
<template><section ref="screen" class="handset" data-handset-screen :data-owner="owner" :data-theme="visibleTheme" :data-app="page" :data-home="!lockedScreen && page==='home' ? appearance.wallpaper : undefined" :data-lock-art="lockedScreen && appearance.wallpaper==='signature' && !hasLockPhoto ? '' : undefined" :data-wall="lockedScreen||page==='home'?'':undefined" :style="{'--handset-wall':wallpaper}" tabindex="-1" :aria-label="ownerName+'的手机'">
  <header v-if="lockedScreen || page!=='peek'" class="hs-status"><span v-if="!lockedScreen && page==='home' && !libraryOpen" class="hs-owner">{{ownerName}}</span><time v-else>{{clock.time}}</time><i class="hs-island" aria-hidden="true"></i><span class="hs-signals" aria-hidden="true"><Glyph name="signal"/><Glyph name="wifi"/><Glyph name="battery"/></span></header>

  <div v-if="lockedScreen" class="hs-lock" @touchstart.passive="touchY=$event.touches[0]?.clientY" @touchend.passive="swipeEnd">
    <WindowWallpaper v-if="windowScene && !hasLockPhoto" :owner="windowScene" :weather="today.weatherId" />
    <SkylineWallpaper v-else-if="appearance.wallpaper==='signature' && !hasLockPhoto" :weather="today.weatherId" />
    <div class="hs-lock-head"><Glyph name="lock"/><span>{{today.month}}月{{today.date}}日 {{today.weekday}} · {{today.weather}}</span><time>{{clock.time}}</time><small>{{ownerName}}的手机</small></div>
    <div v-if="model.phoneUnread" class="hs-notices"><p>{{model.phoneUnread}} 条未读消息</p>
      <article v-for="n in previews" :key="n.id" class="hs-notice"><Avatar :name="n.name" :src="n.avatar"/><div><b>{{n.name}}</b><span>{{n.text}}</span></div><time>{{n.when}}</time></article></div>
    <button v-if="notificationUnread" type="button" class="hs-lock-bell" @click="lockedScreen=false;go('notifications')"><Glyph name="bell"/>{{notificationUnread}} 条未读通知</button>
    <button class="hs-unlock" @click="lockedScreen=false"><Glyph name="up"/>解锁</button>
  </div>

  <div v-else-if="page==='home'" class="hs-home" :data-searching="libraryOpen" :data-layout="appearance.layout">
    <div v-if="libraryOpen" class="hs-search-tools">
      <label><Glyph name="search"/>
        <input ref="searchBox" v-model="searchText" type="search" placeholder="搜索应用" aria-label="搜索应用"
          autocapitalize="off" autocomplete="off" :spellcheck="false" enterkeyhint="search" @keydown.enter="openFirstMatch" />
      </label>
      <button type="button" @click="closeLibrary">取消</button>
    </div>
    <div ref="launcherScroll" class="hs-launch-scroll" @touchstart.passive="startPull" @touchend.passive="finishPull" @touchcancel.passive="pull=undefined">
      <template v-if="!libraryOpen">
        <div class="hs-horizon" :class="{ 'hs-has-window': windowScene }">
          <WindowWallpaper v-if="windowScene" :owner="windowScene" :weather="today.weatherId" />
          <SkylineWallpaper v-else-if="appearance.wallpaper==='signature'" :weather="today.weatherId" />
          <button type="button" class="hs-glance" @click="go('worldcalendar')">
            <time>{{clock.time}}</time>
            <span>{{today.month}}月{{today.date}}日　{{today.weekday}}<i/>{{today.weatherName}}</span>
          </button>
        </div>
        <button v-if="upcoming.length" type="button" class="hs-plans" :class="{'hs-plans-art':icon(owner,'worldcalendar')}" @click="go('worldcalendar',upcoming[0]?.key)">
          <img v-if="icon(owner,'worldcalendar')" :src="icon(owner,'worldcalendar')" alt="" draggable="false" />
          <span v-for="e in upcoming" :key="e.id" class="hs-glance-event">
            <time>{{e.when}}</time><b>{{e.title}}</b>
          </span>
          <Glyph name="next"/>
        </button>
      </template>
      <h2 v-else class="hs-library-heading" aria-live="polite">
        {{ searchText.trim() ? (results.length ? '搜索结果' : '没有匹配的应用') : '全部应用' }}
      </h2>
      <nav class="hs-apps" :aria-label="libraryOpen?'搜索应用结果':'手机应用'">
        <LaunchTile v-for="id in libraryOpen ? results : visibleApps" :key="id" :app="id" :name="label(id)"
          :date="today.date" :weekday="today.weekday" :unread="tileUnread(id)" @open="go" />
      </nav>
      <button v-if="!libraryOpen" ref="libraryJump" type="button" class="hs-library-jump" aria-label="搜索全部应用" @click="showLibrary">
        <span><Glyph name="search"/><b>搜索</b></span>
      </button>
    </div>
    <template v-if="!libraryOpen">
      <nav class="hs-dock" aria-label="固定应用">
        <LaunchTile v-for="id in dockApps" :key="id" :app="id" :name="label(id)"
          :date="today.date" :weekday="today.weekday" :unread="tileUnread(id)" @open="go" />
      </nav>
    </template>
  </div>

  <template v-else>
    <header v-if="page==='worldshop' && gameApps?.detailOpen" class="hs-nav ga-detail-nav">
      <button type="button" aria-label="返回购物" @click="back"><Glyph name="back"/>购物</button>
      <strong>商品详情</strong>
      <button type="button" aria-label="我的订单" title="我的订单" @click="gameApps?.showOrders()"><Glyph name="receipt"/></button>
    </header>
    <header v-else-if="page!=='appstore' && page!=='tiktok' && page!=='forum' && page!=='peek' && page!=='worldstock'" class="hs-nav"><button class="hs-back" aria-label="返回" @click="back"><Glyph name="back"/></button><strong>{{label(page as App)}}</strong></header>
    <main class="hs-body" :key="page"><Messages v-if="page==='worldmessages'" ref="messages" :key="routeSeq" :model="model" :actions="actions" :target="target" :editor="editing"/>
    <Notifications @open="goLinked" v-else-if="page==='notifications'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <Mailbox ref="mailbox" v-else-if="page==='mail'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" :initial-id="target" @open="goLinked"/>
    <Peek v-else-if="page==='peek'" ref="peek" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" @desktop="home"/>
    <ChatGpt v-else-if="page==='chatgpt'" :key="JSON.stringify([model.memoryScope,owner])" ref="chatGpt" :archive="model.state.protagonists?.devices[owner].chatGpt" :manage="manageChatGpt" :revision="model.state.protagonists?.revision ?? 0" :busy="model.busy" @open="goLinked($event)"/>
    <Network v-else-if="page==='forum'" ref="network" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" :initial-target="target" @open="goLinked" @desktop="back"/>
    <MajorApp v-else-if="(majorAppIds as readonly string[]).includes(page)" :model="model" :actions="actions" :app="page"/>
    <PocketStocks v-else-if="page==='worldstock'" ref="stocks" :key="JSON.stringify([model.memoryScope,owner,routeSeq])" :model="model" :actions="actions" :initial-code="target"/>
    <Broadcast v-else-if="page==='twiitch'" :hour="model.state.clock.hour" :binding="JSON.stringify([model.memoryScope,owner])"/>
    <AppStore v-else-if="page==='appstore'" ref="appStore" :key="JSON.stringify([model.memoryScope,owner])"
      v-model:tab="storeTab" :device="device" :date="today.month+'月'+today.date+'日 '+today.weekday"
      :avatar="art.avatars[owner==='emma'?'majo-emma':owner==='renako'?'watanare-renako':owner]" :owner-name="ownerName"
      :busy="!!(model.busy || model.switchingProtagonist)" :notice="storeNotice" @open="goLinked" @manage="manageApp"/>
    <TikTok @back="back" v-else-if="page==='tiktok'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <CampusRadio v-else-if="page==='radio'" :key="JSON.stringify([model.memoryScope,owner])"/>
    <Taxi v-else-if="page==='worldtaxi'" ref="taxi" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <SnapBook v-else-if="page==='snapbook'" ref="album" :key="JSON.stringify([model.memoryScope,owner])" :photos="device?.snapbook?.photos ?? []"
      :busy="!!(model.busy || model.switchingProtagonist)" :notice="model.notice" @save="savePhoto"/>
    <GameApps v-else :linked-target="target" :calendar-notice="page==='worldcalendar' ? target : ''" @chatgpt="goLinked('chatgpt')" @events="goLinked('cityevents')" @close="back" ref="gameApps" :key="JSON.stringify([model.memoryScope,owner])" :page="page" :model="model" :actions="actions" @preview-theme="previewTheme" @stock="code=>go('worldstock',code)"/></main>
    <footer v-if="page!=='peek'" class="hs-homebar"><button aria-label="回到手机桌面" title="回到手机桌面" @click="home"><i></i></button></footer>
  </template>
</section></template>
