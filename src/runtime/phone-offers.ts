/** Store-funded offers in a game week; reads never claim, spend, or refresh a ticket. */
export const offers = {
  market: {id:'market', issuer:'星空商店街', title:'商店街购物券', kind:'shop', minimumCents:150000, discountCents:15000,summary:'购物商品满 ¥1,500 减 ¥150'},
  supper: {id:'supper', issuer:'放课后便当社', title:'便当抵用券', kind:'delivery', minimumCents:60000, discountCents:8000,summary:'外卖菜品满 ¥600 减 ¥80，配送费不计入门槛'},
} as const;
export type OfferId = keyof typeof offers;
export interface OfferStamp {id:OfferId;week:number}
export interface OfferBook {week:number; market?:'claimed'|'used'; supper?:'claimed'|'used'}
export const offerWeek=(now:number)=>Math.floor(now/(1440*7))+1;
export function offerId(raw: unknown): OfferId {
  if(raw==='market'||raw==='supper') return raw;
  throw Error('找不到这张优惠券。');
}
export function parseOfferBook(raw:unknown,now:number):OfferBook{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('券包数据无效。');
  const a=raw as Record<string,unknown>;
  if(!Number.isSafeInteger(a.week)||Number(a.week)<1||Number(a.week)>offerWeek(now)||Object.keys(a).some(k=>k!=='week'&&(!(k==='market'||k==='supper')||!(a[k]==='claimed'||a[k]==='used'))))throw Error('券包数据无效。');
  return {...a,week:Number(a.week)} as OfferBook;
}
export function offerRows(book:OfferBook|undefined,now:number){
  const week=offerWeek(now);
  return Object.values(offers).map(offer=>({...offer,week,status:(book?.week===week?book[offer.id]:undefined)??'available' as const}));
}
export function claimOffer(book:OfferBook|undefined,id:OfferId,now:number):OfferBook{
  const week=offerWeek(now);
  const fresh=book?.week===week?book:{week};
  if(fresh[id])throw Error(fresh[id]==='claimed'?'这周已经领过这张券。':'这张券本周已经使用。');
  return {...fresh,[id]:'claimed'};
}
export function discountFor(id:OfferId,kind:'shop'|'delivery',subtotal:number){
  const offer=offers[id];
  if(kind!==offer.kind||subtotal<offer.minimumCents)throw Error('这笔订单未达到优惠券使用条件。');
  return offer.discountCents;
}
export function spendOffer(book:OfferBook|undefined,id:OfferId,now:number):OfferBook{
  if(!book||book.week!==offerWeek(now)||book[id]!=='claimed')throw Error('请先领取本周有效的优惠券。');
  return {...book,[id]:'used'};
}
