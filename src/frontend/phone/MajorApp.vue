<script setup lang="ts">
import {computed,ref,toRaw} from 'vue';
import {getAcademicMajor,getAcademicProgress,getAcademicSubjectById,getAcademicTimetable} from '../../runtime/academics';
import {courseStanding} from '../../runtime/university-coursework';
import {universityTeachingDay} from '../../runtime/university-term';
import {gameWeekday} from '../../runtime/game-calendar';
import {getLocationStatus,locationServiceCatalog} from '../../runtime/location-services';
import {currentLawCase,lawOwner,LAW_OFFICE_ID} from '../../runtime/law-career';
import {livehousePhoneView} from '../../runtime/livehouse';
import {activeProtagonist,enableProtagonists} from '../../runtime/protagonist-world';
import {appiePayBalance} from '../../runtime/dual-protagonists';
import {resolveWeather,weatherNarrative} from '../../runtime/weather';
import {formatGameNumber} from '../format-game-number';
import type {ShellActions,ShellModel} from '../types';
import {colorScheme,compoundGrowth,evaluateExpression,majorIdForApp,tempoTable,textStats} from './major-tools';
import Bands from './Bands.vue';
import CodeTerminal from './CodeTerminal.vue';
const props=defineProps<{model:ShellModel;actions:ShellActions;app:string}>();
const state=computed(()=>props.model.state.protagonists?props.model.state:enableProtagonists(toRaw(props.model.state)));
const owner=computed(()=>activeProtagonist(props.model.state));
const majorId=computed(()=>majorIdForApp(props.app));
// Course parts appear only for the protagonist's own saved major; the band part follows the band rule.
const studying=computed(()=>!!majorId.value && state.value.academics?.majorId===majorId.value);
const major=computed(()=>studying.value?getAcademicMajor(majorId.value!):null);
const band=computed(()=>props.app==='music' && livehousePhoneView(state.value,owner.value).canManage);
const today=computed(()=>gameWeekday(state.value.clock.day));
const lessons=computed(()=>major.value?getAcademicTimetable(major.value.id):[]);
const lecturesStarted=computed(()=>universityTeachingDay(state.value.clock.day));
const transcript=computed(()=>state.value.academics && courseStanding(state.value.academics,state.value.clock.day));
const progress=computed(()=>major.value?major.value.subjects.map(s=>getAcademicProgress(state.value.academics,s.id)).filter(p=>!!p):[]);
const progressRows=computed(()=>progress.value.filter((p):p is NonNullable<typeof p>=>!!p));
/** Runs a tool and keeps its message instead of throwing into the page. */
function attempt<T>(work:()=>T):{ok:T|null;error:string}{try{return {ok:work(),error:''};}catch(e){return {ok:null,error:e instanceof Error?e.message:'无法计算'};}}
const yen=(n:number)=>'¥'+formatGameNumber(Math.round(n));
const status=(id:string)=>getLocationStatus(id,state.value.clock);

// 法学
const law=computed(()=>lawOwner(state.value)), lawCase=computed(()=>currentLawCase(state.value));
// 专业兼职：只列本专业的工作，到地点现场开工
const jobRows=computed(()=>major.value?locationServiceCatalog.filter(s=>s.majorId===major.value!.id).map(s=>{
  const where=status(s.locationIds[0]!), req=s.requiredSubject;
  const have=req?Math.floor(state.value.academics?.subjects.find(r=>r.subjectId===req.id)?.points??0):0;
  return {id:s.id,label:s.label,place:where?.label??'',status:where?.statusLabel??'',hours:where?.hoursLabel??'',pay:yen(s.payout??0),minutes:s.minutes,
    requirement:req?`${getAcademicSubjectById(req.id)?.name??''} ${formatGameNumber(have)}/${req.points} 学习点`:'',ready:!req||have>=req.points};
}):[]);
// 经济
const balance=computed(()=>state.value.protagonists?appiePayBalance(state.value.protagonists.accounts,owner.value)/100:null);
const spent=computed(()=>(state.value.protagonists?.orders??[]).filter(o=>o.owner===owner.value&&o.status!=='cancelled').reduce((sum,o)=>sum+o.totalCents,0)/100);
const principal=ref(10000),rate=ref(3),years=ref(5);
const growth=computed(()=>attempt(()=>compoundGrowth(principal.value,rate.value,years.value)));
// 设计
const swatch=ref('#7A9CC6');
const scheme=computed(()=>attempt(()=>colorScheme(swatch.value)));
// 汉语言
const draft=ref(''),draftStats=computed(()=>textStats(draft.value));
// 数学
const expr=ref(''),history=ref<{expr:string;value:string}[]>([]),calcError=ref('');
function calculate(){calcError.value='';try{const value=evaluateExpression(expr.value);history.value=[{expr:expr.value,value:String(value)},...history.value].slice(0,8);expr.value=String(value);}catch(e){calcError.value=(e as Error).message;}}
// 心理
const player=computed(()=>state.value.player);
const meters=computed(()=>[
  {name:'精力',value:player.value.energy,good:true},{name:'精神',value:player.value.morale,good:true},
  {name:'压力',value:player.value.stress,good:false},{name:'健康',value:player.value.health,good:true}]);
