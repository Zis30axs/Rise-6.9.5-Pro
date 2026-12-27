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
import {handsetImage} from './handset-media';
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
const search = ref('');
const filters = ['全部', '未读', '群聊'] as const;
const filter = ref<typeof filters[number]>('全部');
const conversationIndex = computed(() => {
  const now = gameMinute(state.value);
  return threads.value.map(t => {
    const messages = threadBubbles(state.value,t);
    const last = messages.at(-1);
    return { t, messages, at:last?.at ?? -1, when:last ? whenLabel(last.at,now) : '' };
  }).sort((a,b) => b.at - a.at);
});
const list = computed(() => {
  const needle = search.value.trim().toLowerCase();
  return conversationIndex.value.flatMap(({t,messages,when}) => {
    const unread = unreadOf(t);
    const isGroup = t.id.startsWith('group:');
    if ((filter.value==='未读' && !unread) || (filter.value==='群聊' && !isGroup)) return [];
    const searchBody = !!needle && !t.name.toLowerCase().includes(needle);
    const message = searchBody ? [...messages].reverse().find(m => groupMessagePreview(m.text).toLowerCase().includes(needle))
      : messages.at(-1);
    if (searchBody && !message) return [];
    const draft = !searchBody && drafts.value[t.id]?.trim();
    const sender = message?.outgoing ? '我：' : isGroup && message ? message.speaker+'：' : '';
    const preview = draft || (message ? sender+groupMessagePreview(message.text) : '还没有消息');
    return [{ t, unread, draft, preview, matchId:searchBody ? message?.id : undefined, when:searchBody && message ? whenLabel(message.at, gameMinute(state.value)) : when }];
  });
});
const groupSpeakers = computed(() => new Map(social.value.messages.filter(m => m.channel==='group').map(m => [m.id,m.speakerId])));
const renderedRows = computed(() => rows.value.map(row => ({
  ...row, parts:phoneMessageBubbles(row.text), speakerAvatar:art.avatars[groupSpeakers.value.get(row.id) ?? ''],
})));
let inboxOffset = 0;
const hit = ref<string>();
function openThread(id:string, matchId?:string) {
  inboxOffset = root.value?.parentElement?.scrollTop ?? 0;
  hit.value = matchId;
  selected.value = id;
}
watch(selected,(id,previous) => {
  if (id || !previous) return;
  void nextTick(() => {
    const host = root.value;
    if (!host?.parentElement) return;
    host.parentElement.scrollTop = inboxOffset;
    const rows = host.querySelectorAll<HTMLButtonElement>('[data-thread]');
    Array.from(rows).find(row => row.dataset.thread === previous)?.focus({preventScroll:true});
  });
});
const group=computed(()=>!!thread.value?.id.startsWith('group:'));
const typingLabel=computed(()=>group.value?'有群成员正在输入':'对方正在输入');
const replyLabel=computed(()=>group.value?'让群成员回复':'让对方回复');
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
const groupCandidates=computed(()=>(social.value.groupContacts ?? social.value.contacts).filter(c=>!formGroup.value?.members.some(m=>m.id===c.id)));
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
watch([selected, () => rows.value.length, typing, box],([id],[previous])=>{
  void nextTick(() => {
    const pane=box.value;
    if (!pane) return;
    if (id!==previous && hit.value) {
      const match=pane.querySelector<HTMLElement>('[data-match]');
      if (match?.scrollIntoView) { match.scrollIntoView({block:'center'}); return; }
    }
    pane.scrollTop=pane.scrollHeight;
  });
},{ immediate:true, flush:'post' });
let doc:Document, facing:MutationObserver|undefined;const root=ref<HTMLElement>();
onMounted(()=>{doc=root.value!.ownerDocument;doc.addEventListener('visibilitychange',markVisible);
  const screen=root.value!.closest('[data-handset-screen]');if(screen){facing=new MutationObserver(markVisible);facing.observe(screen,{attributes:true,attributeFilter:['inert']});}markVisible();});
