import {describe,it,expect,vi} from 'vitest';
import {createApp,h,nextTick,ref} from 'vue';
import Broadcast from '../src/frontend/phone/Broadcast.vue';
// Stub the GPU surface alone. Exercise the same channel component and mount boundary as the phone.
vi.mock('../src/frontend/phone/LiveStage.vue',()=>({default:{props:['live','binding'],template:'<div data-stage>月读互动舞台</div>'}}));
function channel(initialHour){const el=document.createElement('div'),hour=ref(initialHour);document.body.append(el);
 const app=createApp({render:()=>h(Broadcast,{hour:hour.value,binding:'test'})});app.mount(el);
 const click=async name=>{const button=[...el.querySelectorAll('button')].find(b=>b.textContent.includes(name));expect(button).toBeTruthy();button.click();await nextTick();};
 return {el,hour,click,close(){app.unmount();el.remove();}};}
describe('native Twiitch channels',()=>{
 it('switches the poster at the game-hour boundaries without opening a stage',async()=>{const x=channel(17);try{
   for(const [hour,live] of [[17,false],[18,true],[20,true],[21,false]]){x.hour.value=hour;await nextTick();expect(x.el.textContent).toContain(live?'直播中':'离线');expect(!!x.el.querySelector('.tw-performer')).toBe(live);}
   await x.click('泽渡可可');for(const [hour,live] of [[19,false],[20,true],[22,true],[23,false]]){x.hour.value=hour;await nextTick();expect(x.el.textContent).toContain(live?'直播中':'离线');}
   expect(x.el.querySelector('[data-stage],iframe,.tw-performer')).toBeNull();expect(x.el.textContent).not.toContain('打开月读舞台');expect(x.el.textContent).toContain('最近的频道动态');
 }finally{x.close();}});
 it('mounts only on demand, leaves the stage when changing channel, and shows no demo notes',async()=>{const x=channel(20);try{
   expect(x.el.querySelector('[data-stage]')).toBeNull();await x.click('打开月读舞台');expect(x.el.querySelector('[data-stage]')).not.toBeNull();
   await x.click('收起舞台');expect(x.el.querySelector('[data-stage]')).toBeNull();await x.click('打开月读舞台');await x.click('泽渡可可');expect(x.el.querySelector('[data-stage]')).toBeNull();await x.click('辉夜姬');expect(x.el.querySelector('[data-stage]')).toBeNull();
   expect(x.el.textContent).not.toMatch(/LLM|world_actions|动作细化|工程协议|仿真控制|调用模型/);
 }finally{x.close();}});
});
