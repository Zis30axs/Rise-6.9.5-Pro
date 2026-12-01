<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch,nextTick} from 'vue';
import {groupUnread,npcPhoneView} from '../../runtime/npc-phone';
import {livehousePhoneView,musicRoleNames,type MusicRole,type BandInvitation} from '../../runtime/livehouse';
import {gameMinute} from '../../runtime/protagonist-world';
import {characterForPerson} from '../character-appearance';
import {getScenePeople,getInteriorPeople,hiddenProtagonistPersons} from '../../runtime/scene-context';
import type {ShellActions,ShellModel,ContactProfileDraft} from '../types';
import {phoneThreads,threadBubbles,type HandsetThread} from './inbox';
import {dayLabel,minuteLabel,useHandset,whenLabel} from './session';
import {art} from './art';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
const props=defineProps<{model:ShellModel;actions:ShellActions;target:string;editor:boolean}>();
const {api,owner,state,binding,act,run,working,error}=useHandset(props);
const threads=computed(()=>phoneThreads(state.value)), selected=ref(threads.value.find(t=>t.contactId===props.target)?.id??''), editing=ref(props.editor),bands=ref(false);
const thread=computed(()=>threads.value.find(t=>t.id===selected.value)), rows=computed(()=>thread.value?threadBubbles(state.value,thread.value):[]);
const social=computed(()=>npcPhoneView(state.value,owner)), music=computed(()=>livehousePhoneView(state.value,owner));
const requests=computed(()=>social.value.requests.filter(r=>r.status==='pending'));
const notifications=computed(()=>state.value.protagonists!.devices[owner].notifications.filter(n=>!n.read));
const latest=computed(()=>[...rows.value].reverse().find(r=>r.outgoing && r.reply && !music.value.invitations.some(i=>i.messageId===r.id&&i.status==='cancelled')));
const profile=ref<ContactProfileDraft>({name:'',summary:'',portraitId:'deepseek'}), drafts=ref<Record<string,string>>({}), box=ref<HTMLElement>();
const band=ref(''),invitee=ref(''),role=ref<MusicRole|''>('');
const inviteStatus:Record<BandInvitation['status'],string>={pending:'等待回复',accepted:'已同意并入队',declined:'已婉拒',later:'暂缓',cancelled:'邀请已失效'};
const inviteTone:Record<BandInvitation['status'],string>={pending:'warn',accepted:'ok',declined:'danger',later:'warn',cancelled:'muted'};
const avatarOf=(t:HandsetThread)=>art.avatars[t.id.slice(t.id.indexOf(':')+1)];
const unreadOf=(t:HandsetThread)=>props.model.phoneContactUnread.find(row=>row.npcId===t.contactId)?.unread;
// Newest conversation first; threads without messages keep the contact order.
const search=ref('');
const list=computed(()=>{const word=search.value.trim().toLowerCase(),now=gameMinute(state.value);
  return threads.value.filter(t=>!word||t.name.toLowerCase().includes(word)).map(t=>{const last=threadBubbles(state.value,t).at(-1);
    return {t,at:last?.at??-1,preview:last?(last.outgoing?'我：':'')+last.text:'还没有消息',when:last?whenLabel(last.at,now):''};}).sort((a,b)=>b.at-a.at);});
const group=computed(()=>!!thread.value?.id.startsWith('group:'));
/** A time divider opens the conversation and follows each half-hour gap. */
const divider=(i:number)=>{const row=rows.value[i]!,prior=rows.value[i-1];
  return !prior||row.at-prior.at>=30||Math.floor(row.at/1440)!==Math.floor(prior.at/1440)?`${dayLabel(row.at,gameMinute(state.value))} ${minuteLabel(row.at)}`:'';};
function sendBandInvite(){const part=role.value;if(!part||!band.value||!invitee.value)return;return run(()=>act({type:'band_invite',bandId:band.value,contactId:invitee.value,role:part}));}
watch(()=>music.value.canManage,canManage=>{if(!canManage)bands.value=false;});
function startEditor(id='') {const c=state.value.contacts.find(c=>c.id===id||c.sourcePersonId===id), s=state.value;
 const nearby=id&&!c?(s.interior?getInteriorPeople(s.interior.roomId,s.contacts,s.clock,hiddenProtagonistPersons(s)):s.scene?getScenePeople(s.scene,s.contacts,s.clock,hiddenProtagonistPersons(s)):[]).find(p=>p.id===id):null;
 profile.value=c?{id:c.id,name:c.name,summary:c.summary,portraitId:c.portraitId,sourcePersonId:c.sourcePersonId}:{name:nearby?.name??'',summary:nearby?.description??'',portraitId:id?characterForPerson(id):'deepseek',sourcePersonId:nearby?.id??null};editing.value=true;}
