<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch,nextTick} from 'vue';
import {CUSTOM_GROUP_LIMITS,groupUnread,npcPhoneView,type GroupManageOp} from '../../runtime/npc-phone';
import {isProtagonistPerson} from '../../runtime/dual-protagonists';
import {livehousePhoneView} from '../../runtime/livehouse';
import {gameMinute} from '../../runtime/protagonist-world';
import {characterForPerson} from '../character-appearance';
import {isCampusPortraitId} from '../campus-portrait-ids';
import {worldScenePeople} from '../../runtime/world-presence';
import {staticNpcPortraitSource} from '../novel-npc-atlases';
import type {ShellActions,ShellModel,ContactProfileDraft} from '../types';
import {phoneThreads,threadBubbles,type HandsetThread} from './inbox';
import {dayLabel,minuteLabel,useHandset,whenLabel} from './session';
import {art} from './art';
import {handsetGroupAvatar} from './group-avatar';
import {GROUP_STICKER_PACKS,phoneMessageBubbles,groupMessagePreview,groupStickerToken} from '../../runtime/group-stickers';
import {groupStickerSource} from './group-sticker-art';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
const props=defineProps<{model:ShellModel;actions:ShellActions;target:string;editor:boolean}>();
const {api,owner,state,binding,act,run,working,error}=useHandset(props);
const threads=computed(()=>phoneThreads(state.value)), selected=ref(threads.value.find(t=>t.contactId===props.target)?.id??''), editing=ref(props.editor);
const thread=computed(()=>threads.value.find(t=>t.id===selected.value)), rows=computed(()=>thread.value?threadBubbles(state.value,thread.value):[]);
const social=computed(()=>npcPhoneView(state.value,owner)), music=computed(()=>livehousePhoneView(state.value,owner));
const requests=computed(()=>social.value.requests.filter(r=>r.status==='pending'));
/** The other side is writing back to a message in this thread; the composer waits until the reply lands. */
const typing=computed(()=>!!props.model.phoneReplyFor&&rows.value.some(r=>r.outgoing&&r.id===props.model.phoneReplyFor));
const latest=computed(()=>[...rows.value].reverse().find(r=>r.outgoing && r.reply && !music.value.invitations.some(i=>i.messageId===r.id&&i.status==='cancelled')));
const profile=ref<ContactProfileDraft>({name:'',summary:'',portraitId:'deepseek'}), drafts=ref<Record<string,string>>({}), box=ref<HTMLElement>();
const authoredAvatarOf=(t:HandsetThread)=>t.id.startsWith('group:')?handsetGroupAvatar(t.id,art.avatars):art.avatars[t.id.slice(t.id.indexOf(':')+1)];
const portraitAvatarOf=(t:HandsetThread)=>{
  const contact=state.value.contacts.find(c=>c.id===t.contactId);
  const personId=contact?.sourcePersonId??(t.id.startsWith('npc:')?t.id.slice(4):t.contactId);
  return staticNpcPortraitSource(isCampusPortraitId(personId)?personId:contact?.portraitId);
};
const avatarOf=(t:HandsetThread)=>authoredAvatarOf(t)??portraitAvatarOf(t);
const usesFullSprite=(t:HandsetThread)=>!authoredAvatarOf(t)&&!!portraitAvatarOf(t);
const unreadOf=(t:HandsetThread)=>props.model.phoneContactUnread.find(row=>row.npcId===t.contactId)?.unread;
// Newest conversation first; threads without messages keep the contact order.
const search=ref('');
const list=computed(()=>{const word=search.value.trim().toLowerCase(),now=gameMinute(state.value);
  return threads.value.filter(t=>!word||t.name.toLowerCase().includes(word)).map(t=>{const last=threadBubbles(state.value,t).at(-1);
    return {t,at:last?.at??-1,preview:last?(last.outgoing?'我：':'')+groupMessagePreview(last.text):'还没有消息',when:last?whenLabel(last.at,now):''};}).sort((a,b)=>b.at-a.at);});
