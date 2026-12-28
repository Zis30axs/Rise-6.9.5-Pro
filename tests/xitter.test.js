import {describe,it,expect} from 'vitest';
import {createInitialState,createNewGameState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists} from '../src/runtime/protagonist-world';
import {parseNetworkDrafts,publicFacts} from '../src/runtime/network-feed';
import {guestAccount} from '../src/runtime/network-identities';
import {campusTopics,matchesPost} from '../src/frontend/phone/network-discovery';
const initial=()=>enableProtagonists(createInitialState());
const apply=(s,command,requestId='forum-1',owner='soyo')=>reduceState(s,{type:'phone_app',owner,requestId,command});
const update=(author,text='晚风很凉。')=>({type:'network_update',parent:null,items:[{author,text}]});
describe('native Xitter world transactions',()=>{
 it('persists open image_search keywords on generated root posts only, with local photo priority',()=>{
   const keyword='池袋 RiNG 演出舞台';
   const draft=parseNetworkDrafts([{author:'纸飞机',text:'演出结束。',image_search:'  '+keyword+'  ',comments:[{author:'person:bang-tomori',text:'好看',image_search:'ignored'}]}]);
   expect(draft[0].image_search).toBe(keyword);expect(draft[0].comments[0]).not.toHaveProperty('image_search');
   let s=apply(initial(),{type:'network_update',parent:null,items:draft});
   const root=s.protagonists.internet.posts[0];expect(root.image_search).toBe(keyword);
   expect(parseState(JSON.parse(JSON.stringify(s))).protagonists.internet.posts[0].image_search).toBe(keyword);
   expect(parseNetworkDrafts([{author:'纸飞机',text:'图',photo:'park-day',image_search:keyword}])[0]).not.toHaveProperty('image_search');
   expect(parseNetworkDrafts([{author:'纸飞机',text:'图',image_search:'https://evil.invalid'}])[0]).not.toHaveProperty('image_search');
   s=apply(s,{type:'network_update',parent:root.id,items:[{author:'person:bang-rana',text:'好。',image_search:keyword}]},'image-comment');
   expect(s.protagonists.internet.posts.at(-1)).not.toHaveProperty('image_search');
 });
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
     expect(()=>parseNetworkDrafts([{author:'纸飞机',text:'窗外',photo}])).toThrow();
     expect(()=>apply(s,{type:'network_publish',text:'窗外',parent:null,photo},'invalid')).toThrow();
   }
   expect(()=>apply(s,{type:'network_publish',text:'回复',parent:posts[0].id,photo:'park-day'},'reply')).toThrow();
   const forged=JSON.parse(JSON.stringify(s));forged.protagonists.internet.posts[0].photo='unknown';expect(()=>parseState(forged)).toThrow();
 });
 it('keeps identity, authored posts, comments and guest registration across saves',()=>{let s=apply(initial(),update('纸飞机'));const guest=guestAccount('纸飞机');expect(s.protagonists.internet.guests).toEqual([{nickname:'纸飞机'}]);expect(s.protagonists.internet.posts[0].author).toBe(guest.id);
 s=apply(s,{type:'network_publish',parent:'forum-1:0',text:'看见了。'},'comment');const next=apply(s,{type:'network_publish',parent:'forum-1:0',text:'看见了。'},'comment');expect(parseState(next).protagonists.internet.posts).toEqual(s.protagonists.internet.posts);expect(s.protagonists.internet.posts[1].author).toBe('person:soyo');});
 it('keeps the public timeline in the same chat after a viewpoint switch without sharing private phones',()=>{const s=apply(initial(),update('@mutsumi'));const other=reduceState(s,{type:'switch_protagonist',target:'emma'});expect(other.protagonists.internet.posts[0].author).toBe('person:bang-mutsumi');expect(initial().protagonists.internet?.posts??[]).toEqual([]);expect(()=>apply(other,update('风'), 'wrong-owner','soyo')).toThrow();});
 it('blocks impersonation and dormant accounts, permits public accounts without fact IDs or silence',()=>{const s=initial();for(const author of ['@crychic','band:crychic','@soyo']) expect(()=>apply(s,update(author))).toThrow();expect(apply(s,update('institution:weather','今天的天气。')).protagonists.internet.posts).toHaveLength(1);expect(apply(s,update('band:mygo','排练结束。')).protagonists.internet.posts).toHaveLength(1);expect(parseNetworkDrafts([])).toEqual([]);});
 it('ignores obsolete fact fields and preserves old receipt replay without duplicate posts',()=>{
   const cmd=update('institution:weather','今天的天气。');
   cmd.items[0].comments=[{author:'person:bang-tomori',text:'知道了。'}];
   const legacy=JSON.parse(JSON.stringify(cmd));legacy.items[0].fact='weather';legacy.items[0].comments[0].fact=null;
   expect(parseNetworkDrafts(legacy.items)).toEqual(cmd.items);
   const s=apply(initial(),cmd,'legacy-fact');
   const saved=JSON.parse(JSON.stringify(s));const receipt=saved.protagonists.operations.at(-1);
   const oldKey=JSON.parse(receipt.command);oldKey.items[0].fact='weather';oldKey.items[0].comments[0].fact=null;receipt.command=JSON.stringify(oldKey);
   const loaded=parseState(saved);const replayed=apply(loaded,legacy,'legacy-fact');
   expect(replayed.protagonists.internet.posts).toEqual(loaded.protagonists.internet.posts);
   expect(()=>apply(loaded,update('institution:weather','另一条新闻。'),'legacy-fact')).toThrow();
   expect(s.protagonists.operations.at(-1).command).not.toContain('"fact"');
 });
 it('saves seeded comments and verified likes atomically with a new post, without author spoofing',()=>{
   const cmd=update('person:bang-anon','这周想加练。');
   cmd.items[0].likes=['person:bang-tomori','person:bang-tomori','person:bang-anon','person:soyo','band:crychic','not-an-account'];
   cmd.items[0].comments=[
     {author:'person:soyo',text:'伪造玩家回复'},
     {author:'person:bang-taki',text:'那就周五。',likes:['person:bang-tomori','person:bang-taki']},
     {author:'新来的听众',text:'期待！'},
   ];
   let s=apply(initial(),cmd,'with-engagement');
   s=parseState(JSON.parse(JSON.stringify(apply(s,cmd,'with-engagement'))));
   const [root,taki,guest]=s.protagonists.internet.posts;
   expect(s.protagonists.internet.posts).toHaveLength(3);
   expect(root).toMatchObject({id:'with-engagement:0',likes:['person:bang-tomori']});
   expect(taki).toMatchObject({author:'person:bang-taki',parent:root.id,likes:['person:bang-tomori']});
   expect(guest).toMatchObject({author:guestAccount('新来的听众').id,parent:root.id});
   s=apply(s,{type:'network_like',id:root.id,liked:true},'manual-like');
   expect(s.protagonists.internet.posts[0].likes).toEqual(['person:bang-tomori','person:soyo']);
   s=apply(s,{type:'network_update',parent:root.id,items:[{author:'person:bang-rana',text:'好。',comments:[{author:'person:bang-tomori',text:'不会嵌套'}]}]},'manual-refresh');
   expect(parseState(s).protagonists.internet.posts.at(-1)).toMatchObject({id:'manual-refresh:0',parent:root.id});
   expect(s.protagonists.internet.posts).toHaveLength(4);
 });
 it('can load a bounded Xitter operation receipt larger than the legacy 2000-character limit',()=>{
   const base=initial(), ids=['bang-anon','bang-tomori','bang-taki','bang-rana'];
   const items=ids.map(id=>({author:'person:'+id,text:'公'.repeat(220),comments:ids.slice(0,3).map(author=>({author:'person:'+author,text:'评'.repeat(100)}))}));
   const s=apply(base,{type:'network_update',parent:null,items},'long-feed');
   expect(s.protagonists.operations.at(-1).command.length).toBeGreaterThan(2000);
   expect(parseState(s).protagonists.internet.posts).toHaveLength(16);
 });
 it('enforces reply-only lock on Google DeepMind while unlocking scheduled future dispatches on date',()=>{
   let s=apply(initial(),update('person:bang-anon','试试新出的图像模型。'),'gdm-root');
   expect(()=>apply(s,update('institution:google-deepmind','随机主帖'),'gdm-forbid')).toThrow();
   const rootId=s.protagonists.internet.posts[0].id;
   s=apply(s,{type:'network_update',parent:rootId,items:[{author:'institution:google-deepmind',text:'Thanks for trying it!'}]},'gdm-reply');
   expect(s.protagonists.internet.posts.at(-1)).toMatchObject({author:'institution:google-deepmind',parent:rootId});
   s={...s,clock:{day:84,hour:3,minute:0}};
   s=apply(s,update('person:bang-tomori','十一月的风变凉了。'),'nov-sync');
   expect(s.protagonists.internet.posts.some(p=>p.id==='gdm-20251119-gemini3'&&p.author==='institution:google-deepmind')).toBe(true);
 });
 it('does not mix private messages or narrative into public evidence',()=>{const s=initial();s.story.push({id:'private',role:'user',text:'PRIVATE-DIARY'});s.phone.push({id:'private-sms',npcId:s.contacts[0].id,text:'PRIVATE-SMS',read:false,at:'第 1 天 17:20'});expect(JSON.stringify(publicFacts(s))).not.toMatch(/PRIVATE-DIARY|PRIVATE-SMS/);});
});
