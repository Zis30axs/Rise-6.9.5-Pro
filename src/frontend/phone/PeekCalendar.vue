<script setup lang="ts">
import {computed,ref,watch} from 'vue';
import type {PhoneView} from './peek-device';
import {gameCalendar} from '../../runtime/game-calendar';
import {minuteLabel} from './session';
const props=defineProps<{today:PhoneView['calendarDate'];device?:PhoneView}>();
const offset=ref(0),selected=ref(props.today.iso);
const month=computed(()=>new Date(Date.UTC(props.today.year,props.today.month-1+offset.value,1)));
const year=computed(()=>month.value.getUTCFullYear()),num=computed(()=>month.value.getUTCMonth()+1);
const blanks=computed(()=>(month.value.getUTCDay()+6)%7),days=computed(()=>new Date(Date.UTC(year.value,num.value,0)).getUTCDate());
const iso=(n:number)=>`${year.value}-${String(num.value).padStart(2,'0')}-${String(n).padStart(2,'0')}`;
const events=computed(()=>props.device?.calendar.filter(e=>gameCalendar(Math.floor(e.start/1440)+1).iso===selected.value)??[]);
function move(step:number){offset.value+=step;selected.value=offset.value===0?props.today.iso:iso(1);}
watch(()=>props.today.iso,v=>{offset.value=0;selected.value=v;});
</script>
<template><div class="pd-calendar"><header><button aria-label="上个月" @click="move(-1)">‹</button><b>{{year}} 年 {{num}} 月</b><button aria-label="下个月" @click="move(1)">›</button></header>
<div class="pd-month"><small v-for="d in ['一','二','三','四','五','六','日']" :key="d">{{d}}</small><span v-for="i in blanks" :key="'b'+i" aria-hidden="true"/><button v-for="n in days" :key="n" :aria-label="iso(n)" :aria-pressed="selected===iso(n)" :aria-current="today.iso===iso(n)?'date':undefined" @click="selected=iso(n)">{{n}}</button></div>
<h3>{{selected}}</h3><template v-if="device"><p v-for="p in selected===today.iso?device.dailyPlans:[]" :key="p.id">{{p.time}} · {{p.title}}</p><p v-for="e in events" :key="e.id">{{minuteLabel(e.start)}} · {{e.title}}</p><p v-if="!events.length && (selected!==today.iso||!device.dailyPlans.length)">没有日程。</p></template><p v-else-if="selected===today.iso">今天 · {{today.weekdayLabel}}</p></div></template>
