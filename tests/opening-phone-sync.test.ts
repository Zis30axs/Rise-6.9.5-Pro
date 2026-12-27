import { describe, expect, it } from 'vitest';
import { createInitialState, createNewGameState, acknowledgePhoneRead, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { groupUnread, npcPhoneView } from '../src/runtime/npc-phone';
import { storySmsContext } from '../src/runtime/phone-sms';
import { phoneThreads, threadBubbles, unreadLockPreview } from '../src/frontend/phone/inbox';
import { openingPhoneText } from '../src/runtime/viewpoint-opening-messages';
import card from '../src/card.json';

describe('opening stories and saved phone conversations',()=>{
  it('puts the three band/group chats and private opening messages on the correct phones',()=>{
    const initial=parseState(JSON.parse(JSON.stringify(createNewGameState())));
    expect(initial.locationId).toBe('ring-entrance');
    expect(initial.interior?.roomId).toBe('ring-entrance');
    expect(initial.story[0]?.text).toBe(card.data.first_mes);
    expect(npcPhoneView(initial,'soyo').groups.map(g=>g.id)).toEqual(['mygo-band']);
    const soyoGroup=phoneThreads(initial).find(t=>t.id==='group:mygo-band')!;
    expect(threadBubbles(initial,soyoGroup).map(m=>m.text)).toEqual([
      openingPhoneText.soyoAnon,'[千早爱音_得意]',openingPhoneText.soyoTaki,
    ]);
    expect(groupUnread(initial)).toHaveLength(3);
    expect(unreadLockPreview(initial)[0]).toMatchObject({name:'MyGO!!!!!'});
    expect(storySmsContext(initial).find(r=>r.text===openingPhoneText.soyoTaki))
      .toMatchObject({channel:'group',speaker:'椎名立希',receipt:'unread'});
    expect(personState(initial,'emma').phone).toContainEqual(expect.objectContaining({text:openingPhoneText.emmaHiro,read:true}));
    expect(personState(initial,'sakiko').phone).toContainEqual(expect.objectContaining({text:openingPhoneText.sakikoMother,read:false}));
    const renako=parseState(reduceState(initial,{type:'switch_protagonist',target:'renako'}));
    expect(npcPhoneView(renako,'renako').groups.map(g=>g.id)).toEqual(['watanare-quintet']);
    expect(groupUnread(renako)).toHaveLength(5);
    expect(unreadLockPreview(renako)[0]).toMatchObject({text:openingPhoneText.renakoMai});
    expect(storySmsContext(renako).map(r=>r.text)).toContain(openingPhoneText.renakoHaruna);
    expect(storySmsContext(renako).map(r=>r.text)).not.toContain(openingPhoneText.sakikoMother);
    expect(storySmsContext(renako).map(r=>r.text)).not.toContain(openingPhoneText.soyoTaki);
  });

  it('never regenerates replies, unread badges or memberships when reading an existing save',()=>{
    const initial=createNewGameState();
    const read=acknowledgePhoneRead(initial,groupUnread(initial).map(m=>m.id));
    expect(groupUnread(parseState(read))).toHaveLength(0);
    expect(npcPhoneView(read,'soyo').messages).toHaveLength(3);
    const left=reduceState(read,{type:'phone_app',owner:'soyo',requestId:'leave-opening',
      command:{type:'group_manage',op:'leave',groupId:'mygo-band',name:null,memberIds:[]}});
    expect(npcPhoneView(parseState(left),'soyo').groups).toEqual([]);
    const old=parseState(enableProtagonists(createInitialState()));
    expect(old.protagonists?.npcPhone?.messages??[]).toEqual([]);
    expect(old.phone).toEqual([]);
  });
});
