<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import type {ProtagonistId} from '../../runtime/dual-protagonists';
import {art} from './art';
import {inspectedDeviceThreads,npcDeviceThreads,type PeekApp} from './peek-device';
import type {PeekLine} from './peek-draft';
import {phoneRequestId} from './request-id';
import {useHandset} from './session';
import PeekDevice from './PeekDevice.vue';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
const props=defineProps<{model:ShellModel;actions:ShellActions}>();const emit=defineEmits<{desktop:[]}>();
const {api,binding,owner,working,error,run}=useHandset(props),busy=computed(()=>working.value||props.model.busy);
const data=computed(()=>{void props.model.state;return api.read();}),shelf=computed(()=>{void props.model.state;return api.peek();});
const selected=ref(shelf.value.people[0]?.id),directoryOpen=ref(false),remoteId=ref<ProtagonistId>(),phone=ref<InstanceType<typeof PeekDevice>>();
const person=computed(()=>shelf.value.people.find(p=>p.id===selected.value)??shelf.value.people[0]);
type Section='messages'|'calendar'|'wallet'|'orders'|'chatgpt';
const section=ref<Section>('messages');
const view=computed(()=>{void props.model.state;if(!remoteId.value)return;try{return api.readInspected({binding,owner:remoteId.value,includeChatArchive:section.value==='chatgpt'});}catch{return;}});
const pages=computed(()=>remoteId.value?undefined:shelf.value.pages.find(p=>p.npcId===person.value?.id)?.pages);
const threads=computed(()=>view.value?inspectedDeviceThreads(view.value):!remoteId.value&&person.value?npcDeviceThreads(data.value,person.value,pages.value):[]);
const wallpaper=computed(()=>view.value?(view.value.appearance.wallpaper==='signature'?art.wallpapers[view.value.owner]:undefined):person.value?.contact?art.wallpapers[person.value.id]:undefined);
const identity=computed(()=>remoteId.value?'pro:'+remoteId.value:person.value?'npc:'+person.value.id:'');
const proposal=ref<{npcId:string;revision:number;requestId:string;lines:PeekLine[]}|null>(null);
let generation=0,threadTicket=0;
function leaveThread(){threadTicket++;proposal.value=null;}
function clear(){generation++;leaveThread();remoteId.value=undefined;section.value='messages';api.endInspection();error.value='';}
function directory(){clear();directoryOpen.value=true;}
function openNpc(id?:string){clear();selected.value=id??person.value?.id;directoryOpen.value=false;}
function cycle(){const list=shelf.value.people,i=list.findIndex(p=>p.id===person.value?.id);if(list.length)openNpc(list[(i+1)%list.length].id);}
function back(){if(proposal.value){leaveThread();return true;}if(phone.value?.back())return true;if(remoteId.value){directory();return true;}if(directoryOpen.value){openNpc();return true;}return false;}
defineExpose({back});
function putDown(){clear();emit('desktop');}
watch(()=>person.value?.id,()=>{if(!remoteId.value){generation++;leaveThread();}});
watch(view,v=>{if(!v&&remoteId.value){let reason='';try{reason=data.value.others.find(p=>p.id===remoteId.value)?.reason??'';}catch{/* The whole chat may already have closed. */}directory();error.value=reason||'请重新拿起这部手机。';}},{flush:'sync'});
onBeforeUnmount(clear);
function current(id:string,ticket:number){return ticket===generation && !directoryOpen.value && !remoteId.value && person.value?.id===id && data.value.binding===binding;}
async function look(keep:boolean){const id=person.value?.id;if(!id||remoteId.value||busy.value||!props.actions.draftPeekPages)return;
  const revision=data.value.revision,ticket=generation,requestId=phoneRequestId();leaveThread();
  await run(async()=>{try{const found=await props.actions.draftPeekPages!(id,keep);if(current(id,ticket))await api.act({binding,owner,revision,requestId,command:{type:'peek_pages_save',npcId:id,pages:found}});}catch(e){if(current(id,ticket))throw e;}});
}
async function draftChat(){const id=person.value?.id;if(!id||remoteId.value||!person.value?.contact||busy.value||!props.actions.draftPeekChat)return;
  const revision=data.value.revision,ticket=generation,thread=++threadTicket;proposal.value=null;
  await run(async()=>{try{const lines=await props.actions.draftPeekChat!(id);if(thread===threadTicket&&current(id,ticket)&&data.value.revision===revision)proposal.value={npcId:id,revision,requestId:phoneRequestId(),lines};}catch(e){if(thread===threadTicket&&current(id,ticket))throw e;}});
}
async function confirmChat(){const p=proposal.value;if(!p||remoteId.value||p.npcId!==person.value?.id)return;
  await run(async()=>{await api.act({binding,owner,revision:p.revision,requestId:p.requestId,command:{type:'peek_chat_append',npcId:p.npcId,lines:p.lines}});proposal.value=null;});
}
async function inspect(id:ProtagonistId,part:Section='messages'){
  const ticket=generation;
  return run(async()=>{await api.act({binding,revision:data.value.revision,requestId:phoneRequestId(),owner:id,command:{type:'inspect',section:part}});
    if(ticket!==generation)return;api.readInspected({binding,owner:id});section.value=part;remoteId.value=id;directoryOpen.value=false;});
}
async function authorize(app:PeekApp){const id=remoteId.value;if(!id)return !directoryOpen.value;
  const part=({messages:'messages',phone:'messages',cart:'orders',calendar:'calendar',settings:'wallet',chatgpt:'chatgpt'} as Partial<Record<PeekApp,Section>>)[app];
  if(part&&part!==section.value)return inspect(id,part);
  try{api.readInspected({binding,owner:id});return true;}catch{directory();error.value='无法继续查看这部手机。';return false;}
}
</script>
<template><div class="pk-shell" :data-peek-npc="!remoteId&&!directoryOpen?person?.id:undefined">
  <p v-if="error" role="alert" class="pk-alert">{{error}}</p>
  <div v-if="directoryOpen || (!view&&!person)" class="pk-directory hs-page"><header><button class="hs-back" aria-label="返回" @click="back()||putDown()"><Glyph name="back"/></button><h2>其他手机</h2><button class="hs-chip" @click="putDown">放回手机</button></header>
    <p v-if="!shelf.people.length" class="hs-empty">暂时没有可以查看的联系人手机。</p>
    <div v-else class="ms-list"><button v-for="p in shelf.people" :key="p.id" class="hs-row ms-row" @click="openNpc(p.id)"><Avatar :name="p.name" :src="art.avatars[p.id]"/><span class="ms-row-body"><strong>{{p.name}}的手机</strong></span><Glyph name="next"/></button></div>
    <h3>附近的设备</h3><div class="ms-list"><div v-for="p in data.others" :key="p.id" class="pk-nearby"><button class="hs-row ms-row" :disabled="!p.read||busy" @click="inspect(p.id)"><Avatar :name="p.name" :src="art.avatars[p.id]"/><span class="ms-row-body"><strong>{{p.name}}的手机</strong></span><Glyph name="next"/></button><small v-if="p.reason">{{p.reason}}</small></div></div></div>
  <PeekDevice v-else-if="view||(!remoteId&&person)" ref="phone" :key="identity" :identity="identity" :name="view?.name??person!.name" :wallpaper="wallpaper" :now="data.now" :date="data.calendarDate" :weather="data.weather" :device="view" :pages="pages" :threads="threads" :busy="busy" :can-cycle="!view&&shelf.people.length>1" :can-refresh="!view&&!!actions.draftPeekPages" :authorize="authorize" @directory="directory" @cycle="cycle" @put-down="putDown" @refresh="look" @leave-thread="leaveThread">
    <template #draft><button class="hs-chip pd-draft" :disabled="busy||!actions.draftPeekChat" @click="draftChat"><Glyph name="edit"/>续写双方短信</button><section v-if="proposal&&proposal.npcId===person?.id" class="pd-proposal"><h3>待发送的对话</h3><p v-for="(line,i) in proposal.lines" :key="i">{{line.speaker==='protagonist'?data.name:person?.name}}：{{line.text}}</p><button class="hs-primary" :disabled="busy" @click="confirmChat">确认发送这段对话</button><button @click="leaveThread">放弃</button></section></template>
  </PeekDevice>
</div></template>
