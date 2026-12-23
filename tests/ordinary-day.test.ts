// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { commitStoryTurn, createInitialState, parseState, reduceState, getNovelTravelQuote,getNovelWalkQuote,getNovelTramQuote } from '../src/runtime/model';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { activeProtagonist, enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import type { WorldState } from '../src/frontend/types';

const reload = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));
const turn = (s: WorldState, actions: object[], id: string) => {
  const result = parseGeneratedStory('<story>素世提起购物袋。</story><world_actions>'+JSON.stringify(actions)+'</world_actions>',s);
  return reload(commitStoryTurn(s, '买完东西就回家。',result,{userId:'u-'+id,assistantId:'a-'+id}));
};
const home = {type:'go_home'};
const shopping = [{type:'travel',locationId:'convenience'}, ...['milk','egg','tofu','vegetable','noodles','meat'].map(name =>
  ({type:'buy',itemId:'ingredient-'+name,quantity:name==='noodles'?2:1})),home];

describe('放学后的连续操作', () => {
  it('池袋出发，六种食材分包入账，回家后再明确进门，进厨房', () => {
    const s = reload(reduceState(enableProtagonists(createInitialState()),{type:'novel_travel',locationId:'commercial'}));
    const door = turn(s,shopping,'shop');
    expect(hereResidentialDoor(door)?.id).toBe('soyo-house');
    expect(door.interior).toBeNull();
    expect(door.player.balance).toBeLessThanOrEqual(s.player.balance-(120+144+80+90+280+180));
    for (const [name,count] of Object.entries({milk:3,egg:6,tofu:1,vegetable:2,noodles:4,meat:1})) {
      const quantity = (x: WorldState) => x.inventory.find(row=>row.itemId==='ingredient-'+name)?.quantity??0;
      expect(quantity(door)-quantity(s),name).toBe(count);
    }
    expect(turn(door,shopping,'shop')).toEqual(door);
    const inside = turn(door,[{type:'enter_interior',roomId:'soyo-house'}],'key');
    expect(inside.interior?.roomId).toBe('soyo-house-foyer');
    const kitchen = turn(inside,[{type:'travel',locationId:'soyo-house-kitchen'}],'cook');
    expect(kitchen.interior?.roomId).toBe('soyo-house-kitchen');
    expect(kitchen.player.balance).toEqual(door.player.balance);
  });

  it.each(['soyo','sakiko','emma','renako'] as const)('%s 同轮回家开门和按钮一致，不能远程进门或开别人的门', owner=>{
    const start = enableProtagonists(createInitialState());
    const s = owner===activeProtagonist(start)?start:reduceState(start,{type:'switch_protagonist',target:owner});
    const enter = {type:'enter_interior',roomId:protagonistHomeRooms[owner]} as const;
    const address = owner==='soyo'?'toyokawa-house':'soyo-house';
    const outside = reduceState(s,{type:'novel_travel',locationId:'commercial'});
    const copy = reload(outside);
    expect(()=>turn(outside,[enter],'remote')).toThrow();
    expect(()=>turn(outside,[{type:'travel',locationId:address},{...enter,roomId:address}],'intruder')).toThrow();
    expect(outside).toEqual(copy);
    const entered=turn(outside,[home,enter],'mine');
    const pressed=reduceState(reduceState(outside,{type:'novel_travel',locationId:enter.roomId}),enter);
    expect(entered.interior).toEqual(pressed.interior);
    expect(entered.clock).toEqual(pressed.clock);
    expect(entered.player.balance).toEqual(pressed.player.balance);
  });

  it('最后一项超出预算，前几项和交通一起撤回',()=>{
    const start=createInitialState();
    start.player.balance=500;
    const s=enableProtagonists(start);
    const copy=structuredClone(s);
    expect(()=>turn(s,shopping,'overdraft')).toThrow(/余额|日元/);
    expect(s).toEqual(copy);
  });
});

it('南池袋公园到口袋公园按实际路线报价，三种方式到账一致',()=>{
  const from=reduceState(enableProtagonists(createInitialState()),{type:'novel_travel',locationId:'minami-ikebukuro-park'});
  const s=reduceState(from,{type:'wait',minutes:3});
  Object.assign(s.player,{health:90,satiety:82,stress:10});
  const locationId='pocket-park';
  const walk=getNovelWalkQuote(s,locationId);
  const bus=getNovelTravelQuote(s,locationId);
  expect(walk.minutes).toBe(25);
  expect(walk.energyCost).toBeLessThan(6);
  expect(bus.stopWalkMinutes).toBe(bus.minutes-bus.rides.reduce((sum,leg)=>sum+leg.minutes,0));
  for (const [mode,getQuote] of [[undefined,getNovelTravelQuote],['walk',getNovelWalkQuote],['tram',getNovelTramQuote]] as const) {
    const quote=getQuote(s,locationId);
    if (mode === undefined) {
      expect(quote.minutes).toBeLessThan(51);
      expect(quote.fare).toBeLessThanOrEqual(210);
    }
    expect(quote.blockedReason).toBeNull();
    const dest=reload(reduceState(s,{type:'novel_travel',locationId,mode}));
    expect(gameMinute(dest)-gameMinute(s)).toBe(quote.minutes);
    expect(s.player.balance-dest.player.balance).toBe(quote.fare);
    expect(s.player.energy-dest.player.energy).toBeCloseTo(quote.energyCost,2);
  }
});

it('逐对比对街区出行，检查时间、车费、体力、落点、读档和失败回滚',()=>{
  const places = ['commercial','gate','street-cafe','home','bus-stop','soyo-house','downtown',
    'residential-rokka','residential-aya','residential-supermarket','pocket-park','convenience','minami-ikebukuro-park','grand-commercial'];
  let completed=0, blocked=0;
  for(const start of places) {
    const s=reload(reduceState(createInitialState(),{type:'novel_travel',locationId:start}));
    const before=structuredClone(s);
    for(const locationId of places) {
      if(start===locationId) continue;
      for(const [mode,getQuote] of [[undefined,getNovelTravelQuote],['walk',getNovelWalkQuote],['tram',getNovelTramQuote]] as const) {
        const reason=[start,locationId,mode??'auto'].join(' -> ');
        const quote=getQuote(s,locationId);
        const travel=()=>reduceState(s,{type:'novel_travel',locationId,mode});
        if(quote.blockedReason) {
          expect(travel,reason).toThrow(quote.blockedReason);
          blocked++;
          continue;
        }
        const dest=reload(travel());
        expect(gameMinute(dest)-gameMinute(s),reason).toBe(quote.minutes);
        expect(s.player.balance-dest.player.balance,reason).toBe(quote.fare);
        expect(s.player.energy-dest.player.energy,reason).toBeCloseTo(quote.energyCost,2);
        expect(hereResidentialDoor(dest)?.id??dest.locationId,reason).toBe(locationId);
        completed++;
      }
    }
    expect(s).toEqual(before);
  }
  expect(completed+blocked).toBe(546);
  expect(completed).toBeGreaterThanOrEqual(364);
},60000);
