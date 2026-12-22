<script setup lang="ts">
import {computed,nextTick,onMounted,ref,watch} from 'vue';
import {agendaView,agendaTime} from '../agenda-view';
import {calendarPlaces, venueHint, agendaRoute} from '../agenda-route';
import {saveDevicePrivacy} from '../phone-device-settings';
import {phoneRequestId} from './request-id';
import {phoneCalendarNoticeId} from './notification-center';
import {isBandRehearsalId} from '../../runtime/ring-venue';
import {art,cardFace} from './art';
import {type ShellActions,type ShellModel} from '../types';
import {gameDayFromISO,gameCalendar,GAME_DAY_LIMIT} from '../../runtime/game-calendar';
import {protagonistNames,SAVINGS_ANNUAL_RATE_PERCENT,type PhoneAppearance,type PhoneCommand} from '../../runtime/protagonist-world';
import {FICTIONAL_CARDS,type FictionalCardId} from '../../runtime/dual-protagonists';
import {useHandset,minuteLabel,dayLabel} from './session';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
import PhoneEventBoard from './PhoneEventBoard.vue';
import WalletDesk from './WalletDesk.vue';
import {installmentPartsCents,SHOP_INSTALLMENT_MIN_CENTS,SHOP_INSTALLMENT_MAX_CENTS,FINANCE_WEEK_MINUTES} from '../../runtime/phone-finance';
import {offers,type OfferId} from '../../runtime/phone-offers';
import {shopProductIcon, shopProductPhoto, shopProductSymbol} from './shop-product-icons';
import ShopProductDetail from './ShopProductDetail.vue';
import {shopArrivalMinute} from '../../runtime/phone-commerce';
const props=defineProps<{model:ShellModel;actions:ShellActions;page:string;calendarNotice?:string;linkedTarget?:string}>();const emit=defineEmits<{events:[];close:[];chatgpt:[]; stock:[string]; previewTheme:[PhoneAppearance['theme']]}>();
const {api,act,binding,run,error,working}=useHandset(props);
// Only mounted applications request a detailed snapshot. The clock/badge never subscribes to it.
const data=computed(()=>{void props.model.state;return api.read();});
const cards={gpt:'GPT 储蓄卡',claude:'Claude 联名卡',gemini:'Gemini 零钱卡'};
const bankBackground = (key:FictionalCardId) => {
  const image=cardFace(data.value.owner,key);
  return image ? 'url("'+image+'")' : undefined;
};
const card=ref<FictionalCardId>('gpt'),toCard=ref<FictionalCardId>('claude'),amount=ref<number>(),payee=ref(''),address=ref(data.value.locationId),title=ref(''),day=ref(data.value.calendarDate.iso),time=ref('19:00'),duration=ref(30);
const money=(c:number)=>'¥'+(c/100).toFixed(2), stamp=(m:number)=>gameCalendar(Math.floor(m/1440)+1).iso+' '+minuteLabel(m);
// A card cannot pay itself: choosing it as the source moves the destination elsewhere.
watch(card,from=>{if(toCard.value===from)toCard.value=(Object.keys(cards) as FictionalCardId[]).find(key=>key!==from)!;});
const total=computed(()=>Object.values(data.value.cards).reduce((sum,value)=>sum+value,0));
const cardStack = computed(() => [...FICTIONAL_CARDS.filter(id=>id!==card.value),card.value]);
const privacy = ref(false), transferring = ref(false), thisCard = ref(false);
const cardAmount=(c:number)=>privacy.value?'••••':money(c);
const ledger = computed(() => [...data.value.ledger].reverse().filter(row=>!thisCard.value || row.card===card.value));
const pocket=ref<'finance'|'offers'|null>(null);
const transferButton=ref<HTMLButtonElement>();
function flipWallet(show:boolean) {
  transferring.value=show;
  error.value=''; saved.value='';
  void nextTick(() => {
    const frame=root.value;
    if (frame?.parentElement) frame.parentElement.scrollTop=0;
    if (show) frame?.querySelector<HTMLElement>('.pay-form h2')?.focus({preventScroll:true});
    else transferButton.value?.focus({preventScroll:true});
  });
}
const appearance=ref({...data.value.appearance,lockOnOpen:data.value.appearance.lockOnOpen!==false}),locked=ref(data.value.locked),share=ref(data.value.share);
watch(()=>appearance.value.theme,theme=>{if(props.page==='settings')emit('previewTheme',theme);});
const themes={light:'日间',dark:'夜间',system:'跟随系统'},layouts={daily:'日常',focus:'专注'},walls={signature:'专属壁纸',plain:'纯色'},shares={none:'不共享',read:'只读',write:'允许操作'};
// Capture scalar permissions at opening; never replace this baseline on unrelated world updates.
const permissionSnapshot = ({binding,owner,locked,share}:ReturnType<typeof api.read>)=>({binding,owner,locked,share});
let permissionBase=permissionSnapshot(data.value);
const saved=ref('');
function savePrivacy(){saved.value='';return run(async()=>{const next=await saveDevicePrivacy(api,permissionBase,locked.value,share.value);permissionBase=permissionSnapshot(next);saved.value='权限已保存';});}
function saveAppearance(){saved.value='';return run(async()=>{await act({type:'appearance',appearance:{...appearance.value}});saved.value='外观已保存';});}
const pending=ref<{command:PhoneCommand;label:string;revision:number;id:string}|null>(null);
function propose(command:PhoneCommand,label:string){saved.value='';pending.value={command,label,revision:data.value.revision,id:phoneRequestId()};}
function pay() {
  const transaction = pending.value;
  if (!transaction) return;
  void run(async () => {
    await api.act({binding, revision:transaction.revision, requestId:transaction.id, owner:data.value.owner, command:transaction.command});
    pending.value = null;
    if (transaction.command.type === 'order') {
      if (transaction.command.kind === 'shop') showOrders();
      saved.value = '已下单，可在“我的订单”里查看';
    } else if(transaction.command.type==='claim_offer') { saved.value='已放进本周券包'; }
    else if(transaction.command.type.startsWith('event_')) { saved.value=transaction.command.type==='event_reserve'?'已加入票夹和日历':transaction.command.type==='event_cancel'?'报名已取消':'活动已结束，经历已写入手记'; }
    else if(transaction.command.type.startsWith('finance_')) { saved.value='办理成功，可在账单和邮箱查看'; }
    else {
      amount.value = undefined;
      flipWallet(false);
      saved.value = '转账完成';
    }
  });
}
function transfer(){const cents=Math.round(Number(amount.value)*100);
  propose(payee.value?{type:'send_transfer',to:payee.value,from:card.value,cents}:{type:'transfer',from:card.value,to:toCard.value,cents},
    '从'+cards[card.value]+'向'+(payee.value?[...data.value.others,...data.value.npcPhone.contacts].find(p=>p.id===payee.value)?.name:cards[toCard.value])+'转账 '+money(cents));}