const renderedRows=computed(()=>rows.value.map(row=>({...row,parts:phoneMessageBubbles(row.text)})));
const group=computed(()=>!!thread.value?.id.startsWith('group:'));
const showStickers=ref(false), stickerPack=ref('classic'), stickerSet=ref('anon');
const selectedPack=computed(()=>GROUP_STICKER_PACKS.find(pack=>pack.id===stickerPack.value) ?? GROUP_STICKER_PACKS[0]!);
const selectedStickers=computed(()=>selectedPack.value.sets.find(set=>set.id===stickerSet.value) ?? selectedPack.value.sets[0]!);
function chooseStickerPack(id:string){stickerPack.value=id;stickerSet.value=selectedStickers.value.id;}
watch([selected,editing],()=>{showStickers.value=false;});
async function sendSticker(token:string){
  const t=thread.value;
  if(!t?.send||typing.value||working.value||props.model.busy)return;
  if(await run(()=>act(t.send!(token))))showStickers.value=false;
}
/** A time divider opens the conversation and follows each half-hour gap. */
const divider=(i:number)=>{const row=rows.value[i]!,prior=rows.value[i-1];
  return !prior||row.at-prior.at>=30||Math.floor(row.at/1440)!==Math.floor(prior.at/1440)?`${dayLabel(row.at,gameMinute(state.value))} ${minuteLabel(row.at)}`:'';};
function startEditor(id='') {const c=state.value.contacts.find(c=>c.id===id||c.sourcePersonId===id), s=state.value;
 const nearby=id&&!c?worldScenePeople(s).find(p=>p.id===id):null;
 const personId=c?.sourcePersonId??c?.id??nearby?.id??id;
 profile.value=c?{id:c.id,name:c.name,summary:c.summary,portraitId:isCampusPortraitId(personId)?personId:c.portraitId,sourcePersonId:c.sourcePersonId}:{name:nearby?.name??'',summary:nearby?.description??'',portraitId:nearby?.portraitId??(id?characterForPerson(id):'deepseek'),sourcePersonId:nearby?.id??null};editing.value=true;}
if(props.editor)startEditor(props.target);
/** 群设置：新建（groupId 为空）或查看当前群。只有自建群能改名、加人、移出成员。 */
const groupForm=ref<{groupId:string|null;name:string;picked:string[];leaving:boolean}|null>(null);
const currentGroup=computed(()=>group.value?social.value.groups.find(g=>'group:'+g.id===thread.value?.id):undefined);
const formGroup=computed(()=>groupForm.value?.groupId?social.value.groups.find(g=>g.id===groupForm.value!.groupId):undefined);
const groupCandidates=computed(()=>social.value.contacts.filter(c=>!isProtagonistPerson(c.id)&&!formGroup.value?.members.some(m=>m.id===c.id)));
const pickLimit=computed(()=>CUSTOM_GROUP_LIMITS.members-(formGroup.value?.members.length??0));
function openGroupForm(groupId:string|null=null){showStickers.value=false;const g=groupId?social.value.groups.find(row=>row.id===groupId):undefined;
  groupForm.value={groupId,name:g?.name??'',picked:[],leaving:false};}
const manage=(op:GroupManageOp,groupId:string|null,name:string|null,memberIds:string[])=>act({type:'group_manage',op,groupId,name,memberIds});
async function createGroup(){const f=groupForm.value!,before=new Set(social.value.groups.map(g=>g.id));
  if(!await run(()=>manage('create',null,f.name.trim(),f.picked)))return;
  const made=social.value.groups.find(g=>!before.has(g.id));groupForm.value=null;if(made)selected.value='group:'+made.id;}
