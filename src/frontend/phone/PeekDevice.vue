<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue';
import type {NpcPeekPages} from '../../runtime/npc-peek-pages';
import {networkPhotoLabels} from '../../runtime/network-media';
import {networkPhotos} from './network-art';
import {groupMessageParts,groupMessagePreview} from '../../runtime/group-stickers';
import {groupStickerSource} from './group-sticker-art';
import {minuteLabel} from './session';
import {appNames,dockApps,mainApps,type DeviceThread,type PeekApp,type PhoneView} from './peek-device';
import PeekAppIcon from './PeekAppIcon.vue';
import ChatGpt from './ChatGpt.vue';
import PeekCalendar from './PeekCalendar.vue';
import Glyph from './Glyph.vue';
const props=defineProps<{name:string;identity:string;wallpaper?:string;now:number;date:PhoneView['calendarDate'];weather:PhoneView['weather'];device?:PhoneView;pages?:NpcPeekPages;threads:DeviceThread[];busy:boolean;canCycle:boolean;canRefresh:boolean;authorize:(id:PeekApp)=>Promise<boolean>}>();
const emit=defineEmits<{putDown:[];directory:[];cycle:[];refresh:[keep:boolean];leaveThread:[]}>();
type Route={app:'lock'|'home'|PeekApp; detail?:string};
const route=ref<Route>({app:'lock'}),trail:Route[]=[],scroll=ref<HTMLElement>(),chooseRefresh=ref(false),search=ref(''),use12=ref(false);
const app=computed(()=>route.value.app),onWall=computed(()=>app.value==='home'||app.value==='lock');
const time=computed(()=>minuteLabel(props.now)),thread=computed(()=>props.threads.find(t=>t.key===route.value.detail));
const names=computed(()=>[...new Set([...(props.device?.npcPhone.contacts??[]).map(c=>c.name),...props.threads.map(t=>t.name)])]);
const foundSearches=computed(()=>(props.pages?.searches??[]).filter(s=>s.includes(search.value.trim())));
const photoIndex=computed(()=>route.value.detail===undefined?-1:Number(route.value.detail)),photo=computed(()=>props.pages?.photos[photoIndex.value]);
const note=computed(()=>route.value.detail===undefined?undefined:props.pages?.notes[Number(route.value.detail)]);
const recent=computed(()=>props.threads.find(t=>t.lines.length));
const preview=(t:DeviceThread)=>{const text=t.lines.at(-1)?.text;return text===undefined?undefined:t.key.startsWith('group:')?groupMessagePreview(text):text;};
const wall=computed(()=>{let hue=0;for(const c of props.identity)hue=(hue*31+c.charCodeAt(0))%360;
 return {'--pd-wall':props.wallpaper?`linear-gradient(180deg,#111b2c45,#10192bc4),url("${props.wallpaper}")`:`linear-gradient(150deg,hsl(${hue} 36% 46%),hsl(${(hue+38)%360} 39% 20%))`};});
