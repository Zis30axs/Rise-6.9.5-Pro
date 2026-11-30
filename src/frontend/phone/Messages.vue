<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch,nextTick} from 'vue';
import {groupUnread,npcPhoneView} from '../../runtime/npc-phone';
import {livehousePhoneView,musicRoleNames,type MusicRole,type BandInvitation} from '../../runtime/livehouse';
import {gameMinute} from '../../runtime/protagonist-world';
import {characterForPerson} from '../character-appearance';
import {getScenePeople,getInteriorPeople,hiddenProtagonistPersons} from '../../runtime/scene-context';
import type {ShellActions,ShellModel,ContactProfileDraft} from '../types';
import {phoneThreads,threadBubbles} from './inbox';
import {minuteLabel,useHandset} from './session';
import {art} from './art';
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
<template><div ref="root" class="hs-page"><p v-if="error" role="alert">{{error}} <button v-if="receiptIds.length" @click="markVisible">重试已读</button></p>
<form v-if="editing" class="hs-form" @submit.prevent="run(()=>{actions.savePhoneContact!(profile);editing=false})"><h3>人物名片</h3><label>姓名<input v-model="profile.name" required maxlength="40"></label><label>形象<select v-model="profile.portraitId"><option value="deepseek">形象一</option><option value="xiaoyang">形象二</option><option value="claude">形象三</option></select></label><label>介绍<textarea v-model="profile.summary" maxlength="500"/></label><button type="button" :disabled="model.busy||working" @click="run(async()=>{profile.summary=await actions.generatePhoneIntro!(profile)})">写一段介绍</button><button :disabled="model.busy||working">保存名片</button></form>
<template v-else-if="bands && music.canManage">
  <h3>我的乐队</h3>
  <article v-for="b in music.bands" :key="b.id"><strong>{{b.name}}</strong><p>队长：{{b.leaderName}}</p>
    <details v-for="m in b.members" :key="m.personId"><summary>{{m.name}} · {{musicRoleNames[m.role]}}</summary>
      <p v-if="m.profile">演奏能力：<span v-for="(level,key) in m.profile.skills" :key="key">{{musicRoleNames[key]}} {{level}}　</span></p><p v-else>暂无演奏记录</p>
    </details>
  </article>
  <div v-if="music.bands.length" class="hs-form"><label>乐队<select v-model="band"><option value="" disabled>选择乐队</option><option v-for="b in music.bands" :key="b.id" :value="b.id">{{b.name}}</option></select></label>
    <label>联系人<select v-model="invitee"><option value="" disabled>选择联系人</option><option v-for="c in music.contacts" :key="c.id" :value="c.id">{{c.name}}</option></select></label>
    <label>分工<select v-model="role"><option value="" disabled>选择分工</option><option v-for="(label,key) in musicRoleNames" :key="key" :value="key">{{label}}</option></select></label>
    <button :disabled="!band||!invitee||!role||working||model.busy" @click="sendBandInvite">发送邀请链接</button>
  </div><p v-else>还没有加入的乐队。</p>
  <h3>邀请记录</h3><article v-for="i in music.invitations" :key="i.messageId"><strong>{{i.bandName}} · {{i.name}}</strong><p>{{musicRoleNames[i.role]}} · {{inviteStatus[i.status]}}</p><p v-if="i.reply">{{i.reply}}</p>
    <button v-if="i.from===owner&&i.status==='pending'" :disabled="working||model.busy" @click="run(()=>api.retryReply(i.messageId))">让对方回复邀请</button></article><p v-if="!music.invitations.length">暂无邀请</p>
  <h3>演出预约</h3><article v-for="b in music.bookings" :key="b.id"><strong>{{b.title}}</strong><p>第 {{Math.floor(b.start/1440)+1}} 天 {{minuteLabel(b.start)}} · {{b.duration}} 分钟 · 已确认 {{b.memberIds.length}} 人</p></article><p v-if="!music.bookings.length">暂无预约</p>
</template>
<template v-else-if="thread"><h3>{{thread.name}}</h3><button v-if="music.canManage" @click="bands=true">我的乐队</button><button v-if="state.contacts.some(c=>c.id===thread!.contactId)" @click="startEditor(thread.contactId)">编辑名片</button><div ref="box" class="hs-conversation" role="log"><article v-for="r in rows" :key="r.id" class="hs-bubble" :data-message-id="r.id" :data-out="r.outgoing"><small>{{r.speaker}} · {{minuteLabel(r.at)}}</small><p>{{r.text}}</p><small v-if="r.outgoing">{{r.receipt==='read'?'已读':'已送达'}}</small><button v-if="r.scene" @click="run(()=>api.returnToStory({binding,storyId:r.scene!}))">查看对方视角</button></article><p v-if="!rows.length">暂无消息</p></div><form v-if="thread.send" class="hs-form" @submit.prevent="send"><label>消息<textarea v-model="drafts[thread.id]" maxlength="1000" rows="2"/></label><div class="hs-tools"><button :disabled="working||model.busy||!drafts[thread.id]?.trim()">发送</button><button type="button" :disabled="!latest||working||model.busy" @click="run(()=>api.retryReply(latest!.id))">让对方回复</button><button type="button" @click="run(()=>api.waitForRead({binding,revision:state.protagonists?.revision??0,now:gameMinute(state),minutes:5}))">等五分钟</button></div></form></template>
<template v-else><div class="hs-tools"><button @click="startEditor()">新建名片</button><button v-if="music.canManage" @click="bands=true">我的乐队</button></div><section v-if="notifications.length"><h3>通知</h3><p v-for="n in notifications" :key="n.id">{{n.text}}</p><button @click="run(()=>act({type:'read_notifications'}))">通知标为已读</button></section><article v-for="r in requests" :key="r.id"><strong>{{r.name}}</strong><p>{{r.quote}}</p><button v-for="accept in [true,false]" @click="run(()=>act({type:'resolve_contact_request',id:r.id,accept}))">{{accept?'接受':'婉拒'}}</button></article>
<button v-for="t in threads" :key="t.id" class="hs-row" :data-thread="t.id" @click="selected=t.id"><img v-if="art.avatars[t.id.slice(t.id.indexOf(':')+1)]" :src="art.avatars[t.id.slice(t.id.indexOf(':')+1)]" alt=""><strong>{{t.name}}</strong><b v-if="model.phoneContactUnread.some(row=>row.npcId===t.contactId)">{{model.phoneContactUnread.find(row=>row.npcId===t.contactId)?.unread}}</b></button></template></div></template>
