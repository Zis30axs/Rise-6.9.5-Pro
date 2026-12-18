<script setup lang="ts">
import { computed } from 'vue';
import type { Pin } from './maps';
import { regionalLayout, type RegionalView } from './regional-layout';
import { regionalIcon } from './regional-art';

const props = defineProps<{ view: RegionalView; timed: Set<string> }>();
const emit = defineEmits<{ choose: [pin: Pin] }>();
const layout = computed(() => regionalLayout(props.view));
</script>
<template>
  <g data-atlas-annotations text-anchor="middle" dominant-baseline="central" stroke-linejoin="round">
    <g pointer-events="none" aria-hidden="true"
       :transform="`translate(${view.size.w / 2 - view.center.x * view.scale} ${view.size.h / 2 - view.center.y * view.scale})`">
      <g v-for="label in layout.labels" :key="label.key" :transform="'translate(' + label.mapX * view.scale + ' ' + label.mapY * view.scale + ') rotate(' + label.angle + ')'"
         :data-atlas-road="label.kind === 'road' ? label.text : undefined"
         :data-atlas-shield="label.kind === 'shield' ? label.text : undefined"
         :data-atlas-district="label.kind === 'district' ? label.text : undefined"
         :class="['fm-atlas-' + label.kind, label.tone]" :font-size="label.font">
        <rect v-if="label.kind === 'shield'" :x="-label.width / 2" :y="-label.height / 2"
              :width="label.width" :height="label.height" rx="4.5" />
        <template v-if="label.vertical">
          <text v-for="(char, n) in label.text" :key="n"
                :transform="'translate(' + ((n - (label.text.length - 1) / 2) * (label.font + 2)) + ' 0) rotate(-90)'">{{ char }}</text>
        </template>
        <text v-else>{{ label.text }}</text>
      </g>
    </g>
    <g v-for="m in layout.markers" :key="m.pin.id" :data-pin="m.pin.id"
       :class="['fm-mark', 'fm-atlas-pin', { 'is-here': m.pin.id === view.here, 'is-chosen': m.pin.id === view.chosen,
                  'is-origin': m.pin.id === view.origin, 'is-sight': m.pin.kind === 'sight' }]"
       :data-timed-highlight="timed.has(m.pin.id) ? 'true' : undefined"
       :aria-label="m.pin.name" role="button" :tabindex="m.dot ? -1 : 0"
       @keydown.enter.prevent="emit('choose', m.pin)" @keydown.space.prevent="emit('choose', m.pin)"
       @click="($event.detail === 0) && emit('choose', m.pin)">
      <title>{{ m.pin.name }}</title>
      <g :transform="'translate(' + m.x + ' ' + m.y + ')'">
        <template v-if="m.dot">
          <circle r="8" fill="transparent" />
          <circle r="4.5" class="fm-atlas-dot" />
        </template>
        <template v-else>
          <ellipse v-if="m.pin.id === view.chosen || m.pin.id === view.origin || m.pin.id === view.here"
                   class="fm-atlas-halo" :rx="m.size * .52" :ry="m.size * .34" />
          <image :href="regionalIcon(m.pin)" :x="-m.size / 2" :y="-m.size * .67" :width="m.size" :height="m.size" />
          <circle v-if="m.pin.id === view.here" :cy="m.size * .29" r="5" class="fm-atlas-dot" />
        </template>
      </g>
      <text v-if="m.label" class="fm-atlas-name" :x="m.label.x" :y="m.label.y" :font-size="m.label.font">{{ m.label.text }}</text>
    </g>
  </g>
</template>
