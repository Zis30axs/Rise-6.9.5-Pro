import {poses,gestures,type Preset,type Angles,type Joints} from './stage-motion';

export const stageFormat = 'unread-city-stage-poses-v1';
export type StageEdits = Partial<Record<Preset, Record<string,Angles>>>;
export function readStageEdits(text:string,joints:Joints):StageEdits {
  if(text.length>160000)throw Error('姿态文件太大。');
  const raw=JSON.parse(text);
  const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
  if(!record(raw)||raw.format!==stageFormat||!record(raw.presets))throw Error('不是月读舞台的姿态文件。');
  const out:StageEdits={};
  for(const [preset,table] of Object.entries(raw.presets)){
    if(!(Object.hasOwn(poses,preset)||Object.hasOwn(gestures,preset))||!record(table))throw Error('无法识别这个姿态。');
    const result:Record<string,Angles>={};
    for(const [id,xyz] of Object.entries(table)){
      if(!joints.has(id)||!Array.isArray(xyz)||xyz.length!==3||!xyz.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=180))throw Error('动作角度无效。');
      result[id]=[xyz[0],xyz[1],xyz[2]];
    }
    out[preset as Preset]=result;
  }
  return out;
}
/** Restore the unedited frame before advancing animation; removing an edit also restores untracked joints. */
export function stageOverrides(joints:Joints){
  const previous=new Map<string,Angles>();
  return {
    restore(){for(const [id,xyz] of previous)joints.get(id)!.node.rotation.set(...xyz);previous.clear();},
    apply(table:Record<string,Angles>|undefined,raw:boolean,weight:number){
      if(!weight||!table)return;
      for(const [id,xyz] of Object.entries(table)){
        const entry=joints.get(id);if(!entry||entry.raw!==raw)continue;
        const r=entry.node.rotation;if(!previous.has(id))previous.set(id,[r.x,r.y,r.z]);
        const k=Math.PI/180;r.set(r.x+(xyz[0]*k-r.x)*weight,r.y+(xyz[1]*k-r.y)*weight,r.z+(xyz[2]*k-r.z)*weight);
      }
    },
  };
}
