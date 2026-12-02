<script setup lang="ts">
import {computed,ref} from 'vue';
import {livehousePhoneView,musicRoleNames,musicRolesLabel,type MusicRole,type BandInvitation} from '../../runtime/livehouse';
import type {ShellActions,ShellModel} from '../types';
import {minuteLabel,useHandset} from './session';
const props=defineProps<{model:ShellModel;actions:ShellActions}>();
const {api,owner,state,act,run,working,error}=useHandset(props);
const music=computed(()=>livehousePhoneView(state.value,owner));
const band=ref(''),invitee=ref(''),role=ref<MusicRole|''>('');
const inviteStatus:Record<BandInvitation['status'],string>={pending:'等待回复',accepted:'已同意并入队',declined:'已婉拒',later:'暂缓',cancelled:'邀请已失效'};
const inviteTone:Record<BandInvitation['status'],string>={pending:'warn',accepted:'ok',declined:'danger',later:'warn',cancelled:'muted'};
function sendBandInvite(){const part=role.value;if(!part||!band.value||!invitee.value)return;return run(()=>act({type:'band_invite',bandId:band.value,contactId:invitee.value,role:part}));}
</script>
<template><div class="hs-page ms"><p v-if="error" role="alert">{{error}}</p>
<template v-if="music.canManage">
  <article v-for="b in music.bands" :key="b.id" class="hs-card ms-band"><strong>{{b.name}}</strong><p>队长：{{b.leaderName}}</p>
    <details v-for="m in b.members" :key="m.personId"><summary>{{m.name}} · {{musicRolesLabel(m.roles)}}</summary>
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
<p v-else class="hs-empty">还没有加入乐队。</p>
</div></template>
