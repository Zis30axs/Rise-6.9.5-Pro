import {describe,it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {Blob as NodeBlob} from 'node:buffer';
import {unzipSync} from 'fflate';
import manifest from '../assets/live2d-ensemble/manifest.json';
import {live2dIdentity,live2dNames} from '../src/runtime/live2d-identity';
import {createEnsembleSource,ensembleEmotion} from '../src/frontend/live2d-ensemble-assets';
import type {Live2dOutfit} from '../src/runtime/live2d-pack';
const ids=['bang-kokoro','bang-mashiro','bang-nanami','bang-aya','bang-himari','bang-yukina','bang-rokka','toyama-asuka','bang-arale','bang-nonoka','bang-viola'] as const;
const modern=['bang-arale','bang-nonoka','bang-viola'];
afterEach(()=>vi.unstubAllGlobals());
describe('resident Live2D imports',()=>{
  it('has real models for the eleven added people, distinct stable identities and no substring match',()=>{
    for(const id of ids){
      expect(live2dIdentity(id)).toBe(id);
      expect(live2dIdentity(live2dNames[id])).toBe(id);
      expect(live2dIdentity(live2dNames[id]+'的朋友')).toBeNull();
      expect(manifest.models.some(row=>row.person===id)).toBe(true);
    }
    expect(live2dIdentity('月岛麻里奈')).toBeNull();
  });
  it('uses model3 settings and real emotion names for modern assets, with original resource leases',async()=>{
    const selected=ids.map(id=>manifest.models.find(row=>row.person===id)!);
    const defs=new Set(selected.map(row=>'assets/'+row.definitionSha));
    const zip=readFileSync('assets/live2d-ensemble/unread-city-live2d.zip');
    const bytes=unzipSync(zip,{filter:row=>defs.has(row.name)});
    for(const row of selected){
      const data=JSON.parse(new TextDecoder().decode(bytes['assets/'+row.definitionSha]));
      const names=Object.keys(data.files);
      expect(names.some(name=>name.endsWith(modern.includes(row.person)?'.moc3':'.moc'))).toBe(true);
      expect(ensembleEmotion(data.definition,'平静').motion).toBeTruthy();
      vi.stubGlobal('__UC_LIVE2D__',{status:()=>({generation:1}),getAsset:async(sha:string)=>new NodeBlob([sha===row.definitionSha?JSON.stringify(data):'fixture'])});
      const make=vi.fn(()=> 'blob:'+Math.random());
      const revoke=vi.fn();vi.stubGlobal('URL',{createObjectURL:make,revokeObjectURL:revoke});
      const source=await createEnsembleSource(row as Live2dOutfit,new AbortController().signal);
      expect(source).toBeDefined();
      if(modern.includes(row.person)){
        expect(source!.modernDefinition?.FileReferences.Moc).toMatch(/\.moc3$/);
        expect(source!.modernDefinition?.FileReferences.Textures.length).toBeGreaterThan(0);
        expect(source!.definition).toBeUndefined();
      }else expect(source!.definition?.model).toMatch(/\.moc$/);
      source!.lease.release();expect(revoke).toHaveBeenCalledTimes(names.length);
    }
  });
});
