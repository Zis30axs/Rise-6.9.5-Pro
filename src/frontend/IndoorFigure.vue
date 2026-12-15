<script setup lang="ts">
import { computed, useId } from 'vue';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import type { WorldState } from './types';
import { travelSprite } from './travel-art/cast';
import { renderIndoorWalker } from './travel-art/scene.js';
import { protagonistName } from '../runtime/protagonist-world';
import { parcelPersonaAccent } from '../runtime/parcel-opening-state';

const props = defineProps<{
  actor: ProtagonistId;
  state?: WorldState;
  height: number;
  phase: number;
  facing: number;
  arrived: boolean;
}>();
const uid = 'uc-floor-' + useId();
const artwork = computed(() => {
  const sprite = props.actor !== 'custom' && travelSprite(props.actor);
  return sprite ? renderIndoorWalker(sprite, uid) : undefined;
});
const accent = computed(() => props.actor === 'custom' && props.state && parcelPersonaAccent(props.state) || '#3a655e');
const avatar = computed(() => props.actor === 'custom' && props.state?.protagonists?.customProfile?.avatar);
const initial = computed(() => props.state ? Array.from(protagonistName(props.state, props.actor))[0] : '我');
const swing = computed(() => props.arrived ? 0 : Math.cos(props.phase * Math.PI * 2) * 27);
</script>

<template>
      <g v-if="artwork" :transform="'scale('+(arrived ? 1 : facing)*height/237+' '+height/237+')'" v-html="artwork"/>
      <!-- Persona and missing optional art: a walking figure in the player's own colours. -->
      <g v-else :transform="'scale('+height/50+')'" stroke="#383641" stroke-linejoin="round" stroke-linecap="round">
        <g v-for="side in [-1,1]" :key="side" :transform="'rotate('+(swing*side)+' 0 -13)'">
          <path :d="'M'+side*3+' -14v11'" stroke-width="5" />
          <path :d="'M'+side*3+' -2h'+(arrived ? side : facing)*3" stroke-width="4"/>
        </g>
        <g :transform="'translate(0 '+Math.abs(swing)/25+')'">
          <path d="M-8 -23 Q-4 -30 7 -24 L10 -12 Q0 -8 -10 -12Z" :fill="accent" stroke-width="1.6"/>
          <path d="M-6 -23Q-8 -18 -7 -15" stroke="#f3ede1" stroke-width="3.4" :transform="'rotate('+swing+' -6 -23)'"/>
          <circle cy="-35" r="14.3" fill="#fffbef" stroke-width="1.8"/>
          <text y="-30" text-anchor="middle" font-size="14" font-weight="700" stroke="none" fill="#314c4a">{{ initial }}</text>
          <template v-if="avatar">
            <clipPath :id="uid+'-portrait'"><circle cy="-35" r="13"/></clipPath>
            <image :href="avatar" x="-13" y="-48" width="26" height="26" :clip-path="'url(#'+uid+'-portrait)'" preserveAspectRatio="xMidYMid slice"/>
          </template>
        </g>
      </g>
</template>
