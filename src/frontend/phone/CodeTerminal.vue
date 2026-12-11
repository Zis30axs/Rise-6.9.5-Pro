<script setup lang="ts">
import {computed,nextTick,ref,useId,watch} from 'vue';
import type {AcademicMajor,getAcademicProgress,getAcademicTimetable} from '../../runtime/academics';
import {formatGameNumber} from '../format-game-number';
import {convertBase} from './major-tools';
import {blockBar,completeCommand,effortLevels,effortSpin,nextEffort,parseEffort,parseTerminalLine,terminalCommands,type EffortLevel} from './code-terminal';

type Progress=NonNullable<ReturnType<typeof getAcademicProgress>>;
type Lesson=ReturnType<typeof getAcademicTimetable>[number];
interface Job{id:string;label:string;place:string;status:string;hours:string;pay:string;minutes:number;requirement:string;ready:boolean}
const props=defineProps<{major:AcademicMajor;lessons:Lesson[];today:number;started:boolean;credits?:number;progress:Progress[];jobs:Job[]}>();

type Tone='cmd'|'out'|'dim'|'ok'|'err'|'accent';
interface Line{id:number;tone:Tone;text:string}
let seq=0;
const log=ref<Line[]>([]);
const input=ref(''),effort=ref<EffortLevel>('high');
const history:string[]=[];let historyAt=-1;
const picked=ref(0);
const field=ref<HTMLInputElement>(),screen=ref<HTMLElement>();
const uid=useId().replace(/[^\w-]/g,'');
const suggestions=computed(()=>completeCommand(input.value));
const quick=['schedule','progress','base','job','effort','help'] as const;

function print(tone:Tone,...texts:string[]){for(const text of texts)log.value.push({id:++seq,tone,text});if(log.value.length>240)log.value.splice(0,log.value.length-240);}
print('dim','输入 /help 查看命令，或点下面的快捷命令。');
watch(()=>log.value.length,()=>nextTick(()=>{const el=screen.value;if(el)el.scrollTop=el.scrollHeight;}));
watch(suggestions,()=>{picked.value=0;});