onBeforeUnmount(()=>{doc?.removeEventListener('visibilitychange',markVisible);facing?.disconnect();});
</script>
<template><div ref="root" class="hs-page ms" :class="{'ms-chat':thread&&!editing&&!groupForm,'ms-inbox':!thread&&!editing&&!groupForm}"><p v-if="error" role="alert">{{error}} <button v-if="receiptIds.length" @click="markVisible">重试已读</button></p>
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
  <header class="ms-head"><Avatar :name="thread.name" :src="avatarOf(thread)" :class="{'ms-avatar-sprite':usesFullSprite(thread)}"/><div class="ms-title"><h3>{{thread.name}}</h3><small v-if="typing">{{group ? typingLabel : '正在输入'}}…</small><small v-else-if="currentGroup">{{currentGroup.memberCount}} 位成员</small></div>
    <button v-if="state.contacts.some(c=>c.id===thread!.contactId)" class="hs-chip" @click="startEditor(thread.contactId)">编辑名片</button>
    <button v-if="currentGroup" class="hs-chip" @click="openGroupForm(currentGroup.id)">群设置</button></header>
  <div ref="box" class="hs-conversation" role="log">
    <template v-for="(r,i) in renderedRows" :key="r.id">
      <p v-if="divider(i)" class="ms-time">{{divider(i)}}</p>
      <article v-for="(part,index) in r.parts" :key="index" class="hs-bubble" :data-message-id="index===0?r.id:undefined"
        :data-match="r.id===hit||undefined" :data-message-part="index" :data-out="r.outgoing" :data-grouped="(group&&!r.outgoing)||undefined"
        :data-tail="index===r.parts.length-1||undefined">
        <Avatar v-if="group&&!r.outgoing&&index===0" class="ms-speaker-face" :name="r.speaker" :src="r.speakerAvatar"/>
        <small v-if="index===0&&group&&!r.outgoing" class="ms-speaker">{{r.speaker}}</small>
        <template v-if="part.kind==='sticker'">
          <img v-if="handsetImage(groupStickerSource(part.id))" class="ms-sticker" :src="groupStickerSource(part.id)" :alt="part.label" width="162" height="162">
          <span v-else class="ms-sticker-caption"><Glyph name="sticker"/>{{part.label}}</span>
        </template>
        <p v-else>{{part.text}}</p>
        <template v-if="index===r.parts.length-1">
          <small class="ms-meta">{{minuteLabel(r.at)}}<template v-if="r.outgoing"> · {{r.receipt==='read'?'已读':'已送达'}}</template></small>
          <button v-for="scene in r.scenes" :key="scene.storyId" class="hs-chip" @click="run(()=>api.returnToStory({binding,storyId:scene.storyId}))">{{ group ? `查看${scene.viewpoint}的视角` : '查看对方视角' }}</button>
        </template>
      </article>
    </template>
    <article v-if="typing" class="hs-bubble ms-typing" role="status" :aria-label="typingLabel"><p><i/><i/><i/></p></article>
    <p v-if="!rows.length" class="hs-empty">暂无消息</p>
  </div>
  <form v-if="thread.send" class="ms-composer" @submit.prevent="send">
    <div v-if="!showStickers" class="ms-quick"><button type="button" class="hs-chip" :disabled="!latest||working||model.busy" @click="run(()=>api.retryReply(latest!.id))"><Glyph name="reply"/>{{replyLabel}}</button><button type="button" class="hs-chip" :disabled="working||model.busy" @click="run(()=>api.waitForRead({binding,revision:state.protagonists?.revision??0,now:gameMinute(state),minutes:5}))"><Glyph name="clock"/>等五分钟</button></div>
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
          <img v-if="handsetImage(groupStickerSource(sticker.id))" :src="groupStickerSource(sticker.id)" alt="" loading="lazy" width="162" height="162">
          <span v-else class="ms-sticker-text">{{sticker.label}}</span>
        </button>
      </div>
    </section>
    <div class="ms-input"><button class="ms-sticker-toggle" type="button" aria-label="表情包" title="表情包" :aria-expanded="showStickers" @click="showStickers=!showStickers"><Glyph name="sticker"/></button><textarea v-model="drafts[thread.id]" aria-label="消息" :placeholder="typing?typingLabel+'…':group?'发到群聊':'发消息…'" :disabled="typing" maxlength="1000" rows="1"/><button class="ms-send" aria-label="发送" title="发送" :disabled="typing||working||model.busy||!drafts[thread.id]?.trim()"><Glyph name="send"/></button></div>
  </form>
</template>

<template v-else>
  <div class="ms-inbox-tools">
    <label class="hs-search"><Glyph name="search"/><input v-model="search" type="search" maxlength="80" aria-label="搜索联系人" placeholder="搜索联系人或消息"></label>
    <nav class="ms-new" aria-label="新建">
      <button type="button" @click="startEditor()" aria-label="新建名片" title="新建名片">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7.5" r="4"/><path d="M2 21v-1.5a7 6 0 0 1 14 0V21M19 6v7m-3.5-3.5h7"/></svg>
      </button>
      <button type="button" @click="openGroupForm()" aria-label="发起群聊" title="发起群聊">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M9 11.5 18 2.5a1.5 1.5 0 0 1 2.2 0l1.3 1.3a1.5 1.5 0 0 1 0 2.2l-9 9-4 1Z"/></svg>
      </button>
    </nav>
    <nav class="ms-filters" aria-label="筛选消息">
      <button v-for="name in filters" :key="name" type="button" :aria-pressed="filter===name" @click="filter=name">
        {{name}}<small v-if="name==='未读'&&model.phoneUnread">{{model.phoneUnread}}</small>
      </button>
    </nav>
  </div>
  <article v-for="r in requests" :key="r.id" class="hs-card ms-record"><strong>{{r.name}}</strong><p>{{r.quote}}</p><div class="ms-toolbar"><button v-for="accept in [true,false]" :key="String(accept)" :class="accept?'hs-primary':''" @click="run(()=>act({type:'resolve_contact_request',id:r.id,accept}))">{{accept?'接受':'婉拒'}}</button></div></article>
  <div v-if="list.length" class="ms-list">
    <button v-for="row in list" :key="row.t.id" type="button" class="hs-row ms-row" :data-thread="row.t.id" :data-unread="!!row.unread" @click="openThread(row.t.id,row.matchId)">
      <Avatar :name="row.t.name" :src="avatarOf(row.t)" :class="{'ms-avatar-sprite':usesFullSprite(row.t)}"/>
      <span class="ms-row-body">
        <span class="ms-topline">
          <strong>{{row.t.name}}</strong>
          <time>{{row.when}}</time><Glyph name="next"/>
        </span>
        <span class="ms-preview"><b v-if="row.draft">草稿：</b>{{row.preview}}</span>
      </span>
      <b v-if="row.unread" class="hs-badge" :aria-label="row.unread+' 条未读'">{{row.unread}}</b>
    </button>
  </div>
  <p v-else class="hs-empty">{{search.trim()?'没有找到匹配的联系人或消息。':filter==='未读'?'没有未读消息。':filter==='群聊'?'还没有加入群聊。':'没有找到联系人。'}}</p>
</template></div></template>
