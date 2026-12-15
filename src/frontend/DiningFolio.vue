<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';

const props = defineProps<{
  venue: string; hours?: string; title: string; edition: string; feature?: string; image?: string;
  tone: 'jade' | 'brick' | 'rose' | 'navy'; night: boolean; disabled?: boolean;
}>();
const emit=defineEmits<{ opened: [] }>();
const scene=ref<HTMLElement>();
const held=ref(false);
const opening=ref(false);
const progress=ref(0);
const variables=computed(()=>({
  '--folio-lift':(progress.value*113).toFixed(2)+'px',
  '--folio-tilt':(-progress.value*26).toFixed(2)+'deg',
  '--folio-reveal':(progress.value*100).toFixed(2)+'%',
  '--folio-shadow':(progress.value*.38).toFixed(2),
}));
let gesture:{id:number; x:number; y:number; length:number; moved:boolean}|undefined;
let suppressClick=false;
let timer:number|undefined;

function open() {
  if (opening.value || props.disabled) return;
  opening.value=true;
  held.value=false; progress.value=1;
  const win=scene.value?.ownerDocument.defaultView;
  if (win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !win) emit('opened');
  else timer=win.setTimeout(()=>emit('opened'),540);
}
function press(event:PointerEvent) {
  if (props.disabled || opening.value || !event.isPrimary || event.button!==0) return;
  const button=event.currentTarget as HTMLElement;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,length:Math.min(110,Math.max(74,button.clientHeight*.55))};
  suppressClick=false;
  held.value=true;
  try { button.setPointerCapture?.(event.pointerId); } catch { /* Pointer can be retired by the browser. */ }
}
function move(event:PointerEvent) {
  if (!gesture || event.pointerId!==gesture.id) return;
  const dy=gesture.y-event.clientY;
  if (Math.max(Math.abs(dy),Math.abs(event.clientX-gesture.x))>8) gesture.moved=true;
  progress.value=Math.max(0,Math.min(1,dy/gesture.length));
}
function end(event:PointerEvent, cancelled=false){
  if (!gesture || event.pointerId!==gesture.id) return;
  if(!cancelled) move(event);
  const shouldOpen=!cancelled && progress.value>=.68;
  suppressClick=gesture.moved || cancelled || shouldOpen;
  gesture=undefined; held.value=false;
  if(shouldOpen)open();
  else progress.value=0;
}
function click(event:MouseEvent) {
  if(event.detail!==0 && suppressClick) return;
  open();
}
onBeforeUnmount(()=>{
  if(timer!==undefined)scene.value?.ownerDocument.defaultView?.clearTimeout(timer);
});
</script>

<template>
  <section ref="scene" class="fc-folio-scene" :data-folio="opening?'opening':held?'pulling':'at-rest'" :data-folio-tone="tone"
    :data-folio-night="night?'yes':undefined" :style="variables">
    <div aria-hidden="true" class="fc-folio-atmos">
      <div class="fc-folio-wood"></div>
      <img v-if="image" :src="image" class="fc-folio-cutaway" alt="">
      <div class="fc-folio-shutters"></div>
      <div class="fc-folio-glass">
        <svg viewBox="0 0 116 126" fill="none">
          <defs><radialGradient id="uc-folio-glass-shine" cx=".32" cy=".23"><stop stop-color="#ffd8a9" stop-opacity=".64"/><stop offset="1" stop-color="#c8f2d9" stop-opacity=".11"/></radialGradient></defs>
          <ellipse cx="51" cy="75" rx="49" ry="42" fill="#271500" opacity=".53"/>
          <circle cx="59" cy="56" r="49" fill="url(#uc-folio-glass-shine)" stroke="#f0d1a4" stroke-width="4"/>
          <circle cx="59" cy="56" r="39" fill="#d8ad5270" stroke="#fff0bf" stroke-opacity=".4" stroke-width="2"/>
          <path d="M26 47c0-12 9-20 17-25m43 48c-1 8-6 13-18 16" stroke="#fff5c8" stroke-width="4" stroke-linecap="round"/>
          <path d="M37 38h22l8 23-26 9-12-16zM66 30l19 12-5 20-17-8zM62 65l22-6 5 15-20 14z" fill="#f4ffff61" stroke="#fff6c055"/>
          <path d="M53 56 88 3" stroke="#b27548" stroke-width="6" stroke-linecap="round"/>
          <path d="M53 55 88 3" stroke="#ffcf8f" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>
    </div>

    <header class="fc-folio-intro">
      <span><i></i>{{ title }}</span>
      <h2>{{ venue }}</h2>
      <p v-if="hours">{{ hours }}</p>
    </header>
    <div class="fc-folio-piece">
      <button type="button" class="fc-folio-grab" data-counter-open aria-label="拉开菜单" :aria-busy="opening || undefined" :disabled="disabled"
        @pointerdown="press" @pointermove="move" @pointerup="end($event)" @pointercancel="end($event,true)" @lostpointercapture="end($event,true)" @click="click">
        <span class="fc-folio-sheet" aria-hidden="true">
          <span><i></i>今日菜单</span>
          <b>{{ feature || '店内供应' }}</b>
          <small>{{ edition }}</small>
          <i class="fc-folio-rule"></i><i class="fc-folio-rule"></i><i class="fc-folio-rule"></i>
        </span>
        <span class="fc-folio-cover" aria-hidden="true">
          <span class="fc-folio-crease"></span>
          <span class="fc-folio-gild"></span>
          <span class="fc-folio-band"></span>
          <span class="fc-folio-name">{{ venue }}</span>
          <span class="fc-folio-crest">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" opacity=".5"/>
              <circle cx="50" cy="50" r="38"/>
              <circle cx="50" cy="50" r="33" opacity=".42" stroke-dasharray="1 3"/>
              <path d="M35 51h30l-3 15H38l-3-15Zm-4 17h38M42 46c8-4-4-10 3-14m9 14c7-3-4-11 2-15"/>
              <path d="M9 51h19m44 0h19M50 8v14m0 56v14" opacity=".68"/>
              <path d="M27 28l-5-5m56 0-5 5M23 77l5-5m44 1 5 5" opacity=".36"/>
            </svg>
          </span>
          <strong>菜单</strong>
          <span class="fc-folio-edition">{{ edition }}</span>
        </span>
        <span class="fc-folio-tab" aria-hidden="true">
          <svg viewBox="0 0 32 32"><path d="M8 21l8-8 8 8M10 15l6-6 6 6"/></svg>
          <b>拉开</b>
        </span>
      </button>
    </div>
    <div class="fc-folio-footer">
      <span class="fc-folio-indicator" aria-hidden="true"><i></i><i></i><i></i></span>
      <span>{{ opening?'请慢慢挑选':'向上拉出菜单，也可轻点打开' }}</span>
    </div>
  </section>
</template>
