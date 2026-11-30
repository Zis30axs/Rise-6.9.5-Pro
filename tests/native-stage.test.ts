import {describe,it,expect} from 'vitest';
import {Object3D,Mesh,MeshBasicMaterial,BufferGeometry,Float32BufferAttribute} from 'three';
import {gestureWeight,makeMotion,type Joints} from '../src/frontend/phone/stage-motion';
import {readStageEdits,stageFormat,stageOverrides} from '../src/frontend/phone/stage-edits';
import {makeStageCloth} from '../src/frontend/phone/stage-cloth';
import {startStageFrames} from '../src/frontend/phone/stage-frames';
function joint(raw=false){return {node:new Object3D(),raw,rest:[0,0,0] as [number,number,number]};}
describe('native stage motion',()=>{
 it('uses the stage window only, pauses offscreen and cancels even frame id zero',()=>{
   const host=document.createElement('iframe');document.body.append(host);
   const doc=host.contentDocument!,win=doc.defaultView!,queue=new Map<number,FrameRequestCallback>(),steps:number[]=[];
   let hidden=true,id=0;Object.defineProperty(doc,'hidden',{get:()=>hidden});
   win.requestAnimationFrame=cb=>{const key=id++;queue.set(key,cb);return key;};win.cancelAnimationFrame=key=>{queue.delete(key);};
   const visible=(value:boolean)=>{hidden=!value;doc.dispatchEvent(new win.Event('visibilitychange'));};
   const tick=(now:number)=>{expect(queue.size).toBe(1);const [key,cb]=[...queue][0];queue.delete(key);cb(now);};
   const stop=startStageFrames(doc,dt=>{steps.push(dt);if(steps.length===4)stop();});
   try {
     expect(queue.size).toBe(0);visible(true);visible(true);expect([...queue.keys()]).toEqual([0]);
     visible(false);expect(queue.size).toBe(0);visible(true);tick(100);tick(116);tick(3116);
     expect(steps).toEqual([0,.016,.05]);visible(false);expect(queue.size).toBe(0);
     visible(true);tick(3600000);expect(steps).toEqual([0,.016,.05,0]);expect(queue.size).toBe(0);
     visible(false);visible(true);expect(queue.size).toBe(0);
   } finally {stop();host.remove();}
 });
 it('holds a mirrored articulated heart, including all thumb joints, and releases it',()=>{
   const joints:Joints=new Map();for(const s of ['left','right'])for(const part of ['ThumbMetacarpal','ThumbProximal','ThumbDistal','IndexDistal'])joints.set(s+part,joint());
   const update=makeMotion({},joints);const hold=gestureWeight('heart',1.5);
   expect(hold).toBe(1);for(let i=0;i<60;i++)update('clasped','heart',hold,i/60,1/60,true,false);
   for(const part of ['ThumbMetacarpal','ThumbProximal','ThumbDistal','IndexDistal']){const l=joints.get('left'+part)!.node.rotation,r=joints.get('right'+part)!.node.rotation;expect(l.y).toBeCloseTo(-r.y);expect(Math.abs(l.y)).toBeGreaterThan(.02);}
   expect(gestureWeight('heart',3.2)).toBe(0);for(let i=0;i<90;i++)update('relaxed',null,0,i/60,1/60,false,false);expect(joints.get('rightIndexDistal')!.node.rotation.y).toBeCloseTo(0);
 });
 it('applies only known, bounded edits in the correct pass; reset restores the original frame',()=>{
   const joints:Joints=new Map([['rightHand',joint()],['detail-1',joint(true)]]),over=stageOverrides(joints);
   const data=(presets:unknown)=>JSON.stringify({format:stageFormat,presets});const src=readStageEdits(data({mic:{rightHand:[0,90,0],'detail-1':[0,0,-45]}}),joints);
   over.apply(src.mic,false,1);expect(joints.get('rightHand')!.node.rotation.y).toBeCloseTo(Math.PI/2);expect(joints.get('detail-1')!.node.rotation.z).toBe(0);
   over.apply(src.mic,true,1);expect(joints.get('detail-1')!.node.rotation.z).toBeCloseTo(-Math.PI/4);over.restore();expect(joints.get('detail-1')!.node.rotation.z).toBe(0);
   for(const table of [{unknown:[0,0,0]},{rightHand:[0,190,0]},{rightHand:[0,0]}])expect(()=>readStageEdits(data({mic:table}),joints)).toThrow();
 });
 it('moves only garment vertices and restores them when motion is disabled',()=>{
   const geom=new BufferGeometry(), p=new Float32BufferAttribute([-.088,1.012,-.18, .088,1.012,-.18, 0,.78,-.12, 0,1,.2, .08,1,.2, 0,.9,.2],3);geom.setAttribute('position',p);geom.addGroup(0,3,0);geom.addGroup(3,3,1);
   const dress=new MeshBasicMaterial(),skin=new MeshBasicMaterial();dress.name='Tops_CLOTH';const mesh=new Mesh(geom,[dress,skin]);const update=makeStageCloth(mesh),before=Array.from(p.array);for(let i=0;i<30;i++)update(true,1/60,i/60,1,1);
   expect(Array.from(p.array).slice(0,9)).not.toEqual(before.slice(0,9));expect(Array.from(p.array).slice(9)).toEqual(before.slice(9));update(false,1/60,1,0,0);expect(Array.from(p.array)).toEqual(before);geom.dispose();dress.dispose();skin.dispose();
 });
});
