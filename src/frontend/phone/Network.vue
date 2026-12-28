<script setup lang="ts">
import {computed,nextTick,ref,shallowRef,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {allNetworkAccounts,campaignIssuers,isVerifiedAccount,matchesNetworkAccount,networkOwnerId,type CampaignId} from '../../runtime/network-identities';
import {deepMindBioTranslation,mergeScheduledDeepMindPosts} from '../../runtime/deepmind-dispatches';
import {networkPhotoLabels,sceneryPhotoLabels,type NetworkPhotoId} from '../../runtime/network-media';
import type {NetworkPost} from '../../runtime/network-posts';
import {gameMinute} from '../../runtime/protagonist-world';
import {offerRows} from '../../runtime/phone-offers';
import {xitterAvatars} from './art';
import Avatar from './Avatar.vue';
import {handsetImage} from './handset-media';
import {networkPhotos,profileCover} from './network-art';
import {campusTopics,matchesPost} from './network-discovery';
import {useHandset} from './session';
import XitterIcon from './XitterIcon.vue';
import XitterPost from './XitterPost.vue';
import XitterPromotion from './XitterPromotion.vue';
import XitterVerified from './XitterVerified.vue';
import {pickCampusOffer,type XitterOffer} from './xitter-promotions';

const props=defineProps<{model:ShellModel;actions:ShellActions;initialTarget?:string}>(),emit=defineEmits<{desktop:[];open:[page:'worldshop'|'worlddelivery'|'appie',key:string,returnKey:string]}>();
const {owner,binding,state,act,working,run,error}=useHandset(props);
const me=networkOwnerId(owner),net=computed(()=>state.value.protagonists?.internet),now=computed(()=>gameMinute(state.value));
const accounts=computed(()=>allNetworkAccounts(net.value)),byId=computed(()=>new Map(accounts.value.map(a=>[a.id,a])));
const posts=computed(()=>mergeScheduledDeepMindPosts(net.value?.posts,now.value)),roots=computed(()=>posts.value.filter(p=>!p.parent).reverse());
const comments=computed(()=>{const groups=new Map<string,NetworkPost[]>();for(const p of posts.value)if(p.parent){const rows=groups.get(p.parent)??[];rows.push(p);groups.set(p.parent,rows);}return groups;});
const edges=computed(()=>net.value?.follows??[]),following=computed(()=>new Set(edges.value.filter(([a])=>a===me).map(([,b])=>b)));
const busy=computed(()=>working.value||props.model.busy||!!props.model.switchingProtagonist);
// Only a mounted personal handset can see its own offer book. The public feed and
// private-device viewer do not carry these statuses.
const discounts=computed<readonly XitterOffer[]>(()=>{
  const world = props.model.state;
  if (!world.protagonists || world.protagonists.accounts.active !== owner) return [];
  return offerRows(world.protagonists.devices[owner].offers,now.value);
});
const pinnedOffer=ref<{id:CampaignId;week:number}>();
const campusPromo=computed(()=>{
  const pin = pinnedOffer.value;
  return (pin && discounts.value.find(offer=>offer.id===pin.id&&offer.week===pin.week&&offer.status==='claimed'))
    || pickCampusOffer(discounts.value,state.value.clock.day,state.value.clock.hour);
});
async function claimOffer(id: CampaignId) {
  const choice = discounts.value.find(offer=>offer.id===id&&offer.status==='available');
  if(busy.value || !choice)return;
  if(screen.value.kind==='home') pinnedOffer.value={id,week:choice.week};
  if(!await run(()=>act({type:'claim_offer',offer:id}))&&pinnedOffer.value?.id===id)pinnedOffer.value=undefined;
}
function useOffer(offer:XitterOffer) {
  if(busy.value || !discounts.value.some(row=>row.id===offer.id&&row.status==='claimed'))return;
  emit('open',offer.kind==='shop'?'worldshop':'worlddelivery','',screen.value.kind==='offers'?'offers':'');
}
type Screen={kind:'home'|'search'|'activity'|'offers'}|{kind:'profile'|'thread';id:string}|{kind:'connections';id:string;list:'关注'|'粉丝'};
type Visit={page:Screen;offset:number;tab:typeof profileTabs[number];term:string};
const screen=ref<Screen>({kind:props.initialTarget==='offers'?'offers':'home'}),trail:Visit[]=[],scroll=ref<HTMLElement>(),editor=ref<HTMLTextAreaElement>(),feather=ref<HTMLButtonElement>();
const scope=ref<'campus'|'following'>('campus'),profileTab=ref<'动态'|'媒体'|'喜欢'>('动态');
const profileTabs=['动态','媒体','喜欢'] as const;
const profile=computed(()=>screen.value.kind==='profile'?byId.value.get(screen.value.id):undefined);
const profilePromos=computed(()=>discounts.value.filter(offer=>campaignIssuers[offer.id]===profile.value?.id));
const thread=computed(()=>{const s=screen.value;return s.kind==='thread'?roots.value.find(p=>p.id===s.id):undefined;});
const threadReplies=computed(()=>thread.value?comments.value.get(thread.value.id)??[]:[]);
const search=ref(''),query=computed(()=>search.value.trim().toLowerCase()),recent=ref<string[]>([]),showAll=ref(false);
const topics=computed(()=>campusTopics(roots.value)),topicResults=computed(()=>topics.value.filter(t=>!query.value||('#'+t.tag+'#').toLowerCase().includes(query.value.replaceAll('＃','#'))));
const people=computed(()=>{
  if(query.value)return accounts.value.filter(a=>matchesNetworkAccount(a,query.value));
  if(showAll.value)return accounts.value;
  const ids=new Set([...roots.value.map(p=>p.author),'person:bang-anon','person:bang-tomori','person:bang-taki',...accounts.value.map(a=>a.id)]);
  return [...ids].filter(id=>id!==me).slice(0,5).map(id=>byId.value.get(id)!).filter(Boolean);
});
const visiblePosts=computed(()=>{
  const list=roots.value;
  if(screen.value.kind==='home')return scope.value==='campus'?list:list.filter(p=>following.value.has(p.author));
  if(screen.value.kind==='thread')return thread.value?[thread.value]:[];
  if(screen.value.kind==='activity'||screen.value.kind==='connections'||screen.value.kind==='offers')return [];
  if(screen.value.kind==='profile'){const id=screen.value.id;return list.filter(p=>profileTab.value==='喜欢'?p.likes.includes(id):p.author===id&&(profileTab.value!=='媒体'||p.photo||p.image_search));}
  if(query.value)return list.filter(p=>matchesPost(p.text,query.value));
  return list.filter(p=>p.likes.length).sort((a,b)=>b.likes.length-a.likes.length).slice(0,5);
});
const composing=ref(false),parent=ref<string|null>(null),draft=ref(''),photo=ref<NetworkPhotoId|''>('');
const self = computed(() => byId.value.get(me));
const profileArt = computed(() => profile.value ? handsetImage(profileCover(profile.value)) : undefined);
const connectionIds = (id:string,list:'关注'|'粉丝') => edges.value.flatMap(([from,to])=>
  list==='关注' ? (from===id?[to]:[]) : (to===id?[from]:[]));
const accountsShown = computed(() => {
  const current = screen.value;
  if (current.kind!=='connections') return people.value;
  return connectionIds(current.id,current.list).map(id=>byId.value.get(id)!).filter(Boolean);
});
// The timeline provides replies and present likes. There is no timestamp for a like and no invented unread count.
const activity = computed(() => {
  const own = new Set(roots.value.filter(p=>p.author===me).map(p=>p.id));
  return [...posts.value].reverse().flatMap(p=>{
    const reply=p.parent && own.has(p.parent) && p.author!==me;
    const people=reply ? [p.author] : p.author===me ? p.likes.filter(id=>id!==me) : [];
    if (!people.length) return [];
    const author=byId.value.get(people[0]);
    return author ? [{id:p.id,target:p.parent??p.id,action:reply?'回复了你的动态':'喜欢了你的'+(p.parent?'评论':'动态'),
      author, count:people.length,text:p.text,reply:!!reply}] : [];
  });
});
const visibleTitle = computed(() => {
  const s=screen.value;
  if(s.kind==='profile') return profile.value?.nickname??'我的主页';
  if(s.kind==='connections') return (byId.value.get(s.id)?.nickname??'')+'的'+s.list;
  if(s.kind==='thread') return '动态';
  if(s.kind==='activity') return '互动';
  if(s.kind==='offers') return '优惠';
  return '探索';
});
const preview = shallowRef<{src:string;caption:string;trigger:HTMLElement}>();
const dismissZoom=ref<HTMLButtonElement>();
function zoom(src:string,caption:string,trigger:HTMLElement) {
  preview.value={src,caption,trigger};
  void nextTick(()=>dismissZoom.value?.focus({preventScroll:true}));
}
function closeZoom() {
  const trigger=preview.value?.trigger;
  preview.value=undefined;
  void nextTick(()=>trigger?.focus({preventScroll:true}));
}
function chooseScope(value:'campus'|'following') {
  scope.value=value;
  if(scroll.value)scroll.value.scrollTop=0;
}
function go(s:Screen,root=false){
  if(root)trail.length=0;
  else trail.push({page:screen.value,offset:scroll.value?.scrollTop??0,tab:profileTab.value,term:search.value});
  screen.value=s;profileTab.value='动态';error.value='';
  if(scroll.value)scroll.value.scrollTop=0;
}
function openProfile(id:string){if(screen.value.kind==='profile'&&screen.value.id===id)return;remember();go({kind:'profile',id});}
function openThread(id:string){if(screen.value.kind!=='thread')go({kind:'thread',id});}
function remember(){const word=search.value.trim();if(screen.value.kind==='search'&&word)recent.value=[word,...recent.value.filter(v=>v!==word)].slice(0,6);}
function find(word:string){
  if(screen.value.kind!=='search')go({kind:'search'});
  search.value=word;remember();
  if(scroll.value)scroll.value.scrollTop=0;
}
let composeOffset=0;
function compose(id:string|null){
  composeOffset=scroll.value?.scrollTop??0;
  parent.value=id;draft.value='';photo.value='';error.value='';composing.value=true;
  void nextTick(()=>{if(scroll.value)scroll.value.scrollTop=0;editor.value?.focus({preventScroll:true});});
}
const tablePhoto=ref<NetworkPhotoId>();
watch(()=>props.model.phoneRoute, route=>{
  if(route?.page!=='forum'||route.binding!==binding||!networkPhotos[route.photo])return;
  props.model.phoneRoute=undefined; // one shot, even if the player later opens Xitter from the launcher
  compose(null);draft.value=route.target;tablePhoto.value=photo.value=route.photo;
},{immediate:true});
function closeEditor(){
  if(tablePhoto.value){tablePhoto.value=undefined;props.actions.closePhone();return;}
  composing.value=false;error.value='';
  void nextTick(()=>{
    if(scroll.value)scroll.value.scrollTop=composeOffset;
    if(parent.value===null)feather.value?.focus({preventScroll:true});
  });
}
function back(){
  if(preview.value){closeZoom();return true;}
  if(composing.value){if (!working.value) closeEditor();return true;}
  const last=trail.pop();
  if(last){
    screen.value=last.page;profileTab.value=last.tab;search.value=last.term;error.value='';
    void nextTick(()=>{if(scroll.value)scroll.value.scrollTop=last.offset;});
    return true;
  }
  if(screen.value.kind!=='home'){go({kind:'home'},true);return true;}
  return false;
}
defineExpose({back});
async function publish(){
  if(busy.value||!draft.value.trim())return;
  const target=parent.value,ok=await run(()=>act({type:'network_publish',parent:target,text:draft.value,...(!target&&photo.value?{photo:photo.value}:{})}));
  if(!ok)return;
  const fromDining=!!tablePhoto.value;
  if(!target)composeOffset=0;
  closeEditor();draft.value='';
  if(fromDining)return;
  if(!target){scope.value='campus';go({kind:'home'},true);}
  else void nextTick(()=>{if(scroll.value)scroll.value.scrollTop=scroll.value.scrollHeight;});
}
const follow=(id:string)=>run(()=>act({type:'network_follow',accountId:id,following:!following.value.has(id)}));
const like=(p:NetworkPost)=>run(()=>act({type:'network_like',id:p.id,liked:!p.likes.includes(me)}));
const refresh=(id?:string)=>run(()=>props.actions.refreshNetwork!(id));
const photoChoices = computed(() => {
  const pictures:NetworkPhotoId[]=Object.keys(sceneryPhotoLabels) as NetworkPhotoId[];
  if(tablePhoto.value)pictures.unshift(tablePhoto.value);
  return pictures.map(id=>({id,label:networkPhotoLabels[id],src:handsetImage(networkPhotos[id])}));
});
const compositionTarget=computed(()=>thread.value && parent.value?byId.value.get(thread.value.author):undefined);
const selectedPhoto=computed(()=>photo.value ? handsetImage(networkPhotos[photo.value]) : undefined);
</script>

<template>
  <div class="xt-app" :data-xt-page="composing?'compose':screen.kind">
    <header v-if="!composing" class="xt-bar" :inert="!!preview">
      <button type="button" aria-label="返回" @click="back()||emit('desktop')"><XitterIcon name="back"/></button>
      <strong v-if="screen.kind==='home'" class="xt-mark" aria-label="Xitter">
        <svg viewBox="0 0 46 42" fill="currentColor" aria-hidden="true">
          <path d="M3 5h11.6l25 32H28L3 5Zm5.6 2.7 20.8 26.6H34L13.2 7.7Z" fill-rule="evenodd"/>
          <path d="m4.5 37 13.4-15.3 2.4 2.2L8.8 37ZM22 17.3 32.3 5h4.4L24 19.3Z"/>
          <circle cx="39" cy="3.5" r="3" fill="#29c3b8"/>
        </svg>
      </strong>
      <strong v-else>{{visibleTitle}}</strong>
      <button v-if="screen.kind==='home'" type="button" class="xt-refresh" :disabled="busy" :aria-busy="working" aria-label="刷新动态" @click="refresh()"><XitterIcon name="refresh"/></button>
      <span v-else aria-hidden="true"/>
    </header>
    <p v-if="error" class="xt-alert" role="alert">{{error}}</p>
    <main ref="scroll" class="xt-scroll" :inert="!!preview" :class="{'xt-home':!composing&&screen.kind==='home'}">
      <form v-if="composing" class="xt-compose" @submit.prevent="publish">
        <header class="xt-compose-tools">
          <button type="button" :disabled="working" @click="closeEditor">{{tablePhoto?'回到餐桌':'取消'}}</button>
          <button type="submit" class="xt-primary" :disabled="busy||!draft.trim()">发表</button>
        </header>
        <div class="xt-compose-content">
          <Avatar v-if="self" class="xt-avatar" :src="xitterAvatars[self.avatarId]" :name="self.nickname"/>
          <div>
            <small v-if="compositionTarget" class="xt-meta">回复 <b>@{{compositionTarget.username}}</b></small>
            <small v-else class="xt-public"><XitterIcon name="globe"/>公开动态</small>
            <textarea ref="editor" v-model="draft" :aria-label="parent?'评论内容':'动态内容'" :placeholder="parent?'写下回复…':'这一刻，想说点什么？'" maxlength="280" :readonly="working" required/>
            <div v-if="photo" class="xt-attached">
              <img v-if="selectedPhoto" class="xt-photo" :src="selectedPhoto" :alt="networkPhotoLabels[photo]">
              <span v-else class="xt-missing"><XitterIcon name="image"/>{{networkPhotoLabels[photo]}}</span>
              <button type="button" :disabled="working" aria-label="移除配图" @click="photo=''"><XitterIcon name="close"/></button>
            </div>
          </div>
        </div>
        <footer class="xt-attach">
          <label v-if="!parent"><XitterIcon name="image"/>
            <select v-model="photo" aria-label="配图" :disabled="working"><option value="">不配图</option>
              <option v-for="item in photoChoices" :key="item.id" :value="item.id">{{item.label}}</option>
            </select>
          </label>
          <span class="xt-meter" :data-limit="draft.length>=260">
            <small>{{draft.length}} / 280</small>
            <svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12"/><circle cx="15" cy="15" r="12" pathLength="280" stroke-dasharray="280" :stroke-dashoffset="280-draft.length"/></svg>
          </span>
        </footer>
        <div v-if="!parent" class="xt-gallery" role="group" aria-label="选择图片">
          <button v-for="item in photoChoices" :key="item.id" type="button" :disabled="working" :aria-label="item.label" :aria-pressed="photo===item.id"
            @click="photo=photo===item.id?'':item.id">
            <img v-if="item.src" :src="item.src" alt="" loading="lazy">
            <span v-else>{{item.label}}</span>
            <i v-if="photo===item.id"><XitterIcon name="check"/></i>
          </button>
        </div>
      </form>
      <template v-else>
        <nav v-if="screen.kind==='home'" class="xt-tabs" aria-label="动态范围">
          <button type="button" :aria-pressed="scope==='campus'" @click="chooseScope('campus')">校园</button>
          <button type="button" :aria-pressed="scope==='following'" @click="chooseScope('following')">关注</button>
        </nav>
        <section v-if="screen.kind==='offers'" class="xt-offers" aria-label="本周优惠">
          <div class="xt-offers-head"><small>XITTER · 街区</small><h2>本周优惠</h2><p>从街角商店到放课后的餐桌。</p></div>
          <XitterPromotion v-for="offer in discounts" :key="offer.id" :offer="offer" :busy="busy"
            @issuer="openProfile" @claim="claimOffer" @use="useOffer"/>
          <button v-if="discounts.length" class="xt-offers-link xt-wallet-link" type="button" :disabled="busy" @click="emit('open','appie','offers','offers')">
            <span><b>查看券包</b><small>Appie Pay</small></span><XitterIcon name="forward"/>
          </button>
          <p v-else class="xt-empty">暂时没有优惠。</p>
        </section>
        <template v-if="screen.kind==='search'||screen.kind==='connections'">
          <form v-if="screen.kind==='search'" class="xt-pad xt-search" role="search" @submit.prevent="remember">
            <label class="xt-searchbox"><XitterIcon name="search"/><input v-model="search" type="search" maxlength="80" aria-label="搜索用户、动态或话题" placeholder="搜索用户、动态或话题"></label>
          </form>
          <div class="xt-results">
            <template v-if="screen.kind==='search'">
              <button v-if="discounts.length && (!query || '街区优惠 商家推广 购物 外卖 优惠券 领券'.includes(query))" class="xt-offers-link" type="button" @click="go({kind:'offers'})">
                <span><b>街区优惠</b><small>购物与外卖的本周券</small></span><XitterIcon name="forward"/>
              </button>
              <section v-if="!query&&recent.length">
                <div class="xt-tools"><h2>最近搜索</h2><button @click="recent=[]">清除</button></div>
                <div class="xt-chips"><button v-for="word in recent" :key="word" @click="find(word)">{{word}}</button></div>
              </section>
              <section v-if="!query || topicResults.length" class="xt-topics">
                <h2>校园热议</h2>
                <button v-for="(t,i) in topicResults" :key="t.tag" class="xt-topic" :class="{'xt-topic-lead':i===0&&!query}" @click="find('#'+t.tag+'#')">
                  <img v-if="i===0&&!query" :src="handsetImage(networkPhotos[t.photo??'classroom-dusk'])" alt="">
                  <b>#{{t.tag}}#</b><small>{{t.count}} 条动态</small>
                </button>
                <p v-if="!topicResults.length" class="xt-meta">还没有人发起话题。</p>
              </section>
              <div v-if="accountsShown.length||!query" class="xt-tools"><h2>找人</h2><button v-if="!query" @click="showAll=!showAll">{{showAll?'收起名单':'全部账号'}}</button></div>
            </template>
            <div v-for="a in accountsShown" :key="a.id" class="xt-account">
              <button class="xt-account-link" @click="openProfile(a.id)"><Avatar class="xt-avatar" :src="xitterAvatars[a.avatarId]" :name="a.nickname"/><span><b>{{a.nickname}} <XitterVerified v-if="isVerifiedAccount(a.id)"/></b><small>@{{a.username}}</small></span></button>
              <button v-if="a.id!==me" class="xt-follow" :disabled="busy" :aria-pressed="following.has(a.id)" @click="follow(a.id)">{{following.has(a.id)?'已关注':'关注'}}</button>
            </div>
            <p v-if="!accountsShown.length&&screen.kind==='connections'" class="xt-empty">这里还没有人。</p>
            <h2 v-if="screen.kind==='search'&&(query||visiblePosts.length)">{{query?'相关动态':'热门动态'}}</h2>
          </div>
        </template>
        <template v-if="profile">
          <div class="xt-cover"><img v-if="profileArt" :src="profileArt" alt="主页封面"/></div>
          <section class="xt-profile xt-pad">
            <div class="xt-tools"><Avatar class="xt-avatar" :src="xitterAvatars[profile.avatarId]" :name="profile.nickname"/>
              <button v-if="profile.id!==me" class="xt-follow" :aria-pressed="following.has(profile.id)" :disabled="busy" @click="follow(profile.id)">{{following.has(profile.id)?'已关注':'关注'}}</button>
            </div>
            <h2>{{profile.nickname}} <XitterVerified v-if="isVerifiedAccount(profile.id)"/></h2><p class="xt-meta">@{{profile.username}}</p><p class="xt-bio">{{profile.bio}}</p><p v-if="deepMindBioTranslation(profile.id)" class="xt-meta" style="margin:0 0 6px">{{deepMindBioTranslation(profile.id)}}</p><p class="xt-meta">{{profile.email}}</p>
            <div class="xt-connections">
              <button v-for="kind in (['关注','粉丝'] as const)" :key="kind" type="button" @click="go({kind:'connections',id:profile.id,list:kind})">
                <b>{{connectionIds(profile.id,kind).length}}</b> {{kind}}
              </button>
            </div>
          </section>
          <nav class="xt-tabs" aria-label="主页栏目"><button v-for="t in profileTabs" :key="t" :aria-pressed="profileTab===t" @click="profileTab=t">{{t}}</button></nav>
        </template>
        <section v-if="screen.kind==='activity'" class="xt-activity" aria-label="与我有关的互动">
          <button v-for="event in activity" :key="event.id" type="button" @click="openThread(event.target)">
            <XitterIcon :name="event.reply?'comment':'heart'"/>
            <div><Avatar class="xt-avatar" :src="xitterAvatars[event.author.avatarId]" :name="event.author.nickname"/>
              <p><b>{{event.author.nickname}}</b>{{event.count>1?'等 '+event.count+' 人':''}}{{event.action}}</p>
              <p class="xt-meta">{{event.text}}</p>
            </div>
          </button>
          <div v-if="!activity.length" class="xt-empty">
            <XitterIcon name="bell"/><h2>还没有互动</h2>
            <p>有人喜欢或回复你的动态时，会出现在这里。</p>
          </div>
        </section>
        <section v-else-if="thread" class="xt-thread" aria-label="动态和回复">
          <XitterPost :post="thread" :author="byId.get(thread.author)!" :me="me" :now="now" :replies="threadReplies.length" :busy="busy" detail
            :thread-continues="threadReplies.length>0" @profile="openProfile" @thread="compose" @like="like" @topic="find" @zoom="zoom"/>
          <div class="xt-tools xt-reply-tools"><button class="xt-primary" @click="compose(thread.id)">写评论</button><button :disabled="busy" @click="refresh(thread.id)">查看新回复</button></div>
          <XitterPost v-for="(reply,index) in threadReplies" :key="reply.id" :post="reply" :author="byId.get(reply.author)!" :me="me" :now="now"
            :replies="0" :busy="busy" is-reply :thread-continues="index<threadReplies.length-1" @profile="openProfile" @like="like" @topic="find" @zoom="zoom"/>
          <p v-if="!threadReplies.length" class="xt-empty">还没有评论。</p>
        </section>
        <template v-else-if="screen.kind!=='connections'&&screen.kind!=='offers'">
          <template v-for="(p,index) in visiblePosts" :key="p.id">
            <XitterPost :post="p" :author="byId.get(p.author)!" :me="me" :now="now" :replies="comments.get(p.id)?.length??0" :busy="busy"
              @profile="openProfile" @thread="openThread" @like="like" @topic="find" @zoom="zoom"/>
            <XitterPromotion v-if="index===1&&screen.kind==='home'&&scope==='campus'&&campusPromo" :offer="campusPromo" :busy="busy"
              @issuer="openProfile" @claim="claimOffer" @use="useOffer"/>
          </template>
          <XitterPromotion v-if="visiblePosts.length<2&&screen.kind==='home'&&scope==='campus'&&campusPromo" :offer="campusPromo" :busy="busy"
            @issuer="openProfile" @claim="claimOffer" @use="useOffer"/>
          <template v-if="screen.kind==='profile'&&profileTab==='动态'">
            <XitterPromotion v-for="offer in profilePromos" :key="offer.id" :offer="offer" :busy="busy"
              @issuer="openProfile" @claim="claimOffer" @use="useOffer"/>
          </template>
          <p v-if="!visiblePosts.length&&(screen.kind!=='search'||query)&&!(screen.kind==='home'&&scope==='campus'&&campusPromo)&&!(screen.kind==='profile'&&profileTab==='动态'&&profilePromos.length)" class="xt-empty">{{screen.kind==='home'&&scope==='following'?'关注的账号还没有动态。':screen.kind==='profile'&&profileTab==='媒体'?'还没有配图动态。':screen.kind==='profile'&&profileTab==='喜欢'?'还没有喜欢的动态。':screen.kind==='search'?'没有找到相关动态。':'这里还没有动态。'}}</p>
        </template>
      </template>
    </main>
    <template v-if="!composing">
      <button v-if="screen.kind==='home'" ref="feather" class="xt-fab" :inert="!!preview" aria-label="写动态" @click="compose(null)"><XitterIcon name="plus"/></button>
      <nav class="xt-nav" :inert="!!preview" aria-label="Xitter 导航">
        <button aria-label="首页" title="首页" :aria-current="screen.kind==='home'?'page':undefined" @click="go({kind:'home'},true)"><XitterIcon name="home"/></button>
        <button aria-label="搜索" title="搜索" :aria-current="screen.kind==='search'?'page':undefined" @click="go({kind:'search'},true)"><XitterIcon name="search"/></button>
        <button aria-label="互动" title="互动" :aria-current="screen.kind==='activity'?'page':undefined" @click="go({kind:'activity'},true)"><XitterIcon name="bell"/></button>
        <button aria-label="我的" title="我的" :aria-current="profile?.id===me?'page':undefined" @click="go({kind:'profile',id:me},true)">
          <Avatar v-if="self" class="xt-avatar" :src="xitterAvatars[self.avatarId]" :name="self.nickname"/><XitterIcon v-else name="person"/>
        </button>
      </nav>
    </template>
    <section v-if="preview" class="xt-lightbox" role="dialog" aria-modal="true" :aria-label="preview.caption" @click.self="closeZoom">
      <button ref="dismissZoom" type="button" aria-label="关闭图片" @click="closeZoom"><XitterIcon name="close"/></button>
      <img :src="preview.src" :alt="preview.caption" referrerpolicy="no-referrer"/>
    </section>
  </div>
</template>
