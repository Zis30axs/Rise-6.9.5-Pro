import {describe,expect,it} from 'vitest';
import {createInitialState,reduceState} from '../src/runtime/model';
import {enableProtagonists} from '../src/runtime/protagonist-world';
import {PROTAGONISTS} from '../src/runtime/dual-protagonists';
import {saveDevicePrivacy} from '../src/frontend/phone-device-settings';
import {createWorldPhoneApi} from '../src/frontend/world-phone';
function fixture(){let state=enableProtagonists(createInitialState()),session='A',writes=0,fail=false;
 const api=(id:string)=>createWorldPhoneApi({session:id,current:()=>session===id,busy:()=>false,state:()=>state,commit:a=>{if(fail)throw Error('保存失败');writes++;return state=reduceState(state,a);}});
 return {api:api('A'),switchTo:(target:typeof PROTAGONISTS[number])=>{state=reduceState(state,{type:'switch_protagonist',target});},nextChat:()=>{session='B';return api('B');},fail:()=>{fail=true;},writes:()=>writes};}
describe('private handset settings',()=>{
 it.each(PROTAGONISTS)('only updates the form owner %s',async owner=>{const f=fixture();f.switchTo(owner);const before=f.api.read();const saved=await saveDevicePrivacy(f.api,before,true,'read');expect(saved).toMatchObject({owner,locked:true,share:'read'});await saveDevicePrivacy(f.api,saved,true,'read');expect(f.writes()).toBe(1);});
 it('rejects changed permission, chat or viewpoint rather than saving a stale form',async()=>{const f=fixture(),before=f.api.read();await saveDevicePrivacy(f.api,before,true,'read');await expect(saveDevicePrivacy(f.api,before,false,'write')).rejects.toThrow('共享权限已改变');f.switchTo('emma');await expect(saveDevicePrivacy(f.api,before,true,'write')).rejects.toThrow('已切换');f.switchTo(before.owner);await expect(saveDevicePrivacy(f.nextChat(),before,true,'write')).rejects.toThrow('已切换');expect(f.writes()).toBe(1);});
 it('keeps saved permission when storage fails',async()=>{const f=fixture(),before=f.api.read();f.fail();await expect(saveDevicePrivacy(f.api,before,!before.locked,'write')).rejects.toThrow('保存失败');expect(f.api.read()).toMatchObject({locked:before.locked,share:before.share});});
});
