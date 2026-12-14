<script setup lang="ts">
import { computed, useId } from 'vue';
const props = defineProps<{ progress: number; bias: number; direction: number }>();
const uid = useId().replace(/[^\w-]/g, '');
const w = 600, h = 760;
type Pt = readonly [number, number];
const rect: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
const soft = (x: number) => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
const sheet = computed(() => {
  // Logical x is mirrored for backward turns. The crease stays fixed while its free edge lifts.
  const u = Math.max(0, Math.min(1, props.progress));
  const mid = w * (1 - u), wave = Math.sin(Math.PI * u);
  const slope = (props.bias - .5) * w / h * 1.18 * Math.pow(wave, .75);
  const cut = mid + slope * h * .5;
  const fold: Pt[] = [];
  const fx = (x: number) => props.direction > 0 ? x : w - x;
  for (let i = 0; i < rect.length; i++) {
    const [x, y] = rect[i], [v, z] = rect[(i+1) % rect.length], a = x + slope*y-cut, b = v + slope*z-cut;
    if (a >= 0) fold.push([x, y]);
    if ((a >= 0) !== (b >= 0)) { const f = a/(a-b); fold.push([x+(v-x)*f, y+(z-y)*f]); }
  }
  const k = (2 - .09 * soft((u-.69)/.31)) / (1 + slope*slope), b = -k * slope;
  const yRatio = Math.min(1, 35/(Math.abs(b)*(Math.max(1, w-mid))+1)), by = b*yRatio;
  const curl: Pt[] = fold.map(([x,y]) => [fx((1-k)*x+b*y+k*cut), by*x+(1+by*slope)*y-by*cut]);
  const segment = (factor: number) => ({
    x1: fx(mid), x2: fx(mid + factor * (11 + wave*141)),
    y1: h*.5, y2: h*.5 + factor * (11 + wave*141) * slope,
  });
  const svg = (pts: Pt[]) => pts.map(([x,y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const cover = fold.map(([x,y]) => [fx(x), y] as Pt);
  const area = cover.length > 2 ? cover.map(([x,y]) => `${(x/w*100).toFixed(3)}% ${(y/h*100).toFixed(3)}%`).join(',') : '0 0,0 0,0 0';
  return {
    peek: `polygon(${area})`, cover: svg(cover), points: svg(curl), glint: segment(-1), shade:segment(.68), wave,
    strength: Math.min(1, wave*5), opacity: 1-soft((u-.85)/.15),
  };
});
</script>
<template>
  <div class="nr-curl" aria-hidden="true" inert>
    <div class="nr-curl-next" :style="{ clipPath: sheet.peek }"><slot /></div>
    <svg class="nr-curl-geo" :viewBox="`0 0 ${w} ${h}`" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern :id="uid+'q'" width="39" height="31" patternUnits="userSpaceOnUse">
          <path d="M0 30.5h39" stroke="#8ba3b5" stroke-opacity=".19" />
        </pattern>
        <linearGradient :id="uid+'b'" gradientUnits="userSpaceOnUse" v-bind="sheet.glint">
          <stop stop-color="#6b4827" stop-opacity=".39"/><stop offset=".13" stop-color="#ede2cd" stop-opacity=".28"/>
          <stop offset=".23" stop-color="#fffff3" stop-opacity=".95"/><stop offset=".48" stop-color="#fff7e2" stop-opacity=".65"/>
          <stop offset=".82" stop-color="#c2a980" stop-opacity=".15"/><stop offset="1" stop-color="#9e8462" stop-opacity="0"/>
        </linearGradient>
        <linearGradient :id="uid+'p'" gradientUnits="userSpaceOnUse" v-bind="sheet.shade">
          <stop stop-color="#4c3113" stop-opacity=".43"/><stop offset=".23" stop-color="#6b4c29" stop-opacity=".29"/>
          <stop offset="1" stop-color="#895b31" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon :points="sheet.cover" :fill="`url(#${uid}p)`" :opacity="sheet.strength" />
      <g :opacity="sheet.opacity">
        <polygon :points="sheet.points" class="nr-curled-shadow" :transform="`translate(${props.direction*(-1-sheet.wave*7)} ${3+sheet.wave*11})`" />
        <polygon :points="sheet.points" fill="#fcf6e7" stroke="#e9dbc0" stroke-width="1.25" />
        <polygon :points="sheet.points" :fill="`url(#${uid}q)`" />
        <polygon :points="sheet.points" :fill="`url(#${uid}b)`" />
      </g>
    </svg>
  </div>
</template>