if(props.editor)startEditor(props.target);
function back(){if(editing.value){editing.value=false;return true;}if(bands.value){bands.value=false;return true;}if(selected.value){selected.value='';return true;}return false;}
defineExpose({back});
async function send(){const t=thread.value; if(!t?.send)return;const id=t.id,text=drafts.value[id]; if(!text?.trim())return;const cmd=t.send(text);if(await run(()=>act(cmd)))drafts.value[id]='';}
const receiptIds=computed(()=>{const visible=new Set(rows.value.map(m=>m.id));const unread=thread.value?.id.startsWith('group:')?groupUnread(state.value):state.value.phone.filter(m=>!m.read);return unread.filter(m=>m.npcId===thread.value?.contactId&&visible.has(m.id)).map(m=>m.id);});
function markVisible(){if(!box.value?.isConnected || box.value.closest('[inert]') || box.value.ownerDocument.hidden || editing.value||bands.value||!thread.value||!receiptIds.value.length)return;
 try{props.actions.readHandsetThread?.(binding,thread.value.contactId,receiptIds.value);}catch(e){error.value=e instanceof Error?e.message:'已读状态未保存';}}
watch([receiptIds,editing,bands,box],markVisible,{flush:'post'});
watch(()=>[selected.value,rows.value.length],()=>{void nextTick(()=>{if(box.value)box.value.scrollTop=box.value.scrollHeight;});},{immediate:true});
let doc:Document, facing:MutationObserver|undefined;const root=ref<HTMLElement>();
onMounted(()=>{doc=root.value!.ownerDocument;doc.addEventListener('visibilitychange',markVisible);
  const screen=root.value!.closest('[data-handset-screen]');if(screen){facing=new MutationObserver(markVisible);facing.observe(screen,{attributes:true,attributeFilter:['inert']});}markVisible();});
onBeforeUnmount(()=>{doc?.removeEventListener('visibilitychange',markVisible);facing?.disconnect();});
</script>
<template><div ref="root" class="hs-page ms" :class="{'ms-chat':thread&&!editing&&!(bands&&music.canManage)}"><p v-if="error" role="alert">{{error}} <button v-if="receiptIds.length" @click="markVisible">重试已读</button></p>
<form v-if="editing" class="hs-form hs-card" @submit.prevent="run(()=>{actions.savePhoneContact!(profile);editing=false})">
  <div class="ms-editor-head"><Avatar :name="profile.name||'新'"/><h3>人物名片</h3></div>
  <label>姓名<input v-model="profile.name" required maxlength="40"></label><label>形象<select v-model="profile.portraitId"><option value="deepseek">形象一</option><option value="xiaoyang">形象二</option><option value="claude">形象三</option></select></label><label>介绍<textarea v-model="profile.summary" rows="4" maxlength="500"/></label>
  <button type="button" :disabled="model.busy||working" @click="run(async()=>{profile.summary=await actions.generatePhoneIntro!(profile)})">写一段介绍</button><button class="hs-primary" :disabled="model.busy||working">保存名片</button></form>

<template v-else-if="bands && music.canManage">
  <h3>我的乐队</h3>
  <article v-for="b in music.bands" :key="b.id" class="hs-card ms-band"><strong>{{b.name}}</strong><p>队长：{{b.leaderName}}</p>
    <details v-for="m in b.members" :key="m.personId"><summary>{{m.name}} · {{musicRoleNames[m.role]}}</summary>
      <p v-if="m.profile">演奏能力：<span v-for="(level,key) in m.profile.skills" :key="key" class="hs-tag">{{musicRoleNames[key]}} {{level}}</span></p><p v-else>暂无演奏记录</p>
    </details>
  </article>
  <div v-if="music.bands.length" class="hs-form hs-card"><label>乐队<select v-model="band"><option value="" disabled>选择乐队</option><option v-for="b in music.bands" :key="b.id" :value="b.id">{{b.name}}</option></select></label>
    <label>联系人<select v-model="invitee"><option value="" disabled>选择联系人</option><option v-for="c in music.contacts" :key="c.id" :value="c.id">{{c.name}}</option></select></label>
    <label>分工<select v-model="role"><option value="" disabled>选择分工</option><option v-for="(label,key) in musicRoleNames" :key="key" :value="key">{{label}}</option></select></label>
    <button class="hs-primary" :disabled="!band||!invitee||!role||working||model.busy" @click="sendBandInvite">发送邀请链接</button>
  </div><p v-else class="hs-empty">还没有加入的乐队。</p>
  <h3>邀请记录</h3><article v-for="i in music.invitations" :key="i.messageId" class="hs-card ms-record"><strong>{{i.bandName}} · {{i.name}}</strong><p><span class="hs-tag" :data-tone="inviteTone[i.status]">{{musicRoleNames[i.role]}} · {{inviteStatus[i.status]}}</span></p><p v-if="i.reply">{{i.reply}}</p>
    <button v-if="i.from===owner&&i.status==='pending'" class="hs-chip" :disabled="working||model.busy" @click="run(()=>api.retryReply(i.messageId))">让对方回复邀请</button></article><p v-if="!music.invitations.length" class="hs-empty">暂无邀请</p>
  <h3>演出预约</h3><article v-for="b in music.bookings" :key="b.id" class="hs-card ms-record"><strong>{{b.title}}</strong><p>第 {{Math.floor(b.start/1440)+1}} 天 {{minuteLabel(b.start)}} · {{b.duration}} 分钟 · 已确认 {{b.memberIds.length}} 人</p></article><p v-if="!music.bookings.length" class="hs-empty">暂无预约</p>
