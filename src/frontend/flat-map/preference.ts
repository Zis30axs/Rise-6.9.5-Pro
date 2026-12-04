import { computed, getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue';
import { sandboxPack } from '../../runtime/sandbox-pack';
export type MapMode = '2d'|'3d';
const key='unread-city.map.view.v1';
function initial():MapMode {try{return localStorage.getItem(key)==='3d'?'3d':'2d'}catch{return '2d'}}
const mode=ref<MapMode>(initial());
const status=shallowRef(sandboxPack()?.status());
const abandoned=ref(-1);
/** Follows the pack while the calling component lives; the host script may expose it after this module loads. */
export function watchSandboxPack(){
  const pack=sandboxPack();
  status.value=pack?.status();
  const stop=pack?.subscribe(()=>{status.value=pack.status();});
  if(stop&&getCurrentScope())onScopeDispose(stop);
}
/** The 3D view is an optional extra: installed, switched on and readable, or the map stays flat. */
export const sandboxReady=computed(()=>!!status.value?.installed&&status.value.enabled&&abandoned.value!==status.value.generation);
export const mapMode=computed<MapMode>(()=>sandboxReady.value?mode.value:'2d');
export function setMapMode(value:MapMode){mode.value=value;try{localStorage.setItem(key,value)}catch{/* Session preference still works. */}}
/** A missing or damaged pack file quietly returns to the flat map until the pack changes. */
export function abandonSandbox(){if(status.value)abandoned.value=status.value.generation;}
