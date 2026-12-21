// @vitest-environment node
import { describe,expect,it } from 'vitest';
import { currentTableMeal,parseTableMeals,retireFinishedMeal,type TableMeal } from '../src/runtime/table-meal';
import { createInitialState,parseState,reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

const base=()=>{
  const state = createInitialState();state.clock={day:4,hour:12,minute:0};
  return reduceState(reduceState(enableProtagonists(state),{type:'choose_academics',majorId:'music'}),{type:'novel_travel',locationId:'commercial'});
};
const bill:TableMeal={owner:'soyo',id:'eat-meal',locationId:'commercial',roomId:null,started:6480,
  eaten:5,price:360,minutes:20,photographed:true};
describe('未结餐单',()=>{
  it('persists independently per owner; a clock tick never clears another table',()=>{
    const state=parseState({...base(),tableMeals:[bill,{...bill,owner:'sakiko',eaten:1}]});
    const tick=reduceState(state,{type:'wait',minutes:1});
    expect(parseState(JSON.parse(JSON.stringify(tick))).tableMeals).toEqual(state.tableMeals);
    expect(currentTableMeal(reduceState(tick,{type:'switch_protagonist',target:'sakiko'}))?.eaten).toBe(1);
    const next=retireFinishedMeal(tick,'eat-meal',bill.started);
    expect(next.tableMeals).toEqual([{...bill,owner:'sakiko',eaten:1}]);
    expect(tick.tableMeals).toHaveLength(2);
    expect(()=>retireFinishedMeal(next,'eat-meal',bill.started)).toThrow();
    expect(()=>retireFinishedMeal(tick,'eat-meal',bill.started+1)).toThrow();
  });
  it('cannot settle a partial plate, switch dishes or pay from another location',()=>{
    const state={...base(),tableMeals:[{...bill,eaten:4}]};
    expect(()=>retireFinishedMeal(state,'eat-meal',bill.started)).toThrow();
    expect(()=>retireFinishedMeal({...state,tableMeals:[bill]},'eat-noodles',bill.started)).toThrow();
    expect(()=>retireFinishedMeal({...state,locationId:'cafe',tableMeals:[bill]},'eat-meal',bill.started)).toThrow();
  });
  it('rejects corrupt or duplicate receipts instead of granting a meal',()=>{
    for(const bad of [[bill,bill],[{...bill,price:-20}],[{...bill,eaten:6}],[{...bill,eaten:0}],[{...bill,id:'unknown-meal'}],[{...bill,owner:'bob'}]])
      expect(()=>parseTableMeals(bad)).toThrow();
  });
});
