<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,watch} from 'vue';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {VRMLoaderPlugin,VRMUtils,type VRM,type VRMHumanBoneName} from '@pixiv/three-vrm';
import modelUrl from '../../../assets/kaguya-live/kaguya.vrm?url';
import {poses,gestures,durations,collectJoints,gestureWeight,makeMotion,mirror,type Angles,type Pose,type Gesture,type Preset,type Joints} from './stage-motion';
import {readStageEdits,stageFormat,stageOverrides,type StageEdits} from './stage-edits';
import {makeStageCloth} from './stage-cloth';
import {startStageFrames} from './stage-frames';

const props=defineProps<{live:boolean;binding:string}>();
const host=ref<HTMLElement>(),panel=ref<HTMLElement>(),ready=ref(false),notice=ref('正在准备月读舞台…');
const pose=ref<Pose>('clasped'),action=ref<Gesture|null>(null),editing=ref(false),sway=ref(false),cloth=ref(false);
const selected=ref('rightHand'),ids=ref<string[]>([]),angles=ref<Angles>([0,0,0]);
const storageKey=`${stageFormat}:${props.binding}`,preset=computed<Preset>(()=>action.value??pose.value);
let edits:StageEdits={},joints:Joints=new Map(),elapsed=0,dead=false,needsAngles=false;
let renderer:THREE.WebGLRenderer|undefined,vrm:VRM|undefined,controls:OrbitControls|undefined,resize:ResizeObserver|undefined;
let abort:AbortController|undefined,stopFrames:(()=>void)|undefined;
function syncAngles(){const r=joints.get(selected.value)?.node.rotation;if(r)angles.value=[r.x,r.y,r.z].map(n=>Math.round(n*1800/Math.PI)/10) as Angles;}
function play(id:Gesture){action.value=id;elapsed=0;needsAngles=true;}
function selectPose(id:Pose){pose.value=id;action.value=null;needsAngles=true;}
function stored(){return JSON.stringify({format:stageFormat,presets:edits});}
function save(){try{host.value!.ownerDocument.defaultView!.localStorage.setItem(storageKey,stored());}catch{notice.value='本次调整仍可预览，可导出姿态以便保留。';}}
function setAngle(axis:number,event:Event){const n=Number((event.target as HTMLInputElement).value);if(!Number.isFinite(n)||Math.abs(n)>180||!joints.has(selected.value))return;
  const xyz:Angles=[...angles.value];xyz[axis]=n;angles.value=xyz;(edits[preset.value]??={})[selected.value]=xyz;}
