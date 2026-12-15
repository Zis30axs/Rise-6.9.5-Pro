import { describe, expect, it } from 'vitest';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { gameMinute } from '../src/runtime/game-calendar';
import { currentPass, leisureGuests, parseLeisureAction, screenings, seatBlock, visitOf, type LeisureAction } from '../src/runtime/leisure';
import { filmExercises, films, luneRates } from '../src/runtime/leisure-data';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { SOCIAL_SKILL_IDS } from '../src/runtime/social-skills';

function go(locationId:string) {
  const start = createInitialState();
  start.player.balance = 100_000;
  const next = reduceState(enableProtagonists(start), { type:'novel_travel', locationId });
  expect(positionOfMapPresence(next)?.pin.id).toBe(locationId);
  return next;
}
function cinema() {
  const before = go('star-cinema');
  const show = screenings(gameMinute(before)).find(s => s.film.id === 'bang')!;
  const seat = Array.from({length:8}, (_,i)=>i).find(i=>seatBlock(show.at,i,1))!;
  const buy: LeisureAction = {type:'leisure',kind:'watch',at:show.at,key:'bang',seat,snack:'pop',guests:[]};
  return { before,show,buy };
}
describe('池袋休闲场所', () => {
  it.each(SOCIAL_SKILL_IDS)('乐队特映后练习 %s，按钮和正文共享一张票', skill => {
    const {before,show,buy} = cinema();
    const watched = parseState(reduceState(before,buy));
    expect(gameMinute(watched)).toBe(show.at + show.film.duration);
    expect(watched.player.balance).toBe(before.player.balance-2180);
    const review: LeisureAction = {type:'leisure',kind:'reflect',at:buy.at,key:skill};
    const ui = reduceState(watched,review);
    const story = applyStoryActions(watched,[review],'movie-turn');
    expect(visitOf(ui)).toEqual(visitOf(story));
    expect(visitOf(ui).tickets[0]?.review).toBe(skill);
    expect(story.protagonists!.socialSkills!.people.soyo.latest).toMatchObject({skillId:skill,earned:4});
    expect(() => reduceState(parseState(story),review)).toThrow();
    expect(() => applyStoryActions(watched,[review,{type:'social_skill', skillId:skill,deviation:0,reason:'重复练习'}])).toThrow();
  });
  it('已开场、虚构同行、编造票价都不能扣款', () => {
    const {before,buy} = cinema();
    expect(() => reduceState(before,{...buy,at:gameMinute(before)-1})).toThrow();
    expect(() => reduceState(before,{...buy,guests:['missing']})).toThrow();
    expect(() => parseLeisureAction({...buy,price:0})).toThrow();
    expect(before.leisure).toBeUndefined();
    expect(seatBlock(buy.at,32,1)).toBeNull();
    expect(seatBlock(buy.at,7,2)).toBeNull();
  });
  it('双人包间只列出已赴约并且确实在同一房间的人', () => {
    const s = go('star-net');
    s.protagonists!.socialInvitations = [{id:'net-date',owner:'soyo',targetId:'protagonist-sakiko',targetName:'丰川祥子',
      source:'meeting',locationId:s.locationId,day:s.clock.day,time:'18:30',message:'傍晚见。',status:'accepted',
      createdAt:gameMinute(s),messageId:null,response:'好。'}];
    expect(leisureGuests(s)).toHaveLength(0);
    Object.assign(personState(s,'sakiko'),{locationId:s.locationId,scene:s.scene,interior:s.interior});
    expect(leisureGuests(s).map(g=>g.id)).toEqual(['net-date']);
    const pair = reduceState(s,{type:'leisure',kind:'start',key:'duo',guests:['net-date'],hours:1});
    expect(currentPass(pair)?.guests).toHaveLength(1);
  });
  it('网吧按世界时间计费，机时不足不透支', () => {
    const s = go('star-net');
    const start: LeisureAction = {type:'leisure',kind:'start',key:'desk',guests:[],hours:1};
    const manga: LeisureAction = {type:'leisure',kind:'net',key:'manga'};
    const reading = applyStoryActions(s,[start,manga]);
    expect(currentPass(reading)!.end-gameMinute(reading)).toBe(30);
    expect(() => reduceState(reading,{type:'leisure',kind:'net',key:'play'})).toThrow();
    expect(currentPass(reduceState(reading,manga))).toBeNull();
    expect(() => reduceState(s,{...start,hours:8})).toThrow();
  });
  it.each(luneRates)('月隐 $name $period 收费与期限一致，不触发室外路程', rate => {
    const lobby = go('hotel-lune-lobby');
    const paid = reduceState(lobby,{type:'location_service',serviceId:rate.id});
    expect(lobby.player.balance-paid.player.balance).toBe(rate.price);
    const stay = paid.lodging!.soyo!;
    expect(stay.price).toBe(rate.price);
    if (rate.short) expect(stay.expiresAt-stay.checkedInAt).toBe(180);
    else expect(stay.expiresAt%1440).toBe(660);
    const move = {type:'novel_travel',locationId:'hotel-lune-room'} as const;
    const room = reduceState(paid,move);
    expect(illustratedJourney('soyo',paid,room,move)?.indoor?.rooms).toEqual(['hotel-lune-lobby', 'hotel-lune-room']);
    if (rate.short) {
      const expired = applyStoryActions(room,[{type:'rest',kind:'sleep',minutes:180}]);
      expect(expired.locationId).toBe(lobby.locationId);
      expect(() => reduceState(expired,move)).toThrow();
    }
  });
  it('片单、映后谈和自助入住使用玩家文案', () => {
    const copy = JSON.stringify([films,filmExercises('bang'),luneRates]);
    expect(copy).toContain('香澄前辈');
    expect(copy).not.toMatch(/world_actions|LLM|MVU|调试|占位|TODO/);
  });
});
