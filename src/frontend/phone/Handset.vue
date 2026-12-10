<script setup lang="ts">
import {computed,nextTick,onMounted,onBeforeUnmount,ref,toRaw,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {activeProtagonist,defaultPhoneAppearance,enableProtagonists,gameMinute,protagonistNames,type PhoneAppearance} from '../../runtime/protagonist-world';
import {resolveWeather,weatherNarrative} from '../../runtime/weather';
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
import {phoneNoticeUnread} from './notification-center';
import MajorApp from './MajorApp.vue';
import {majorAppFor,majorAppIds} from './major-tools';
import Peek from './Peek.vue';
import GameApps from './GameApps.vue';
import type {ChatGptCommand} from '../../runtime/chatgpt-client';
import ChatGpt from './ChatGpt.vue';
import openAiMark from '../../../assets/openai-mark.svg?inline';
import {phoneRequestId} from './request-id';
import Network from './Network.vue';
import Broadcast from './Broadcast.vue';
import PocketStocks from './PocketStocks.vue';
import TikTok from './TikTok.vue';
import AppStore from './AppStore.vue';
import CampusRadio from './CampusRadio.vue';
import SnapBook from './SnapBook.vue';
import type {StoreTab} from './store-catalog';
import {OPTIONAL_APPS, type OptionalApp, type SnapScene} from '../../runtime/handset-store';
import {storeIcon} from './store-icons';
const props=defineProps<{model:ShellModel;actions:ShellActions}>();
const apps={worldmessages:'消息',notifications:'通知',mail:'邮箱',appie:'Appie Pay',chatgpt:'ChatGPT',worldcalendar:'日历',worldshop:'购物',worlddelivery:'外卖',forum:'Xitter',music:'音乐',law:'法学',code:'计算机',econ:'经济',design:'设计',lit:'汉语言',math:'数学',psych:'心理',bio:'生物',peek:'查手机',worldstock:'东都证券',twiitch:'Twiitch',settings:'设置',appstore:'App Store',tiktok:'TikTok',radio:'校园电台',snapbook:'拍立记'} as const;
type App=keyof typeof apps;
type Page=App|'home';
const dockIds:readonly App[]=['worldmessages','forum','appie','settings'];
const gridIds:readonly App[]=['appstore','worldcalendar','notifications','mail','worldshop','worlddelivery',...majorAppIds,'chatgpt','peek','worldstock','twiitch'];
const screen=ref<HTMLElement>(),messages=ref<InstanceType<typeof Messages>>(),page=ref<Page>('home'), target=ref(''),editing=ref(false), routeSeq=ref(0);
const linkedPages: Page[] = [];
const appStore = ref<InstanceType<typeof AppStore>>();
const album = ref<InstanceType<typeof SnapBook>>();
const mailbox = ref<InstanceType<typeof Mailbox>>();
const storeTab = ref<StoreTab>('today');
const storeNotice = ref('');
const chatGpt=ref<InstanceType<typeof ChatGpt>>();
const stocks=ref<InstanceType<typeof PocketStocks>>();
const gameApps=ref<InstanceType<typeof GameApps>>();
const network=ref<InstanceType<typeof Network>>(),peek=ref<InstanceType<typeof Peek>>();
const owner=computed(()=>activeProtagonist(props.model.state));
const appearance=computed(()=>props.model.state.protagonists?.devices[owner.value].appearance ?? defaultPhoneAppearance(owner.value));
// Preview belongs to this handset session; the settings form still owns persistence.
const themePreview=ref<PhoneAppearance['theme']>();
const visibleTheme=computed(()=>page.value==='settings'?(themePreview.value??appearance.value.theme):appearance.value.theme);
function previewTheme(theme:PhoneAppearance['theme']){if(page.value==='settings')themePreview.value=theme;}
watch([owner,()=>props.model.memoryScope],()=>{themePreview.value=undefined;linkedPages.length=0;storeTab.value='today';storeNotice.value='';});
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
const label=(id:App)=>id==='music'&&majorApp.value!=='music'?'乐队':apps[id];
const appRows=computed(()=>[[...gridIds,...OPTIONAL_APPS].filter(visibleApp),dockIds]);
function manageApp(id: OptionalApp, operation: 'install' | 'uninstall') {
  props.actions.dispatch({type:'handset_store',owner:owner.value,app:id,operation});
  const completed = !!device.value?.[id] === (operation === 'install');
  storeNotice.value = completed ? '' : props.model.notice || '当前无法完成操作。';
}
function savePhoto(scene: SnapScene, note: string) {
  props.actions.dispatch({type:'handset_store',owner:owner.value,operation:'save_photo',scene,note});
}
const wallpaper=computed(()=>appearance.value.wallpaper==='plain'?'none':`url("${art.wallpapers[owner.value] || 'data:image/svg+xml,'+encodeURIComponent(phoneModels[owner.value].art)}")`);
const clock=computed(()=>handsetClock(props.model.state));
// The desktop widgets read only the clock, weather and this owner's own calendar, never a detailed snapshot.
const today=computed(()=>{const d=clock.value.date,w=weatherNarrative(resolveWeather(props.model.state));
  return {month:d.getUTCMonth()+1,date:d.getUTCDate(),weekday:'星期'+'日一二三四五六'[d.getUTCDay()],weather:`${w.icon} ${w.label}`};});
const upcoming=computed(()=>{const now=gameMinute(props.model.state);
  return (props.model.state.protagonists?.devices[owner.value].calendar??[]).filter(e=>e.start+e.duration>now).sort((a,b)=>a.start-b.start)
    .slice(0,appearance.value.layout==='focus'?3:1).map(e=>({id:e.id,title:e.title,when:`${dayLabel(e.start,now)} ${minuteLabel(e.start)}`}));});
// Previews on the lock screen never mark anything as read.
const previews=computed(()=>{if(!lockedScreen.value||!props.model.phoneUnread)return [];
  const state=props.model.state.protagonists?props.model.state:enableProtagonists(toRaw(props.model.state)), now=gameMinute(state);
  return unreadLockPreview(state).map(row=>({id:row.id,name:row.name,text:row.text,when:whenLabel(row.at,now),
    avatar:row.avatarKey?.startsWith('group:')?handsetGroupAvatar(row.avatarKey,art.avatars):row.avatarKey?art.avatars[row.avatarKey]:undefined}));});
function goLinked(id: Page) {
  if (id === linkedPages.at(-1)) linkedPages.pop();
  else linkedPages.push(page.value);
  navigate(id);
}
function navigate(id: Page, key = '', editor = false) {
  if (id !== page.value) themePreview.value = undefined;
  page.value = id; target.value = key; editing.value = editor; routeSeq.value++;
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
  if (page.value === 'worldshop' && gameApps.value?.back()) return true;
  if (page.value === 'worldmessages' && messages.value?.back()) return true;
  if (page.value === 'forum' && network.value?.back()) return true;
  if (page.value === 'peek' && peek.value?.back()) return true;
  if (page.value === 'worldstock' && stocks.value?.back()) return true;
  if (page.value === 'home') return false;
  navigate(linkedPages.pop() ?? 'home');
  return true;
}
function escape(e:Event){if(back())e.preventDefault();}
let touchY:number|undefined;
function swipeEnd(e:TouchEvent){const y=e.changedTouches[0]?.clientY;if(y!==undefined&&touchY!==undefined&&touchY-y>48)lockedScreen.value=false;touchY=undefined;}
watch(()=>page.value!=='home'&&!visibleApp(page.value as App),gone=>{if(gone)go('home');});
watch(()=>props.model.phoneRoute,r=>{if(r)go(r.page==='stock'?'worldstock':'worldmessages',r.target,r.page==='editor');},{immediate:true});
let release: (()=>void)|undefined;
onMounted(()=>{const el=screen.value!, anchor=el.parentElement!, win=el.ownerDocument.defaultView!; const lease=spatialPhoneLease({release(){},sync(){},focus(){el.focus();}},win,anchor,owner.value); anchor.addEventListener('handset-back',escape);release=()=>{anchor.removeEventListener('handset-back',escape);lease.release();};void nextTick(()=>el.focus({preventScroll:true}));});
onBeforeUnmount(()=>release?.());
</script>
<template><section ref="screen" class="handset" data-handset-screen :data-owner="owner" :data-theme="visibleTheme" :data-app="page" :data-wall="lockedScreen||page==='home'?'':undefined" :style="{'--handset-wall':wallpaper}" tabindex="-1" :aria-label="protagonistNames[owner]+'的手机'">
  <header v-if="lockedScreen || page!=='peek'" class="hs-status"><time>{{clock.time}}</time><i class="hs-island" aria-hidden="true"></i><span class="hs-signals" aria-hidden="true"><Glyph name="signal"/><Glyph name="wifi"/><Glyph name="battery"/></span></header>

  <div v-if="lockedScreen" class="hs-lock" @touchstart.passive="touchY=$event.touches[0]?.clientY" @touchend.passive="swipeEnd">
    <div class="hs-lock-head"><Glyph name="lock"/><span>{{today.month}}月{{today.date}}日 {{today.weekday}} · {{today.weather}}</span><time>{{clock.time}}</time><small>{{protagonistNames[owner]}}的手机</small></div>
    <div v-if="model.phoneUnread" class="hs-notices"><p>{{model.phoneUnread}} 条未读消息</p>
      <article v-for="n in previews" :key="n.id" class="hs-notice"><Avatar :name="n.name" :src="n.avatar"/><div><b>{{n.name}}</b><span>{{n.text}}</span></div><time>{{n.when}}</time></article></div>
    <button v-if="notificationUnread" type="button" class="hs-lock-bell" @click="lockedScreen=false;go('notifications')"><Glyph name="bell"/>{{notificationUnread}} 条未读通知</button>
    <button class="hs-unlock" @click="lockedScreen=false"><Glyph name="up"/>解锁</button>
  </div>

  <div v-else-if="page==='home'" class="hs-home">
    <div class="hs-widgets" :data-layout="appearance.layout">
      <button class="hs-widget hs-widget-date" @click="go('worldcalendar')"><small>{{today.weekday}}</small><strong>{{today.date}}</strong><span>{{today.month}}月 · {{today.weather}}</span></button>
      <button class="hs-widget hs-widget-plan" @click="go('worldcalendar')"><small>接下来</small>
        <span v-for="e in upcoming" :key="e.id" class="hs-plan"><b>{{e.title}}</b><span>{{e.when}}</span></span>
        <span v-if="!upcoming.length" class="hs-plan"><b>暂无日程</b><span>打开日历添加</span></span></button>
    </div>
    <nav v-for="(ids,index) in appRows" :key="index" :class="index?'hs-dock':'hs-apps'" :aria-label="index?'常用应用':'手机应用'">
      <button v-for="id in ids" :key="id" :data-open-app="id" @click="go(id)"><i v-if="id==='notifications' || id==='mail'" class="hs-bell-tile" :class="{'hs-mail-tile':id==='mail'}"><Glyph :name="id==='mail'?'mail':'bell'"/></i><img v-else :class="{'gpt-icon':id==='chatgpt'}" :src="id==='chatgpt'?openAiMark:id==='appstore'||optionalApp(id)?storeIcon(id):icon(owner,id)" alt=""><span>{{label(id)}}</span><b v-if="id==='notifications' && notificationUnread" class="hs-badge" :aria-label="notificationUnread+' 条未读通知'">{{notificationUnread}}</b><b v-if="id==='mail' && mailUnread" class="hs-badge" :aria-label="mailUnread+' 封未读邮件'">{{mailUnread}}</b><b v-if="id==='worldmessages' && model.phoneUnread" class="hs-badge">{{model.phoneUnread}}</b></button>
    </nav>
  </div>

  <template v-else>
    <header v-if="page==='worldshop' && gameApps?.detailOpen" class="hs-nav ga-detail-nav">
      <button type="button" aria-label="返回购物" @click="back"><Glyph name="back"/>购物</button>
      <strong>商品详情</strong>
      <button type="button" aria-label="我的订单" title="我的订单" @click="gameApps?.showOrders()"><Glyph name="receipt"/></button>
    </header>
    <header v-else-if="page!=='appstore' && page!=='tiktok' && page!=='forum' && page!=='peek' && page!=='worldstock'" class="hs-nav"><button class="hs-back" aria-label="返回" @click="back"><Glyph name="back"/></button><strong>{{label(page as App)}}</strong></header>
    <main class="hs-body" :key="page"><Messages v-if="page==='worldmessages'" ref="messages" :key="routeSeq" :model="model" :actions="actions" :target="target" :editor="editing"/>
    <Notifications v-else-if="page==='notifications'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <Mailbox ref="mailbox" v-else-if="page==='mail'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <Peek v-else-if="page==='peek'" ref="peek" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" @desktop="go('home')"/>
    <ChatGpt v-else-if="page==='chatgpt'" :key="JSON.stringify([model.memoryScope,owner])" ref="chatGpt" :archive="model.state.protagonists?.devices[owner].chatGpt" :manage="manageChatGpt" :revision="model.state.protagonists?.revision ?? 0" :busy="model.busy" @open="goLinked($event)"/>
    <Network v-else-if="page==='forum'" ref="network" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" @desktop="go('home')"/>
    <MajorApp v-else-if="(majorAppIds as readonly string[]).includes(page)" :model="model" :actions="actions" :app="page"/>
    <PocketStocks v-else-if="page==='worldstock'" ref="stocks" :key="JSON.stringify([model.memoryScope,owner,routeSeq])" :model="model" :actions="actions" :initial-code="target"/>
    <Broadcast v-else-if="page==='twiitch'" :hour="model.state.clock.hour" :binding="JSON.stringify([model.memoryScope,owner])"/>
    <AppStore v-else-if="page==='appstore'" ref="appStore" :key="JSON.stringify([model.memoryScope,owner])"
      v-model:tab="storeTab" :device="device" :date="today.month+'月'+today.date+'日 '+today.weekday"
      :avatar="art.avatars[owner==='emma'?'majo-emma':owner==='renako'?'watanare-renako':owner]" :owner-name="protagonistNames[owner]"
      :busy="!!(model.busy || model.switchingProtagonist)" :notice="storeNotice" @open="goLinked" @manage="manageApp"/>
    <TikTok @back="back" v-else-if="page==='tiktok'" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions"/>
    <CampusRadio v-else-if="page==='radio'" :key="JSON.stringify([model.memoryScope,owner])"/>
    <SnapBook v-else-if="page==='snapbook'" ref="album" :key="JSON.stringify([model.memoryScope,owner])" :photos="device?.snapbook?.photos ?? []"
      :busy="!!(model.busy || model.switchingProtagonist)" :notice="model.notice" @save="savePhoto"/>
    <GameApps v-else @chatgpt="goLinked('chatgpt')" ref="gameApps" :key="JSON.stringify([model.memoryScope,owner])" :page="page" :model="model" :actions="actions" @preview-theme="previewTheme" @stock="code=>go('worldstock',code)"/></main>
    <footer v-if="page!=='peek'" class="hs-homebar"><button aria-label="回到手机桌面" title="回到手机桌面" @click="go('home')"><i></i></button></footer>
  </template>
</section></template>