</template>

<template v-else-if="thread">
  <header class="ms-head"><Avatar :name="thread.name" :src="avatarOf(thread)"/><h3>{{thread.name}}</h3>
    <button v-if="music.canManage" class="hs-chip" @click="bands=true">我的乐队</button><button v-if="state.contacts.some(c=>c.id===thread!.contactId)" class="hs-chip" @click="startEditor(thread.contactId)">编辑名片</button></header>
  <div ref="box" class="hs-conversation" role="log">
    <template v-for="(r,i) in rows" :key="r.id"><p v-if="divider(i)" class="ms-time">{{divider(i)}}</p>
      <article class="hs-bubble" :data-message-id="r.id" :data-out="r.outgoing"><small v-if="group&&!r.outgoing" class="ms-speaker">{{r.speaker}}</small><p>{{r.text}}</p>
        <small class="ms-meta">{{minuteLabel(r.at)}}<template v-if="r.outgoing"> · {{r.receipt==='read'?'已读':'已送达'}}</template></small>
        <button v-if="r.scene" class="hs-chip" @click="run(()=>api.returnToStory({binding,storyId:r.scene!}))">查看对方视角</button></article></template>
    <p v-if="!rows.length" class="hs-empty">暂无消息</p>
  </div>
  <form v-if="thread.send" class="ms-composer" @submit.prevent="send">
    <div class="ms-quick"><button type="button" class="hs-chip" :disabled="!latest||working||model.busy" @click="run(()=>api.retryReply(latest!.id))"><Glyph name="reply"/>让对方回复</button><button type="button" class="hs-chip" :disabled="working||model.busy" @click="run(()=>api.waitForRead({binding,revision:state.protagonists?.revision??0,now:gameMinute(state),minutes:5}))"><Glyph name="clock"/>等五分钟</button></div>
    <div class="ms-input"><textarea v-model="drafts[thread.id]" aria-label="消息" placeholder="发消息…" maxlength="1000" rows="1"/><button class="ms-send" aria-label="发送" title="发送" :disabled="working||model.busy||!drafts[thread.id]?.trim()"><Glyph name="send"/></button></div>
  </form>
</template>

<template v-else>
  <div class="ms-toolbar"><button class="hs-chip" @click="startEditor()"><Glyph name="plus"/>新建名片</button><button v-if="music.canManage" class="hs-chip" @click="bands=true"><Glyph name="music"/>我的乐队</button></div>
  <label class="hs-search"><Glyph name="search"/><input v-model="search" type="search" maxlength="40" aria-label="搜索联系人" placeholder="搜索联系人"></label>
  <section v-if="notifications.length" class="hs-card ms-record"><strong>通知</strong><p v-for="n in notifications" :key="n.id">{{n.text}}</p><button class="hs-chip" @click="run(()=>act({type:'read_notifications'}))">通知标为已读</button></section>
  <article v-for="r in requests" :key="r.id" class="hs-card ms-record"><strong>{{r.name}}</strong><p>{{r.quote}}</p><div class="ms-toolbar"><button v-for="accept in [true,false]" :key="String(accept)" :class="accept?'hs-primary':''" @click="run(()=>act({type:'resolve_contact_request',id:r.id,accept}))">{{accept?'接受':'婉拒'}}</button></div></article>
  <div v-if="list.length" class="ms-list"><button v-for="row in list" :key="row.t.id" class="hs-row ms-row" :data-thread="row.t.id" @click="selected=row.t.id"><Avatar :name="row.t.name" :src="avatarOf(row.t)"/>
    <span class="ms-row-body"><strong>{{row.t.name}}</strong><span>{{row.preview}}</span></span>
    <span class="ms-row-side"><time>{{row.when}}</time><b v-if="unreadOf(row.t)" class="hs-badge">{{unreadOf(row.t)}}</b></span></button></div>
  <p v-else class="hs-empty">没有找到联系人。</p>
</template></div></template>
