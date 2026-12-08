<script setup lang="ts">
import {computed,ref} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {activeProtagonist,gameMinute} from '../../runtime/protagonist-world';
import {TIKTOK_CLIPS,TIKTOK_MINUTES,TIKTOK_STRESS_RELIEF} from '../../runtime/handset-store';
const props=defineProps<{model:ShellModel;actions:ShellActions}>();
const owner=computed(()=>activeProtagonist(props.model.state));
const installed=computed(()=>props.model.state.protagonists?.devices[owner.value].tiktok);
const index=ref(0),feedback=ref('');
const clip=computed(() => TIKTOK_CLIPS[index.value]!);
const liked=computed(()=>installed.value?.liked.includes(clip.value.id)??false);
const busy=computed(()=>!!props.model.busy||!!props.model.switchingProtagonist);
function step(delta:number){index.value=(index.value+delta+TIKTOK_CLIPS.length)%TIKTOK_CLIPS.length;}
let touch:[number,number]|undefined;
function touchStart(e:TouchEvent){const point=e.touches[0];touch=point&&e.touches.length===1?[point.clientX,point.clientY]:undefined;}
function touchEnd(e:TouchEvent){const point=e.changedTouches[0];if(touch&&point){const dx=point.clientX-touch[0],dy=point.clientY-touch[1];if(Math.abs(dy)>42&&Math.abs(dy)>Math.abs(dx)*1.2)step(dy<0?1:-1);}touch=undefined;}
function act(operation:'watch'|'like'){
 if(busy.value)return;
 const before=gameMinute(props.model.state),stress=props.model.state.player.stress,wasLiked=liked.value;
 const common={type:'handset_store',owner:owner.value} as const;
 props.actions.dispatch(operation==='like'?{...common,operation,clipId:clip.value.id}:{...common,operation});
 let message='';
 if(operation==='watch'&&gameMinute(props.model.state)===before+TIKTOK_MINUTES){
   const change=props.model.state.player.stress-stress;
   const delta=change<0?`压力 −${-change}`:change>0?`压力 +${change}（含时间推进影响）`:'压力无变化';
   message=`已刷 ${TIKTOK_MINUTES} 分钟 · ${delta}`;step(1);
 } else if(operation==='like'&&liked.value!==wasLiked)message='';
 else message=props.model.notice||'当前无法完成操作，请稍后重试';
 feedback.value=message;
}
</script>

<template>
 <div v-if="installed" class="uc-as-feed">
  <article class="uc-as-clip" :style="{background:`radial-gradient(ellipse at 45% 30%, ${clip.colors[0]}, transparent 70%), ${clip.colors[1]}`}" @touchstart.passive="touchStart" @touchend.passive="touchEnd" @touchcancel="touch=undefined">
   <header class="uc-as-heading"><b>推荐</b><small>{{index+1}} / {{TIKTOK_CLIPS.length}}</small></header>
   <span class="uc-as-clip-art" aria-hidden="true">{{clip.art}}</span>
   <div class="uc-as-caption"><small>@{{clip.author}}</small><h2>{{clip.title}}</h2><p>{{clip.text}}</p></div>
   <button type="button" class="uc-as-like" :aria-pressed="liked" :disabled="busy" @click="act('like')">{{liked?'♥ 已赞':'♡ 点赞'}}</button>
  </article>
  <div class="uc-as-controls">
   <div class="uc-as-heading">
    <button type="button" class="uc-as-nav" @click="step(-1)">上一个</button>
    <small>上下滑动切换</small>
    <button type="button" class="uc-as-nav" @click="step(1)">下一个</button>
   </div>
   <button type="button" class="uc-as-watch" :disabled="busy" aria-describedby="uc-as-watch-cost" @click="act('watch')">刷 {{TIKTOK_MINUTES}} 分钟</button>
   <small id="uc-as-watch-cost">游戏时间 +{{TIKTOK_MINUTES}} 分钟 · 压力最多 −{{TIKTOK_STRESS_RELIEF}}</small>
   <p v-if="feedback" class="uc-as-feedback" role="status">{{feedback}}</p>
  </div>
 </div>
</template>