const label=(id:Route['app'])=>id==='lock'||id==='home'?props.name:props.device&&id==='settings'?'Appie Pay':props.device&&id==='cart'?'订单':appNames[id];
const enabled=(id:PeekApp)=>id!=='music' && id!=='camera';
const cards={gpt:'GPT 储蓄卡',claude:'Claude 联名卡',gemini:'Gemini 零钱卡'};
const money=(n:number)=>'¥'+(n/100).toFixed(2);
const chatGpt = ref<InstanceType<typeof ChatGpt>>();
let serial=0,touchY:number|undefined;
function go(app:Route['app'],detail?:string){serial++;chooseRefresh.value=false;trail.push(route.value);route.value={app,detail};}
function back(){serial++;if(app.value==='chatgpt'&&chatGpt.value?.back())return true;if(chooseRefresh.value){chooseRefresh.value=false;return true;}const prior=trail.pop();if(!prior)return false;route.value=prior;return true;}
function home(){serial++;chooseRefresh.value=false;trail.splice(0,trail.length,{app:'lock'});route.value={app:'home'};}
async function open(id:PeekApp){if(app.value!=='home'||!enabled(id))return;const ticket=++serial;if(await props.authorize(id)&&ticket===serial){search.value='';go(id);}}
function refresh(keep:boolean){chooseRefresh.value=false;emit('refresh',keep);}
function swipeEnd(e:TouchEvent){const y=e.changedTouches[0]?.clientY;if(app.value==='lock' && y!==undefined && touchY!==undefined && touchY-y>48)home();touchY=undefined;}
watch(route,(to,from)=>{if(from.app==='messages'&&from.detail!==undefined)emit('leaveThread');void nextTick(()=>{if(scroll.value)scroll.value.scrollTop=to.app==='messages'&&to.detail!==undefined?scroll.value.scrollHeight:0;});});
onBeforeUnmount(()=>{serial++;});defineExpose({back});
</script>
<template><div class="pd-device" :class="{'pd-wall':onWall}" :style="wall" :data-peek-page="app" :aria-label="name+'的手机'">
<header class="pd-status"><span>{{time}} · {{name}}</span><button v-if="app==='home'" @click="back">锁屏</button><button @click="emit('putDown')">放回手机</button></header>
<div v-if="app==='lock'" class="pd-lock" @touchstart.passive="touchY=$event.touches[0]?.clientY" @touchend.passive="swipeEnd">
  <button class="pd-lockface" aria-label="打开锁屏" @click="home"><small>{{name}}的手机</small><span>{{date.month}}月{{date.date}}日 · {{date.weekdayLabel}}</span><time>{{time}}</time></button>
  <div v-if="recent" class="pd-notice"><b>消息 · {{recent.name}}</b><p>{{preview(recent)}}</p></div>
  <button class="pd-unlock" @click="home">解锁</button>
</div>
<div v-else-if="app==='home'" class="pd-home"><div class="pd-date"><b>{{name}}的手机</b><span>{{date.month}}月{{date.date}}日 · {{weather.label}}</span></div>
  <nav v-for="(apps,index) in [mainApps,dockApps]" :key="index" class="pd-grid" :class="{'pd-dock':index===1}" :aria-label="index===1?'手机底栏':'手机主屏'">
    <button v-for="id in apps" :key="id" :data-peek-app="id" :aria-label="label(id)" :disabled="!enabled(id)" @click="open(id)"><PeekAppIcon :app="id" :label="label(id)" :date="date.date" :wallet="!!device"/></button>
  </nav>
