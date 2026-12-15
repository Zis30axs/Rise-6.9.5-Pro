<script setup lang="ts">
import { computed, useId } from 'vue';
import type { PickupKind, PickupPlace } from './pickup-orders';

const props = defineProps<{
  place: PickupPlace;
  delivery: boolean;
  shop: boolean;
  detail?: PickupKind;
  phase?: 'inspect' | 'ready' | 'received';
  night?: boolean;
  steam?: boolean;
  pull?: number;
}>();
const id = useId();
const paint = (suffix: string) => 'url(#' + id + '-' + suffix + ')';
const both = computed(() => props.delivery && props.shop && !props.detail);
const tilt = computed(() => (props.pull ?? 0) * (props.detail === 'delivery' ? -.13 : .08));
</script>

<template>
  <svg class="pickup-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 348" aria-hidden="true"
    :data-place="place" :data-night="night || undefined" :data-phase="phase" :data-detail="detail">
    <defs>
      <linearGradient :id="id+'-interior'" x2="0" y2="1">
        <stop :stop-color="night?'#1b2929':'#625846'"/><stop offset="1" :stop-color="night?'#3a4036':'#9b8061'"/>
      </linearGradient>
      <linearGradient :id="id+'-lobby'" x2=".9" y2="1">
        <stop :stop-color="night?'#1d292b':'#3c5360'"/><stop offset="1" :stop-color="night?'#496063':'#83918a'"/>
      </linearGradient>
      <linearGradient :id="id+'-street'" x2="0" y2="1">
        <stop :stop-color="night?'#142735':'#1e5360'"/><stop offset="1" :stop-color="night?'#545857':'#7d9e94'"/>
      </linearGradient>
      <linearGradient :id="id+'-deck'" x1="0" y1="0" x2="1" y2="1">
        <stop :stop-color="place==='home'?'#9c7453':'#607778'"/><stop offset="1" :stop-color="place==='home'?'#544030':'#384a4b'"/>
      </linearGradient>
      <linearGradient :id="id+'-bag'" x2="1" y2=".9">
        <stop stop-color="#f2cb86"/><stop offset=".27" stop-color="#e9bd78"/><stop offset=".83" stop-color="#c8965d"/><stop offset="1" stop-color="#ac764c"/>
      </linearGradient>
      <linearGradient :id="id+'-box'" x1="0" x2=".95" y2="1">
        <stop stop-color="#d4a36f"/><stop offset=".68" stop-color="#b67f50"/><stop offset="1" stop-color="#855334"/>
      </linearGradient>
      <linearGradient :id="id+'-tape'" x2=".17" y2="1">
        <stop stop-color="#f9e6b9" stop-opacity=".9"/><stop offset="1" stop-color="#ceb185" stop-opacity=".86"/>
      </linearGradient>
      <radialGradient :id="id+'-lamp'">
        <stop stop-color="#ffe4a7" stop-opacity=".57"/><stop offset="1" stop-color="#ffe4a7" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id+'-shadow'">
        <stop stop-color="#1d1e1a" stop-opacity=".86"/><stop offset="1" stop-color="#1d1e1a" stop-opacity="0"/>
      </radialGradient>
      <pattern :id="id+'-ridges'" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 0v8 M2 0v8" fill="none" stroke="#ffecd3" stroke-opacity=".18" stroke-width=".7"/>
      </pattern>
      <pattern :id="id+'-weave'" width="6" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 0h6M0 4h6M1 0v4m3 0v4" stroke="#fff3c1" stroke-opacity=".1" stroke-width=".6"/>
      </pattern>
    </defs>
    <rect width="600" height="348" :fill="paint(place==='home'?'interior':place==='lobby'?'lobby':'street')"/>
    <g v-if="place==='home'">
      <path d="M0 0h96v243H0ZM466 0h134v248H487V33Z" fill="#242a25" opacity=".81"/>
      <path d="M23 0v241M64 0v224M488 15v213m29-228v229m37-229v243m25-243v237" stroke="#b58e60" stroke-opacity=".44" stroke-width="3"/>
      <path d="M102 0h362v18H102zm-2 163h366v7H100zm1 52h366v8H101z" fill="#433731" opacity=".86"/>
      <path d="M174 36h178v104H174z" fill="#282b26"/><path d="M185 48h156v80H185Z" fill="#6e7968"/>
      <path d="M196 118q47-72 103-27t34 26Zm26-43q17-32 39-15t-10 26Z" fill="#b7b291" opacity=".7"/>
      <g transform="translate(447 163)">
        <path d="M-12 0h33l-6 53H-8Z" fill="#a48369" stroke="#423b35" stroke-width="2"/>
        <path d="M4 3q-2-51-31-69M7 3q10-73 33-84M7 7q-18-51-37-40m37 31q24-45 46-41" stroke="#8fa27d" fill="none" stroke-width="3"/>
        <path d="M-17-53q-37-35-24-39t24 39M30-64q14-43 24-33t-24 33M-12-28q-33-3-38-17t38 17M29-33q16-27 40-24t-40 24" fill="#759371"/>
      </g>
    </g>
    <g v-else-if="place==='lobby'">
      <path d="M0 0h600v25H0Z" fill="#1e2c31"/><path d="M136 0 78 242h58L184 0m272 0 21 240h48L502 0" fill="#2b393b"/>
      <path d="M153 23h301v195H101Zm271 2h12v194h-12ZM277 25h8v194h-8Z" fill="#9bb6b4" opacity=".24"/>
      <path d="M220 28 175 216m236-189 27 190M283 26v191M160 164h299" stroke="#ccd8ce" opacity=".17" stroke-width="2"/>
      <path d="M60 134q42-68 90-55l-32 139H34Z" fill="#98a499" opacity=".44"/>
      <path d="M463 135h97l32 92H478Z" fill="#2c3c3c"/>
      <path d="M468 151h95m-89 28h97m-89 27h98" stroke="#9eaca1" stroke-opacity=".25" stroke-width="2"/>
    </g>
    <g v-else>
      <path d="M0 32h600v19H0ZM32 48h15v186H32Zm515 0h15v195h-15Z" fill="#294751"/>
      <path d="M0 48h600v8H0Zm33 6h4v182h-4Zm517 0h4v187h-4Z" fill="#8ba99c" opacity=".64"/>
      <path d="M52 125h29V94h49v112H52Zm93 51H199V84h46v122H145Zm172 29v-94h51v54h43v42Zm111 0V77h48v46h55v85Z" fill="#20383f" opacity=".68"/>
      <path d="M105 110h13m-13 18h13m79-4h28m-27 17h25m218-34h19m-19 20h19m31 35h21m-21 15h21" fill="none" stroke="#d9bc7d" stroke-width="4" stroke-opacity=".55"/>
      <path d="M46 193q139-11 282-10t225 12v50H46Z" fill="#688779" opacity=".47"/>
      <path d="M50 214H552m-349-20-45 22m261-22 39 22" fill="none" stroke="#c8c3a1" opacity=".45"/>
    </g>
    <ellipse cx="308" cy="186" rx="289" ry="181" :fill="paint('lamp')"/>
    <g v-if="place!=='curb'">
      <path d="M198 0h161l15 19H185Z" fill="#353832"/>
      <path d="M203 19h151l-7 5H210Z" fill="#f7db9c"/>
      <path d="M189 20h180" stroke="#fff0c5" stroke-width="1" opacity=".58"/>
    </g>
    <path d="M54 222h491l55 45v81H0v-79Z" :fill="paint('deck')"/>
    <path d="M54 222h492l54 47H0Z" fill="none" stroke="#dec3a0" stroke-opacity=".54" stroke-width="2"/>
    <path d="M37 235h528M20 249h562M54 222l-53 47m111-47-40 47m99-47-22 47m282-47 22 47m37-47 39 47" fill="none" stroke="#1f2724" stroke-opacity=".32"/>
    <path d="M0 269h600v79H0Z" :fill="place==='home'?'#453326':'#263838'"/>
    <path d="M0 275h600v73H0Z" :fill="paint(place==='home'?'ridges':'weave')"/>
    <path d="M0 269h600v5H0Z" fill="#d5ae76" opacity=".49"/>
    <path d="M0 342h600v6H0Z" fill="#1f2320" opacity=".7"/>
    <g fill="#b49b73" opacity=".62"><circle cx="14" cy="283" r="2"/><circle cx="585" cy="283" r="2"/><circle cx="14" cy="331" r="2"/><circle cx="585" cy="331" r="2"/></g>
    <g v-if="place==='home'" opacity=".75" fill="none">
      <path d="m67 245 34-7 35 12-28 10Z" stroke="#e0bc8f" stroke-width="2"/>
      <path d="m92 246 16 4m-11-7 20 5" stroke="#dfc4a0"/>
    </g>
    <g v-else transform="translate(481 229)" opacity=".86">
      <path d="M0 13-2 0h21l17 13Z" fill="#283436"/><path d="M27 2V-55h13v62m-16-59h26v-14H21Z" fill="#374b4a" stroke="#8da19a"/>
      <rect x="25" y="-63" width="21" height="5" rx="2" fill="#8adbbb"/>
    </g>

    <g v-if="detail === 'delivery' || (!detail && delivery)" :transform="'translate('+(both?193:300)+' 252) scale('+(detail?1.12:1)+')'">
      <ellipse rx="95" ry="15" :fill="paint('shadow')" opacity=".8"/>
      <g class="pickup-art-object">
        <g :transform="'translate(0 '+(detail==='delivery'?-(pull??0)*.22:0)+') rotate('+tilt+' 0 -50)'">
          <path d="M-34-117q-1-48 26-48t29 44m-20-3q1-41 25-38t28 43" stroke="#473526" stroke-width="8" opacity=".75" fill="none"/>
          <path d="M-34-117q-1-48 26-48t29 44m-20-3q1-41 25-38t28 43" stroke="#dbb480" stroke-width="5" fill="none"/>
          <path d="M-64-120-52-136l93 3 34 24-6 95-26 13-107-6-13-24Z" fill="#b48552" stroke="#624630" stroke-width="2.5"/>
          <path d="M-64-120-51-136l91 3 35 24-31 13Z" fill="#a86f43"/>
          <path d="m-61-120 14-9 84 2 34 18-30 10Z" fill="#473826" opacity=".65"/>
          <path d="M-64-120 48-102 44-1-64-8l-13-23Z" :fill="paint('bag')" stroke="#795231" stroke-width="1.4"/>
          <path d="M49-102 75-109 69-14 44-1Z" fill="#9c6d42"/>
          <path d="m-62-118 9 18-12 83 17 5m-20-82 10 2m-10 76 34-2m50 3 24 6m13-82 14-10-2 68-8 7M-50-121l7-5m77-1 19 12" fill="none" stroke="#704b2f" stroke-opacity=".5" stroke-width="1.2"/>
          <path d="M-72-34-59-21l18-1 24 5 55 3 6 12-108-7Z" fill="#9e7348" opacity=".35"/>
          <path d="M-61-111 47-94 44-15-65-23Z" :fill="paint('ridges')"/>
          <g transform="translate(-16 -58) rotate(9)">
            <circle cx="0" cy="1" r="22" fill="none" stroke="#6b6546" stroke-opacity=".45" stroke-dasharray="1 3"/>
            <path d="M-13 3h26l-5 10H-8Zm5 12h16M-7-2c-6-6 4-6 1-11M1-2c-6-6 4-6 1-11M9-2c-6-6 4-6 1-11" fill="none" stroke="#6b6546" stroke-width="1.6" stroke-linecap="round"/>
          </g>
          <g class="pickup-bag-seal" transform="translate(-2 -109) rotate(10)">
            <path d="M-17-12h35v29l-4 4-5-3-4 3-5-3-5 3-4-3-4 3-4-4Z" fill="#fbf0d8" stroke="#917955" stroke-width="1"/>
            <path d="M-17 2h35m-29 8h21m-19 4h12" stroke="#3c796a" stroke-width="1.5" opacity=".9"/>
            <circle cx="0" cy="-5" r="4.5" fill="#3c796a"/>
            <path d="m-2-4 1 1 3-4" fill="none" stroke="#faf1ce" stroke-width="1.1"/>
          </g>
          <g v-if="steam" class="pickup-steam" stroke="#fdf3d5" stroke-opacity=".55" stroke-width="2" fill="none" stroke-linecap="round">
            <path d="M-23-135q-9-12 2-25t-2-24q-6-7-1-17"/>
            <path d="M11-137q9-15-1-22t-1-21q6-7 4-16"/>
            <path d="M31-129q1-9 7-14t0-13"/>
          </g>
        </g>
      </g>
    </g>

    <g v-if="detail === 'shop' || (!detail && shop)" :transform="'translate('+(both?412:300)+' 253) scale('+(detail?1.2:1)+')'">
      <ellipse rx="123" ry="15" :fill="paint('shadow')" opacity=".83"/>
      <g class="pickup-art-object">
        <g :transform="'translate('+(detail==='shop'?(pull??0)*.15:0)+' 0) rotate('+tilt+' 0 -50)'">
          <path d="M-90-112-39-147 111-129 72-93Z" fill="#d6ae78" stroke="#75523b" stroke-width="1.5"/>
          <path d="M-90-112 72-93v88L-91-23Z" :fill="paint('box')" stroke="#634833" stroke-width="2"/>
          <path d="M72-93 111-129v87L72-5Z" fill="#986b48" stroke="#634833" stroke-width="1.7"/>
          <path d="M-90-112 72-93 111-129m-199 21 159 19m3-2v84m-163-23L71-12l39-36" fill="none" stroke="#eac698" stroke-opacity=".55" stroke-width="1.7"/>
          <path d="m-89-108 158 18v82L-89-24Z" :fill="paint('ridges')" opacity=".6"/>
          <path d="m-12-140 33 4-47 34v70l-16-4v-69l-15-2Z" :fill="paint('tape')" stroke="#ad865c" stroke-opacity=".55"/>
          <path d="m-46-104 22-1m-16 3-1 58m10-56-1 63m12-105-29 24" stroke="#fff5d5" stroke-width="1" opacity=".34"/>
          <path d="M76-78l31-27m-29 64 26-24M81-27l26-23M-86-31l10 4m127 13 13 2" fill="none" stroke="#593c30" stroke-opacity=".51" stroke-width="1.4"/>
          <g transform="translate(-14 -93) skewY(7)">
            <path d="M0 0h74l3 45H0Z" fill="#f9eed5" stroke="#9c825c" stroke-width="1.2"/>
            <path d="M7 5h22v11H7zm28 2h32m-32 6h22M7 39h58" stroke="#30595a" fill="none" stroke-width="1.35"/>
            <path d="M9 21v15m4-15v14m4-14v15m4-15v15m5-15v15m3-15v15m4-15v15m5-15v15m5-15v15m3-15v15m5-15v15m4-15v15m5-15v15m4-15v15m4-15v15" stroke="#333f38" stroke-width="1.5"/>
            <path v-if="detail === 'shop'" class="pickup-scan-line" d="M2 5h73" fill="none" stroke="#79e8c0" stroke-width="3.1"/>
          </g>
          <path d="M-77-51v-14m-5 6 5-6 5 6m14 10v-14m-5 6 5-6 5 6m-29 16 30 4" stroke="#675237" fill="none" stroke-width="2"/>
        </g>
      </g>
    </g>
  </svg>
</template>
