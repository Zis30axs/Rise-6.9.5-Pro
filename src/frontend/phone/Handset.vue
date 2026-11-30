<script setup lang="ts">
import {computed,nextTick,onMounted,onBeforeUnmount,ref,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {activeProtagonist,defaultPhoneAppearance,protagonistNames} from '../../runtime/protagonist-world';
import {handsetClock} from '../phone-game-clock';
import {spatialPhoneLease} from '../phone-spatial';
import {phoneModels} from '../phone-spatial-model';
import {art,icon} from './art';
import Messages from './Messages.vue';
import Peek from './Peek.vue';
import GameApps from './GameApps.vue';
import Network from './Network.vue';
import Broadcast from './Broadcast.vue';
import StockPanel from '../StockPanel.vue';
const props=defineProps<{model:ShellModel;actions:ShellActions;novel:boolean}>();
const apps={worldmessages:'消息',appie:'Appie Pay',worldcalendar:'日历',worldshop:'购物',worlddelivery:'外卖',forum:'Xitter',peek:'查手机',worldstock:'东都证券',twiitch:'Twiitch',settings:'设置'} as const;
type Page=keyof typeof apps|'home';
const screen=ref<HTMLElement>(),messages=ref<InstanceType<typeof Messages>>(),page=ref<Page>('home'), target=ref(''),editing=ref(false), routeSeq=ref(0);
const network=ref<InstanceType<typeof Network>>(),peek=ref<InstanceType<typeof Peek>>();
const owner=computed(()=>activeProtagonist(props.model.state));
const appearance=computed(()=>props.model.state.protagonists?.devices[owner.value].appearance ?? defaultPhoneAppearance(owner.value));
// Screen presentation only; unlocking one's own display is not a sharing grant.
const lockedScreen=ref(appearance.value.lockOnOpen !== false);
const homeApps=computed(()=>{const entries=Object.entries(apps).filter(([key])=>key!=='worldstock'||props.novel); if(appearance.value.layout==='focus') entries.sort((a,b)=>Number(b[0]==='worldcalendar')-Number(a[0]==='worldcalendar')); return entries as [keyof typeof apps,string][];});
const wallpaper=computed(()=>appearance.value.wallpaper==='plain'?'none':`url("${art.wallpapers[owner.value] || 'data:image/svg+xml,'+encodeURIComponent(phoneModels[owner.value].art)}")`);
const clock=computed(()=>handsetClock(props.model.state));
function go(id:Page,key='',editor=false){page.value=id;target.value=key;editing.value=editor;routeSeq.value++;}
function back(){if(lockedScreen.value)return false;if(page.value==='worldmessages' && messages.value?.back())return true;if(page.value==='forum' && network.value?.back())return true;if(page.value==='peek' && peek.value?.back())return true;if(page.value==='home')return false;go('home');return true;}
function escape(e:Event){if(back())e.preventDefault();}
watch(()=>props.model.phoneRoute,r=>{if(r)go(r.page==='stock'?'worldstock':'worldmessages',r.target,r.page==='editor');},{immediate:true});
let release: (()=>void)|undefined;
onMounted(()=>{const el=screen.value!, anchor=el.parentElement!, win=el.ownerDocument.defaultView!; const lease=spatialPhoneLease({release(){},sync(){},focus(){el.focus();}},win,anchor,owner.value); anchor.addEventListener('handset-back',escape);release=()=>{anchor.removeEventListener('handset-back',escape);lease.release();};void nextTick(()=>el.focus({preventScroll:true}));});
onBeforeUnmount(()=>release?.());
</script>
<template><section ref="screen" class="handset" data-handset-screen :data-owner="owner" :data-theme="appearance.theme" :data-app="page" :style="{'--handset-wall':wallpaper}" tabindex="-1" :aria-label="protagonistNames[owner]+'的手机'">
  <header v-if="lockedScreen || page!=='peek'" class="hs-status"><time>{{clock.time}}</time><span>{{protagonistNames[owner]}}</span></header>
  <div v-if="lockedScreen" class="hs-home hs-lock"><div class="hs-clock"><time>{{clock.time}}</time><span>{{clock.label}}</span></div><p v-if="model.phoneUnread">{{model.phoneUnread}} 条未读消息</p><button @click="lockedScreen=false">解锁</button></div>
  <div v-else-if="page==='home'" class="hs-home"><div class="hs-clock"><time>{{clock.time}}</time><span>{{clock.label}}</span></div>
    <nav class="hs-apps" aria-label="手机应用"><button v-for="[key,label] in homeApps" :key="key" :data-open-app="key" @click="go(key)"><img :src="icon(owner,key)" alt=""><span>{{label}}</span><b v-if="key==='worldmessages' && model.phoneUnread">{{model.phoneUnread}}</b></button></nav></div>
  <template v-else><header v-if="page!=='forum' && page!=='peek'" class="hs-nav"><button aria-label="返回" @click="back">‹</button><strong>{{apps[page]}}</strong><button aria-label="回到手机桌面" @click="go('home')">⌂</button></header>
    <main class="hs-body" :key="page"><Messages v-if="page==='worldmessages'" ref="messages" :key="routeSeq" :model="model" :actions="actions" :target="target" :editor="editing"/>
    <Peek v-else-if="page==='peek'" ref="peek" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" @desktop="go('home')"/>
    <Network v-else-if="page==='forum'" ref="network" :key="JSON.stringify([model.memoryScope,owner])" :model="model" :actions="actions" @desktop="go('home')"/>
    <StockPanel v-else-if="page==='worldstock' && novel" :model="model" :actions="actions" :initial-code="target"/>
    <Broadcast v-else-if="page==='twiitch'" :hour="model.state.clock.hour" :binding="JSON.stringify([model.memoryScope,owner])"/>
    <GameApps v-else :page="page" :model="model" :actions="actions" @stock="code=>go('worldstock',code)"/></main></template>
</section></template>
