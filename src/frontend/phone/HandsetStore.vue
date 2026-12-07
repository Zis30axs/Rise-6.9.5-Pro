<script setup lang="ts">
import {computed,ref} from 'vue';
import type {ShellActions,ShellModel} from '../types';
import {activeProtagonist,gameMinute} from '../../runtime/protagonist-world';
import {TIKTOK_CLIPS,TIKTOK_MINUTES,TIKTOK_STRESS_RELIEF,type HandsetStoreAction} from '../../runtime/handset-store';
import {storeIcon} from './store-icons';
const props=defineProps<{page:'appstore'|'tiktok';model:ShellModel;actions:ShellActions}>();
const emit=defineEmits<{open:[page:'appstore'|'tiktok']}>();
const owner=computed(()=>activeProtagonist(props.model.state));
const installed=computed(()=>props.model.state.protagonists?.devices[owner.value].tiktok);
const index=ref(0),confirmRemove=ref(false),feedback=ref('');
const clip=computed(() => TIKTOK_CLIPS[index.value]!);
const liked=computed(()=>installed.value?.liked.includes(clip.value.id)??false);
const busy=computed(()=>!!props.model.busy||!!props.model.switchingProtagonist);
function step(delta:number){index.value=(index.value+delta+TIKTOK_CLIPS.length)%TIKTOK_CLIPS.length;}
let touch:[number,number]|undefined;
function touchStart(e:TouchEvent){const point=e.touches[0];touch=point&&e.touches.length===1?[point.clientX,point.clientY]:undefined;}
function touchEnd(e:TouchEvent){const point=e.changedTouches[0];if(touch&&point){const dx=point.clientX-touch[0],dy=point.clientY-touch[1];if(Math.abs(dy)>42&&Math.abs(dy)>Math.abs(dx)*1.2)step(dy<0?1:-1);}touch=undefined;}
function act(operation:HandsetStoreAction['operation']){
 if(busy.value)return;
 const before=gameMinute(props.model.state),stress=props.model.state.player.stress,wasLiked=liked.value;
 const common={type:'handset_store',owner:owner.value} as const;
 props.actions.dispatch(operation==='like'?{...common,operation,clipId:clip.value.id}:{...common,operation});
 let message='';
 if(operation==='watch'&&gameMinute(props.model.state)===before+TIKTOK_MINUTES){
   const change=props.model.state.player.stress-stress;
   const delta=change<0?`压力 −${-change}`:change>0?`压力 +${change}（含时间推进影响）`:'压力无变化';
   message=`已刷 ${TIKTOK_MINUTES} 分钟 · ${delta}`;step(1);
 }else if(operation==='install'&&installed.value)message='已安装，桌面上也可以打开';
 else if(operation==='uninstall'&&!installed.value){confirmRemove.value=false;message='已卸载，桌面图标已移除';}
 else if(operation==='like'&&liked.value!==wasLiked)message='';
 else message=props.model.notice||'当前无法完成操作，请稍后重试';
 feedback.value=message;
}
</script>

<template>
 <div v-if="page==='appstore'" class="uc-as-store">
  <section class="uc-as-hero">
   <small>未读之城 · 应用商店</small>
   <h2>今天想装点什么？</h2>
   <p>装好的应用会出现在这部手机的桌面。</p>
  </section>
  <section class="uc-as-catalog">
   <div class="uc-as-heading"><h3>发现应用</h3><small>1 款</small></div>
   <article class="uc-as-listing">
    <div class="uc-as-row">
     <img :src="storeIcon('tiktok')" alt="">
     <div class="uc-as-name"><strong>TikTok</strong><span>娱乐 · 城市短视频</span></div>
     <button v-if="installed" type="button" class="uc-as-pill" @click="emit('open','tiktok')">打开</button>
     <button v-else type="button" class="uc-as-pill" :disabled="busy" @click="act('install')">获取</button>
    </div>
    <p>刷一会儿短视频，给自己放个小假。每次消耗 {{TIKTOK_MINUTES}} 游戏分钟，压力最多降低 {{TIKTOK_STRESS_RELIEF}} 点。</p>
   </article>
   <div class="uc-as-heading"><h3>已安装</h3><small>{{installed ? 1 : 0}} 款</small></div>
   <div v-if="installed" class="uc-as-row uc-as-listing">
    <span class="uc-as-name">TikTok</span>
    <button v-if="confirmRemove" type="button" class="uc-as-remove" :disabled="busy" @click="act('uninstall')">确认卸载</button>
    <button v-else type="button" class="uc-as-remove" :disabled="busy" @click="confirmRemove=true">卸载</button>
    <button v-if="confirmRemove" type="button" class="uc-as-cancel" @click="confirmRemove=false">取消</button>
   </div>
   <p v-else class="uc-as-empty">这部手机还没安装应用</p>
  </section>
  <p v-if="feedback" class="uc-as-feedback" role="status">{{feedback}}</p>
 </div>
 <div v-else-if="installed" class="uc-as-feed">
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
 <div v-else class="uc-as-store"><p>这部手机还没安装 TikTok。</p><button type="button" class="uc-as-pill" @click="emit('open','appstore')">打开 App Store</button></div>
