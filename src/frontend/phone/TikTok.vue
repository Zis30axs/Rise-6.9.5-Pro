<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from '../types';
import { activeProtagonist, gameMinute } from '../../runtime/protagonist-world';
import { TIKTOK_CLIPS, TIKTOK_MINUTES, type TikTokClipId } from '../../runtime/handset-store';
import { onlineImageCandidates, selectOnlineImage } from './online-image-search';
import Glyph from './Glyph.vue';
import XitterIcon from './XitterIcon.vue';

const props = defineProps<{model:ShellModel; actions:ShellActions}>();
const emit = defineEmits<{back:[]}>();
const films = import.meta.glob<string>('../../../assets/app-store/clips/*.mp4',{ eager:true, query:'?inline', import:'default' });
const posters = import.meta.glob<string>('../../../assets/app-store/clips/*.webp',{ eager:true, query:'?inline', import:'default' });
function media(id:TikTokClipId, kind:'mp4'|'webp') {
  return (kind === 'mp4' ? films : posters)['../../../assets/app-store/clips/' + id + '.' + kind];
}
const owner = computed(()=>activeProtagonist(props.model.state));
const installed = computed(()=>props.model.state.protagonists?.devices[owner.value].tiktok);
const channel = ref<'推荐'|'校园'>('推荐');
const index = ref(0), feedback = ref(''), pending = ref(false), paused = ref(false);
const video = ref<HTMLVideoElement>();
const builtins = TIKTOK_CLIPS.map(row=>({...row,footage:row.id,imageSearch:''}));
const clips = computed(()=>{
  const extra = (installed.value?.feed ?? []).map(row=>({...row,place:'',campus:/校园|学校|大学|社团|教学楼|教室|下课|排练/.test(row.title+row.text)}));
  const all = [...builtins,...extra];
  return channel.value === '推荐' ? all : all.filter(row=>row.campus);
});
const clip = computed(()=>clips.value[Math.min(index.value,clips.value.length-1)]!);
const atEnd = computed(()=>index.value >= clips.value.length-1);
const liked = computed(()=>installed.value?.liked.includes(clip.value.id) ?? false);
const busy = computed(()=>pending.value || props.model.busy || props.model.switchingProtagonist);
const photo = ref<string>(), photoReady = ref(false);
let alternatives:string[] = [];
let alive = true;
onBeforeUnmount(()=>{alive=false;});
watch(()=>clip.value.id, (_id,_previous,onCleanup)=>{
  paused.value=false; photo.value=undefined; photoReady.value=false; alternatives=[];
  const {id,imageSearch} = clip.value;
  if (!imageSearch) return;
  let stale=false;
  onCleanup(()=>{stale=true;});
  void onlineImageCandidates(imageSearch).then(urls=>{
    if (stale) return;
    const chosen=selectOnlineImage(urls,id);
    alternatives=urls.filter(url=>url!==chosen);
    photo.value=chosen;
  }).catch(()=>{});
},{immediate:true});
function changeChannel(next:'推荐'|'校园') {
  if (channel.value===next || pending.value) return;
  channel.value=next; index.value=0; feedback.value='';
}
function step(delta:number) {
  if (pending.value) return;
  const next=Math.min(clips.value.length-1,Math.max(0,index.value+delta));
  if (next!==index.value) { index.value=next; feedback.value=''; }
}
let touch:{x:number;y:number}|undefined, wheelAt=0;
function touchStart(e:TouchEvent) {
  const p=e.touches[0]; touch=p && e.touches.length===1 ? {x:p.clientX,y:p.clientY} : undefined;
}
function touchEnd(e:TouchEvent) {
  const p=e.changedTouches[0];
  if(touch && p) {
    const dx=p.clientX-touch.x, dy=p.clientY-touch.y;
    if (Math.abs(dy)>36 && Math.abs(dy)>Math.abs(dx)*1.2) step(dy<0?1:-1);
  }
  touch=undefined;
}
function wheel(e:WheelEvent) {
  if (Math.abs(e.deltaY)<14 || Math.abs(e.deltaY)<Math.abs(e.deltaX) || Date.now()-wheelAt<450) return;
  wheelAt=Date.now();step(e.deltaY>0?1:-1);
}
async function togglePlayback() {
  if (photoReady.value) {paused.value=!paused.value;return;}
  const player=video.value;
  if (!player) return;
  if (!player.paused) player.pause();
  else {try {await player.play();} catch {feedback.value='暂时无法播放这条短片。';}}
}
async function refresh() {
  if (busy.value || !atEnd.value) return;
  feedback.value='';
  if (!props.actions.requestTikTokFeed) {feedback.value='请在已连接模型的角色卡中刷新推荐。';return;}
  const requestedOwner=owner.value;
  pending.value=true;
  try {
    const feed=await props.actions.requestTikTokFeed();
    if (!alive || owner.value!==requestedOwner || !installed.value) return;
    if (!feed.length) {feedback.value='暂时没有新的推荐。';return;}
    props.actions.dispatch({type:'handset_store',owner:requestedOwner,operation:'refresh_feed',feed});
    if (props.model.notice) {feedback.value=props.model.notice;return;}
    channel.value='推荐'; index.value=builtins.length;
  } catch(e) { if (alive) feedback.value=e instanceof Error?e.message:'暂时无法刷新推荐。'; }
  finally {pending.value=false;}
}
function like() {
  if (busy.value) return;
  props.actions.dispatch({type:'handset_store',owner:owner.value,operation:'like',clipId:clip.value.id});
  feedback.value=props.model.notice||'';
}
function watchFiveMinutes() {
  if (busy.value) return;
  const before=gameMinute(props.model.state), stress=props.model.state.player.stress;
  props.actions.dispatch({type:'handset_store',owner:owner.value,operation:'watch'});
  if (gameMinute(props.model.state)!==before+TIKTOK_MINUTES) {feedback.value=props.model.notice||'当前无法继续观看。'; return;}
  step(1);
  const delta=props.model.state.player.stress-stress;
  feedback.value='已刷 '+TIKTOK_MINUTES+' 分钟 · '+(delta<0?'压力 −'+(-delta):delta>0?'压力 +'+delta:'压力无变化');
}
</script>

