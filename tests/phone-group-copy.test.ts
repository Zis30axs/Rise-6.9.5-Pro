import { describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw } from 'vue';
import Messages from '../src/frontend/phone/Messages.vue';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { phoneThreads } from '../src/frontend/phone/inbox';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

describe('短信的群聊与私聊状态文案', () => {
  it.each([true, false])('按当前会话类型展示回复和输入状态（群聊=%s）', async group => {
    let state = enableProtagonists(createInitialState());
    if (group) {
      state = reduceState(state, { type:'phone_app', owner:'soyo', requestId:'copy-create',
        command:{type:'group_manage',op:'create',groupId:null,name:'排练群',memberIds:['bang-tomori','bang-anon']} });
    }
    state = reduceState(state, {type:'phone_app',owner:'soyo',requestId:'copy-send',
      command:group?{type:'send_group_message',groupId:'mine-soyo-1',text:'明天几点？'}:{type:'send_npc_message',npcId:'bang-anon',text:'明天几点？'}});
    const model=reactive({state,phoneContactUnread:[],busy:false,phoneReplyFor:null,memoryScope:'copy'} as unknown as ShellModel);
    const requestReply=vi.fn(async (_id:string)=>{});
    const phoneApi=createWorldPhoneApi({session:'copy',current:()=>true,busy:()=>model.busy,state:()=>toRaw(model.state),requestReply,
      commit:action=>{model.state=reduceState(toRaw(model.state),action);return toRaw(model.state);}});
    const root=document.body.appendChild(document.createElement('div'));
    const target=phoneThreads(state).find(t=>t.id===(group?'group:mine-soyo-1':'npc:bang-anon'))!.contactId;
    const app=createApp(Messages,{model,actions:{phoneApi} as unknown as ShellActions,target,editor:false});
    try {
      app.mount(root);
      const button=root.querySelector<HTMLButtonElement>('.ms-quick button')!;
      expect(button.textContent).toContain(group?'让群成员回复':'让对方回复');
      expect(button.disabled).toBe(false);
      expect(root.querySelector('textarea')?.placeholder).toBe(group?'发到群聊':'发消息…');
      button.click();
      await vi.waitFor(()=>expect(requestReply).toHaveBeenCalledWith('npc:copy-send'));
      model.phoneReplyFor='npc:copy-send';model.busy=true;
      await nextTick();
      const label=group?'有群成员正在输入':'对方正在输入';
      expect(root.querySelector('.ms-title small')?.textContent).toBe(group?label+'…':'正在输入…');
      expect(root.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe(label);
      expect(root.querySelector('textarea')?.placeholder).toBe(label+'…');
      expect(button.disabled).toBe(true);
      expect(root.querySelector('textarea')?.disabled).toBe(true);
      model.phoneReplyFor='npc:other-thread';model.busy=false;
      await nextTick();
      expect(root.querySelector('.ms-typing')).toBeNull();
      expect(root.querySelector('textarea')?.placeholder).toBe(group?'发到群聊':'发消息…');
      expect(button.disabled).toBe(false);
    } finally {app.unmount();root.remove();}
  });
});
