import {describe,it,expect} from 'vitest';
import {createInitialState,createNewGameState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists} from '../src/runtime/protagonist-world';
import {parseNetworkDrafts,publicFacts} from '../src/runtime/network-feed';
import {guestAccount} from '../src/runtime/network-identities';
import {campusTopics,matchesPost} from '../src/frontend/phone/network-discovery';
const initial=()=>enableProtagonists(createInitialState());
const apply=(s,command,requestId='forum-1',owner='soyo')=>reduceState(s,{type:'phone_app',owner,requestId,command});
const update=(author,text='晚风很凉。',fact=null)=>({type:'network_update',parent:null,items:[{author,text,fact}]});
describe('native Xitter world transactions',()=>{
 it('seeds only new games with two independent public photos and no invented engagement',()=>{
   const s=createNewGameState(), saved=parseState(s).protagonists.internet;
   expect(saved.posts.map(p=>[p.author,p.photo,p.likes])).toEqual([['person:bang-tomori','park-dusk',[]],['person:bang-anon','classroom-dusk',[]]]);
   expect(saved.follows).toEqual([]);expect(parseState(initial()).protagonists.internet?.posts??[]).toEqual([]);
 });
 it('counts public topic posts, not replies, repeated tags or the dormant account',()=>{
   const root={id:'p',author:'person:bang-anon',text:'#练习室日记# ＃练习室日记＃ #夜路 #CRYCHIC#',parent:null,photo:'livehouse'};
   const rows=campusTopics([root,{...root,id:'r',parent:'p'},{...root,id:'x',author:'band:crychic'}]);
   expect(rows.map(({tag,count})=>[tag,count])).toEqual([['练习室日记',1],['夜路',1]]);
   expect(matchesPost(root.text,'#夜路#')).toBe(true);expect(matchesPost(root.text,'#夜#')).toBe(false);
 });
 it('round-trips optional scenery keys for generated and player posts without changing old text-only records',()=>{
   let s=initial();const cmd=update('纸飞机');cmd.items[0].photo='park-day';s=apply(s,cmd);
   s=apply(s,{type:'network_publish',text:'收工了。',photo:'livehouse',parent:null},'my-photo');
   s=apply(s,update('另一片叶子'),'plain');const posts=parseState(s).protagonists.internet.posts;
   expect(posts[0].photo).toBe('park-day');expect(posts[1].photo).toBe('livehouse');expect(posts[2]).not.toHaveProperty('photo');
   for(const photo of ['https://example.invalid/a.jpg','../wallpaper','data:image/png;base64,AA','__proto__']) {
     expect(()=>parseNetworkDrafts([{author:'纸飞机',text:'窗外',fact:null,photo}])).toThrow();
     expect(()=>apply(s,{type:'network_publish',text:'窗外',parent:null,photo},'invalid')).toThrow();
   }
   expect(()=>apply(s,{type:'network_publish',text:'回复',parent:posts[0].id,photo:'park-day'},'reply')).toThrow();
   const forged=JSON.parse(JSON.stringify(s));forged.protagonists.internet.posts[0].photo='unknown';expect(()=>parseState(forged)).toThrow();
 });
 it('keeps identity, authored posts, comments and guest registration across saves',()=>{let s=apply(initial(),update('纸飞机'));const guest=guestAccount('纸飞机');expect(s.protagonists.internet.guests).toEqual([{nickname:'纸飞机'}]);expect(s.protagonists.internet.posts[0].author).toBe(guest.id);
 s=apply(s,{type:'network_publish',parent:'forum-1:0',text:'看见了。'},'comment');const next=apply(s,{type:'network_publish',parent:'forum-1:0',text:'看见了。'},'comment');expect(parseState(next).protagonists.internet.posts).toEqual(s.protagonists.internet.posts);expect(s.protagonists.internet.posts[1].author).toBe('person:soyo');});
 it('keeps the public timeline in the same chat after a viewpoint switch without sharing private phones',()=>{const s=apply(initial(),update('@mutsumi'));const other=reduceState(s,{type:'switch_protagonist',target:'emma'});expect(other.protagonists.internet.posts[0].author).toBe('person:bang-mutsumi');expect(initial().protagonists.internet?.posts??[]).toEqual([]);expect(()=>apply(other,update('风'), 'wrong-owner','soyo')).toThrow();});
 it('blocks impersonation, dormant activity and unsupported official news; permits silence',()=>{const s=initial();for(const author of ['@crychic','band:crychic','@soyo','institution:weather']) expect(()=>apply(s,update(author))).toThrow();expect(apply(s,update('institution:weather','今天的天气。','weather')).protagonists.internet.posts).toHaveLength(1);expect(parseNetworkDrafts([])).toEqual([]);});
 it('does not mix private messages or narrative into public evidence',()=>{const s=initial();s.story.push({id:'private',role:'user',text:'PRIVATE-DIARY'});s.phone.push({id:'private-sms',npcId:s.contacts[0].id,text:'PRIVATE-SMS',read:false,at:'第 1 天 17:20'});expect(JSON.stringify(publicFacts(s))).not.toMatch(/PRIVATE-DIARY|PRIVATE-SMS/);});
});