<template>
  <article v-if="installed" class="uc-short-feed" tabindex="0" aria-label="短视频"
    @touchstart.passive="touchStart" @touchend.passive="touchEnd" @touchcancel="touch=undefined"
    @wheel.prevent="wheel" @keydown.up.prevent="step(-1)" @keydown.down.prevent="step(1)">
    <video v-if="!photoReady" :key="clip.id" ref="video" class="uc-film" :src="media(clip.footage,'mp4')" :poster="media(clip.footage,'webp')" autoplay loop muted playsinline preload="auto"
      @play="paused=false" @pause="paused=true"></video>
    <img v-if="photo" :key="clip.id+photo" class="uc-film uc-film-photo" :class="{ready:photoReady,paused}" :src="photo"
      alt="" referrerpolicy="no-referrer" decoding="async" @load="photoReady=true" @error="photoReady=false;photo=alternatives.shift()">
    <button class="uc-film-surface" :aria-label="paused?'播放':'暂停'" @click="togglePlayback"><span v-if="paused">▷</span></button>
    <header class="uc-film-head">
      <button class="uc-film-back" aria-label="返回" @click="emit('back')"><Glyph name="back"/></button>
      <nav aria-label="短视频频道"><button v-for="tab in (['校园','推荐'] as const)" :key="tab" :aria-pressed="channel===tab" @click="changeChannel(tab)">{{tab}}</button></nav>
      <small>{{index+1}} / {{clips.length}}</small>
    </header>
    <aside class="uc-film-rail">
      <img class="uc-film-avatar" :src="media(clip.footage,'webp')" :alt="clip.author">
      <button :aria-label="liked?'取消喜欢':'喜欢'" :aria-pressed="liked" :disabled="busy" @click="like"><XitterIcon name="heart"/><small>{{liked?'已喜欢':'喜欢'}}</small></button>
      <button v-if="index>0" aria-label="上一条" :disabled="pending" @click="step(-1)"><Glyph name="up"/><small>上一条</small></button>
      <button v-if="!atEnd" aria-label="下一条" :disabled="pending" @click="step(1)"><Glyph class="uc-film-down" name="up"/><small>下一条</small></button>
    </aside>
    <section class="uc-film-caption" :key="clip.id">
      <span v-if="clip.place" class="uc-film-location"><Glyph name="pin"/>{{clip.place}}</span>
      <strong>@{{clip.author}}</strong><h2>{{clip.title}}</h2><p>{{clip.text}}</p>
      <div class="uc-film-actions">
        <button :disabled="busy" title="推进 5 分钟游戏时间" @click="watchFiveMinutes"><Glyph name="clock"/>刷 {{TIKTOK_MINUTES}} 分钟</button>
        <button v-if="atEnd" class="uc-film-refresh" :disabled="busy" @click="refresh"><XitterIcon name="refresh"/>{{pending?'刷新中…':'刷新推荐'}}</button>
      </div>
    </section>
    <output v-if="feedback" class="uc-film-feedback" role="status">{{feedback}}</output>
  </article>
</template>