function setEffort(level:EffortLevel){effort.value=level;print(level==='max'?'accent':'ok',`● 思考档位切到 ${level}`);}
function run(line:string){
  const parsed=parseTerminalLine(line);
  if(parsed.kind==='empty')return;
  print('cmd','> '+line.trim());
  history.unshift(line.trim());history.splice(50);historyAt=-1;
  if(parsed.kind==='text')return print('dim','这台终端只认 / 开头的命令，输入 /help 看看能做什么。');
  if(parsed.kind==='unknown')return print('err',`未知命令：/${parsed.word}，输入 /help 查看可用命令。`);
  switch(parsed.name){
    case 'help':return print('out',...terminalCommands.map(c=>`  /${c.name.padEnd(9)} ${c.summary}`),'  ⇧Tab 切换档位 · ↑↓ 翻历史 · Tab 补全');
    case 'major':return print('out',`● ${props.major.name}`,`  ${props.major.description}`);
    case 'schedule':
      if(!props.started)print('dim','今天没有常规课。');
      return print('out',...props.lessons.map(l=>`${props.started && l.weekday===props.today?'▶':' '} ${l.weekdayLabel} ${l.start}–${l.end}  ${l.subjectName} @ ${l.locationName}`));
    case 'progress':
      print('dim', '已获学分 '+(props.credits ?? 0));
      if(!props.progress.length)return print('dim','还没有课程进度。');
      return print('out',...props.progress.flatMap(p=>[`  ${p.subject.name} [${p.stageLabel}] ${blockBar(p.percent)} ${Math.round(p.percent)}%`,
        `    ${formatGameNumber(p.points)} 学习点${p.nextTarget!==null?` / 下一阶段 ${p.nextTarget}`:''} · ${p.goal}`]));
    case 'base':{
      const [value,from='10']=parsed.args;
      if(!value)return print('err','用法：/base <数> [2|8|10|16]，例如 /base ff 16');
      const radix=([2,8,10,16] as const).find(r=>String(r)===from);
      if(!radix)return print('err','进制只能是 2、8、10 或 16');
      try{const r=convertBase(value,radix);return print('ok',`  bin ${r.bin}`,`  oct ${r.oct}`,`  dec ${r.dec}`,`  hex ${r.hex}`);}
      catch(e){return print('err',e instanceof Error?e.message:'无法转换');}
    }
    case 'job':
      if(!props.jobs.length)return print('dim','暂时没有专业兼职。');
      for(const job of props.jobs)print('out',`● ${job.label} · ${job.status}`,`  地点  ${job.place} · ${job.hours}`,`  报酬  ${job.pay} · ${job.minutes} 分钟`,
        ...(job.requirement?[`  要求  ${job.requirement}${job.ready?'（已达到）':''}`]:[]));
      return print('dim','  只招计算机专业，到现场开工。');
    case 'effort':{
      const word=parsed.args[0];
      if(!word)return print('out',...effortLevels.map(l=>`${l===effort.value?'●':'○'} ${l}`),'  用 /effort <档位> 切换，或按 ⇧Tab');
      const level=parseEffort(word);
      return level?setEffort(level):print('err',`没有 ${word} 这一档，可选 ${effortLevels.join(' / ')}`);
    }
    case 'clear':log.value=[];return;
  }
}
function submit(){
  const list=suggestions.value;
  // A partial "/sch" runs the highlighted match, like accepting the completion.
  const line=list.length?'/'+list[picked.value]!.name:input.value;
  input.value='';run(line);
}
function choose(name:string){
  if(name==='base'){input.value='/base ';field.value?.focus();return;}
  input.value='';run('/'+name);
}
function onKey(e:KeyboardEvent){
  if(e.isComposing)return;
  const list=suggestions.value;
  if(e.key==='Tab'&&e.shiftKey){e.preventDefault();setEffort(nextEffort(effort.value));return;}
  if(e.key==='Tab'&&list.length){e.preventDefault();input.value=`/${list[picked.value]!.name} `;return;}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    const dir=e.key==='ArrowUp'?1:-1;
    if(list.length>1){e.preventDefault();picked.value=(picked.value-dir+list.length)%list.length;return;}
    if(!history.length)return;
    e.preventDefault();historyAt=Math.max(-1,Math.min(history.length-1,historyAt+dir));
    input.value=historyAt<0?'':history[historyAt]!;
  }
}
function focusPrompt(e:MouseEvent){if(!(e.target as HTMLElement).closest('button,input')&&!getSelection()?.toString())field.value?.focus({preventScroll:true});}
const fill=computed(()=>effort.value==='xhigh'?`url(#${uid}-x)`:effort.value==='max'?`url(#${uid}-m)`:'#D97757');
</script>
<template><div class="ct" :data-effort="effort" @click="focusPrompt">
  <section class="ct-welcome">
    <span class="ct-clawd" :style="{'--ct-spin':effortSpin[effort]+'s'}" aria-hidden="true">
      <svg viewBox="0 0 13 8" shape-rendering="crispEdges">
        <defs>
          <linearGradient :id="uid+'-x'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="13" y2="8"><stop offset="0" stop-color="#5B7BFF"/><stop offset="1" stop-color="#A55BFF"/></linearGradient>
          <linearGradient :id="uid+'-m'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="13" y2="0"><stop offset="0" stop-color="#FF4D4D"/><stop offset=".2" stop-color="#FFA23A"/><stop offset=".4" stop-color="#FFE14D"/><stop offset=".6" stop-color="#4DDB7A"/><stop offset=".8" stop-color="#4DA6FF"/><stop offset="1" stop-color="#B05CFF"/></linearGradient>
        </defs>
        <g :fill="fill"><rect x="2" y="0" width="9" height="6"/><rect x="0" y="2" width="2" height="2"/><rect x="11" y="2" width="2" height="2"/>
          <rect x="3" y="6" width="1" height="2"/><rect x="5" y="6" width="1" height="2"/><rect x="7" y="6" width="1" height="2"/><rect x="9" y="6" width="1" height="2"/></g>
        <g fill="#141413"><rect x="4" y="2" width="1" height="2"/><rect x="8" y="2" width="1" height="2"/></g>
      </svg>
    </span>
    <div><p><b class="ct-star">✻</b> Welcome to <b>Claude Code</b>!</p><p class="ct-dim">/help 查看命令</p><p class="ct-dim">cwd: ~/星见丘大学/{{major.name}}</p></div>
  </section>
  <div ref="screen" class="ct-log" role="log" aria-live="polite" aria-label="终端输出">
    <p v-for="l in log" :key="l.id" :class="'ct-'+l.tone">{{l.text}}</p>
  </div>
  <form class="ct-prompt" @submit.prevent="submit">
    <span aria-hidden="true">&gt;</span>
    <input ref="field" v-model="input" maxlength="80" enterkeyhint="send" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="输入命令" placeholder="试试 /schedule" @keydown="onKey">
  </form>
  <ul v-if="suggestions.length" class="ct-suggest" aria-label="可用命令">
    <li v-for="(c,i) in suggestions" :key="c.name"><button type="button" :aria-current="i===picked||undefined" @click="choose(c.name)"><b>/{{c.name}}</b><span>{{c.summary}}</span></button></li>
  </ul>
  <div class="ct-bar">
    <button type="button" class="ct-effort" :title="'切换思考档位'" @click="setEffort(nextEffort(effort))"><b>●</b> effort: {{effort}}</button>
    <small>⇧Tab 切换</small>
  </div>
  <nav class="ct-quick" aria-label="快捷命令"><button v-for="name in quick" :key="name" type="button" @click="choose(name)">/{{name}}</button></nav>
</div></template>
