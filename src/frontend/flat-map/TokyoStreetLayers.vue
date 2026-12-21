<script setup lang="ts">
import { computed } from 'vue';
import { clamp, type Pin } from './maps';
import { tokyoAreas, universityMapRoofs } from './tokyo-areas';
import { tokyoGeometry, uniTransform } from './tokyo-atlas';
import type { RegionalView } from './regional-layout';

const props = defineProps<{ view: RegionalView; day: boolean; buildings: boolean; rail: boolean }>();
const d = tokyoGeometry();
const z = computed(() => props.view.scale);
const emit = defineEmits<{ choose: [pin: Pin] }>();
const campusDestinations = computed(() => new Map(props.view.pins.filter(pin => pin.kind === 'place').map(pin => [pin.id, pin])));
const campusRoofInteractive = (id: string) => campusDestinations.value.has(id);
function chooseCampusRoof(id: string) {
  const pin = campusDestinations.value.get(id);
  if (pin && campusRoofInteractive(id)) emit('choose', pin);
}
const path=(v:number[])=>'M'+v.join(' ');
const polygons=(a:number[][])=>a.map(v=>path(v)+'Z').join('');
const land=Array.from({length:4},(_,i)=>polygons(d.lands.filter(([k])=>k===i).map(v=>v[1])));
const water=d.wet.map(polygons), yards=polygons(d.yard), walks=d.passages.map(path).join('');
const roads=d.roads.map(tier=>tier.map(path).join(''));
const rails=d.rails.map(([tone,name,points])=>({tone,name,d:path(points)}));
const railColors=['#58ae45','#238cc7','#f1852b','#c49636','#a46f47','#119fc8','#3a61ae'];
const schools=d.schools.slice(0,3).map(([x,y,w,h,a],i)=>({w,h,roof:['#acbdce','#d9ad9f','#cfb6c4'][i],
  transform:'translate('+x+' '+y+') rotate('+(a*180/Math.PI)+')'}));
const uni=tokyoAreas[0];
const palette = computed(() => props.day ? {
  land:['#bde8ca','#d8efda','#f5e6d9','#d8dce3'],water:'#90cff8',coast:'#f9fbf7',
  block:['#dbdee5','#e0e3e8','#d9dde4','#dedfe5','#dddfe4'],
  minor:'#fdfdfb',line:'#d6d9df',street:'#fffefc',avenue:'#ffdc93',curb:'#efbf67',rail:'#a2aabc',sleep:'#fafcff',
} : {
  land:['#245143','#344d4d','#4e4250','#394658'],water:'#10365c',coast:'#395066',
  block:['#2a3b52','#29394e','#304058','#283950','#29374a'],
  minor:'#35465c',line:'#162235',street:'#45566e',avenue:'#b28852',curb:'#3b3e49',rail:'#647490',sleep:'#243046',
});

// Keep the 16,970 footprints as numbers. Only the visible tiles get SVG paths,
// and each colour is one path, not one DOM element per building.
type Tile = { left:number; top:number; key:string; footprints:number[][]; paths?:string[] };
const blocks=new Map<string,Tile>();
for (const shape of d.bld) {
  const left=Math.floor(shape[0]/400)*400,top=Math.floor(shape[1]/400)*400,key=left+','+top;
  if (!blocks.has(key)) blocks.set(key,{left,top,key,footprints:[]});
  blocks.get(key)!.footprints.push(shape);
}
function tilePaths(tile:Tile) {
  if (tile.paths) return tile.paths;
  const paths=['','','','',''];
  for (const [x,y,w,h,a,k] of tile.footprints) {
    const c=Math.cos(a*.01), s=Math.sin(a*.01), p=[];
    for (const [dx,dy] of [[-w,-h],[w,-h],[w,h],[-w,h]])
      p.push(Math.round(x+(c*dx-s*dy)/2),Math.round(y+(s*dx+c*dy)/2));
    paths[k]+=path(p)+'Z';
  }
  return tile.paths=paths;
}
const visible = computed(() => {
  if (!props.buildings || z.value<=.23) return [];
  const {center:{x,y},size:{w,h}}=props.view, dx=w/(2*z.value)+44, dy=h/(2*z.value)+44;
  return [...blocks.values()].filter(t=>t.left+400>=x-dx && t.left<=x+dx && t.top+400>=y-dy && t.top<=y+dy);
});
const road = computed(()=>clamp(5/z.value,9,20));
const avenue = computed(()=>clamp(7.5/z.value,14,29));
const railWidth = computed(()=>clamp(3/z.value,4.5,9));
const centreBlocks = [[516,-102,67,126,-14],[620,-99,86,155,-14],[714,-67,32,107,-14],
  [562,1,94,34,-14],[-12,-8,83,183,7.45],[-406,1797,83,170,12.6]];
