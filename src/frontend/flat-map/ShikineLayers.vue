<script setup lang="ts">
import { computed } from 'vue';
import { coastRoads, gardenRoads } from './shikine-sheet';
import { estatePins } from '../../runtime/tsurumaki-estate';

const props=defineProps<{day:boolean;buildings:boolean;scale:number}>();
// Illustrated island, north up. All shoreline and garden geometry shares the route grid.
const shore = 'M-204 446Q-266 436 -254 391L-213 351 -192 356Q-160 372 -144 347L-105 290 -126 241 -80 203 -97 161 -46 151 -12 92 52 72 117 89Q198 116 256 67L347 23 387 43 457 9 484 25Q533 40 572 10L642 19 703 61 749 45 805 61 849 26 868 -32 902 -41 888 -1Q850 37 902 52Q959 71 966 1L966 -41 1015 -38 1055 -73 1084 -54 1079 -1 1113 29 1109 54 1141 66 1168 45 1202 62 1221 43 1272 56 1270 109 1333 132 1354 187 1404 191 1422 250 1396 315 1429 372 1413 428 1468 489 1432 554 1419 608 1379 633 1410 712 1382 790 1340 805 1356 888Q1312 901 1327 972L1295 982 1293 1040 1244 1047 1190 1122 1135 1124 1082 1184 1031 1159 966 1179 931 1230 871 1218 825 1269 774 1250Q726 1199 684 1249L637 1283 563 1270 534 1238 469 1229 369 1251 322 1203 245 1185 210 1147 148 1176 96 1124 39 1105 24 1062 -45 1066 -107 1017 -71 990 -100 940 -152 932 -149 880 -121 841 -146 781 -129 694 -188 662 -175 622 -251 565 -238 524 -184 504Z';
const lake='M945 633Q977 565 1042 596T1139 676Q1175 699 1181 659Q1252 702 1206 783Q1179 803 1201 838Q1217 887 1141 885Q1098 893 1126 945Q1101 1002 1055 979Q1011 955 1003 917Q935 897 979 834Q1007 784 934 765Q901 734 945 699Q966 682 945 633Z';
const pathD=(pts:number[][])=>'M'+pts.map(p=>p.join(' ')).join('L');
const drive=pathD(coastRoads[0].pts), loop=coastRoads.slice(1).map(e=>pathD(e.pts)).join('');
const paths=gardenRoads.map(e=>pathD(e.pts)).join('');
const terrain=[
 'M-245 376Q-48 344 -48 150L202 44 380 111 453 55 676 33 828 71 866 176 825 267 704 371 840 504 732 616 591 627 485 566 392 574 360 453 164 488 50 573 -74 543 -102 620 -234 561Z',
 'M360 81L615 37 747 119 779 190 695 254 746 355 673 405 693 487 603 567 449 478 384 369 400 278 349 185Z',
 'M-211 614Q36 440 226 560L245 677 144 734 56 771 85 992 210 1067 414 1042 435 1144 530 1149 673 1062 970 1017 1284 974 1150 1222 430 1310 119 1204 -197 1002Z',
 'M1053 28L1380 91 1492 482 1371 804 1301 900 1241 825 1279 606 1165 541 1286 436 1233 229 1021 169Z',
];
const groveGroups=[
 [1,448,74,102],[104,517,98,56],[428,422,136,64],[539,307,86,115],[653,161,88,52],[778,448,74,100],
 [882,561,102,35],[672,660,170,53],[75,172,66,29],[361,166,56,25],[1263,509,54,61],[1239,834,20,122],
 [879,1055,96,34],[736,1174,69,33],[465,1090,83,55],[64,839,32,94],[196,1091,108,29],[1318,277,34,58],
 [-90,531,59,63],[810,244,52,49],[26,658,76,26],[405,696,70,39],[490,690,48,46],[355,1020,51,51],
];
const leaves=Array.from({length:3},(_,j)=>groveGroups.map(([x,y,rx,ry],k)=>
 Array.from({length:11},(_,i)=>{
   const a=(i*11+j*17+k)*2.39996,r=Math.sqrt(((i*13+j*19+k*43)%43+1)/44),s=6+(i*5+j*13+k*11)%13;
   return 'M'+Math.round(x+rx*r*Math.cos(a))+' '+Math.round(y+ry*r*Math.sin(a))+'m-'+s+' 0a'+s+' '+s+' 0 1 0 '+(2*s)+' 0a'+s+' '+s+' 0 1 0 -'+(2*s)+' 0';
 }).join('')).join(''));
