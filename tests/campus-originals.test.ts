import { describe, expect, it } from 'vitest';
import { applyStoryActions, commitStoryTurn, createInitialState, locations, parseState, reduceState } from '../src/runtime/model';
import { campusIndividuals, campusOrganizations, campusPhoneGroups, campusStoryFocus, campusWorkshops } from '../src/runtime/campus-originals';
import { campusOriginalBonds } from '../src/runtime/campus-original-bonds';
import { allResidentCast, residentById, residentGroupForNpc, residentPresence } from '../src/runtime/npc-cast';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { getAcademicMajor, getAcademicSubjectById } from '../src/runtime/academics';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { meshForPerson, relationshipNetwork } from '../src/frontend/relationship-network';
import { worldSceneRoster, residentCurrentLocationId } from '../src/runtime/world-presence';
import { scenePersonAnchors } from '../src/runtime/scene-context';
import { resolveNetworkAccount } from '../src/runtime/network-identities';
import { characterForPerson, npcPortraitIds } from '../src/frontend/character-appearance';
import { ownPhoneGroups } from '../src/runtime/npc-phone';
import affinityBook from '../src/worldbook/campus-affinity.json';
import { AFFINITY_TIERS } from '../src/runtime/affinity-tiers';
import { affinityPersonaPrompt } from '../src/runtime/affinity-personas';
import book from '../src/worldbook/campus-originals.json';
import type { WorldState } from '../src/frontend/types';

const monday = gameDayFromISO('2025-09-08');
const knownLocations = new Set(locations.map(row => row.id));
const clock = (weekday: number, hour: number, minute = 0) => ({ day: monday + weekday - 1, hour, minute });
const travel = (s: WorldState, locationId: string) => reduceState(s, { type: 'novel_travel', locationId, mode: 'walk' });

