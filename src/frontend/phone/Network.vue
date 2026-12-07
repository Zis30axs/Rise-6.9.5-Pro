<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {allNetworkAccounts,matchesNetworkAccount,networkOwnerId} from '../../runtime/network-identities';
import {networkPhotoLabels,type NetworkPhotoId} from '../../runtime/network-media';
import type {NetworkPost} from '../../runtime/network-posts';
import {gameMinute} from '../../runtime/protagonist-world';
import {art} from './art';
import {networkPhotos,profileCover} from './network-art';
import {campusTopics,matchesPost} from './network-discovery';
import {useHandset} from './session';
import XitterIcon from './XitterIcon.vue';
import XitterPost from './XitterPost.vue';

const props=defineProps<{model:ShellModel;actions:ShellActions}>(),emit=defineEmits<{desktop:[]}>();
const {owner,state,act,working,run,error}=useHandset(props);
const me=networkOwnerId(owner),net=computed(()=>state.value.protagonists?.internet),now=computed(()=>gameMinute(state.value));
const accounts=computed(()=>allNetworkAccounts(net.value)),byId=computed(()=>new Map(accounts.value.map(a=>[a.id,a])));
const posts=computed(()=>net.value?.posts??[]),roots=computed(()=>posts.value.filter(p=>!p.parent).reverse());
const comments=computed(()=>{const groups=new Map<string,NetworkPost[]>();for(const p of posts.value)if(p.parent){const rows=groups.get(p.parent)??[];rows.push(p);groups.set(p.parent,rows);}return groups;});
const edges=computed(()=>net.value?.follows??[]),following=computed(()=>new Set(edges.value.filter(([a])=>a===me).map(([,b])=>b)));
const busy=computed(()=>working.value||props.model.busy);
type Screen={kind:'home'|'search'}|{kind:'profile'|'thread';id:string};
const screen=ref<Screen>({kind:'home'}),trail:Screen[]=[],scroll=ref<HTMLElement>(),editor=ref<HTMLTextAreaElement>(),feather=ref<HTMLButtonElement>();
const scope=ref<'campus'|'following'>('campus'),profileTab=ref<'动态'|'媒体'|'喜欢'>('动态');
const profileTabs=['动态','媒体','喜欢'] as const;
const profile=computed(()=>screen.value.kind==='profile'?byId.value.get(screen.value.id):undefined);
const thread=computed(()=>{const s=screen.value;return s.kind==='thread'?roots.value.find(p=>p.id===s.id):undefined;});
const threadReplies=computed(()=>thread.value?comments.value.get(thread.value.id)??[]:[]);
const search=ref(''),query=computed(()=>search.value.trim().toLowerCase()),recent=ref<string[]>([]),showAll=ref(false);
const topics=computed(()=>campusTopics(roots.value)),topicResults=computed(()=>topics.value.filter(t=>!query.value||('#'+t.tag+'#').toLowerCase().includes(query.value.replaceAll('＃','#'))));
const people=computed(()=>{
  if(query.value)return accounts.value.filter(a=>matchesNetworkAccount(a,query.value));
  if(showAll.value)return accounts.value;
  const ids=new Set([...roots.value.map(p=>p.author),'person:bang-anon','person:bang-tomori','person:bang-taki',...accounts.value.map(a=>a.id)]);
  return [...ids].filter(id=>id!==me).slice(0,5).map(id=>byId.value.get(id)!);
});
const visiblePosts=computed(()=>{
  const list=roots.value;
  if(screen.value.kind==='home')return scope.value==='campus'?list:list.filter(p=>following.value.has(p.author));
  if(screen.value.kind==='thread')return thread.value?[thread.value]:[];
  if(screen.value.kind==='profile'){const id=screen.value.id;return list.filter(p=>profileTab.value==='喜欢'?p.likes.includes(id):p.author===id&&(profileTab.value!=='媒体'||p.photo||p.image_search));}
  if(query.value)return list.filter(p=>matchesPost(p.text,query.value));
  return list.filter(p=>p.likes.length).sort((a,b)=>b.likes.length-a.likes.length).slice(0,5);
});
const composing=ref(false),parent=ref<string|null>(null),draft=ref(''),photo=ref<NetworkPhotoId|''>('');
function go(s:Screen,root=false){if(root)trail.length=0;else trail.push(screen.value);screen.value=s;profileTab.value='动态';error.value='';}
function openProfile(id:string){if(screen.value.kind==='profile'&&screen.value.id===id)return;remember();go({kind:'profile',id});}
function openThread(id:string){if(screen.value.kind!=='thread')go({kind:'thread',id});}
function remember(){const word=search.value.trim();if(screen.value.kind==='search'&&word)recent.value=[word,...recent.value.filter(v=>v!==word)].slice(0,6);}
function find(word:string){search.value=word;remember();if(scroll.value)scroll.value.scrollTop=0;}
function compose(id:string|null){parent.value=id;draft.value='';photo.value='';error.value='';composing.value=true;void nextTick(()=>editor.value?.focus());}
function closeEditor(){composing.value=false;if(parent.value===null)void nextTick(()=>feather.value?.focus());}
function back(){if(composing.value){closeEditor();return true;}const last=trail.pop();if(last){screen.value=last;error.value='';return true;}if(screen.value.kind!=='home'){go({kind:'home'},true);return true;}return false;}
defineExpose({back});
watch(screen,()=>{if(scroll.value)scroll.value.scrollTop=0;});
async function publish(){if(busy.value||!draft.value.trim())return;
  const target=parent.value,ok=await run(()=>act({type:'network_publish',parent:target,text:draft.value,...(!target&&photo.value?{photo:photo.value}:{})}));
  if(ok){closeEditor();draft.value='';if(!target){scope.value='campus';go({kind:'home'},true);}}
}
const follow=(id:string)=>run(()=>act({type:'network_follow',accountId:id,following:!following.value.has(id)}));
const like=(p:NetworkPost)=>run(()=>act({type:'network_like',id:p.id,liked:!p.likes.includes(me)}));
const refresh=(id?:string)=>run(()=>props.actions.refreshNetwork!(id));
</script>
<template><div class="xt-app" :data-xt-page="composing?'compose':screen.kind">
  <header class="xt-bar"><button aria-label="返回" @click="back()||emit('desktop')"><XitterIcon name="back"/></button><strong>Xitter</strong>
    <button v-if="!composing && screen.kind==='home'" :disabled="busy" aria-label="刷新动态" @click="refresh()"><XitterIcon name="refresh"/></button><span v-else aria-hidden="true"></span></header>
  <p v-if="error" class="xt-alert" role="alert">{{error}}</p>
  <main ref="scroll" class="xt-scroll" :class="{'xt-home':!composing&&screen.kind==='home'}">
    <form v-if="composing" class="xt-compose" @submit.prevent="publish"><h2>{{parent?'写评论':'写动态'}}</h2>
      <textarea ref="editor" v-model="draft" :aria-label="parent?'评论内容':'动态内容'" placeholder="这一刻，想说点什么？" maxlength="280" required/>
      <label v-if="!parent">配图<select v-model="photo"><option value="">不配图</option><option v-for="(caption,id) in networkPhotoLabels" :key="id" :value="id">{{caption}}</option></select></label>
      <img v-if="photo" class="xt-photo" :src="networkPhotos[photo]" :alt="networkPhotoLabels[photo]">
      <div class="xt-tools"><button type="button" @click="closeEditor">取消</button><small>{{draft.length}} / 280</small><button class="xt-primary" :disabled="busy||!draft.trim()">发表</button></div>
    </form>
    <template v-else>
      <nav v-if="screen.kind==='home'" class="xt-tabs" aria-label="动态范围"><button :aria-pressed="scope==='following'" @click="scope='following'">关注</button><button :aria-pressed="scope==='campus'" @click="scope='campus'">校园</button></nav>
      <template v-if="screen.kind==='search'">
        <form class="xt-pad" role="search" @submit.prevent="remember"><label class="xt-searchbox"><XitterIcon name="search"/><input v-model="search" type="search" maxlength="80" aria-label="搜索用户、动态或话题" placeholder="搜索用户、动态或话题"></label></form>
        <div class="xt-results">
          <section v-if="!query&&recent.length"><div class="xt-tools"><h2>最近搜索</h2><button @click="recent=[]">清除</button></div><div class="xt-chips"><button v-for="word in recent" :key="word" @click="find(word)">{{word}}</button></div></section>
          <section class="xt-topics"><h2>校园热议</h2><button v-for="(t,i) in topicResults" :key="t.tag" class="xt-topic" :class="{'xt-topic-lead':i===0&&!query}" @click="find('#'+t.tag+'#')">
            <img v-if="i===0&&!query" :src="networkPhotos[t.photo??'classroom-dusk']" alt=""><b>#{{t.tag}}#</b><small>{{t.count}} 条动态</small></button><p v-if="!topicResults.length" class="xt-meta">{{query?'没有相关话题。':'还没有人发起话题。'}}</p></section>
          <section><div class="xt-tools"><h2>找人</h2><button v-if="!query" @click="showAll=!showAll">{{showAll?'收起名单':'全部账号'}}</button></div>
            <div v-for="a in people" :key="a.id" class="xt-account"><button class="xt-account-link" @click="openProfile(a.id)"><img class="xt-avatar" :src="art.avatars[a.avatarId]||art.avatars.default" alt="" loading="lazy"><span><b>{{a.nickname}}</b><small>@{{a.username}}</small></span></button>
              <button v-if="a.id!==me" class="xt-follow" :disabled="busy" :aria-pressed="following.has(a.id)" @click="follow(a.id)">{{following.has(a.id)?'已关注':'关注'}}</button></div>
            <p v-if="!people.length" class="xt-meta">没有找到这个账号。</p></section>
          <h2 v-if="query||visiblePosts.length">{{query?'相关动态':'热门动态'}}</h2>
        </div>
      </template>
      <template v-if="profile"><img class="xt-cover" :src="profileCover(profile)" alt="主页封面"><section class="xt-profile xt-pad">
        <div class="xt-tools"><img class="xt-avatar" :src="art.avatars[profile.avatarId]||art.avatars.default" alt=""><button v-if="profile.id!==me" class="xt-follow" :aria-pressed="following.has(profile.id)" :disabled="busy" @click="follow(profile.id)">{{following.has(profile.id)?'已关注':'关注'}}</button></div>
        <h2>{{profile.nickname}}</h2><p class="xt-meta">@{{profile.username}}</p><p class="xt-bio">{{profile.bio}}</p><p class="xt-meta">{{profile.email}}</p>
        <p>{{edges.filter(([a])=>a===profile!.id).length}} 关注 · {{edges.filter(([,b])=>b===profile!.id).length}} 粉丝</p></section>
        <nav class="xt-tabs" aria-label="主页栏目"><button v-for="t in profileTabs" :key="t" :aria-pressed="profileTab===t" @click="profileTab=t">{{t}}</button></nav></template>
      <section v-if="thread" class="xt-thread" aria-label="动态和回复">
        <XitterPost :post="thread" :author="byId.get(thread.author)!" :me="me" :now="now" :replies="threadReplies.length" :busy="busy"
          :thread-continues="threadReplies.length>0" @profile="openProfile" @thread="compose" @like="like"/>
        <XitterPost v-for="(reply,index) in threadReplies" :key="reply.id" :post="reply" :author="byId.get(reply.author)!" :me="me" :now="now"
          :replies="0" :busy="busy" is-reply :thread-continues="index<threadReplies.length-1" @profile="openProfile" @like="like"/>
        <div class="xt-tools xt-pad"><button class="xt-primary" @click="compose(thread.id)">写评论</button><button :disabled="busy" @click="refresh(thread.id)">查看新回复</button></div>
        <p v-if="!threadReplies.length" class="xt-empty">还没有评论。</p>
      </section>
      <template v-else>
      <XitterPost v-for="p in visiblePosts" :key="p.id" :post="p" :author="byId.get(p.author)!" :me="me" :now="now" :replies="comments.get(p.id)?.length??0" :busy="busy" @profile="openProfile" @thread="openThread" @like="like"/>
      </template>
      <p v-if="!visiblePosts.length&&(screen.kind!=='search'||query)" class="xt-empty">{{screen.kind==='home'&&scope==='following'?'关注的账号还没有动态。':screen.kind==='profile'&&profileTab==='媒体'?'还没有配图动态。':screen.kind==='profile'&&profileTab==='喜欢'?'还没有喜欢的动态。':screen.kind==='search'?'没有找到相关动态。':'这里还没有动态。'}}</p>
    </template>
  </main>
  <template v-if="!composing"><button v-if="screen.kind==='home'" ref="feather" class="xt-fab" aria-label="写动态" @click="compose(null)"><XitterIcon name="feather"/></button>
    <nav class="xt-nav" aria-label="Xitter 导航"><button :aria-current="screen.kind==='home'?'page':undefined" @click="go({kind:'home'},true)"><XitterIcon name="home"/>首页</button>
      <button :aria-current="screen.kind==='search'?'page':undefined" @click="go({kind:'search'},true)"><XitterIcon name="search"/>搜索</button>
      <button :aria-current="profile?.id===me?'page':undefined" @click="go({kind:'profile',id:me},true)"><XitterIcon name="person"/>我的</button></nav></template>
</div></template>
