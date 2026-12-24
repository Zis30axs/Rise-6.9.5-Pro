import {createStageCore} from '../../vendor/live2d/kaguya-cubism-core.mjs';

type Core=ReturnType<typeof createStageCore>;
const host=globalThis as typeof globalThis & {Live2DCubismCore?:Core};
let core:Core|undefined;
function ownCore(){return core??=createStageCore();}

// The library's Cubism4 adapter performs a top-level existence check. The
// single-file IIFE build may inline its dynamic import before anyone opens a
// portrait; provide a lazy Core facade without allocating a second SDK then.
if(typeof window!=='undefined'&&!host.Live2DCubismCore){
  host.Live2DCubismCore=new Proxy({} as Core,{
    get(_target,key){return Reflect.get(ownCore(),key);},
    set(_target,key,value){return Reflect.set(ownCore(),key,value);},
  });
}
export async function readyModernCore(){
  const value=host.Live2DCubismCore??ownCore();
  await value.ready;
  host.Live2DCubismCore=value;
}