async function renameGroup(){const f=groupForm.value!;if(await run(()=>manage('rename',f.groupId,f.name.trim(),[])))groupForm.value=null;}
async function addMembers(){const f=groupForm.value!;if(await run(()=>manage('add',f.groupId,null,f.picked)))f.picked=[];}
const removeMember=(id:string)=>run(()=>manage('remove',groupForm.value!.groupId,null,[id]));
async function leaveGroup(){const f=groupForm.value!;if(await run(()=>manage('leave',f.groupId,null,[]))){groupForm.value=null;selected.value='';}}
function back(){if(showStickers.value){showStickers.value=false;return true;}if(groupForm.value){groupForm.value=null;return true;}if(editing.value){editing.value=false;return true;}if(selected.value){selected.value='';return true;}return false;}
defineExpose({back});
async function send(){const t=thread.value; if(!t?.send||typing.value)return;const id=t.id,text=drafts.value[id]; if(!text?.trim())return;const cmd=t.send(text);if(await run(()=>act(cmd)))drafts.value[id]='';}
const receiptIds=computed(()=>{const visible=new Set(rows.value.map(m=>m.id));const unread=thread.value?.id.startsWith('group:')?groupUnread(state.value):state.value.phone.filter(m=>!m.read);return unread.filter(m=>m.npcId===thread.value?.contactId&&visible.has(m.id)).map(m=>m.id);});
function markVisible(){if(!box.value?.isConnected || box.value.closest('[inert]') || box.value.ownerDocument.hidden || editing.value||!thread.value||!receiptIds.value.length)return;
 try{props.actions.readHandsetThread?.(binding,thread.value.contactId,receiptIds.value);}catch(e){error.value=e instanceof Error?e.message:'已读状态未保存';}}
watch([receiptIds,editing,box],markVisible,{flush:'post'});
watch(()=>[selected.value,rows.value.length,typing.value],()=>{void nextTick(()=>{if(box.value)box.value.scrollTop=box.value.scrollHeight;});},{immediate:true});
let doc:Document, facing:MutationObserver|undefined;const root=ref<HTMLElement>();
onMounted(()=>{doc=root.value!.ownerDocument;doc.addEventListener('visibilitychange',markVisible);
  const screen=root.value!.closest('[data-handset-screen]');if(screen){facing=new MutationObserver(markVisible);facing.observe(screen,{attributes:true,attributeFilter:['inert']});}markVisible();});
onBeforeUnmount(()=>{doc?.removeEventListener('visibilitychange',markVisible);facing?.disconnect();});
</script>
<template><div ref="root" class="hs-page ms" :class="{'ms-chat':thread&&!editing}"><p v-if="error" role="alert">{{error}} <button v-if="receiptIds.length" @click="markVisible">重试已读</button></p>
<form v-if="editing" class="hs-form hs-card" @submit.prevent="run(()=>{actions.savePhoneContact!(profile);editing=false})">
  <div class="ms-editor-head"><Avatar :name="profile.name||'新'"/><h3>人物名片</h3></div>
  <label>姓名<input v-model="profile.name" required maxlength="40"></label><label>形象<select v-model="profile.portraitId" :disabled="isCampusPortraitId(profile.portraitId)"><option v-if="isCampusPortraitId(profile.portraitId)" :value="profile.portraitId">专属立绘</option><option value="deepseek">形象一</option><option value="xiaoyang">形象二</option><option value="claude">形象三</option><option value="busin">下班职员</option><option value="elder">散步老人</option><option value="teene">休闲装青年</option><option value="woman">拎菜居民</option><option value="tsukinomori-short">月之森 · 短发</option><option value="tsukinomori-ponytail">月之森 · 马尾</option><option value="tsukinomori-medium">月之森 · 中长发</option></select></label><label>介绍<textarea v-model="profile.summary" rows="4" maxlength="500"/></label>
  <button type="button" :disabled="model.busy||working" @click="run(async()=>{profile.summary=await actions.generatePhoneIntro!(profile)})">写一段介绍</button><button class="hs-primary" :disabled="model.busy||working">保存名片</button></form>