</div>
<template v-else>
  <header class="pd-bar"><button class="hs-back" aria-label="返回上一层" @click="back"><Glyph name="back"/></button><strong>{{app==='messages'&&thread?thread.name:label(app)}}</strong><button class="hs-back" aria-label="返回这部手机的桌面" @click="home"><Glyph name="home"/></button></header>
  <main ref="scroll" class="pd-content">
    <template v-if="app==='messages'">
      <template v-if="thread"><div class="pd-chat" role="log" :aria-label="thread.name+'的会话'"><article v-for="m in thread.lines" :key="m.id" :data-own="m.own"><small>{{m.speaker}}<template v-if="m.at!==undefined"> · {{minuteLabel(m.at)}}</template></small><template v-if="thread.key.startsWith('group:')"><template v-for="(part,index) in groupMessageParts(m.text)" :key="index"><img v-if="part.kind==='sticker'" class="pd-sticker" :src="groupStickerSource(part.id)" :alt="part.label" width="162" height="162"><p v-else>{{part.text}}</p></template></template><p v-else>{{m.text}}</p></article></div><p v-if="!thread.lines.length" class="pd-empty">还没有短信往来。</p><slot v-if="thread.canDraft" name="draft"/></template>
      <template v-else><button v-for="t in threads" :key="t.key" class="pd-row" :data-peek-thread="t.key" :aria-label="t.name" @click="go('messages',t.key)"><b>{{t.name}}</b><span>{{preview(t)??'还没有短信往来'}}</span></button><p v-if="!threads.length" class="pd-empty">还没有聊天记录。</p></template>
    </template>
    <template v-else-if="app==='photos'"><figure v-if="photo" class="pd-photo"><img :src="networkPhotos[photo]" :alt="networkPhotoLabels[photo]"><figcaption>{{networkPhotoLabels[photo]}}</figcaption><div class="pd-pager"><button :disabled="photoIndex===0" @click="route={app:'photos',detail:String(photoIndex-1)}">上一张</button><span>{{photoIndex+1}} / {{pages?.photos.length}}</span><button :disabled="photoIndex+1===(pages?.photos.length??0)" @click="route={app:'photos',detail:String(photoIndex+1)}">下一张</button></div></figure><div v-else-if="pages?.photos.length" class="pd-photos"><button v-for="(p,i) in pages.photos" :key="i" :aria-label="networkPhotoLabels[p]" @click="go('photos',String(i))"><img loading="lazy" :src="networkPhotos[p]" alt=""></button></div><p v-else class="pd-empty">相册还是空的。</p></template>
    <template v-else-if="app==='notes'"><article v-if="note!==undefined" class="pd-note">{{note}}</article><template v-else><button v-for="(n,i) in pages?.notes" :key="i" class="pd-row" @click="go('notes',String(i))"><b>{{n}}</b></button><p v-if="!pages?.notes.length" class="pd-empty">还没有备忘录。</p></template></template>
    <template v-else-if="app==='browser'"><h3>搜索记录</h3><input v-model="search" type="search" aria-label="查找搜索记录" placeholder="查找搜索记录"><p v-for="(s,i) in foundSearches" :key="i" class="pd-item">{{s}}</p><p v-if="!foundSearches.length" class="pd-empty">{{search?'没有匹配的记录。':'没有搜索记录。'}}</p></template>
    <template v-else-if="app==='cart'"><template v-if="device"><article v-for="o in device.orders" :key="o.id" class="pd-item"><b>{{device.catalog.find(c=>c.id===o.itemId)?.name??'商品'}}</b><p>{{money(o.totalCents)}} · {{({paid:'配送中',delivered:'已送达',received:'已领取',cancelled:'已取消'})[o.status]}}</p></article><p v-if="!device.orders.length" class="pd-empty">没有订单。</p></template><template v-else><h3>购物车</h3><p v-for="(s,i) in pages?.cart" :key="i" class="pd-item">{{s}}</p><p v-if="!pages?.cart.length" class="pd-empty">购物车是空的。</p></template></template>
    <ChatGpt v-else-if="app==='chatgpt'" ref="chatGpt" :archive="device?.chatGptArchive" :preview="pages?.chatgpt"/>
    <PeekCalendar v-else-if="app==='calendar'" :today="date" :device="device"/>
    <template v-else-if="app==='settings'"><template v-if="device"><article v-for="(c,key) in device.cards" :key="key" class="pd-item"><small>{{cards[key]}}</small><p>{{money(c)}}</p></article></template><template v-else><h3>关于这部手机</h3><p class="pd-item">机主 · {{name}}</p><p class="pd-item">壁纸 · {{wallpaper?'专属壁纸':'渐变色'}}</p></template></template>
    <div v-else-if="app==='weather'" class="pd-glance"><span>{{date.month}}月{{date.date}}日 · {{date.weekdayLabel}}</span><strong>{{weather.icon}} {{weather.label}}</strong><p>{{weather.summary}}</p></div>
    <div v-else-if="app==='clock'" class="pd-glance"><span>{{date.iso}} · {{date.weekdayLabel}}</span><strong>{{use12?`${Math.floor(now/60)%24<12?'上午':'下午'} ${Math.floor(now/60)%12||12}:${time.slice(-2)}`:time}}</strong><button @click="use12=!use12">{{use12?'显示 24 小时制':'显示 12 小时制'}}</button></div>
    <template v-else-if="app==='phone'"><h3>往来联系人</h3><p v-for="n in names" :key="n" class="pd-item">{{n}}</p><p v-if="!names.length" class="pd-empty">没有联系人。</p></template>
  </main>
</template>
<footer v-if="onWall" class="pd-actions"><template v-if="chooseRefresh"><button @click="refresh(true)">接着上次看</button><button @click="refresh(false)">重新查看</button><button @click="chooseRefresh=false">取消</button></template><template v-else><button v-if="canRefresh" :disabled="busy" @click="pages?chooseRefresh=true:refresh(false)">{{pages?'再看一次':'看看新记录'}}</button><button v-if="canCycle" @click="emit('cycle')">换一部</button><button @click="emit('directory')">其他手机</button></template></footer>
</div></template>

<style scoped>
.pd-sticker{display:block;width:min(94px,100%);height:auto;object-fit:contain}
</style>
