import { computed,ref,toRaw } from 'vue';
import {activeProtagonist,enableProtagonists,type PhoneCommand} from '../../runtime/protagonist-world';
import type { ShellActions,ShellModel } from '../types';
import { errorMessage } from '../error-message';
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