const mood=computed(()=>player.value.stress>=70?'压力已经很高。先停下手头的事，休息、散步或找信得过的人聊聊。':player.value.energy<=25?'精力见底了，比起硬撑，先吃点东西、睡一觉更有用。':player.value.morale<=30?'心情有些低落，做点让自己放松的小事会有帮助。':'状态平稳，适合安排需要专注的事。');
// 生物
const weather=computed(()=>weatherNarrative(resolveWeather(state.value)));
const fieldSpots=['asukayama','aquarium','takao-mountain','city-park'];
// 音乐
const bpm=ref(120),tempo=computed(()=>attempt(()=>tempoTable(bpm.value)));
</script>
<template><div class="hs-page mj" :class="{'ct-page':studying && app==='code'}" :data-major-app="app">
<CodeTerminal v-if="major && app==='code'" :major="major" :lessons="lessons" :today="today" :started="lecturesStarted" :progress="progressRows" :jobs="jobRows" :credits="transcript?.credits" />
<template v-else-if="major">
  <section class="hs-card mj-head"><small>星见丘大学 · 主修</small><strong>{{major.name}}</strong><p>{{major.description}}</p></section>
  <h3>本周课表</h3>
  <p v-if="!lecturesStarted" class="hs-empty">今天没有常规课。</p>
  <div class="ms-list mj-list"><div v-for="l in lessons" :key="l.id" class="mj-row" :data-today="lecturesStarted && l.weekday===today||undefined"><b>{{l.weekdayLabel}}</b><span>{{l.start}}–{{l.end}} · {{l.subjectName}}</span><small>{{l.locationName}}</small></div></div>
  <h3>课程进度 · {{transcript?.credits ?? 0}} 学分</h3>
  <article v-for="p in progress" :key="p!.subject.id" class="hs-card mj-course"><header><strong>{{p!.subject.name}}</strong><span class="hs-tag">{{p!.stageLabel}}</span></header>
    <div class="mj-track" role="progressbar" :aria-label="p!.subject.name+'阶段进度'" :aria-valuenow="p!.percent" aria-valuemin="0" aria-valuemax="100"><span :style="{width:p!.percent+'%'}"></span></div>
    <p>{{formatGameNumber(p!.points)}} 学习点<template v-if="p!.nextTarget!==null"> / 下一阶段 {{p!.nextTarget}}</template> · {{p!.goal}}</p></article>
  <template v-if="jobRows.length"><h3>专业兼职</h3>
    <div class="ms-list mj-list"><div v-for="j in jobRows" :key="j.id" class="mj-row" :data-major-job="j.id"><b>{{j.label}}</b><span>{{j.place}} · {{j.status}} · {{j.hours}}</span><small>{{j.pay}} · {{j.minutes}} 分钟<template v-if="j.requirement"> · {{j.ready?'已达到':'需要'}} {{j.requirement}}</template></small></div></div>
    <p class="mj-note">到工作地点现场开工，整班做完后发工资。</p></template>
</template>

<template v-if="studying && app==='law'">
  <h3>律所实务</h3>
  <section class="hs-card mj-facts"><p><span>枫庭律师事务所</span><b>{{status(LAW_OFFICE_ID)?.statusLabel}} · {{status(LAW_OFFICE_ID)?.hoursLabel}}</b></p>
    <p><span>当前案件</span><b>{{lawCase?.title ?? '暂无'}}</b></p><p><span>已结案件</span><b>{{law.completedCaseIds.length}} 件</b></p>
    <p><span>办案经验</span><b>{{formatGameNumber(law.experience)}}</b></p><p><span>累计报酬</span><b>{{yen(law.totalPayout)}}</b></p></section>
  <p class="mj-note">学习进度不等于律师执业资格；实务案件到律所接待区办理。</p>
</template>

