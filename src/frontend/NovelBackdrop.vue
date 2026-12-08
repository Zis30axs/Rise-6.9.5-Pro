<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getNovelBackground, novelBackgroundPhase } from './novel-backgrounds';
import { getResidentialDoorBackground } from './residential-door-art';
import { fallbackBackdropLight } from './novel-backdrop-light';
import { getCampusInterior } from '../runtime/campus-interiors';
import { downtownArtPack } from './generated/downtown-art';
import { getDowntownArtBackground, nearToyokawaEntrance, type DowntownArtPack } from './downtown-art-runtime';

const props = defineProps<{ locationId: string; hour: number; residentialDoorId?: string; scene?: { x: number; z: number } | null; artPack?: DowntownArtPack }>();
const legacy = computed(() => getNovelBackground(props.locationId, props.hour, props.scene));
const downtown = computed(() => getDowntownArtBackground(props.artPack ?? downtownArtPack, {
  locationId: props.locationId, phase: novelBackgroundPhase(props.hour),
  atHouseEntrance: props.locationId === 'downtown' && nearToyokawaEntrance(props.scene, getCampusInterior('toyokawa-house')?.entrance),
}));
const door = computed(() => getResidentialDoorBackground(props.residentialDoorId, props.hour));
const desired = computed(() => door.value ?? downtown.value);
const failedSource = ref('');
const imageFailed = ref(false);
const usingArt = computed(() => !!desired.value && desired.value.src !== failedSource.value);
const background = computed(() => usingArt.value ? desired.value! : legacy.value);
const fallbackLight = computed(() => fallbackBackdropLight(background.value.phase, background.value.imagePhase));
const backdropSpace = computed(() => {
  const venue = getCampusInterior(props.locationId);
  return venue && !venue.outdoors ? 'interior' : 'exterior';
});
watch([() => desired.value?.src, () => legacy.value.src], () => { failedSource.value = ''; imageFailed.value = false; });
function onImageError(event: Event) {
  const source = (event.target as HTMLImageElement | null)?.getAttribute('src');
  // A late error from a previous location must not hide this location's picture.
  if (source !== background.value.src) return;
  if (usingArt.value && desired.value) { failedSource.value = desired.value.src; return; }
  imageFailed.value = true;
}
</script>

<template>
  <div
    class="novel-backdrop"
    :data-novel-background="locationId"
    :data-background-id="background.id"
    :data-background-phase="background.phase"
    :data-background-image-phase="background.imagePhase"
    :data-background-light="imageFailed ? undefined : fallbackLight"
    :data-background-space="backdropSpace"
    :data-background-status="imageFailed ? 'fallback' : 'image'"
    :data-background-source="usingArt ? (door ? door.source : 'downtown-art') : legacy.source"
    :style="usingArt && door ? { '--door-focus': door.focus } : undefined"
    aria-hidden="true"
  >
    <img v-if="!imageFailed" :key="background.id" class="novel-backdrop__image" :src="background.src" alt="" draggable="false" @error="onImageError">
    <div class="novel-backdrop__shade" />
  </div>
</template>
