// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { ourNotesCatalog, ourNotesPeople, withOurNotes, type Live2dOutfit } from '../src/runtime/live2d-pack';
import { live2dIdentity } from '../src/runtime/live2d-identity';
import { clearOurNotesCache, downloadOurNotesModel, ourNotesAssetUrl } from '../src/frontend/live2d-ournotes-assets';
const key='004_school_summer_hs';
const root='https://haneoka.org/runtime/intl/live2d/'+key+'/';
afterEach(async()=>{vi.unstubAllGlobals();await clearOurNotesCache();});
it('keeps common clothing, exact identities and six Soyo variants; keeps packaged entries',()=>{
  expect(ourNotesCatalog).toHaveLength(155);expect(Object.keys(ourNotesPeople)).toHaveLength(55);
  expect(new Set(ourNotesCatalog.map(row=>row.key)).size).toBe(155);
  expect(ourNotesCatalog.filter(row=>row.person==='soyo')).toHaveLength(6);
  expect(ourNotesCatalog.filter(row=>row.offline)).toHaveLength(22);
  expect(ourNotesCatalog.filter(row=>row.key.endsWith('_glasses')).map(row=>row.key)).toEqual([
    '002_casual_spring_01_glasses','002_roomwear_01_glasses','002_school_winter_hs_1st_glasses',
  ]);
  expect(live2dIdentity('峰月律')).toBe('ournotes-person-013');expect(live2dIdentity('长崎素世')).toBe('soyo');
  const offline:Live2dOutfit={id:'ournotes-soyo-casual_spring_01',person:'soyo',label:'春季常服',description:'',tags:['casual'],definitionSha:'a',bundledSoyo:false};
  const original={installed:true,enabled:true,generation:1,pack:'p',models:[offline]};
  const merged=withOurNotes(original);expect(merged.models).toHaveLength(155);expect(merged.models[0]).toBe(offline);
  expect(merged.models.find(row=>row.ourNotesKey==='004_live-mode_live_01_low')).toBeUndefined();
  expect(merged.models.some(row=>row.ourNotesKey==='004_halloween_01')).toBe(false);
  expect(ourNotesCatalog.every(row=>!/(?:live-mode|halloween|child_|silhouette|_mask|_low|virtual)/.test(row.key))).toBe(true);
  expect(withOurNotes({...original,enabled:false}).models).toEqual([offline]);
});
it('permits only allowlisted model and texture data, never a sound or arbitrary host',()=>{
  expect(ourNotesAssetUrl(key,'model.moc3','moc3')).toBe(root+'model.moc3');
  expect(()=>ourNotesAssetUrl(key,'../../other/model.moc3','moc3')).toThrow();
  expect(()=>ourNotesAssetUrl(key,'https://wrong.example/model.moc3','moc3')).toThrow();
  expect(()=>ourNotesAssetUrl(key,'sound.ogg','json')).toThrow();
  expect(()=>ourNotesAssetUrl('unlisted','model.moc3','moc3')).toThrow();
  expect(()=>ourNotesAssetUrl('004_halloween_01','model.moc3','moc3')).toThrow();
});
it('downloads only referenced visual resources, normalizes action names and reuses the complete cache',async()=>{
  const descriptor={Version:3,FileReferences:{Moc:'model.moc3',Textures:['texture.png'],Motions:{Motion:[{File:'motions/mtn_idle01_C.motion3.json',Sound:'unwanted.ogg'}]},Expressions:[{Name:'exp_smile01',File:'expressions/smile.exp3.json'}]}};
  const fetcher=vi.fn(async(url:string)=>new Response(url.endsWith('model3.json')?JSON.stringify(descriptor):url.endsWith('.moc3')?'MOC3':url.endsWith('.png')?new Uint8Array([137,80,78,71,13,10,26,10]):'{}'));
  vi.stubGlobal('fetch',fetcher);
  const result=await downloadOurNotesModel(key);expect(result.data.definition.motions.idle01).toHaveLength(1);expect(result.data.definition.expressions[0].name).toBe('smile01');
  expect(Object.keys(result.data.files)).toHaveLength(4);expect(fetcher).toHaveBeenCalledTimes(5);
  expect(fetcher.mock.calls.every(([url])=>!url.endsWith('.ogg'))).toBe(true);
  await downloadOurNotesModel(key);expect(fetcher).toHaveBeenCalledTimes(5);
});
it('never caches a partial failed model',async()=>{
  const fetcher=vi.fn(async(url:string)=>new Response(url.endsWith('model3.json')?JSON.stringify({Version:3,FileReferences:{Moc:'model.moc3',Textures:['texture.png']}}):'bad'));
  vi.stubGlobal('fetch',fetcher);await expect(downloadOurNotesModel(key)).rejects.toThrow();const count=fetcher.mock.calls.length;
  await expect(downloadOurNotesModel(key)).rejects.toThrow();expect(fetcher.mock.calls.length).toBeGreaterThan(count);
});