</script>

<template>
  <g data-tokyo-atlas data-atlas-layers fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
    <path v-for="(area,i) in land" :key="i" :d="area" :fill="palette.land[i]" />
    <path v-if="z>.24" :d="yards" :fill="palette.land[0]" :opacity="clamp((z-.24)*3.1,0,.85)" />
    <g data-atlas-layer="block" :opacity="clamp((z-.23)*1.12,0,.98)">
      <g v-for="tile in visible" :key="tile.key">
        <path v-for="(shape,k) in tilePaths(tile)" :key="k" :d="shape" :fill="palette.block[k]" />
      </g>
    </g>
    <path v-for="(river,i) in water" :key="'water'+i" :d="river" :fill="palette.water" fill-rule="evenodd"
          :stroke="palette.coast" stroke-width="7" paint-order="stroke fill" />
    <g v-for="({w,h,transform,roof},i) in schools" :key="'school'+i" :transform="transform" data-tokyo-school>
      <path :d="'M0 '+h*.51+'V0M'+(-w*.3)+' '+(-h*.2)+'L0 0L'+(-w*.21)+' '+h*.27"
            :stroke="day?'#f9fbef':'#476357'" stroke-width="9" />
      <rect :x="w*.13" :y="-h*.254" :width="w*.23" :height="h*.56" :rx="w*.12" :fill="day?'#e1bba9':'#726573'" />
      <rect :x="w*.156" :y="-h*.21" :width="w*.178" :height="h*.468" :rx="w*.11" :fill="day?'#9adab2':'#316a53'" />
      <rect :x="w*.18" :y="-h*.135" :width="w*.13" :height="h*.32" :stroke="day?'#fff':'#92b5ac'" />
      <g v-if="buildings" :fill="day?roof:'#485572'" :stroke="day?'#f9f7ed':'#687287'" stroke-width="2">
        <rect :x="-w*.355" :y="-h*.315" :width="w*.46" :height="h*.135" rx="2" />
        <rect :x="-w*.355" :y="-h*.26" :width="w*.103" :height="h*.38" rx="2" />
        <rect :x="-w*.356" :y="h*.174" :width="w*.29" :height="h*.139" rx="2" />
        <rect :x="-w*.033" :y="h*.12" :width="w*.132" :height="h*.195" rx="2" />
      </g>
    </g>
    <g :transform="uniTransform" data-tokyo-school>
      <path :d="uni.walk" :stroke="day?'#fffff8':'#557361'" stroke-width="2.6" />
      <path :d="uni.garden" :fill="day?'#a8d7a6':'#347552'" />
      <path :d="uni.sport" :fill="day?'#b4dd95':'#54835e'" stroke="#fff" stroke-width=".5" />
      <g v-if="buildings" data-university-roofs :fill="day?'#a7bed3':'#50647c'" :stroke="day?'#fff':'#7790a1'" stroke-width=".65">
        <g v-for="roof in universityMapRoofs" :key="roof.id"
              :data-campus-building="roof.id" :data-pin="campusRoofInteractive(roof.id) ? roof.id : undefined"
              :role="campusRoofInteractive(roof.id) ? 'button' : undefined"
              :aria-label="campusRoofInteractive(roof.id) ? '地图建筑：' + roof.name : undefined"
              :tabindex="campusRoofInteractive(roof.id) && z >= .55 ? 0 : undefined"
              :style="campusRoofInteractive(roof.id) ? {cursor:'pointer'} : undefined"
              @keydown.enter.prevent="chooseCampusRoof(roof.id)"
              @keydown.space.prevent="chooseCampusRoof(roof.id)"
              @click="$event.detail === 0 && chooseCampusRoof(roof.id)">
          <title v-if="campusRoofInteractive(roof.id)">{{ roof.name }}</title>
          <path :d="roof.d" :fill="view.chosen === roof.id ? (day?'#588cc5':'#638cc0') : undefined" />
          <rect v-if="campusRoofInteractive(roof.id)" v-bind="roof.hit" fill="transparent" stroke="none"
                pointer-events="all" aria-hidden="true" data-campus-hit />
        </g>
      </g>
    </g>
    <g v-if="buildings">
      <rect v-for="([x,y,w,h,a],i) in centreBlocks" :key="i" :transform="'translate('+x+' '+y+') rotate('+a+')'"
            :x="-w/2" :y="-h/2" :width="w" :height="h" rx="5" :fill="day?'#e5e0de':'#595d72'"
            :stroke="day?'#d7d4d4':'#505468'" stroke-width="4"/>
    </g>
    <g v-if="z>.35" stroke-width="4.4">
      <path :d="walks" :stroke="palette.minor"/><path :d="walks" :stroke="palette.rail" stroke-width=".85" stroke-dasharray="2 4"/>
    </g>
    <g v-if="z>.045" :stroke="palette.minor" :opacity="clamp(.36+(z-.06)*1.6,.29,.98)">
      <path :d="roads[0]" :stroke-width="clamp(1.9/z,3.15,9)"/>
      <path :d="roads[1]" :stroke-width="clamp(3.5/z,4.8,12)"/>
    </g>
    <path :d="roads[2]" :stroke="palette.line" :stroke-width="road+1.9"/>
    <path :d="roads[2]" :stroke="palette.street" :stroke-width="road"/>
    <path :d="roads[3]" :stroke="palette.curb" :stroke-width="avenue+1.35"/>
    <path :d="roads[3]" :stroke="palette.avenue" :stroke-width="avenue"/>
    <path v-if="z>.97" :d="roads[3]" :stroke="day?'#fff6db':'#e7b077'" stroke-width="1.2"/>
    <g v-for="line in rails" :key="line.name" :data-tokyo-rail="line.name">
      <template v-if="rail">
        <path :d="line.d" :stroke="palette.sleep" :stroke-width="6/z" />
        <path :d="line.d" :stroke="railColors[line.tone]" :stroke-width="3.6/z" />
      </template>
      <template v-else-if="line.tone<=2 || line.tone===6">
        <path :d="line.d" :stroke="palette.rail" :stroke-width="railWidth+1.7"/>
        <path :d="line.d" :stroke="palette.sleep" :stroke-width="railWidth*.59" :stroke-dasharray="railWidth*1.55+' '+railWidth*1.49"/>
      </template>
    </g>
    <g data-takeshiba-dock transform="translate(2110 2931) rotate(20)">
      <path d="M-39 -94H0V-45H70V-26H0V25H91V44H0V96H-39Z" :fill="day?'#e5daca':'#526c81'" :stroke="palette.coast" stroke-width="3"/>
      <path d="M-60 0H-12M-11 -68V68M-11 -36H63M-11 35H83" :stroke="palette.street" stroke-width="6"/>
      <path v-if="buildings" d="M-56 -77H-21V-24H-56ZM-56 16H-25V59H-56Z" :fill="day?'#9eb4c3':'#8196a0'" stroke="#fff" stroke-width="2"/>
      <path d="M62 -13H105L119 -6 105 1H62ZM43 57H92L110 65 92 73H43Z" fill="#fafaf1" stroke="#4c81a6" stroke-width="3"/>
      <path d="M71 -6H105M53 65H95" stroke="#ed9765" stroke-width="4"/>
    </g>
  </g>
</template>
