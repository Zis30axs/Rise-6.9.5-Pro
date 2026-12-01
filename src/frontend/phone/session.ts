import { computed,ref,toRaw } from 'vue';
import {activeProtagonist,enableProtagonists,type PhoneCommand} from '../../runtime/protagonist-world';
import type { ShellActions,ShellModel } from '../types';
import { errorMessage } from '../error-message';
import { gameCalendar } from '../../runtime/game-calendar';
import { phoneRequestId } from './request-id';
/** Bound once on mount. A late event from a retired device never acquires its successor's identity. */
export function useHandset(props:{model:ShellModel;actions:ShellActions}) {
  const api=props.actions.phoneApi!, owner=activeProtagonist(props.model.state), binding=JSON.stringify([props.model.memoryScope,owner]);
  const state=computed(()=>props.model.state.protagonists?props.model.state:enableProtagonists(toRaw(props.model.state)));
  const error=ref(''),working=ref(false);
  async function run(work:()=>unknown|Promise<unknown>) { if(working.value)return false;working.value=true;error.value='';
    try {await work();return true;} catch(e){error.value=errorMessage(e);return false;} finally{working.value=false;} }
  const act=(command:PhoneCommand)=>api.act({binding,revision:props.model.state.protagonists?.revision??0,requestId:phoneRequestId(),owner,command});
  return {api,owner,binding,state,error,working,run,act};
}
export const minuteLabel=(n:number)=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
/** Short game date relative to the current game minute: 今天 / 昨天 / M月D日. */
export function dayLabel(at:number,now:number){const day=Math.floor(at/1440),gap=Math.floor(now/1440)-day;
  if(gap===0)return '今天';if(gap===1)return '昨天';const c=gameCalendar(day+1);return `${c.month}月${c.date}日`;}
/** List rows show the clock for today and the date for anything older. */
export const whenLabel=(at:number,now:number)=>Math.floor(at/1440)===Math.floor(now/1440)?minuteLabel(at):dayLabel(at,now);