<template v-else-if="studying && app==='econ'">
  <h3>我的账本</h3>
  <section class="hs-card mj-facts"><p><span>Appie Pay 余额</span><b>{{balance===null?'—':yen(balance)}}</b></p><p><span>手机订单累计支出</span><b>{{yen(spent)}}</b></p></section>
  <h3>复利计算</h3>
  <div class="hs-form hs-card"><label>本金（日元）<input v-model.number="principal" type="number" min="0" step="1000"></label><label>年利率（%）<input v-model.number="rate" type="number" step="0.1"></label><label>年数<input v-model.number="years" type="number" min="0" max="100"></label>
    <p v-if="growth.error" role="alert">{{growth.error}}</p>
    <div v-else-if="growth.ok" class="mj-facts"><p><span>到期本息</span><b>{{yen(growth.ok.total)}}</b></p><p><span>收益</span><b>{{yen(growth.ok.gain)}}</b></p></div></div>
</template>

<template v-else-if="studying && app==='design'">
  <h3>配色助手</h3>
  <div class="hs-form hs-card"><label>基准色<span class="mj-color"><input v-model="swatch" type="color" aria-label="选择基准色"><input v-model="swatch" maxlength="7" aria-label="基准色色值"></span></label>
    <p v-if="scheme.error" role="alert">{{scheme.error}}</p>
    <template v-else-if="scheme.ok"><div v-for="row in scheme.ok" :key="row.name" class="mj-swatches"><small>{{row.name}}</small><span v-for="(c,i) in row.colors" :key="i" :style="{background:c}" :title="c">{{c}}</span></div></template></div>
</template>

<template v-else-if="studying && app==='lit'">
  <h3>写作稿纸</h3>
  <div class="hs-form hs-card"><label>草稿<textarea v-model="draft" rows="8" maxlength="20000" placeholder="写下读书笔记、作业或随笔…"/></label>
    <div class="mj-facts"><p><span>汉字</span><b>{{draftStats.han}}</b></p><p><span>标点</span><b>{{draftStats.punctuation}}</b></p><p><span>段落</span><b>{{draftStats.paragraphs}}</b></p><p><span>约需阅读</span><b>{{draftStats.minutes}} 分钟</b></p></div></div>
  <p class="mj-note">稿纸只在这次打开手机时保留，不写进存档。</p>
</template>

<template v-else-if="studying && app==='math'">
  <h3>计算器</h3>
  <form class="hs-form hs-card" @submit.prevent="calculate"><label>算式<input v-model="expr" maxlength="200" placeholder="例如 sqrt(2)^2 + sin(30)" inputmode="text"></label>
    <p v-if="calcError" role="alert">{{calcError}}</p><button class="hs-primary">计算</button>
    <p class="mj-note">支持 + − × ÷ ^ %、括号、sqrt sin cos tan（角度制）ln log abs，以及 pi、e。</p></form>
  <div v-if="history.length" class="ms-list mj-list"><div v-for="(h,i) in history" :key="i" class="mj-row"><span>{{h.expr}}</span><b>= {{h.value}}</b></div></div>
</template>

<template v-else-if="studying && app==='psych'">
  <h3>状态自检</h3>
  <section class="hs-card mj-meters"><div v-for="m in meters" :key="m.name"><span>{{m.name}}</span><div class="mj-track" :data-tone="m.good?(m.value<30?'warn':'ok'):(m.value>=70?'danger':'ok')"><span :style="{width:Math.max(0,Math.min(100,m.value))+'%'}"></span></div><b>{{formatGameNumber(Math.round(m.value))}}</b></div></section>
  <p class="mj-note">{{mood}}</p>
  <h3>呼吸练习</h3><section class="hs-card"><p>吸气 4 秒，屏住 4 秒，呼气 6 秒，重复五轮。紧张时用来让自己慢下来。</p></section>
</template>

<template v-else-if="studying && app==='bio'">
  <h3>今日观察</h3>
  <section class="hs-card mj-facts"><p><span>天气</span><b>{{weather.icon}} {{weather.label}}</b></p><p class="mj-wide">{{weather.summary}}</p></section>
  <h3>观察地点</h3>
  <div class="ms-list mj-list"><div v-for="id in fieldSpots" :key="id" class="mj-row"><b>{{status(id)?.label}}</b><span>{{status(id)?.statusLabel}} · {{status(id)?.hoursLabel}}</span></div></div>
</template>

<template v-if="app==='music'">
  <template v-if="studying"><h3>速度换算</h3>
    <div class="hs-form hs-card"><label>速度（BPM）<input v-model.number="bpm" type="number" min="20" max="300"></label>
      <p v-if="tempo.error" role="alert">{{tempo.error}}</p>
      <div v-else-if="tempo.ok" class="mj-facts"><p v-for="row in tempo.ok" :key="row.name"><span>{{row.name}}</span><b>{{row.ms}} 毫秒</b></p></div></div></template>
  <template v-if="band"><h3>我的乐队</h3><Bands :model="model" :actions="actions"/></template>
</template>
<p v-if="!major && !band" class="hs-empty">这个应用跟着主修专业走，当前专业用不上它。</p>
</div></template>