</template>

<style scoped>
.uc-as-store,.uc-as-feed{box-sizing:border-box;min-height:100%;background:var(--hs-bg);color:var(--hs-fg);padding:12px 14px 18px}
.uc-as-store :is(h2,h3,p),.uc-as-feed :is(h2,p){margin:0;letter-spacing:normal}
.uc-as-hero{display:grid;gap:8px;padding:16px 15px;border-radius:17px;background:radial-gradient(ellipse at 100% 0%,#377ddb,transparent 60%),linear-gradient(150deg,#203775,#172443);color:white}
.uc-as-hero h2{font-size:22px;line-height:1.18;color:inherit}
.uc-as-hero :is(small,p){color:#e2edff;font-size:13px;line-height:1.45}
.uc-as-catalog{display:grid;gap:9px;margin-top:15px}
.uc-as-heading,.uc-as-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.uc-as-heading h3{font-size:16px;color:var(--hs-fg)}
.uc-as-heading small,.uc-as-empty{font-size:13px;color:var(--hs-muted)}
.uc-as-listing{padding:10px;background:var(--hs-card);border:1px solid var(--hs-line);border-radius:13px}
.uc-as-row img{width:42px;height:42px;flex:none;border-radius:10px}
.uc-as-name{flex:1;min-width:0;display:grid;line-height:1.35}
.uc-as-name span,.uc-as-listing p{font-size:13px;color:var(--hs-muted)}
.uc-as-listing p{margin-top:8px;line-height:1.45}
button{font-family:inherit;cursor:pointer;border:0;line-height:1.15}
button:focus-visible{outline:2px solid var(--hs-accent);outline-offset:2px}
button:disabled{opacity:.55;cursor:default}
.uc-as-pill{background:#1662d0;border-radius:99px;color:white;font-size:14px;font-weight:700;padding:0 12px;min-height:40px;flex:none}
.uc-as-remove,.uc-as-cancel{background:none;color:var(--hs-danger);font-size:13px;min-height:38px;padding:0 5px}
.uc-as-cancel{color:var(--hs-muted)}
.uc-as-feed{display:flex;flex-direction:column;gap:8px;padding:8px}
.uc-as-clip{position:relative;isolation:isolate;display:flex;flex:1;flex-direction:column;justify-content:space-between;min-height:216px;overflow:hidden;color:white;border-radius:14px;padding:11px;touch-action:pan-x}
.uc-as-clip>*{z-index:1}
.uc-as-clip .uc-as-heading small{color:white;border-radius:30px;background:#100b2566;padding:3px 7px}
.uc-as-clip-art{position:absolute;inset:18% 0 auto;text-align:center;font-size:clamp(48px,14vw,84px);opacity:.88;pointer-events:none}
.uc-as-caption{width:calc(100% - 47px);margin-top:80px;text-shadow:0 1px 3px #0009}
.uc-as-caption h2{font-size:17px;color:inherit;line-height:1.2;margin:3px 0 4px}
.uc-as-caption p{font-size:13px;line-height:1.35;color:white}
.uc-as-like{position:absolute;right:6px;bottom:10px;background:#171322a5;color:white;border-radius:7px;padding:3px 5px;max-width:46px;min-height:38px;font-size:12px}
.uc-as-like[aria-pressed=true]{color:#ff9bb0}
.uc-as-controls{display:grid;gap:5px;text-align:center}
.uc-as-controls small{color:var(--hs-muted);font-size:12px}
.uc-as-nav{background:var(--hs-fill);color:var(--hs-fg);border-radius:6px;font-size:13px;min-height:36px;padding:4px 7px}
.uc-as-watch{background:var(--hs-accent);color:var(--hs-accent-ink);font-size:15px;font-weight:700;min-height:42px;border-radius:8px}
p.uc-as-feedback{padding:5px;color:var(--hs-ok);font-size:13px;line-height:1.4}
</style>
