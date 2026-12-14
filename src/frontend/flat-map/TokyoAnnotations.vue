<script setup lang="ts">
import { computed } from 'vue';
import type { Pin } from './maps';
import type { RegionalView } from './regional-layout';
import { tokyoAnnotationLayout } from './tokyo-layout';
import { tokyoArt, pinPaths } from './tokyo-art';
import RegionalAnnotations from './RegionalAnnotations.vue';

const props = defineProps<{ view:RegionalView; timed:Set<string>; filtered:boolean; tram:boolean }>();
const emit = defineEmits<{ choose:[pin:Pin] }>();
const layout = computed(() => tokyoAnnotationLayout(props.view,props.timed,props.filtered,props.tram));
</script>

<template>
  <RegionalAnnotations :view="layout.lines" :timed="timed" />
  <g data-tokyo-annotations text-anchor="middle" dominant-baseline="central" stroke-linejoin="round">
    <g v-for="stop in layout.stations" :key="stop.id" :transform="'translate('+stop.x+' '+stop.y+')'"
       :data-station="stop.name" pointer-events="none">
      <rect :x="-stop.width/2" y="-10" :width="stop.width" height="20" rx="5"
            :fill="stop.tram?'#a64e79':'#416da7'" stroke="var(--at-outline)" stroke-width="2"/>
      <path :d="pinPaths.rail" :transform="'translate('+(-stop.width/2+2)+' -8) scale(.66)'"
            stroke="white" fill="none" stroke-linecap="round" stroke-width="2"/>
      <text x="7" fill="white" font-size="12" font-weight="650">{{ stop.name }}</text>
    </g>
    <g v-for="m in layout.markers" :key="m.pin.id" :data-pin="m.pin.id"
       :class="['fm-mark','fm-atlas-pin',{'is-here':m.here,'is-chosen':m.selected,'is-origin':m.origin,'is-sight':m.pin.kind==='sight'}]"
       :data-timed-highlight="timed.has(m.pin.id) ? 'true' : undefined"
       :aria-label="m.pin.name" role="button" :tabindex="m.dot ? -1 : 0"
       @keydown.enter.prevent="emit('choose',m.pin)" @keydown.space.prevent="emit('choose',m.pin)"
       @click="$event.detail===0 && emit('choose',m.pin)">
      <title>{{ m.pin.name }}</title>
      <g :transform="'translate('+m.x+' '+m.y+')'">
        <rect :x="m.box[0]-m.x" :y="m.box[1]-m.y" :width="m.box[2]-m.box[0]" :height="m.box[3]-m.box[1]" fill="transparent"/>
        <circle v-if="timed.has(m.pin.id)" :r="m.dot?7:16" class="fm-timed-halo" />
        <circle v-if="m.dot" r="4" :fill="m.color" stroke="var(--at-outline)" stroke-width="2"/>
        <template v-else-if="m.art">
          <ellipse v-if="m.selected || m.origin || m.here" class="fm-atlas-halo" :rx="m.art*.46" :ry="m.art*.12"/>
          <image :href="tokyoArt(m.pin.icon!)" :x="-m.art/2" :y="-m.art*.846" :width="m.art" :height="m.art*.981"/>
          <circle v-if="m.selected && !m.here" cy="1" r="6" fill="#e94152" stroke="#fff" stroke-width="2"/>
        </template>
        <template v-else>
          <circle v-if="m.here || m.selected || m.origin" r="16" class="fm-atlas-halo"/>
          <circle r="10.8" :fill="m.color" stroke="var(--at-outline)" stroke-width="2.8"/>
          <path :d="pinPaths[m.symbol]" transform="translate(-7.5 -7.5) scale(.625)" fill="none" stroke="white"
                stroke-linecap="round" stroke-width="2.25"/>
        </template>
        <circle v-if="m.here || m.origin" :cy="m.art ? 1 : -10" :cx="m.art ? 0 : 8" r="6" fill="#2079eb" stroke="white" stroke-width="2"/>
      </g>
      <text v-if="m.label" class="fm-atlas-name" :x="m.label.x" :y="m.label.y" :font-size="m.label.font"
            :style="m.art || m.here || m.selected ? {} : {fill:m.ink}">{{ m.label.text }}</text>
    </g>
  </g>
</template>
