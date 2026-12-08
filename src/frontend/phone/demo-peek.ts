import type { NpcPeekPages } from '../../runtime/npc-peek-pages';

/** Standalone preview only. Never used as a fallback for a failed Tavern request. */
const examples:NpcPeekPages[]=[
  {chats:[{peer:'文具店店员',lines:[{from:'peer',text:'你找的那款方格本到货了。'},{from:'owner',text:'谢谢！我想看看浅蓝色的封面。'}]}],chatgpt:[{question:'每本 180 日元，两本一共多少？',answer:'两本一共 360 日元。'}],notes:['下次去文具店，带上快用完的那支笔。'],searches:['方格本 纸张厚度'],cart:['浅蓝色方格本'],photos:['commercial-day']},
  {chats:[{peer:'烘焙店店员',lines:[{from:'owner',text:'明天也有柠檬面包吗？'},{from:'peer',text:'有的，第一炉大概十点出。'}]}],notes:['路过时记得看看面包店橱窗。'],searches:['柠檬皮怎么保存'],cart:['细齿刨皮刀'],photos:['street-dusk']},
  {chats:[{peer:'花店店员',lines:[{from:'peer',text:'换盆以后，先别放在大太阳底下。'},{from:'owner',text:'记住了，今天先放窗边。'}]}],notes:['周末给窗边的小花盆换土。'],searches:['薄荷 换盆'],cart:['小号陶盆'],photos:['park-day']},
];
export function demoPeekPages(id:string, previous?:NpcPeekPages) {
  const last=examples.findIndex(p=>p.notes[0]===previous?.notes[0]);
  const index=last<0?Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0):last+1;
  return structuredClone(examples[index%examples.length]!);
}