const waves=Array.from({length:270},(_,i)=>'M'+(-750+(i*437)%2860)+' '+(-430+(i*463)%2103)+'q7 5 14 0t14 0').join('');
const foliage=computed(()=>props.day?['#76b983','#549f75','#93c577']:['#255b50','#164942','#326e59']);
const tops = estatePins.filter(p=>!['fountain','swan','maze','arch','pier','falls','orchard','field'].includes(p.id.slice('tsurumaki-'.length)));
</script>
<template>
 <g data-shikine-island stroke-linejoin="round" stroke-linecap="round" fill="none" pointer-events="none">
  <rect x="-12000" y="-12000" width="24000" height="24000" :fill="day?'#91d5ec':'#123353'"/>
  <path :d="shore" :fill="day?'#82d8e5':'#184364'" :stroke="day?'#82d8e5':'#184364'" stroke-width="138"/>
  <path :d="shore" :stroke="day?'#aaebea':'#23607c'" stroke-width="70"/>
  <path :d="waves" :stroke="day?'#fff':'#7dbacc'" opacity=".46" stroke-width="3"/>
  <path d="M-329 482l43 -14 14 21 -32 22 -23 -15ZM1419 46l19 -16 14 17 -13 18ZM-219 800l13 -18 29 9 -4 16 -22 8ZM1479 839l21 -29 22 12 -20 28ZM740 1322l38 -23 41 27 -28 12Z" :fill="day?'#8cba95':'#30645f'" stroke="#e2f4dd" stroke-width="5"/>
  <path :d="shore" :stroke="day?'#e4fcfa':'#4a8999'" stroke-width="34"/>
  <path :d="shore" :fill="day?'#cde4a2':'#315e51'" :stroke="day?'#ffedc4':'#9b8866'" stroke-width="18"/>
  <path v-for="(d,i) in terrain" :key="i" :d="d" :fill="foliage[i%3]" opacity=".52"/>
  <g :stroke="day?'#6ba975':'#50856d'" opacity=".62" stroke-width="2.8">
    <path v-for="i in 5" :key="i" :transform="'translate(576 290) scale('+(1-i*.135)+')'" d="M-210 -92Q-140 -280 3 -229C169 -161 196 -116 137 -13S241 83 106 195Q4 264 -88 195T-182 77Q-154 24 -210 -92Z"/>
  </g>
  <path d="M-9 228L99 174 319 168 383 306 284 437 68 421 -8 349Z" :fill="day?'#ebebac':'#69724c'"/>
  <path d="M-5 253L160 164M8 296L235 169M46 325L297 174M85 346L337 195M121 362L347 225" :stroke="day?'#aece76':'#748453'" stroke-width="21"/>
  <path d="M851 227Q1007 128 1187 197T1252 452Q1031 568 882 468Q810 402 851 227Z" :fill="day?'#f5debe':'#7e6258'" />
  <path d="M95 620Q306 632 341 819L298 1027 120 1083 11 1017 16 769Z" :fill="day?'#efd8bd':'#725662'"/>
  <path d="M364 766L447 705H795L870 769V982H790L758 1091H440L412 972H357Z" :fill="day?'#e7e9ab':'#506d4b'"/>
  <path v-for="(d,i) of leaves" :key="d.length+i" :d="d" :fill="foliage[i]" />
  <path d="M574 347Q528 379 558 423T524 498Q521 539 478 544T383 602Q321 642 338 589" :stroke="day?'#6cbbce':'#427f9c'" stroke-width="13"/>
  <path d="M224 592Q195 529 274 515Q338 522 324 564T277 615Q233 658 224 592Z" :fill="day?'#77ced2':'#226283'" stroke="#b6ded5" stroke-width="5"/>
  <path data-swan-lake :d="lake" :fill="day?'#61bbdb':'#1e527d'" :stroke="day?'#bdf1e7':'#437987'" stroke-width="12"/>
  <g :stroke="day?'#deffff':'#75c9ec'" opacity=".7" stroke-width="2">
   <path v-for="i in 17" :key="i" :d="'M'+(1001+i*77%149)+' '+(695+i*89%176)+'q9 5 18 0t18 0'"/>
  </g>
  <g v-if="buildings">
   <path d="M1168 107V3H1259M1271 52V-36H1222" :stroke="day?'#f6e8d6':'#adb9bc'" stroke-width="23"/>
   <path d="M1168 107V3H1259M1271 52V-36H1222" stroke="#748991" stroke-width="12"/>
   <path d="M1156 94h58v30h-58ZM1239 141h43v20h-43ZM1085 84h41v13h-41Z" fill="#d3816a" stroke="#f7edd8" stroke-width="4"/>
   <g :stroke="day?'#e9bd88':'#947b60'" stroke-width="12">
    <path d="M945 921L1026 872M966 910l-12-20M988 895l13 22M1006 883l-10 -18M897 779h72l20 13M928 626l75 18"/>
   </g>
   <g v-for="(p,i) in [[1035,874],[986,868],[1018,912],[1156,758],[1220,24]]" :key="i" :transform="'translate('+p.join(' ')+') rotate('+(-24+i*14)+')'">
    <path d="M-6 10V-7L0-18 6-7V10Z" fill="#fff9e6" stroke="#397f98" stroke-width="2"/><path d="M0-8V5" stroke="#f18b64" stroke-width="5"/>
   </g>
   <g v-for="n in 2" :key="n" :transform="'translate('+(n===1?503:714)+' 945)'">
    <path d="M-57 -47H57V105H-57Z" :fill="day?'#9dc868':'#47754c'" :stroke="day?'#fff5cb':'#b1a177'" stroke-width="10"/>
    <path d="M-57 -47L57 105M-57 105L57 -47" :stroke="day?'#fff0c9':'#8a8965'" stroke-width="9"/>
    <ellipse cy="29" rx="32" ry="40" fill="#cf8889" stroke="#fff2b6" stroke-width="6"/>
    <circle cy="29" r="16" :fill="foliage[0]"/>
   </g>
   <path d="M97 872H243V985H97ZM130 872V925H202V963M97 958H173M237 904H167" :stroke="day?'#518e54':'#407d55'" stroke-width="12"/>
   <circle v-for="n in 4" :key="n" :r="n*19" cx="185" cy="713" :stroke="n%2?'#d88891':'#e6ad95'" stroke-width="11"/>
   <path d="M1026 307C1005 160 1235 215 1172 266S1093 291 1123 246 1265 286 1194 370" stroke="#d97968" stroke-width="10"/>
   <g v-for="p in tops" :key="p.id" :transform="'translate('+p.point.join(' ')+')'">
    <rect x="-27" y="-19" width="54" height="38" rx="6" :fill="day?'#d59c72':'#795663'" :stroke="day?'#fffae3':'#c1a974'" stroke-width="4"/>
    <path d="M-24-17L-13 0H13L24-17M-24 17L-13 0M13 0L24 17" stroke="#936e5e" stroke-width="2"/>
   </g>
  </g>
  <path :d="loop" :stroke="day?'#fdf1d7':'#8c927a'" stroke-width="10"/>
  <path :d="drive" :stroke="day?'#cead7e':'#4d5e57'" stroke-width="25"/>
  <path :d="drive" :stroke="day?'#fff5ce':'#b3996d'" stroke-width="18"/>
  <path :d="drive" :stroke="day?'#e4b65e':'#ffda7d'" stroke-width="2.8" stroke-dasharray="12 9"/>
  <path :d="paths" :stroke="day?'#d0b385':'#284a43'" stroke-width="13"/>
  <path :d="paths" :stroke="day?'#fff8e1':'#90977d'" stroke-width="9"/>
  <path d="M610 1162V864" :stroke="day?'#fff8dc':'#bab389'" stroke-width="21"/>
  <g v-for="i in 10" :key="i" :transform="'translate(610 '+(882+i*24)+')'">
   <circle v-for="x in [-23,23]" :key="x" :cx="x" r="9" :fill="day?'#79aa4c':'#4a7544'" />
  </g>
  <circle cx="610" cy="866" r="33" :fill="day?'#61c8d6':'#2c7890'" stroke="#fff2d9" stroke-width="9"/>
  <circle cx="610" cy="866" r="15" stroke="#caf4ff" stroke-width="4"/>
  <path d="M1168 5L1171 -41Q1220 -170 1490 -295" :stroke="day?'#30769b':'#90defc'" stroke-width="5" stroke-dasharray="14 16"/>
 </g>
</template>