<form v-else-if="groupForm" class="hs-form hs-card ms-group" @submit.prevent="formGroup?renameGroup():createGroup()">
  <div class="ms-editor-head"><Avatar :name="groupForm.name||'群'" :src="handsetGroupAvatar(groupForm.groupId??'',art.avatars)"/><h3>{{formGroup?'群聊设置':'发起群聊'}}</h3></div>
  <template v-if="!formGroup||formGroup.custom">
    <label>群名<input v-model="groupForm.name" required :maxlength="CUSTOM_GROUP_LIMITS.name" placeholder="给群起个名字"></label>
    <button v-if="formGroup" class="hs-primary" :disabled="model.busy||working||!groupForm.name.trim()||groupForm.name.trim()===formGroup.name">保存群名</button>
  </template>
  <section v-if="formGroup"><strong>群成员（{{formGroup.memberCount}}）</strong>
    <p v-for="m in formGroup.members" :key="m.id" class="ms-member"><span>{{m.name}}</span>
      <button v-if="formGroup.custom" type="button" class="hs-chip" :disabled="model.busy||working||formGroup.members.length<=1" @click="removeMember(m.id)">移出</button></p>
    <p v-if="!formGroup.custom" class="ms-hint">这个群的成员和群名由群里的人决定。</p></section>
  <section v-if="!formGroup||formGroup.custom"><strong>{{formGroup?'拉人进群':'选择联系人'}}</strong>
    <label v-for="c in groupCandidates" :key="c.id" class="ms-pick"><input v-model="groupForm.picked" type="checkbox" :value="c.id" :disabled="!groupForm.picked.includes(c.id)&&groupForm.picked.length>=pickLimit">{{c.name}}</label>
    <p v-if="!groupCandidates.length" class="ms-hint">没有可以拉进群的联系人。</p>
    <button v-if="formGroup" type="button" class="hs-primary" :disabled="model.busy||working||!groupForm.picked.length" @click="addMembers">拉进群</button>
    <button v-else class="hs-primary" :disabled="model.busy||working||!groupForm.name.trim()||groupForm.picked.length<CUSTOM_GROUP_LIMITS.minMembers">建群（已选 {{groupForm.picked.length}} 人）</button>
    <p v-if="!formGroup" class="ms-hint">至少选 {{CUSTOM_GROUP_LIMITS.minMembers}} 位联系人。</p></section>
  <section v-if="formGroup"><button v-if="!groupForm.leaving" type="button" class="hs-chip" @click="groupForm.leaving=true">退出群聊</button>
    <template v-else><p class="ms-hint">{{formGroup.custom?'退出后这个群会从列表里消失，聊天记录也不再显示。':'退出后要等群里的人再邀请你才能回来。'}}</p>
      <div class="ms-toolbar"><button type="button" class="hs-danger" :disabled="model.busy||working" @click="leaveGroup">确定退出</button><button type="button" class="hs-chip" @click="groupForm.leaving=false">取消</button></div></template></section>
</form>

