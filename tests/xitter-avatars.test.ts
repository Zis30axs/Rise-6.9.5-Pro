import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw } from 'vue';
import { readFileSync } from 'node:fs';
import networkArt from 'virtual:handset-network-art';
import { art, xitterAvatars } from '../src/frontend/phone/art';
import { protagonistAvatars } from '../src/frontend/protagonist-photos';
import XitterPost from '../src/frontend/phone/XitterPost.vue';
import Network from '../src/frontend/phone/Network.vue';
import { accountById } from '../src/runtime/network-identities';
import { createNewGameState, reduceState } from '../src/runtime/model';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import type { ShellActions, ShellModel } from '../src/frontend/types';

// Profile covers and post scenery are unrelated to account-icon selection.
vi.mock('../src/frontend/phone/network-art', () => ({networkPhotos:{},profileCover:()=>''}));
const expected = (id:string) => 'data:image/webp;base64,' + readFileSync('assets/network/avatars/'+id+'.webp').toString('base64');

describe('public Xitter avatars are independent of credential photographs',()=>{
  it.each(['soyo','sakiko','majo-emma','watanare-renako'])('uses the authored account avatar for %s', id=>{
    expect(networkArt.avatars[id]).toBe(expected(id));
    expect(xitterAvatars[id]).toBe(expected(id));
    expect(xitterAvatars[id]).not.toBe(protagonistAvatars[id]);
    expect(art.avatars[id]).toBe(protagonistAvatars[id]);
  });
  it('preserves band, guest and other genuine social images',()=>{
    expect(xitterAvatars['band:mygo']).toBe(networkArt.avatars['band:mygo']);
    expect(xitterAvatars['bang-tomori']).toBe(networkArt.avatars['bang-tomori']);
    expect(xitterAvatars['unknown-account']).toBeUndefined();
  });
  it.each([false,true])('renders the right social picture in a post or comment (reply=%s)', isReply=>{
    const author=accountById('person:soyo')!;
    const root=document.createElement('div');document.body.append(root);
    const app=createApp(XitterPost,{author,post:{id:'avatar-test',author:author.id,text:'今天的日常。',at:0,parent:isReply?'parent':null,likes:[]},me:author.id,now:0,replies:0,busy:false,isReply});
    try{app.mount(root);expect(root.querySelector('.xt-avatar img')?.getAttribute('src')).toBe(expected('soyo'));}
    finally{app.unmount();root.remove();}
  });
  it('uses the same dedicated icon on the actual Xitter home screen for the active account',async()=>{
    const model=reactive({memoryScope:'xitter-avatar-test',state:createNewGameState(),busy:false} as unknown as ShellModel);
    const phoneApi=createWorldPhoneApi({session:'xitter-avatar-test',current:()=>true,busy:()=>false,state:()=>toRaw(model.state),commit:action=>model.state=reduceState(toRaw(model.state),action)});
    const root=document.createElement('div');document.body.append(root);
    const app=createApp(Network,{model,actions:{phoneApi} as unknown as ShellActions});
    try{app.mount(root);await nextTick();const images=[...root.querySelectorAll('.xt-avatar img')].map(img=>img.getAttribute('src'));expect(images).toContain(expected('soyo'));expect(images).not.toContain(protagonistAvatars.soyo);}
    finally{app.unmount();root.remove();}
  });
});