describe('星见丘原创人物、组织与校园活动', () => {
  it('逐人核对稳定 ID、学籍、日程、房间、室外锚点、素材回退和群引用', () => {
    expect(campusIndividuals.size).toBe(37);
    expect(residentById('oc-dropout')).toBeUndefined();
    expect(resolveNetworkAccount('person:oc-dropout')).toBeNull();
    expect(npcPortraitIds).not.toContain('oc-dropout');
    expect(affinityBook.entries).toHaveLength(campusIndividuals.size * AFFINITY_TIERS.length);
    expect(new Set(allResidentCast.map(p => p.id)).size).toBe(allResidentCast.length);
    expect(book.entries.every(e => e.enabled && !e.constant && e.keys.length > 0)).toBe(true);
    expect(campusOrganizations.has('oc-mib')).toBe(true);
    expect(residentById('oc-mib')).toBeUndefined();
    expect(resolveNetworkAccount('黑衣人')).toBeNull();
    const office = travel(createInitialState(),'uni-admin-seminar');
    const duty = applyStoryActions(office, [{type:'create_npc',npcId:'npc-duty-aoki',reason:'本周轮值',
      definition:{name:'青木',identity:'鹰酱家族项目组随员',description:'替今天来办事的学生核对回执。'}}]);
    expect(worldSceneRoster(parseState(duty)).some(r => r.person.id === 'npc-duty-aoki')).toBe(true);
    expect(duty.npcWorld!.npcs[0].npcId).not.toBe('oc-mib');
    for (const [id, entry] of campusIndividuals) {
      const person = residentById(id)!;
      expect(person.name).toBe(entry.name);
      const tiers = affinityBook.entries.filter(e => e.extensions.affinityPersona.characterId === id);
      expect(tiers.map(e => e.extensions.affinityPersona.tier)).toEqual(AFFINITY_TIERS.map(t => t.id));
      expect(tiers.every(e => !e.enabled && !e.constant && !e.keys.length && e.content.length >= 6)).toBe(true);
      if (person.majorId) expect(getAcademicMajor(person.majorId)).toBeTruthy();
      expect(resolveNetworkAccount(entry.name)?.personId).toBe(id);
      expect(npcPortraitIds).toContain(characterForPerson(id));
      expect(knownLocations.has(person.home)).toBe(true);
      expect(scenePersonAnchors.some(a => a.id === person.anchor)).toBe(true);
      for (const group of entry.extensions.affiliations ?? []) expect(campusOrganizations.has(group), group).toBe(true);
      const sessions = (entry.extensions.affiliations ?? []).map(g => campusOrganizations.get(g)!.extensions.session!);
      for (const s of [...entry.extensions.routine!, ...sessions]) {
        expect(knownLocations.has(s.locationId), s.locationId).toBe(true);
        expect(s.weekdays.every(d => d >= 1 && d <= 7)).toBe(true);
        expect(s.start < s.end && s.start >= 0 && s.end <= 1440).toBe(true);
        if (s.anchorId) expect(scenePersonAnchors.find(a => a.id === s.anchorId)?.locationId).toBe(s.locationId);
        else expect(getCampusInterior(s.locationId)).toBeTruthy();
      }
      let visible = 0;
      for (let d = 1; d <= 7; d++) for (let h = 0; h < 24; h++) {
        const presence = residentPresence(id, clock(d,h))!;
        expect(knownLocations.has(presence.locationId), id + '@' + presence.locationId).toBe(true);
        if (presence.available) visible++;
      }
      expect(visible, person.name).toBeGreaterThan(0);
      expect(residentPresence(id,clock(1,2))?.available).toBe(false);
    }
    for (const g of Object.values(campusPhoneGroups)) {
      expect(g.memberIds.every(id => campusIndividuals.has(id))).toBe(true);
      expect(g.memberIds.some(id => residentGroupForNpc(id)?.id === g.id)).toBe(true);
    }
  });

  it('关系网逐对保存两端的称谓和好感，四位主角从自己的既有人际关系开局', () => {
    const state = enableProtagonists(createInitialState());
    const graph = relationshipNetwork(state,'soyo');
    const pairs = new Set<string>();
    for (const [a,b,l,la,r,ra] of campusOriginalBonds) {
      const key = [a,b].sort().join('|');
      expect(pairs.has(key)).toBe(false);
      pairs.add(key);
      expect(graph.pairs.get(key)?.preset.get(a)).toMatchObject({label:l,affinity:la});
      expect(graph.pairs.get(key)?.preset.get(b)).toMatchObject({label:r,affinity:ra});
    }
    const side = (a:string,b:string) => meshForPerson(graph,a).nodes.find(p => p.id === b);
    expect(side('oc-hungary','oc-austria')).toMatchObject({ affinity:92,roleLabel:'单恋、正在追求' });
    expect(side('oc-austria','oc-hungary')?.affinity).toBe(56);
    expect(side('oc-deutschland','oc-france')?.roleLabel).toBe('现任恋人');
    expect(side('oc-deutschland','oc-austria')?.roleLabel).toContain('前任');
    expect(side('oc-nvidia','oc-amd')?.roleLabel).toContain('表姐');
    expect(graph.people.has('oc-dropout')).toBe(false);
    expect(side('oc-kaiser','oc-deutschland')?.roleLabel).toBe('放心不下的妹妹');
    expect(side('oc-deutschland','oc-kaiser')?.roleLabel).toBe('严厉的长姐');
    for (const owner of ['soyo','sakiko','emma','renako'] as const) {
      expect(personState(state,owner).contacts.some(c => campusIndividuals.has(c.id))).toBe(false);
      expect([...graph.pairs.values()].some(p => p.a === owner && campusIndividuals.has(p.b) || p.b === owner && campusIndividuals.has(p.a))).toBe(false);
    }
  });

  it('年级联络、实验室与协会有轮值和在场，时间推进后离场，夜间保留私人时间', () => {
    for (const id of ['oc-avic','oc-aim120','oc-deutschland'])
      expect(residentPresence(id,clock(1,17,30))?.locationId).toBe('uni-union-studio');
    expect(residentPresence('oc-hongqi',clock(3,17,30))?.locationId).toBe('uni-union-desk');
    expect(residentPresence('oc-kaiser',clock(1,9,30))?.activity).toContain('博士');
    expect(residentPresence('oc-austria',clock(1,9,30))?.activity).toContain('硕士');
    expect(residentPresence('oc-rhein',clock(6,10))?.anchorId).toBe('construction-west');
    const s = travel(createInitialState(),'uni-clubs-seminar');
    s.clock = clock(2,17,30);
    expect(worldSceneRoster(s).map(r => r.person.id)).toContain('oc-sukhoi');
    const later = reduceState(s,{ type:'wait',minutes:60 });
    expect(worldSceneRoster(later).some(r => r.person.id === 'oc-sukhoi')).toBe(false);
    const moved = enableProtagonists(later);
    const at = (moved.clock.day-1)*1440 + moved.clock.hour*60 + moved.clock.minute;
    moved.protagonists!.otherSideNpc = { 'oc-sukhoi': {locationId:'faculty-music',at,until:at+45,status:'来帮忙搬谱架'} };
    expect(residentCurrentLocationId(moved,'oc-sukhoi')).toBe('faculty-music');
  });

  it('十项校园活动通过实际互动结算，学习收益、时钟与房间状态可往返存档', () => {
    const student = reduceState(createInitialState(),{type:'choose_academics',majorId:'mathematics'});
    expect(campusWorkshops).toHaveLength(10);
    for (const w of campusWorkshops) {
      const state = travel(student,w.roomId);
      state.clock = clock(w.session.weekdays[0], 23);
      expect(() => applyStoryActions(state,[{type:'interact',interactionId:w.id}])).toThrow('不开放');
      state.clock = clock(w.session.weekdays[0], Math.floor(w.session.start / 60), w.session.start % 60);
      state.player.stress = 50;
      const room = getCampusInterior(w.roomId)!;
      expect(room.interactions.some(i => i.id === w.id)).toBe(true);
      expect(room.description).toContain('登记');
      const after = applyStoryActions(state,[{type:'interact',interactionId:w.id}]);
      expect(after.clock).not.toEqual(state.clock);
      if (w.subject) {
        expect(getAcademicSubjectById(w.subject),w.subject).toBeTruthy();
        expect(after.academics!.lastGain).toMatchObject({subjectId:w.subject,interactionId:w.id});
        expect(after.academics!.lastGain!.points).toBeGreaterThan(0);
      } else {
        expect(after.player.stress).toBeLessThan(state.player.stress);
        if (w.id === 'oc-winter-workshop') expect(after.gymTraining).toBeDefined();
      }
      expect(parseState(JSON.parse(JSON.stringify(after))).interior).toEqual(after.interior);
    }
  });

  it('正文可以改变一方的态度，存档与切换视角后另一方仍保留自己的关系', () => {
    const state = enableProtagonists(createInitialState());
    const change = { type: 'campus_bond' as const, from:'oc-austria',to:'oc-hungary',label:'决定开始交往',affinity:81,reason:'演奏会后明确答应了追求' };
    const words = '<story>|欧斯特莱希|平静|我想和你试着交往。|</story><phone_messages>[]</phone_messages><world_actions>' + JSON.stringify([change]) + '</world_actions>';
    const reply = parseGeneratedStory(words, state);
    const ids = {userId:'concert-user',assistantId:'concert'};
    const saved = parseState(commitStoryTurn(state,'演奏会散场了。',reply,ids));
    const replay = commitStoryTurn(saved,'演奏会散场了。',reply,ids);
    const switched = reduceState(replay,{type:'switch_protagonist',target:'sakiko'});
    expect(switched.npcWorld!.campusBonds).toHaveLength(1);
    const graph = relationshipNetwork(switched,'sakiko');
    expect(meshForPerson(graph,change.from).nodes.find(n => n.id === change.to)).toMatchObject({roleLabel:change.label,affinity:81});
    expect(meshForPerson(graph,change.to).nodes.find(n => n.id === change.from)?.affinity).toBe(92);
    const newRelation = applyStoryActions(state,[{...change,from:'oc-austria',to:'oc-sukhoi'}]);
    const unspoken = meshForPerson(relationshipNetwork(newRelation,'soyo'),'oc-sukhoi').nodes.find(n => n.id === 'oc-austria');
    expect(unspoken).toMatchObject({roleLabel:'态度未明',affinity:null});
    expect(() => applyStoryActions(state,[{...change,to:'oc-mib'}])).toThrow();
    expect(() => applyStoryActions(state,[{...change,to:change.from}])).toThrow();
  });

  it('停用人物的旧档能读回，保留私聊和其他人的关系，但不再安排出场', () => {
    const old = JSON.parse(JSON.stringify(enableProtagonists(createInitialState())));
    const former = 'oc-dropout';
    old.npcProfessions.people[former] = {majorId:null,careerId:null,qualification:null,careerExperience:0};
    old.wardrobe = { [former]: {category:'casual'} };
    const kept = {from:'oc-kaiser',to:'oc-deutschland',affinity:84,label:'妹妹',reason:'一起看展'};
    old.npcWorld = {npcs:[],bags:{},items:[],campusBonds:[kept,{...kept,to:former},{...kept,from:former}]};
    old.contacts.push({id:former,name:'旧联系人',tag:'认识',summary:'曾经见过',affinity:0,status:'认识',
      sourcePersonId:former,portraitId:former,isMain:true});
    old.phone.push({id:'earlier',npcId:former,text:'折椅已经还了。',read:true,at:'第 1 天 07:00'});
    old.protagonists.internet = {
      guests:[],follows:[['person:soyo','person:' + former]],
      posts:[
        {id:'old',author:'person:' + former,text:'借用折椅',at:0,parent:null,likes:[]},
        {id:'reply',author:'person:soyo',text:'收到了',at:0,parent:'old',likes:['person:' + former]},
      ],
    };
    const state = parseState(old);
    expect(state.npcProfessions!.people[former]).toBeUndefined();
    expect(state.wardrobe?.[former]).toBeUndefined();
    expect(state.npcWorld!.campusBonds).toEqual([kept]);
    expect(state.phone).toEqual(old.phone);
    expect(state.contacts.find(c => c.id === former)?.portraitId).toBe('busin');
    expect(relationshipNetwork(state,'soyo').people.has(former)).toBe(false);
    expect(state.protagonists!.internet).toMatchObject({follows:[],posts:[{id:'reply',parent:null,likes:[]}]});
    expect(parseState(state).phone).toEqual(state.phone);
    expect(() => applyStoryActions(state,[{...kept,type:'campus_bond',to:former}])).toThrow();
  });

  it('旧档补入新名册，已有专业、联系人、余额和私聊照旧', () => {
    const old = enableProtagonists(createInitialState());
    for (const id of campusIndividuals.keys()) delete old.npcProfessions!.people[id];
    old.npcProfessions!.people['bang-anon'].careerExperience = 17;
    const restored = parseState(JSON.parse(JSON.stringify(old)));
    for (const id of campusIndividuals.keys()) expect(restored.npcProfessions!.people[id]).toBeDefined();
    expect(restored.npcProfessions!.people['bang-anon']).toEqual(old.npcProfessions!.people['bang-anon']);
    expect(restored.contacts).toEqual(old.contacts);
    expect(restored.player.balance).toBe(old.player.balance);
    expect(restored.phone).toEqual(old.phone);
    expect(restored.protagonists!.npcPhone).toEqual(old.protagonists!.npcPhone);
  });

  it('世界书按当前人物和地点选取，异地的普通回合不带整批档案', () => {
    const quiet = campusStoryFocus('收起雨伞',[],'gate',2,1050);
    expect(quiet.people).toEqual([]);
    expect(quiet.groups).toEqual([]);
    const one = campusStoryFocus('问卡尔蹦借一支笔',['oc-sukhoi'],'uni-clubs-seminar',2,1050);
    expect(one.people.map(p => p.id)).toEqual(['oc-carbon','oc-sukhoi']);
    expect(one.groups.map(g => g.name)).toEqual(['航空创新协会']);
    expect(campusStoryFocus('找黑衣人',[],'gate',1,400).groups[0]?.name).toBe('黑衣人');
    expect(campusStoryFocus('676767',[],'gate',1,400).people).toEqual([]);
  });

  it('在协会当面结识、接受群邀请、发信，并从存档恢复群成员及真实消息', () => {
    const arrival = createInitialState();
    arrival.clock = clock(2,17);
    let s = travel(enableProtagonists(arrival),'uni-clubs-seminar');
    const npcId = 'oc-sukhoi';
    s = reduceState(s,{type:'encounter',personId:npcId});
    for (const kind of ['contact','group'] as const) {
      const quote = kind === 'contact' ? '要交换手机号码吗？' : '一起进群聊吧。';
      const reply = {text:'|苏霍伊|happy|' + quote + '|', phoneMessages:[],
        contactRequests:[{kind,npcId,evidenceId:'current',quote}]};
      s = commitStoryTurn(s,'我听他说。',reply,{userId:'user-'+kind,assistantId:'reply-'+kind});
      const req = s.protagonists!.npcPhone!.requests.find(r => r.kind === kind && r.npcId === npcId)!;
      s = reduceState(s,{ type:'phone_app',owner:'soyo',requestId:'ok-'+kind,
        command:{type:'resolve_contact_request',id:req.id,accept:true} });
    }
    expect(s.contacts.find(c => c.id === npcId)?.affinity).toBe(0);
    expect(affinityPersonaPrompt(s, null, '和苏霍伊聊聊')).toContain('借出桌角的一支铅笔');
    expect(affinityPersonaPrompt(s, null, '去听音乐')).not.toContain('借出桌角的一支铅笔');
    expect(ownPhoneGroups(s).find(g => g.id === 'oc-aero')?.members.length).toBe(campusPhoneGroups['oc-aero'].memberIds.length);
    s = applyStoryActions(s,[{type:'send_sms',targetId:'oc-aero',text:'大家周二见。'}],'group-hello');
    expect(parseState(JSON.parse(JSON.stringify(s))).protagonists!.npcPhone!.messages.at(-1)).toMatchObject({targetId:'oc-aero',text:'大家周二见。'});
  });
});
