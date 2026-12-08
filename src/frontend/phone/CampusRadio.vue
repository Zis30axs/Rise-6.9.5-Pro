<script setup lang="ts">
import {nextTick, onBeforeUnmount, ref} from 'vue';
import school from '../../../assets/app-store/after-school.mp3?inline';
import tram from '../../../assets/app-store/last-tram.mp3?inline';
import cover from '../../../assets/app-store/ikebukuro-dusk.webp?inline';
import park from '../../../assets/backgrounds/park-dusk.webp?inline';
import Glyph from './Glyph.vue';

const tracks = [
  {name:'放学铃之后', credit:'池袋放送室', art:cover, src:school},
  {name:'末班车靠站', credit:'夜间自习室', art:park, src:tram},
];
const current = ref(0), player = ref<HTMLAudioElement>(), error = ref('');
async function play(index: number) {
  current.value = index;
  error.value = '';
  await nextTick();
  try { await player.value?.play(); }
  catch (e) { if ((e as Error).name !== 'AbortError') error.value = '播放未开始，请点播放器重试。'; }
}
onBeforeUnmount(() => player.value?.pause());
</script>
<template>
  <section class="as-radio">
    <img class="as-radio-cover" :src="tracks[current]!.art" alt="">
    <small>放学后的歌单</small><h2>{{tracks[current]!.name}}</h2><p>{{tracks[current]!.credit}}</p>
    <audio ref="player" :src="tracks[current]!.src" controls preload="metadata" @ended="current+1<tracks.length && play(current+1)" />
    <p v-if="error" role="status">{{error}}</p>
    <button v-for="(track,i) in tracks" :key="track.name" class="as-track" :aria-pressed="i===current" @click="play(i)">
      <img :src="track.art" alt=""><span><strong>{{track.name}}</strong><small>{{track.credit}}</small></span><Glyph name="music"/>
    </button>
  </section>
</template>