<template v-else-if="thread">
  <header class="ms-head"><Avatar :name="thread.name" :src="avatarOf(thread)" :class="{'ms-avatar-sprite':usesFullSprite(thread)}"/><h3>{{thread.name}}</h3>
    <button v-if="state.contacts.some(c=>c.id===thread!.contactId)" class="hs-chip" @click="startEditor(thread.contactId)">编辑名片</button>
    <button v-if="currentGroup" class="hs-chip" @click="openGroupForm(currentGroup.id)">群设置</button></header>
  <div ref="box" class="hs-conversation" role="log">
    <template v-for="(r,i) in renderedRows" :key="r.id">
      <p v-if="divider(i)" class="ms-time">{{divider(i)}}</p>
      <article v-for="(part,index) in r.parts" :key="index" class="hs-bubble" :data-message-id="index===0?r.id:undefined"
        :data-message-part="index" :data-out="r.outgoing">
        <small v-if="index===0&&group&&!r.outgoing" class="ms-speaker">{{r.speaker}}</small>
        <img v-if="part.kind==='sticker'" class="ms-sticker" :src="groupStickerSource(part.id)" :alt="part.label" width="162" height="162">
        <p v-else>{{part.text}}</p>
        <template v-if="index===r.parts.length-1">
          <small class="ms-meta">{{minuteLabel(r.at)}}<template v-if="r.outgoing"> · {{r.receipt==='read'?'已读':'已送达'}}</template></small>
          <button v-for="scene in r.scenes" :key="scene.storyId" class="hs-chip" @click="run(()=>api.returnToStory({binding,storyId:scene.storyId}))">{{ group ? `查看${scene.viewpoint}的视角` : '查看对方视角' }}</button>
        </template>
      </article>
    </template>
    <article v-if="typing" class="hs-bubble ms-typing" role="status" aria-label="对方正在输入"><p><i/><i/><i/></p></article>
    <p v-if="!rows.length" class="hs-empty">暂无消息</p>
  </div>
  <form v-if="thread.send" class="ms-composer" @submit.prevent="send">
    <div class="ms-quick"><button type="button" class="hs-chip" :disabled="!latest||working||model.busy" @click="run(()=>api.retryReply(latest!.id))"><Glyph name="reply"/>让对方回复</button><button type="button" class="hs-chip" :disabled="working||model.busy" @click="run(()=>api.waitForRead({binding,revision:state.protagonists?.revision??0,now:gameMinute(state),minutes:5}))"><Glyph name="clock"/>等五分钟</button></div>
    <section v-if="showStickers" class="ms-sticker-picker" aria-label="表情包">
      <div class="ms-sticker-tabs" role="group" aria-label="选择表情包">
        <button v-for="pack in GROUP_STICKER_PACKS" :key="pack.id" type="button" class="hs-chip" :aria-pressed="stickerPack===pack.id" @click="chooseStickerPack(pack.id)">{{pack.name}}</button>
      </div>
      <div class="ms-sticker-tabs" role="group" aria-label="选择角色">
        <button v-for="set in selectedPack.sets" :key="set.id" type="button" class="hs-chip" :aria-pressed="stickerSet===set.id" @click="stickerSet=set.id">{{set.name}}</button>
      </div>
      <div class="ms-sticker-grid">
        <button v-for="sticker in selectedStickers.stickers" :key="sticker.id" type="button" :aria-label="'发送'+selectedStickers.name+' · '+sticker.label"
          :title="sticker.label" :disabled="typing||working||model.busy" @click="sendSticker(groupStickerToken(selectedStickers.name,sticker.label))">
          <img :src="groupStickerSource(sticker.id)" alt="" loading="lazy" width="162" height="162">
        </button>
      </div>
    </section>
    <div class="ms-input"><button class="ms-sticker-toggle" type="button" aria-label="表情包" title="表情包" :aria-expanded="showStickers" @click="showStickers=!showStickers"><Glyph name="sticker"/></button><textarea v-model="drafts[thread.id]" aria-label="消息" :placeholder="typing?'对方正在输入…':'发消息…'" :disabled="typing" maxlength="1000" rows="1"/><button class="ms-send" aria-label="发送" title="发送" :disabled="typing||working||model.busy||!drafts[thread.id]?.trim()"><Glyph name="send"/></button></div>
  </form>
</template>

<template v-else>
  <div class="ms-toolbar"><button class="hs-chip" @click="startEditor()"><Glyph name="plus"/>新建名片</button><button class="hs-chip" @click="openGroupForm()"><Glyph name="plus"/>发起群聊</button></div>
  <label class="hs-search"><Glyph name="search"/><input v-model="search" type="search" maxlength="40" aria-label="搜索联系人" placeholder="搜索联系人"></label>
  <article v-for="r in requests" :key="r.id" class="hs-card ms-record"><strong>{{r.name}}</strong><p>{{r.quote}}</p><div class="ms-toolbar"><button v-for="accept in [true,false]" :key="String(accept)" :class="accept?'hs-primary':''" @click="run(()=>act({type:'resolve_contact_request',id:r.id,accept}))">{{accept?'接受':'婉拒'}}</button></div></article>
  <div v-if="list.length" class="ms-list"><button v-for="row in list" :key="row.t.id" class="hs-row ms-row" :data-thread="row.t.id" @click="selected=row.t.id"><Avatar :name="row.t.name" :src="avatarOf(row.t)" :class="{'ms-avatar-sprite':usesFullSprite(row.t)}"/>
    <span class="ms-row-body"><strong>{{row.t.name}}</strong><span>{{row.preview}}</span></span>
    <span class="ms-row-side"><time>{{row.when}}</time><b v-if="unreadOf(row.t)" class="hs-badge">{{unreadOf(row.t)}}</b></span></button></div>
  <p v-else class="hs-empty">没有找到联系人。</p>
</template></div></template>

<style scoped>
.ms-avatar-sprite :deep(img){object-position:center top;transform:scale(1.55);transform-origin:center top}
</style>