// Shopping ships goods home by the next morning; delivery brings a meal from an open eatery.
type Product=(typeof data.value.shop)[number]|(typeof data.value.delivery)[number]['items'][number];
const useCoupon=ref(false),three=ref(false);
const tab=ref<'goods'|'orders'>('goods'),aisle=ref(''),storeId=ref('');
const shownAisles=computed(()=>(Object.keys(data.value.aisles) as (keyof typeof data.value.aisles)[]).filter(key=>data.value.shop.some(i=>i.aisle===key)));
const shownShop = computed(() => data.value.shop
  .filter(item => !aisle.value || item.aisle === aisle.value)
  .map(item => ({ item, photo: shopProductPhoto(item.id), icon: shopProductIcon(item.id), symbol: shopProductSymbol(item.id) })));
const root = ref<HTMLElement>();
watch(pending, transaction => {
  if (transaction && ['worldshop','appie'].includes(props.page)) {
    void nextTick(() => root.value?.querySelector<HTMLElement>('.hs-confirm .hs-primary')?.focus({preventScroll:true}));
  }
});
const productId = ref('');
const selectedProduct = computed(() => productId.value ? data.value.shop.find(item => item.id === productId.value) : undefined);
const arrival = computed(() => '明天 ' + minuteLabel(shopArrivalMinute(data.value.now)));
let catalogScroll = 0;
let aisleScroll = 0;
let lastProductId = '';
function openProduct(id: string) {
  three.value=false;useCoupon.value=false;
  catalogScroll = root.value?.parentElement?.scrollTop ?? 0;
  aisleScroll = root.value?.querySelector('.ga-chips')?.scrollLeft ?? 0;
  lastProductId = id;
  saved.value = '';
  error.value = '';
  productId.value = id;
  void nextTick(() => {
    if (root.value?.parentElement) root.value.parentElement.scrollTop = 0;
    root.value?.querySelector<HTMLElement>('.shop-detail')?.focus({preventScroll:true});
  });
}
function showCatalog() {
  productId.value = '';
  tab.value = 'goods';
  error.value = '';
  saved.value = '';
  void nextTick(() => {
    const container = root.value;
    if (!container) return;
    const chips = container.querySelector('.ga-chips');
    if (chips) chips.scrollLeft = aisleScroll;
    if (container.parentElement) container.parentElement.scrollTop = catalogScroll;
    container.querySelector<HTMLElement>(`[data-shop-id="${lastProductId}"]`)?.focus({preventScroll:true});
  });
}
function showOrders() {
  if (pending.value) return;
  productId.value = '';
  tab.value = 'orders';
  void nextTick(() => { if (root.value?.parentElement) root.value.parentElement.scrollTop = 0; });
}
function back() {
  if (props.page === 'worldcalendar') {
    if (adding.value) { if (!working.value) toggleAdd(false); return true; }
    if (agendaOnly.value) { agendaOnly.value=false; return true; }
    return false;
  }
  if (!['worldshop','worlddelivery','appie','cityevents'].includes(props.page)) return false;
  if (pending.value) {
    if (!working.value) { pending.value = null; error.value = ''; }
    return true;
  }
  if(props.page==='cityevents'||linkedOrder.value&&tab.value==='orders')return false;
  if (props.page==='appie') {
    if(props.linkedTarget===pocket.value)return false;
    if(pocket.value){pocket.value=null;return true;}
    if (!transferring.value) return false;
    flipWallet(false); return true;
  }
  if(props.page==='worlddelivery'&&eatery.value&&tab.value!=='orders'){storeId.value='';return true;}
  if (!selectedProduct.value && tab.value !== 'orders') return false;
  showCatalog();
  return true;
}
const detailOpen = computed(() => !!selectedProduct.value);
defineExpose({ back, detailOpen, showOrders });
// Open eateries first; closed ones stay visible with their hours.
const eateries=computed(()=>[...data.value.delivery].sort((a,b)=>Number(b.isOpen)-Number(a.isOpen)));
const eatery=computed(()=>eateries.value.find(e=>e.id===storeId.value)??null);
const kind=computed(()=>props.page==='worldshop'?'shop' as const:'delivery' as const);
const myOrders=computed(()=>data.value.orders.filter(o=>o.kind===kind.value));
const openOrders=computed(()=>myOrders.value.filter(o=>o.status==='paid'||o.status==='delivered').length);
const orderStatus={paid:'配送中',delivered:'已送达',received:'已领取',cancelled:'已取消'},orderTone={paid:'warn',delivered:'ok',received:'muted',cancelled:'danger'};
const storeName=(id:string)=>data.value.delivery.find(e=>e.id===id)?.label??'';
const currentOffer=computed(()=>data.value.offers.find(row=>row.kind===kind.value)!);
const hasCoupon=(i:Product)=>currentOffer.value.status==='claimed' && i.price*100>=currentOffer.value.minimumCents;
const ticketFor=(i:Product)=>useCoupon.value&&hasCoupon(i)?currentOffer.value:null;
const priceFor=(i:Product)=>Math.round(i.price*100)+(kind.value==='delivery'?data.value.deliveryFee*100:0)-(ticketFor(i)?.discountCents??0);
const canDivide=(i:Product)=>kind.value==='shop'&&priceFor(i)>=SHOP_INSTALLMENT_MIN_CENTS&&priceFor(i)<=SHOP_INSTALLMENT_MAX_CENTS;
function order(i:Product){
  const ticket=ticketFor(i),total=priceFor(i),divide=three.value&&canDivide(i),shop=kind.value==='shop';
  if(!shop&&!eatery.value)return;
  const fee=shop?'':'，含配送费 '+money(data.value.deliveryFee*100);
  const pricing='商品 '+money(i.price*100)+fee+(ticket?'，'+ticket.title+' −'+money(ticket.discountCents):'')+'；合计 '+money(total)+'。';
  const plan=divide?installmentPartsCents(total).map((v,n)=>(n===0?'现在':stamp(data.value.now+n*FINANCE_WEEK_MINUTES))+' 扣 '+money(v)).join('；')+'。三期均从 Gemini 扣款，免手续费。':'从'+cards[card.value]+'付款。';
  propose({type:'order',kind:kind.value,storeId:shop?data.value.shopId:eatery.value!.id,itemId:i.id,quantity:1,card:divide?'gemini':card.value,address:shop?data.value.home.id:address.value,...(ticket?{offer:ticket.id}:{}),...(divide?{payInThree:true as const}:{})},
    i.name+' · '+pricing+plan+(shop?' '+arrival.value+' 送到'+data.value.home.name:' 约 30 分钟送到'+place(address.value)));
}
const linkedOrder=ref('');
watch([()=>props.page,()=>props.linkedTarget],async([page,target])=>{
  linkedOrder.value='';pocket.value=null;three.value=false;useCoupon.value=false;storeId.value='';
  productId.value='';tab.value='goods';pending.value=null;saved.value='';error.value='';
  if(page==='appie'&&(target==='offers'||target==='finance'))pocket.value=target;
  if((page==='worldshop'||page==='worlddelivery')&&target?.startsWith('orders:')){
    const id=target.slice(7),row=data.value.orders.find(o=>o.id===id&&o.owner===data.value.owner&&o.kind===kind.value);
    if(!row)return;
    tab.value='orders';linkedOrder.value=id;
    await nextTick(); const el=root.value?.querySelector<HTMLElement>('[data-linked]');el?.focus({preventScroll:true});el?.scrollIntoView?.({block:'nearest'});
  }
},{immediate:true});

