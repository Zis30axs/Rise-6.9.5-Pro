<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import ReaderGlyph from './ReaderGlyph.vue';
import { printArt } from './art';
import { stampAppearance, type ReadingPage } from './pages';

const { page, float = false, playing = true, quiet = false } = defineProps<{ page: ReadingPage; float?: boolean; playing?: boolean; quiet?: boolean }>();
const emit = defineEmits<{ toggleFilm: []; sound: [] }>();
const turned = ref(false);
const uid = useId().replace(/[^\w-]/g, '') + '_print_';
const art = computed(() => {
  const { type, tone } = stampAppearance(page);
  let seed = 239;
  for (const c of page.spreadId + page.side) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return printArt(type,tone,seed,uid);
});
watch(() => page.key, () => { turned.value = false; });
function turn() { if (!float) { turned.value = !turned.value; emit('sound'); } }
function gloss(ev: PointerEvent) {
  if (quiet || ev.pointerType !== 'mouse') return;
  const t = ev.currentTarget as HTMLElement, r = t.getBoundingClientRect();
  t.style.setProperty('--nr-sheen', `${Math.round((ev.clientX-r.left)/Math.max(1,r.width)*114)-7}%`);
}
</script>
<template>
  <div class="nr-polaroid" :class="{ 'turned': turned, 'is-paused': !playing || quiet || float }" @pointermove="gloss">
    <button type="button" class="nr-photo" :aria-pressed="turned" :aria-label="turned ? '翻回页饰正面' : '翻看页饰背面'" :tabindex="float ? -1 : 0" @click="turn">
      <span class="nr-print-turn">
        <span class="nr-print-face nr-print-front" :aria-hidden="turned">
          <!-- The SVG generator accepts only internal enum, numeric and Vue-ID inputs. -->
          <span class="nr-print-image" v-html="art" />
          <span class="nr-print-caption"><span>纸上风景</span><span><ReaderGlyph name="flip" />看背面</span></span>
        </span>
        <span class="nr-print-face nr-print-verso" :aria-hidden="!turned">
          <span class="nr-print-back">
            <span v-if="page.annotation">{{ page.annotation }}</span>
            <span v-else-if="page.content.date">{{ page.content.date }}</span>
            <span v-else>留给这一天</span>
            <i aria-hidden="true"><ReaderGlyph name="book" />{{ page.date ? page.date.month+'.'+page.date.day : '手账' }}</i>
          </span>
          <span class="nr-print-caption"><span>纸上风景</span><span><ReaderGlyph name="flip" />看正面</span></span>
        </span>
      </span>
    </button>
    <button v-if="!quiet && !float && !turned" type="button" class="nr-motion-toggle" :aria-label="playing ? '暂停页饰动态' : '播放页饰动态'" :aria-pressed="playing" @click="emit('toggleFilm')"><ReaderGlyph :name="playing ? 'pause' : 'play'" /></button>
  </div>
</template>
