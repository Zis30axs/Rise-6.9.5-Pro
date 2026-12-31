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
const schools=d.schools.slice(0,3).map(([x,y,w,h,a])=>({w,h,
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
    <g v-for="({w,h,transform},i) in schools" :key="'school'+i" :transform="transform" data-tokyo-school>
      <!-- Index 0: 月之森女子学园 (Tsukinomori — Neo-Classical U-wing, chapel spire, rose fountain, twin tennis courts) -->
      <template v-if="i === 0">
        <rect :x="-w*.48" :y="-h*.46" :width="w*.96" :height="h*.92" rx="10"
              :fill="day?'#edf5eb':'#223831'" :stroke="day?'#c6d6c3':'#3a5a4d'" stroke-width="2.5" />
        <path :d="'M0 '+h*.46+'V'+h*.14+'M'+(-w*.36)+' '+(-h*.12)+'H'+w*.14+'M'+(-w*.12)+' '+(-h*.36)+'V'+h*.24"
              :stroke="day?'#fbf8f1':'#475b55'" stroke-width="7.5" />
        <!-- Rose fountain forecourt -->
        <circle :cx="-w*.06" :cy="h*.15" :r="Math.min(w,h)*.105" :fill="day?'#e9e1d2':'#38444e'" :stroke="day?'#d4c7b0':'#546575'" stroke-width="1.8" />
        <circle :cx="-w*.06" :cy="h*.15" :r="Math.min(w,h)*.058" :fill="day?'#90cff8':'#205882'" />
        <!-- Twin tennis courts -->
        <rect :x="w*.16" :y="-h*.27" :width="w*.24" :height="h*.24" rx="3" :fill="day?'#7ec49a':'#2d624c'" :stroke="day?'#fff':'#8fb5a4'" stroke-width="1.4" />
        <line :x1="w*.16" :y1="-h*.15" :x2="w*.40" :y2="-h*.15" :stroke="day?'#fff':'#9cc5b4'" stroke-width="1.1" />
        <rect :x="w*.16" :y="h*.03" :width="w*.24" :height="h*.24" rx="3" :fill="day?'#7ec49a':'#2d624c'" :stroke="day?'#fff':'#8fb5a4'" stroke-width="1.4" />
        <line :x1="w*.16" :y1="h*.15" :x2="w*.40" :y2="h*.15" :stroke="day?'#fff':'#9cc5b4'" stroke-width="1.1" />
        <g v-if="buildings" :fill="day?'#95b0c7':'#465b75'" :stroke="day?'#faf7f0':'#7389a3'" stroke-width="1.8">
          <!-- U-shaped main Neo-Classical academic building -->
          <rect data-school-facility="teaching" :x="-w*.40" :y="-h*.36" :width="w*.48" :height="h*.13" rx="2.5" />
          <rect :x="-w*.40" :y="-h*.36" :width="w*.12" :height="h*.46" rx="2.5" />
          <rect :x="-w*.04" :y="-h*.36" :width="w*.12" :height="h*.36" rx="2.5" />
          <!-- Chapel & music hall -->
          <rect data-school-facility="club" :x="-w*.38" :y="h*.16" :width="w*.24" :height="h*.20" rx="2.5" :fill="day?'#b59aa8':'#5c4e66'" />
          <rect data-school-facility="gym" :x="w*.17" :y="h*.31" :width="w*.23" :height="h*.10" rx="3" :fill="day?'#a7b4bb':'#506077'" />
          <circle :cx="-w*.16" :cy="-h*.295" :r="Math.min(w,h)*.048" :fill="day?'#e6d5b8':'#9c8d74'" />
        </g>
      </template>

      <!-- Index 1: 羽丘女子学园 (Haneoka — Modern L-wing, rooftop observatory dome, barrel-vault gym, oval track) -->
      <template v-else-if="i === 1">
        <rect :x="-w*.48" :y="-h*.46" :width="w*.96" :height="h*.92" rx="10"
              :fill="day?'#e6f2ea':'#203736'" :stroke="day?'#bfd7c9':'#365957'" stroke-width="2.5" />
        <path :d="'M'+(-w*.44)+' 0H'+w*.08+'M0 '+h*.46+'V'+(-h*.28)"
              :stroke="day?'#f7f9f5':'#425b59'" stroke-width="7.5" />
        <!-- Oval athletic track & green infield -->
        <rect :x="w*.11" :y="-h*.29" :width="w*.29" :height="h*.62" :rx="w*.145" :fill="day?'#e1b59f':'#755c5c'" />
        <rect :x="w*.145" :y="-h*.235" :width="w*.22" :height="h*.51" :rx="w*.11" :fill="day?'#95d8ae':'#2e6b52'" />
        <rect :x="w*.175" :y="-h*.15" :width="w*.16" :height="h*.34" :stroke="day?'#fff':'#9cc4b4'" stroke-width="1.2" />
        <g v-if="buildings" :fill="day?'#6f93b8':'#455f7d'" :stroke="day?'#f7fafc':'#7895b5'" stroke-width="1.8">
          <!-- Modern L-wing academic block -->
          <rect data-school-facility="teaching" :x="-w*.40" :y="-h*.36" :width="w*.44" :height="h*.135" rx="2.5" />
          <rect :x="-w*.40" :y="-h*.36" :width="w*.12" :height="h*.48" rx="2.5" />
          <!-- Barrel-vault gymnasium -->
          <rect data-school-facility="gym" :x="-w*.38" :y="h*.16" :width="w*.32" :height="h*.20" rx="5" :fill="day?'#8ba7bf':'#4d667d'" />
          <!-- Separate extracurricular wing and its rooftop astronomical observatory. -->
          <rect data-school-facility="club" :x="-w*.23" :y="-h*.13" :width="w*.25" :height="h*.17" rx="3" :fill="day?'#9bb4c9':'#526c86'" />
          <circle :cx="-w*.105" :cy="-h*.045" :r="Math.min(w,h)*.082" :fill="day?'#eef5fc':'#a3bad1'" :stroke="day?'#4b76a3':'#3b5675'" stroke-width="1.8" />
          <line :x1="-w*.105" :y1="-h*.045" :x2="-w*.045" :y2="-h*.105" :stroke="day?'#4b76a3':'#3b5675'" stroke-width="2" />
        </g>
      </template>

      <!-- Index 2: 花咲川女子学园 (Hanasakigawa — Sakura south approach, terracotta-rose pitched wings, sky-bridge, 200m track) -->
      <template v-else>
        <rect :x="-w*.48" :y="-h*.46" :width="w*.96" :height="h*.92" rx="10"
              :fill="day?'#f4ede9':'#302630'" :stroke="day?'#dfc8be':'#574352'" stroke-width="2.5" />
        <!-- Sakura-lined south approach -->
        <path :d="'M0 '+h*.46+'V'+(-h*.18)+'M'+(-w*.36)+' '+h*.02+'H'+w*.08"
              :stroke="day?'#fffaf5':'#594a52'" stroke-width="8" />
        <g :fill="day?'#f2b1c6':'#8c4f6b'" opacity="0.9">
          <circle :cx="-w*.08" :cy="h*.36" r="5" /><circle :cx="w*.08" :cy="h*.36" r="5" />
          <circle :cx="-w*.08" :cy="h*.22" r="5" /><circle :cx="w*.08" :cy="h*.22" r="5" />
        </g>
        <!-- 200m track -->
        <rect :x="w*.12" :y="-h*.27" :width="w*.28" :height="h*.58" :rx="w*.14" :fill="day?'#e3b9a8':'#755e66'" />
        <rect :x="w*.155" :y="-h*.215" :width="w*.21" :height="h*.47" :rx="w*.105" :fill="day?'#9bd9b2':'#306952'" />
        <g v-if="buildings" :fill="day?'#cf9489':'#6e4d57'" :stroke="day?'#fff8f5':'#9c7480'" stroke-width="1.8">
          <!-- Main & east pitched-roof wings + covered sky-bridge -->
          <rect data-school-facility="teaching" :x="-w*.40" :y="-h*.36" :width="w*.45" :height="h*.14" rx="2.5" />
          <rect data-school-facility="club" :x="-w*.40" :y="-h*.14" :width="w*.30" :height="h*.13" rx="2.5" />
          <rect :x="-w*.28" :y="-h*.22" :width="w*.08" :height="h*.09" :fill="day?'#e6cec5':'#826670'" />
          <!-- Gymnasium & clubrooms -->
          <rect data-school-facility="gym" :x="-w*.38" :y="h*.14" :width="w*.26" :height="h*.21" rx="3" :fill="day?'#b88b98':'#5c4559'" />
        </g>
      </template>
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