// Calendar.
const linkedEvent = props.page === 'worldcalendar' && props.calendarNotice
  ? data.value.calendar.find(event => phoneCalendarNoticeId(event) === props.calendarNotice) : undefined;
const currentDate = data.value.calendarDate;
const linkedDay=props.page==='worldcalendar' && props.calendarNotice?.startsWith('day:') ? Number(props.calendarNotice.slice(4)) : 0;
const initialDate = linkedEvent ? gameCalendar(Math.floor(linkedEvent.start / 1440) + 1)
  : linkedDay>=1 && linkedDay<=GAME_DAY_LIMIT && Number.isInteger(linkedDay) ? gameCalendar(linkedDay) : currentDate;
const monthOffset = ref((initialDate.year - currentDate.year) * 12 + initialDate.month - currentDate.month);
const selected = ref(initialDate.iso), adding = ref(false);
day.value = initialDate.iso;
onMounted(() => {
  if (!linkedEvent) return;
  const row = root.value?.querySelector<HTMLElement>('[data-calendar-linked]');
  row?.focus({preventScroll: true});
  row?.scrollIntoView?.({block: 'nearest'});
});
const month=computed(()=>new Date(Date.UTC(data.value.calendarDate.year,data.value.calendarDate.month-1+monthOffset.value,1)));
const year=computed(()=>month.value.getUTCFullYear()),monthNumber=computed(()=>month.value.getUTCMonth()+1);
const blanks=computed(()=>(month.value.getUTCDay()+6)%7),days=computed(()=>new Date(Date.UTC(year.value,monthNumber.value,0)).getUTCDate());
const isoOf=(n:number)=>`${year.value}-${String(monthNumber.value).padStart(2,'0')}-${String(n).padStart(2,'0')}`;
const eventDay=(start:number)=>gameCalendar(Math.floor(start/1440)+1).iso;
const events = computed(() => [...data.value.calendar].sort((a,b)=>a.start-b.start));
const agendaOnly = ref(false), addButton=ref<HTMLButtonElement>(), dateTitle=ref<HTMLInputElement>();
const displayDay = (iso:string) => {
  const d=new Date(iso+'T00:00:00Z');
  return (d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日 · 周'+'日一二三四五六'[d.getUTCDay()];
};
const place=(id:string)=>data.value.destinations.find(p=>p.id===id)?.name??'';
const colorOf = (event:typeof events.value[number]) =>
  event.stockCode ? 'stock' : (event.id.startsWith('live:') || isBandRehearsalId(event.id)) ? 'live' : 'personal';
const searchPlace=ref(''), editId=ref(''), repeat=ref<''|'daily'|'weekly'>('');
const places=computed(calendarPlaces);
const groups=computed(()=>{
  const result=new Map<string,typeof places.value>();
  const term=searchPlace.value.trim().toLowerCase();
  for(const p of places.value) {
    if(term && !(p.name+p.group+p.id).toLowerCase().includes(term))continue;
    if(!result.has(p.group))result.set(p.group,[]);
    result.get(p.group)!.push(p);
  }
  return [...result];
});
watch(searchPlace,()=>{
  if(!groups.value.some(([,list])=>list.some(p=>p.id===address.value)))
    address.value=groups.value[0]?.[1][0]?.id??'';
});
const draftHint=computed(()=>{
  if(!adding.value||!day.value||!time.value||!address.value)return '';
  try{
    const target=gameDayFromISO(day.value);
    const [h,m]=time.value.split(':').map(Number);
    const start=(target-1)*1440+h*60+m;
    if(data.value.active!==data.value.owner)return venueHint(address.value,start,duration.value);
    const view=agendaView(props.model.state);
    const draft={key:'calendar:'+editId.value,kind:'calendar' as const,id:editId.value,start,end:start+duration.value,
      title:title.value,place:place(address.value),locationId:address.value};
    const route=agendaRoute(props.model.state,draft,view.entries(target));
    return [route?.notice,route?.hint].filter(Boolean).join(' · ');
  }catch{return '';}
});
function editEvent(event:typeof events.value[number]){
  toggleAdd(true);
  editId.value=event.id; title.value=event.title; address.value=event.locationId;
  time.value=agendaTime(event.start);day.value=eventDay(event.start);duration.value=event.duration;
}
const calendarRows = computed(() => {
  const current = data.value.calendarDate.iso;
  const daily = data.value.dailyPlans.map(plan=>({
    key:'plan:'+plan.id, time:plan.time, date:current, tone:'plan', title:plan.title, location:place(plan.locationId),
    detail:plan.done?'已完成':'日常安排', event:undefined,
  }));
  const appointments = events.value.map(event => ({
    key:'event:'+event.id, time:minuteLabel(event.start), date:eventDay(event.start), tone:colorOf(event),
    title:event.title, location:place(event.locationId), detail:event.duration+' 分钟', event,
  }));
  const shared:typeof daily=[];
  if(data.value.active===data.value.owner) {
    const view=agendaView(props.model.state);
    const start=isoOf(1)<firstGameDate.iso?1:gameDayFromISO(isoOf(1));
    const end=isoOf(days.value)>lastGameDate.iso?GAME_DAY_LIMIT:gameDayFromISO(isoOf(days.value));
    const shownDays=new Set(Array.from({length:end-start+1},(_,i)=>start+i));
    if(agendaOnly.value) {
      for(const row of props.model.state.protagonists?.socialInvitations??[])shownDays.add(row.day);
      // Include a full academic term in list mode even when browsing another month.
      for(let d=view.today;d<=Math.min(view.today+112,GAME_DAY_LIMIT);d++)shownDays.add(d);
    }
    for(const d of shownDays) for(const row of view.entries(d)){
      if(row.kind!=='lesson'&&row.kind!=='meeting')continue;
      shared.push({key:row.key,time:agendaTime(row.start),date:eventDay(row.start),tone:row.kind,title:row.title,
        location:row.place,detail:row.status??('课程 · 至 '+agendaTime(row.end!)),event:undefined});
    }
  }
  return [...daily,...appointments,...shared].sort((a,b) => a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
});
const marked = computed(() => {
  const marks=new Map<string,string[]>();
  for (const row of calendarRows.value) {
    const badges=marks.get(row.date)??[];
    if (!badges.includes(row.tone)) badges.push(row.tone);
    marks.set(row.date,badges);
  }
  return marks;
});
const timeline = computed(() => calendarRows.value.filter(row=>agendaOnly.value||row.date===selected.value));
const firstGameDate=gameCalendar(1),lastGameDate=gameCalendar(GAME_DAY_LIMIT);
function focusDate(iso:string) {
  const d=new Date(iso+'T00:00:00Z'), today=data.value.calendarDate;
  monthOffset.value=(d.getUTCFullYear()-today.year)*12+d.getUTCMonth()+1-today.month;
  selected.value=iso;
  agendaOnly.value=false;
  void nextTick(() => { if (root.value?.parentElement) root.value.parentElement.scrollTop=0; });
}
function moveMonth(step:number) {
  const previous=Number(selected.value.slice(-2));
  monthOffset.value+=step;
  selected.value=monthOffset.value===0?data.value.calendarDate.iso:isoOf(Math.min(days.value,previous));
}
function toggleAdd(open:boolean) {
  adding.value=open;
  searchPlace.value='';editId.value='';repeat.value='';title.value='';
  if(open){
    time.value='19:00';duration.value=30;
    address.value=places.value.some(p=>p.id===data.value.locationId)?data.value.locationId:'gate';
  }
  day.value=selected.value;
  error.value='';saved.value='';
  void nextTick(() => {
    if (root.value?.parentElement) root.value.parentElement.scrollTop=0;
    if (open) dateTitle.value?.focus({preventScroll:true});
    else addButton.value?.focus({preventScroll:true});
  });
}
function saveDate() {
  return run(async()=>{
    if (!/^\d\d:\d\d$/.test(time.value)) throw Error('请选择开始时间');
    const [h,m]=time.value.split(':').map(Number), iso=day.value;
    if(!groups.value.some(([,list])=>list.some(p=>p.id===address.value)))throw Error('请从搜索结果中选择地点');
    await act({type:'calendar_save',id:editId.value||phoneRequestId(),locationId:address.value,title:title.value,
      ...(repeat.value?{repeat:repeat.value}:{}),
      start:(gameDayFromISO(iso)-1)*1440+h*60+m,duration:duration.value});
    title.value=''; adding.value=false;
    focusDate(iso);
  });
}
</script>
<template><div ref="root" class="hs-page ga" :class="{ 'ga-detail-open': detailOpen }" :data-ga="page"><p v-if="error&&!pending" role="alert">{{error}}</p><p v-if="saved" class="hs-note" role="status">{{saved}}</p>
<div v-if="pending" class="hs-sheet"><div class="hs-confirm" role="group" aria-label="确认交易">
  <div v-if="page==='appie'" class="pay-approve"><Glyph name="card"/><strong>Appie Pay</strong><span>{{data.name}}</span></div><p>{{pending.label}}</p><p v-if="error" role="alert">{{error}}</p><button class="hs-primary" :disabled="working" @click="pay">{{pending.command.type==='order'||pending.command.type==='transfer'||pending.command.type==='send_transfer'?'确认支付':pending.command.type==='claim_offer'?'确认领取':'确认办理'}}</button><button :disabled="working" @click="pending=null;error=''">取消</button></div></div>

<section v-if="page==='appie'" class="pay-wallet" :inert="!!pending">
  <WalletDesk v-if="pocket" :page="pocket" :book="data.finance" :offers="data.offers" :now="data.now" :busy="working||model.busy" :hidden="privacy" :gpt="data.cards.gpt" :gemini="data.cards.gemini" @review="propose" @close="pocket=null"/>
  <form v-else-if="transferring" class="hs-form pay-form" @submit.prevent="transfer">
    <header><h2 tabindex="-1">转账</h2><button type="button" :disabled="working" @click="flipWallet(false)">取消</button></header>
    <label class="pay-sum"><span>金额</span><span>¥<input v-model.number="amount" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0.00" required aria-label="金额"></span></label>
    <section class="pay-fields">
      <label>转出卡<select v-model="card"><option v-for="(label,key) in cards" :key="key" :value="key">{{label}}</option></select></label>
      <label>收款人<select v-model="payee"><option value="">我的另一张卡</option><option v-for="p in [...data.others,...data.npcPhone.contacts]" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
      <label v-if="!payee">转入卡<select v-model="toCard"><option v-for="(label,key) in cards" :key="key" :disabled="key===card" :value="key">{{label}}</option></select></label>
    </section>
    <p>转出卡可用余额　{{cardAmount(data.cards[card])}}</p>
    <button type="submit" class="hs-primary" :disabled="working||model.busy||!amount||amount<=0">下一步</button>
  </form>
  <template v-else>
    <header class="ga-total">
      <span>{{data.name}}的钱包</span>
      <button type="button" :aria-label="privacy?'显示金额':'隐藏金额'" :aria-pressed="privacy" @click="privacy=!privacy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true">
          <path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3.5"/><path v-if="privacy" d="m3 3 18 18"/>
        </svg>
      </button>
      <strong>{{cardAmount(total)}}</strong>
    </header>
    <div class="ga-cards" role="group" aria-label="选择银行卡">
      <button v-for="(label,key) in cards" :key="key" type="button" class="hs-bank" :data-card-owner="data.owner" :data-card="key"
        :aria-pressed="card===key" :style="{'--rank':cardStack.indexOf(key)}" @click="card=key">
        <span class="pay-face" :style="{backgroundImage:bankBackground(key)}" aria-hidden="true"></span>
        <span class="pay-bank-title">{{label}}</span>
        <strong>{{cardAmount(data.cards[key])}}</strong>
      </button>
    </div>
    <div class="pay-controls">
      <button ref="transferButton" type="button" @click="flipWallet(true)"><Glyph name="send"/>转账</button>
      <button v-if="card==='gpt'" type="button" @click="emit('chatgpt')"><Glyph name="reply"/>问问 ChatGPT</button>
    </div>
    <div class="pay-controls"><button data-wallet-desk="finance" type="button" @click="pocket='finance'"><Glyph name="receipt"/>储蓄与账单</button><button data-wallet-desk="offers" type="button" @click="pocket='offers'"><Glyph name="collectible"/>我的券包</button></div>
    <p v-if="card==='gpt'" class="pay-interest" data-savings-rate>GPT 储蓄卡年利率 {{SAVINGS_ANNUAL_RATE_PERCENT}}%，每周一 08:00 按可计息余额结息；未清周转本金不计息。</p>
    <header class="pay-history">
      <h3>最近流水</h3>
      <button type="button" :aria-pressed="thisCard" @click="thisCard=!thisCard"><Glyph name="card"/>{{thisCard?'仅本卡':'全部卡片'}}</button>
    </header>
    <ul v-if="ledger.length" class="hs-list pay-ledger">
      <li v-for="l in ledger" :key="l.id">
        <i class="ga-flow" :data-in="l.deltaCents>0"><Glyph :name="l.deltaCents>0?'income':'send'"/></i>
        <div><b>{{l.note}}</b><small>{{cards[l.card]}}</small></div>
        <strong class="ga-money" :data-in="l.deltaCents>0">{{l.deltaCents>0?'+':'−'}}{{cardAmount(Math.abs(l.deltaCents))}}</strong>
      </li>
    </ul>
    <p v-else class="hs-empty">{{thisCard?'这张卡还没有流水。':'还没有流水。'}}</p>
  </template>
</section>

<PhoneEventBoard v-else-if="page==='cityevents'" :events="data.cityEvents" :busy="working||model.busy" @review="propose" @close="emit('close')"/>
<template v-else-if="page==='worldshop'||page==='worlddelivery'">
  <ShopProductDetail v-if="selectedProduct" tabindex="-1" :product="selectedProduct" :aisle="data.aisles[selectedProduct.aisle]"
    :home="data.home.name" :arrival="arrival" :cards="cards" :balances="data.cards" v-model:card="card" :working="working"
    :photo="shopProductPhoto(selectedProduct.id)" :icon="shopProductIcon(selectedProduct.id)" :symbol="shopProductSymbol(selectedProduct.id)"
    :checkout-total="priceFor(selectedProduct)/100" :inert="!!pending" @order="selectedProduct && order(selectedProduct)">
    <template #options><div v-if="hasCoupon(selectedProduct)||canDivide(selectedProduct)" class="checkout-extras">
      <label v-if="hasCoupon(selectedProduct)"><input type="checkbox" v-model="useCoupon">用{{currentOffer.title}}减 {{money(currentOffer.discountCents)}}</label>
      <label v-if="canDivide(selectedProduct)"><input type="checkbox" v-model="three" @change="three&&(card='gemini')">Gemini 三期免手续费</label>
      <small v-if="three&&canDivide(selectedProduct)">本次付 {{money(installmentPartsCents(priceFor(selectedProduct))[0]!)}}，其余两期在第 7、14 天扣款。</small>
    </div></template>
  </ShopProductDetail>
  <template v-else>
  <div class="hs-segment"><button :aria-pressed="tab==='goods'" @click="tab='goods'">{{kind==='shop'?'逛商品':'点外卖'}}</button><button :aria-pressed="tab==='orders'" @click="tab='orders'">我的订单<b v-if="openOrders" class="hs-badge">{{openOrders}}</b></button></div>
  <template v-if="tab==='goods'&&kind==='shop'">
    <nav class="ga-chips" aria-label="商品分类"><button class="hs-chip" :aria-pressed="!aisle" @click="aisle=''">全部</button><button v-for="key in shownAisles" :key="key" class="hs-chip" :aria-pressed="aisle===key" @click="aisle=key">{{data.aisles[key]}}</button></nav>
    <ul class="ga-goods ga-shop-grid"><li v-for="{item, photo, icon, symbol} in shownShop" :key="item.id" class="hs-card">
      <button type="button" class="ga-open-product" :aria-label="'查看' + item.name + '详情'" :data-shop-id="item.id" @click="openProduct(item.id)">
        <span class="ga-thumb" :data-category="item.category">
          <img v-if="photo" class="ga-product-photo" :src="photo" alt="" loading="lazy">
          <img v-else-if="icon" class="ga-product-icon" :src="icon" alt="">
          <span v-else-if="symbol" class="ga-product-symbol" aria-hidden="true">{{symbol}}</span>
          <Glyph v-else :name="item.category"/>
        </span>
        <span class="ga-shop-brand">{{item.brand}}</span><strong>{{item.name}}</strong>
        <span class="ga-shop-price">¥{{item.price.toLocaleString('zh-CN')}} <small>/ {{item.purchaseUnit}}</small></span>
      </button>
    </li></ul>
  </template>
  <template v-else-if="tab==='goods'&&!eatery">
    <div class="hs-form hs-card ga-delivery"><label>送到<select v-model="address"><option v-for="p in data.destinations" :key="p.id" :value="p.id">{{p.name}}</option></select></label><label>付款卡<select v-model="card"><option v-for="(label,key) in cards" :key="key" :value="key">{{label}} · {{money(data.cards[key])}}</option></select></label></div>
    <p class="ga-fee">每单配送费 ¥{{data.deliveryFee}} · 约 30 分钟送达</p>
    <ul class="hs-list"><li v-for="e in eateries" :key="e.id"><button type="button" class="ga-eatery" :disabled="!e.isOpen" @click="storeId=e.id"><div><b>{{e.label}}</b><small>{{e.hoursLabel}} · {{e.items.length}} 种</small></div><span class="hs-tag" :data-tone="e.isOpen?'ok':'muted'">{{e.isOpen?'营业中':'休息中'}}</span></button></li></ul>
  </template>
  <template v-else-if="tab==='goods'&&eatery">
    <header class="ga-day"><button class="hs-chip" @click="storeId=''"><Glyph name="back"/>全部店铺</button><strong>{{eatery.label}}</strong><span>{{eatery.isOpen?'营业中':'休息中'}} · {{eatery.hoursLabel}}</span></header>
    <div v-if="currentOffer.status==='claimed'" class="checkout-extras"><label><input type="checkbox" v-model="useCoupon">符合门槛时使用{{currentOffer.title}}</label><small>{{currentOffer.summary}}</small></div>
    <p class="ga-fee">送到 {{place(address)}} · 配送费 ¥{{data.deliveryFee}}</p>
    <ul class="ga-goods"><li v-for="i in eatery.items" :key="i.id" class="hs-card"><i class="ga-thumb" :data-category="i.category"><Glyph :name="i.category"/></i><strong>{{i.name}}</strong><footer><span><b>¥{{i.price}}</b> / {{i.purchaseUnit}}</span><button class="hs-primary" :disabled="!eatery.isOpen" @click="order(i)">下单</button></footer></li></ul>
  </template>
  <template v-else>
    <article v-for="o in [...myOrders].reverse()" :key="o.id" :data-order-id="o.id" :data-linked="o.id===linkedOrder?true:undefined" tabindex="-1" class="hs-card ga-order"><header><strong>{{data.catalog.find(i=>i.id===o.itemId)?.name}}</strong><span class="hs-tag" :data-tone="orderTone[o.status]">{{orderStatus[o.status]}}</span></header>
      <p><b v-if="o.payInThree">Gemini 三期 · </b>{{money(o.totalCents)}}<small v-if="o.offer"> · 已优惠 {{money(offers[o.offer].discountCents)}}</small><template v-if="o.kind==='delivery'&&storeName(o.storeId)"> · {{storeName(o.storeId)}}</template> · 送到{{place(o.address)}}</p><p><small>{{o.kind==='shop'?'预计送达':'送达时间'}} {{stamp(o.due)}}</small></p>
      <button v-if="o.status==='paid'" class="hs-chip" @click="run(()=>act({type:'cancel_order',id:o.id}))">取消并退款</button><button v-if="o.status==='delivered'" class="hs-primary" @click="run(()=>act({type:'receive_order',id:o.id}))">领取</button></article>
    <p v-if="!myOrders.length" class="hs-empty">还没有订单。</p>
  </template>
  </template>
</template>

<template v-else-if="page==='worldcalendar'">
  <form v-if="adding" class="hs-form cal-edit" @submit.prevent="saveDate">
    <header><button type="button" :disabled="working" @click="toggleAdd(false)">取消</button><h2>{{editId?'修改日程':'新日程'}}</h2>
      <button type="submit" :disabled="working||model.busy||!title.trim()">保存日程</button></header>
    <input ref="dateTitle" v-model="title" aria-label="新日程" required maxlength="100" placeholder="想做什么？">
    <section>
      <label>日期<input v-model="day" type="date" required :min="data.calendarDate.iso" :max="lastGameDate.iso"></label>
      <label>时间<input v-model="time" type="time" required></label>
      <label>时长（分钟）<input v-model.number="duration" type="number" min="1" max="1440" required></label>
      <label>查找地点<input v-model="searchPlace" placeholder="城市、地点或房间" type="search"></label>
      <label>地点<select required v-model="address" aria-label="日程地点">
        <option disabled value="">请选择地点</option>
        <optgroup v-for="[name,list] in groups" :key="name" :label="name">
          <option v-for="p in list" :key="p.id" :value="p.id">{{p.name}}</option>
        </optgroup>
      </select></label>
      <label v-if="!editId">重复<select v-model="repeat">
        <option value="">仅这次</option><option value="daily">连续 7 天</option><option value="weekly">每周一次，共 4 次</option>
      </select></label>
      <small v-if="!groups.length" role="status">没有匹配地点</small>
      <small v-else-if="draftHint" role="status">{{draftHint}}</small>
    </section>
  </form>
  <template v-else>
    <nav class="cal-tools" aria-label="日历视图">
      <button type="button" @click="focusDate(data.calendarDate.iso)">今天</button>
      <button type="button" :aria-label="agendaOnly?'显示月历':'日程列表'" :title="agendaOnly?'显示月历':'日程列表'"
        :aria-pressed="agendaOnly" @click="agendaOnly=!agendaOnly">
        <svg v-if="!agendaOnly" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/></svg>
        <Glyph v-else name="today"/>
      </button>
      <button ref="addButton" type="button" aria-label="添加日程" title="添加日程" @click="toggleAdd(true)"><Glyph name="plus"/></button>
    </nav>
    <section v-if="!agendaOnly" class="ga-month">
      <header>
        <h2 aria-live="polite"><small>{{year}}年</small>{{monthNumber}}月</h2>
        <button type="button" aria-label="上个月" :disabled="year===firstGameDate.year&&monthNumber===firstGameDate.month" @click="moveMonth(-1)"><Glyph name="back"/></button>
        <button type="button" aria-label="下个月" :disabled="year===lastGameDate.year&&monthNumber===lastGameDate.month" @click="moveMonth(1)"><Glyph name="next"/></button>
      </header>
      <div :key="year+'-'+monthNumber" class="ga-days">
        <small v-for="d in ['一','二','三','四','五','六','日']" :key="d">{{d}}</small>
        <span v-for="i in blanks" :key="'b'+i" aria-hidden="true"/>
        <button v-for="n in days" :key="n" type="button" :aria-label="isoOf(n)" :aria-pressed="selected===isoOf(n)"
          :aria-current="data.calendarDate.iso===isoOf(n)?'date':undefined" :data-marked="marked.has(isoOf(n))||undefined" @click="selected=isoOf(n)">
          <span>{{n}}</span>
          <i v-if="marked.has(isoOf(n))" aria-hidden="true"><b v-for="tone in marked.get(isoOf(n))" :key="tone" :data-cal-tone="tone"/></i>
        </button>
      </div>
    </section>
    <header class="cal-date">
      <h3>{{agendaOnly?'全部日程':displayDay(selected)}}</h3>
      <small v-if="!agendaOnly&&selected===data.calendarDate.iso">{{data.weather.label}}</small>
      <small v-if="agendaOnly">{{timeline.length}} 项</small>
    </header>
    <div class="cal-agenda" :key="agendaOnly?'agenda':selected">
      <template v-for="(r,i) in timeline" :key="r.key">
        <button v-if="agendaOnly&&timeline[i-1]?.date!==r.date" type="button" class="cal-jump" @click="focusDate(r.date)">
          {{displayDay(r.date)}}<Glyph name="next"/>
        </button>
        <article class="ga-event" :data-plan="!r.event||undefined" :data-cal-tone="r.tone"
          :tabindex="r.event&&linkedEvent?.id===r.event.id?-1:undefined" :data-calendar-linked="(r.event&&linkedEvent?.id===r.event.id)||undefined">
          <time>{{r.time}}<small v-if="r.event">{{minuteLabel(r.event.start+r.event.duration)}}</small></time>
          <div>
            <b>{{r.title}}</b>
            <small>{{r.detail}}<template v-if="r.location"> · {{r.location}}</template></small>
            <div v-if="r.event && !isBandRehearsalId(r.event.id)" class="ga-event-actions">
              <button v-if="!r.event.stockCode && !r.event.id.startsWith('live:') && !r.event.id.startsWith('event:') && r.event.start>=data.now" type="button" :disabled="working||model.busy" @click="editEvent(r.event)">改期</button>
              <button v-if="r.event.stockCode" type="button"  @click="$emit('stock',r.event.stockCode)">打开东都证券</button>
              <button v-if="r.event.stockCode&&r.event.start<=data.now&&!r.event.reviewed" type="button" @click="run(()=>act({type:'stock_review',id:r.event!.id}))">记录回顾</button>
              <button v-if="r.event.id.startsWith('event:')" type="button" @click="emit('events')">打开活动票夹</button>
              <button v-else type="button" class="hs-danger" :disabled="working||model.busy" @click="run(()=>act({type:'calendar_delete',id:r.event!.id}))">{{r.event.id.startsWith('live:')?'从日历移除':'删除日程'}}</button>
            </div>
          </div>
        </article>
      </template>
      <p v-if="!timeline.length" class="hs-empty">{{agendaOnly?'还没有日程。':'这一天还没有安排。'}}</p>
      <button v-if="!agendaOnly&&calendarRows.length>timeline.length" type="button" class="cal-all" @click="agendaOnly=true">查看全部日程<Glyph name="next"/></button>
    </div>
  </template>
</template>

<template v-else>
  <header class="hs-card ga-profile"><Avatar :name="data.name" :src="art.avatars[data.owner]"/><div><strong>{{data.name}}</strong><small>这部手机的机主</small></div></header>
  <h3>外观</h3>
  <form class="hs-form hs-card" @submit.prevent="saveAppearance">
    <fieldset><legend>主题</legend><div class="hs-segment"><label v-for="(label,key) in themes" :key="key"><input v-model="appearance.theme" type="radio" name="uc-phone-theme" :value="key"><span>{{label}}</span></label></div></fieldset>
    <fieldset><legend>壁纸</legend><div class="ga-walls"><label v-for="(label,key) in walls" :key="key" :data-wallpaper="key"><input v-model="appearance.wallpaper" type="radio" name="uc-phone-wallpaper" :value="key"><i aria-hidden="true"></i><span>{{label}}</span></label></div></fieldset>
    <fieldset><legend>桌面排列</legend><div class="hs-segment"><label v-for="(label,key) in layouts" :key="key"><input v-model="appearance.layout" type="radio" name="uc-phone-layout" :value="key"><span>{{label}}</span></label></div></fieldset>
    <label class="hs-switch"><span>打开手机时显示锁屏</span><input v-model="appearance.lockOnOpen" class="hs-toggle" type="checkbox" role="switch"></label><button class="hs-primary" :disabled="working">保存外观</button></form>
  <h3>隐私</h3>
  <form class="hs-form hs-card" @submit.prevent="savePrivacy"><label class="hs-switch"><span>锁定设备</span><input v-model="locked" class="hs-toggle" type="checkbox" role="switch"></label>
    <fieldset><legend>共享许可</legend><div class="hs-segment"><label v-for="(label,key) in shares" :key="key"><input v-model="share" type="radio" name="uc-phone-share" :value="key"><span>{{label}}</span></label></div></fieldset><button class="hs-primary" :disabled="working">保存权限</button></form>
  <h3>访问记录</h3>
  <ul v-if="data.audit.length" class="hs-list"><li v-for="r in [...data.audit].reverse()" :key="r.id"><div><b>{{protagonistNames[r.actor]}}</b><small>{{r.at}}</small></div><span class="hs-tag" :data-tone="r.authorized?'ok':'danger'">{{r.authorized?'已授权':'未授权'}}</span></li></ul>
  <p v-else class="hs-empty">没有访问记录。</p>
</template>
</div></template>