const partner=computed(()=>selected.value.startsWith('right')?'left'+selected.value.slice(5):selected.value.startsWith('left')?'right'+selected.value.slice(4):'');
function mirrorJoint(){if(!joints.has(partner.value))return;(edits[preset.value]??={})[partner.value]=mirror(angles.value);save();}
function reset(all:boolean){if(all)delete edits[preset.value];else delete edits[preset.value]?.[selected.value];needsAngles=true;save();}
function exportPose(){const doc=host.value!.ownerDocument,url=URL.createObjectURL(new Blob([stored()],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='月读舞台姿态.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function importPose(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0];input.value='';if(!file)return;
  try{if(file.size>160000)throw Error();const parsed=readStageEdits(await file.text(),joints);if(dead)return;edits=parsed;needsAngles=true;save();}catch{if(!dead)notice.value='无法读取这个姿态文件，原有调整未改变。';}}
function jointName(id:string){if(id.startsWith('detail-'))return '服装与发饰 '+id.slice(7);
  const parts:Record<string,string>={left:'左',right:'右',Head:'头',Neck:'颈',Shoulder:'肩',UpperArm:'上臂',LowerArm:'前臂',Hand:'手',Thumb:'拇指',Index:'食指',Middle:'中指',Ring:'无名指',Little:'小指',Metacarpal:'掌节',Proximal:'根节',Intermediate:'中节',Distal:'末节',Eye:'眼',UpperLeg:'大腿',LowerLeg:'小腿',Foot:'脚',Toes:'足尖',hips:'骨盆',spine:'脊背',upperChest:'上胸',chest:'胸',jaw:'下颌',neck:'颈',head:'头'};
  return id.replace(/upperChest|UpperArm|LowerArm|UpperLeg|LowerLeg|[a-z]+|[A-Z][a-z]*/g,s=>parts[s]??s);}
watch([selected,editing],()=>{needsAngles=true;});
function focusJoint(){const entry=joints.get(selected.value);if(!entry||!controls)return;
  const human=vrm?.humanoid.rawHumanBones[selected.value as VRMHumanBoneName],offset=controls.object.position.clone().sub(controls.target);
  (human?.node??entry.node).getWorldPosition(controls.target);offset.setLength(Math.max(controls.minDistance,Math.min(offset.length(),.7)));
  controls.object.position.copy(controls.target).add(offset);controls.update();}
async function fullscreen(){try{if(!panel.value?.requestFullscreen)throw Error();await panel.value.requestFullscreen();}catch{notice.value='当前窗口不支持全屏。';}}
function stop(contextLost=false){
  if(dead)return;dead=true;abort?.abort();stopFrames?.();stopFrames=undefined;
  resize?.disconnect();resize=undefined;controls?.dispose();controls=undefined;
  if(vrm)VRMUtils.deepDispose(vrm.scene);vrm=undefined;joints.clear();
  renderer?.dispose();if(!contextLost)renderer?.forceContextLoss();renderer?.domElement.remove();renderer=undefined;ready.value=false;
}
onBeforeUnmount(()=>stop());
onMounted(async()=>{
  const el=host.value!,doc=el.ownerDocument,win=doc.defaultView!;
  try{
    abort=new win.AbortController();
    const reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;sway.value=cloth.value=!reduced;
    const r=renderer=new THREE.WebGLRenderer({canvas:doc.createElement('canvas'),alpha:true,antialias:true});r.setPixelRatio(Math.min(win.devicePixelRatio||1,1.5));el.append(r.domElement);
    r.domElement.addEventListener('webglcontextlost',()=>{if(!dead){notice.value='舞台画面已中断，请收起后重试。';stop(true);}},{signal:abort.signal});
    const scene=new THREE.Scene(),pivot=new THREE.Group();scene.add(pivot,new THREE.HemisphereLight(0xfff0f5,0x493a57,1.15));
    const key=new THREE.DirectionalLight(0xfff4e6,1.65);key.position.set(1,2,2);scene.add(key);
    const camera=new THREE.PerspectiveCamera(30,1,.05,40);controls=new OrbitControls(camera,r.domElement);
    const fit=()=>{const w=el.clientWidth,h=el.clientHeight;if(!dead&&w&&h){r.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}};
    resize=new win.ResizeObserver(fit);resize.observe(el);fit();
    const response=await win.fetch(modelUrl,{signal:abort.signal});if(!response.ok)throw Error();const bytes=await response.arrayBuffer();if(dead)return;
    const gltf=await new GLTFLoader().register(p=>new VRMLoaderPlugin(p)).parseAsync(bytes,'');
    if(dead||!gltf.userData.vrm){VRMUtils.deepDispose(gltf.scene);if(!dead)throw Error();return;}
    const model=vrm=gltf.userData.vrm as VRM;VRMUtils.rotateVRM0(model);pivot.add(model.scene);
    const bounds=new THREE.Box3().setFromObject(model.scene),center=bounds.getCenter(new THREE.Vector3()),height=bounds.max.y-bounds.min.y;
    controls.target.copy(center);const distance=height*.625/Math.tan(Math.PI/12);camera.position.copy(center);camera.position.z+=distance;controls.minDistance=distance/12;controls.maxDistance=distance*5;controls.update();controls.saveState();
    joints=collectJoints(model);ids.value=[...joints.keys()];const override=stageOverrides(joints),motion=makeMotion(model,joints);let dress:ReturnType<typeof makeStageCloth>|undefined;
    let invalidSaved=false;try{const text=win.localStorage.getItem(storageKey);if(text)edits=readStageEdits(text,joints);}catch{invalidSaved=true;}
    let t=0;
    function frame(dt:number){t+=dt;
      let a=action.value;if(a&&!editing.value){elapsed+=dt;if(elapsed>=durations[a]){a=null;action.value=null;}}
      const weight=a&&editing.value?1:gestureWeight(a,elapsed);
      override.restore();const contact=motion(pose.value,a,weight,t,editing.value&&needsAngles?1:dt,props.live,sway.value&&!editing.value);
      override.apply(edits[pose.value],false,1);if(a)override.apply(edits[a],false,weight);
      model.update(dt);override.apply(edits[pose.value],true,1);if(a)override.apply(edits[a],true,weight);
      if(cloth.value&&!dress)dress=makeStageCloth(model.scene);dress?.(cloth.value&&!editing.value,dt,t,contact.leftTouch,contact.rightTouch);
      if(editing.value&&needsAngles){syncAngles();needsAngles=false;}
      pivot.rotation.y = sway.value && !editing.value && props.live ? .04*Math.sin(.9*t) : 0;r.render(scene,camera);
    }
    stopFrames=startStageFrames(doc,frame);
    ready.value=true;notice.value=invalidSaved?'未读取到之前的姿态，已使用原舞姿。':'';
  }catch{if(!dead){notice.value='舞台暂不可用，请检查离线素材后重试。';stop();}}
});
</script>
<template><section ref="panel" class="hs-stage-panel" aria-label="月读互动舞台">
  <div ref="host" class="hs-stage" data-phone-gesture-ignore aria-label="舞台画面"/><p v-if="notice" role="status">{{notice}}</p>
  <template v-if="ready"><div class="hs-tools"><button v-for="(label,id) in poses" :key="id" :aria-pressed="pose===id" @click="selectPose(id)">{{label}}</button></div>
    <div class="hs-tools"><button v-for="(label,id) in gestures" :key="id" @click="play(id)">{{label}}</button></div>
    <div class="hs-tools"><button @click="controls?.reset()">镜头回正</button><button @click="fullscreen">全屏</button><button :aria-pressed="sway" @click="sway=!sway">自动摇摆</button><button :aria-pressed="cloth" @click="cloth=!cloth">衣摆律动</button><button :aria-expanded="editing" @click="editing=!editing">调整姿态</button></div>
    <div v-if="editing" class="hs-form"><h4>{{action?gestures[action]:poses[pose]}}</h4><label>部位<select v-model="selected"><option v-for="id in ids" :key="id" :value="id">{{jointName(id)}}</option></select></label>
      <label v-for="(label,i) in ['俯仰','转向','侧倾']" :key="label">{{label}} · {{angles[i]}}°<input type="range" min="-180" max="180" step="0.1" :value="angles[i]" @input="setAngle(i,$event)" @change="save"></label>
      <div class="hs-tools"><button @click="focusJoint">看近一点</button><button v-if="partner&&ids.includes(partner)" @click="mirrorJoint">同步另一侧</button><button @click="reset(false)">还原此处</button><button @click="reset(true)">还原这个姿态</button><button @click="exportPose">导出姿态</button></div>
      <label>导入姿态<input type="file" accept=".json,application/json" @change="importPose"></label>
    </div></template><small>舞台造型：水色的描</small></section></template>
