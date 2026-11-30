import type {Object3D} from 'three';
import type {VRM} from '@pixiv/three-vrm';

export const poses = {clasped:'姬君抚腹', mic:'歌姬持麦', relaxed:'优雅随身'} as const;
export const gestures = {wave:'挥手', heart:'比心', sing:'演唱', shy:'害羞', wink:'眨眼', nod:'点头'} as const;
export type Pose = keyof typeof poses;
export type Gesture = keyof typeof gestures;
export type Preset = Pose | Gesture;
export type Angles = [number, number, number];
export const durations: Record<Gesture, number> = {wave:2.8, heart:3.2, sing:3.6, shy:2.7, wink:2, nod:2.2};
const zero: Angles = [0,0,0];
export const mirror = ([x,y,z]: Angles): Angles => [x,-y,-z];
const mix = (a: Angles, b: Angles, t: number): Angles => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
// Calibrated against this model's clothing surface in the project-owned standalone stage.
const shoulder: Record<Pose,Angles> = {clasped:[-.367527,.538558,-.433620],relaxed:[-.364679,.552136,-.418644],mic:[.028155,.316181,-.572743]};
const elbow: Record<Pose,Angles> = {clasped:[-.270261,1.632063,-.241093],relaxed:[-.281148,1.311591,-.232273],mic:[.202586,2.081591,.176276]};
const wrist: Angles = [.469591,.107700,-.424086];
const curled: Angles[] = [[0,0,.45],[0,0,.75],[0,0,.25]];
const fingertips: Record<string,Angles[]> = {
  Thumb:[[-.02175,-1.10061,-.34084],[-.06418,-.28528,-.11309],[-.01202,-.04181,-.06007]],
  Index:[[-.00193,.12588,-.10343],[.00151,.36854,-.24289],[.00155,.32427,-.18690]],
  Middle:curled, Ring:curled, Little:curled,
};
export function collectJoints(vrm:VRM) {
  const joints = new Map<string,{node:Object3D; raw:boolean; rest:Angles}>(), humans=new Set<Object3D>();
  function add(id:string,node:Object3D,raw:boolean){const {x,y,z}=node.rotation;joints.set(id,{node,raw,rest:[x,y,z]});}
  for(const [id,bone] of Object.entries(vrm.humanoid.rawHumanBones)) {
    if(!bone)continue;
    humans.add(bone.node);
    const normal=vrm.humanoid.normalizedHumanBones[id as keyof typeof vrm.humanoid.normalizedHumanBones];
    if(normal)humans.add(normal.node);
    add(id,normal?.node??bone.node,!normal);
  }
  // Stable traversal indices, not untranslated rig names, identify the hair, skirt and helpers.
  let index=0;
  vrm.scene.traverse(node=>{if((node as Object3D & {isBone?:boolean}).isBone && !humans.has(node))add('detail-'+(++index),node,true);});
  return joints;
}
export type Joints = ReturnType<typeof collectJoints>;
export function gestureWeight(action:Gesture|null,seconds:number){
  if(!action)return 0;
  const p=Math.min(1,Math.max(0,seconds/durations[action]));
  if(p===1)return 0;
  if(action!=='heart')return Math.sin(p*Math.PI);
  const t=Math.min(1,p/.24,(1-p)/.26);return t*t*(3-2*t);
}
export function makeMotion(vrm:Pick<VRM,'expressionManager'>,joints:Joints) {
  const fingers = (['left','right'] as const).flatMap(side=>Object.entries(fingertips).flatMap(([finger,angles])=>
    (finger==='Thumb'?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal']).map((part,i)=>({
      node:joints.get(side+finger+part)?.node, angles:side==='left'?mirror(angles[i]):angles[i],
    }))));
  let leftTouch=1,rightTouch=1;
  return (pose:Pose,action:Gesture|null,weight:number,t:number,dt:number,live:boolean,sway:boolean)=>{
    const alpha=1-Math.exp(-17*dt),heart=action==='heart'?weight:0;
    const rotate=(node:Object3D|undefined,xyz:Angles,scale=1)=>{
      if(!node)return;const r=node.rotation;
      r.set(r.x+(xyz[0]*scale-r.x)*alpha,r.y+(xyz[1]*scale-r.y)*alpha,r.z+(xyz[2]*scale-r.z)*alpha);
    };
    const left=pose==='mic'?'clasped':pose;
    let ru=shoulder[pose],rl=elbow[pose];
    if(action==='wave'){ru=mix(ru,[.445996,.363522,-.007100],weight);rl=mix(rl,[.368145,.957161,.304083+.15*Math.sin(t*13)],weight);}
    if(action==='sing'){ru=mix(ru,shoulder.mic,weight);rl=mix(rl,elbow.mic,weight);}
    if(action==='shy'){ru=mix(ru,[.223896,.280681,-.360476],weight);rl=mix(rl,[.329136,1.867570,.287488],weight);}
    const hu:Angles=[.03661,.53772,-.73257],hl:Angles=[-.00315,1.95427,-.00189];
    rotate(joints.get('leftUpperArm')?.node,mirror(mix(shoulder[left],hu,heart)));
    rotate(joints.get('leftLowerArm')?.node,mirror(mix(elbow[left],hl,heart)));
    rotate(joints.get('rightUpperArm')?.node,mix(ru,hu,heart));rotate(joints.get('rightLowerArm')?.node,mix(rl,hl,heart));
    leftTouch+=((pose==='relaxed'?0:1-heart)-leftTouch)*alpha;
    const raised=action==='wave'||action==='shy'||action==='sing'?weight:heart;
    rightTouch+=((pose==='clasped'?1-raised:0)-rightTouch)*alpha;
    rotate(joints.get('leftHand')?.node,mix(mirror(mix(zero,wrist,leftTouch)),[1.14,0,0],heart));
    rotate(joints.get('rightHand')?.node,mix(mix(zero,wrist,rightTouch),[1.14,0,0],heart));
    for(const f of fingers)rotate(f.node,f.angles,heart);
    const tilt = action === 'wave' ? -.06*weight : action === 'shy' ? .06*weight : 0;
    rotate(joints.get('head')?.node,[action === 'nod' ? .06*Math.sin(t*10)*weight : .04*heart, sway ? .035*Math.sin(t*.9) : 0, tilt]);
    const expr=vrm.expressionManager;
    expr?.setValue('happy',Math.max(weight*.9,live ? .2 : .05));expr?.setValue('blinkRight',action==='wink'?weight:0);
    expr?.setValue('blink',sway?Math.max(0,1-Math.abs(t%4.1-2.1)/.09):0);
    expr?.setValue('aa',action==='sing'?weight*(.78+.12*Math.sin(t*8)):live&&sway?Math.max(0,.35*Math.sin(t*5.5)):0);
    return {leftTouch,rightTouch};
  };
}
