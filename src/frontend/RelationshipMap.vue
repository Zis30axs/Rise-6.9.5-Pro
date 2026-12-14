<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import RelationshipBlueprint from './RelationshipBlueprint.vue';
import { isProtagonistId } from '../runtime/dual-protagonists';
import { affinityTier } from '../runtime/affinity-tiers';
import { affinityColor, meshForPerson, type RelationshipNetwork } from './relationship-network';
import { groupLabels, type IdentityMeshGroup } from './relationship-facts';

const props = defineProps<{ network: RelationshipNetwork; center: string }>();
const emit = defineEmits<{ select: [id: string]; profile: [id: string] }>();
const blueprint = ref(true);
const group = ref<IdentityMeshGroup>('all');
const mode = ref<'direct' | 'world' | 'focus'>('direct');
const list = ref(false);
const menu = ref(false);
const selection = ref('');
const edgeId = ref('');
const mesh = computed(() => meshForPerson(props.network, props.center, group.value, mode.value !== 'direct'));
const centerNode = computed(() => mesh.value.nodes[0]);
const selected = computed(() => mesh.value.nodes.find(n => n.id === selection.value) ??
  mesh.value.nodes.find(n => n.id === 'bang-mutsumi' && !n.isCenter) ??
  mesh.value.nodes.find(n => !n.isCenter) ?? centerNode.value);
type Edge = typeof mesh.value.edges[number];
const touches = (edge: Edge, id: string) => edge.sourceId === id || edge.targetId === id;
const peer = (edge: Edge, id: string) => edge.sourceId === id ? edge.targetId : edge.sourceId;
const links = computed(() => mesh.value.allEdges.filter(e => touches(e, selected.value.id)));
const inspected = computed(() => links.value.find(e => e.id === edgeId.value) ??
  links.value.find(e => touches(e, props.center) && selected.value.id !== props.center));
const other = computed(() => inspected.value && props.network.people.get(peer(inspected.value, selected.value.id)));
const score = computed(() => inspected.value?.affinity ?? null);
const lines = computed(() => mesh.value.edges.filter(e => mode.value === 'world' ||
  (mode.value === 'direct' ? e.kind === 'primary' : touches(e, selected.value.id))));
const nodes = computed(() => {
  if (mode.value !== 'focus') return mesh.value.nodes;
  const ids = new Set([props.center, selected.value.id]);
  for (const e of lines.value) { ids.add(e.sourceId); ids.add(e.targetId); }
  return mesh.value.nodes.filter(n => ids.has(n.id));
});
const tabs = { all: '全部', ...groupLabels };
const modes = { direct: '中心直连', world: '全交叉网', focus: '选中聚焦' } as const;

const frame = ref<HTMLElement>();
const width = ref(390), height = ref(395);
let observer: ResizeObserver | undefined;
watch(frame, el => {
  observer?.disconnect();
  if (!el || typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0 && (width.value !== entry.contentRect.width || height.value !== entry.contentRect.height)) {
      width.value = entry.contentRect.width;
      height.value = entry.contentRect.height;
      initialView();
    }
  });
  observer.observe(el);
  initialView();
}, { flush: 'post' });
onBeforeUnmount(() => observer?.disconnect());

type Point = { x: number; y: number };
const offsets = ref<Record<string, Point>>({});
const scale = ref(1);
const pan = ref<Point>({ x: 0, y: 0 });
const positions = computed(() => {
  const pos = new Map<string, Point>();
  const cx = width.value / 2, cy = height.value / 2;
  const put = (id: string, x: number, y: number) => pos.set(id, offsets.value[props.center + '|' + id] ?? { x, y });
  put(props.center, cx, cy);
  // Fill the first ring in portrait proportions, then grow the world beyond the draggable viewport.
  const satellites = nodes.value.filter(n => !n.isCenter);
  let index = 0, ring = 0;
  while (index < satellites.length) {
    const count = Math.min(8 + ring * 7, satellites.length - index);
    const rx = Math.min(cx - 43, 210) + ring * 99;
    const ry = cy - 53 + ring * 98;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i + (ring % 2) * 0.5) * 2 * Math.PI / count;
      put(satellites[index++].id, cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
    }
    ring++;
  }
  return pos;
});
function resetView() { scale.value = 1; pan.value = { x: 0, y: 0 }; }
function resetPositions() { offsets.value = {}; resetView(); menu.value = false; }
function fitView() {
  const points = [...positions.value.values()];
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs) - 48, right = Math.max(...xs) + 48;
  const top = Math.min(...ys) - 37, bottom = Math.max(...ys) + 51;
  scale.value = Math.min(1, width.value / (right - left), height.value / (bottom - top));
  pan.value = { x: (width.value - (right+left)*scale.value)/2, y: (height.value - (top+bottom)*scale.value)/2 };
  menu.value = false;
}
function choose(id: string) { selection.value = id; edgeId.value = ''; }
function switchMode(next: typeof mode.value) { mode.value = next; menu.value = false; if (next === 'world') fitView(); else resetView(); }
function toggleWorld() {
  if (mode.value === 'world') switchMode('direct');
  else { group.value = 'all'; switchMode('world'); }
}
function initialView() {
  if (nodes.value.length > 9) fitView();
  else resetView();
}
watch(() => props.center, () => {
  group.value = 'all'; mode.value = 'direct'; selection.value = ''; edgeId.value = ''; initialView();
});
watch(group, () => { selection.value = ''; edgeId.value = ''; initialView(); });
function zoom(target: number, anchor: Point = { x: width.value/2, y: height.value/2 }) {
  const next = Math.min(2.5, Math.max(0.35, target));
  const ratio = next / scale.value;
  pan.value = { x: anchor.x - (anchor.x-pan.value.x)*ratio, y: anchor.y - (anchor.y-pan.value.y)*ratio };
  scale.value = next;
}
function point(e: MouseEvent): Point {
  const r = frame.value!.getBoundingClientRect();
  return { x: e.clientX-r.left, y: e.clientY-r.top };
}
const pointers = new Map<number, Point>();
let drag: { start: Point; pan: Point; node: string; edge?: string; origin?: Point } | undefined;
let blockClick = false;
function begin(e: PointerEvent) {
  if (e.button !== 0 || !frame.value) return;
  const at = point(e), el = e.target as Element;
  const button = el.closest<HTMLElement>('[data-mesh-node]');
  (button ?? frame.value).setPointerCapture(e.pointerId);
  if (!pointers.size) {
    blockClick = false;
    const node = button?.dataset.meshNode ?? '';
    drag = { start: at, pan: pan.value, node, edge: el.closest<SVGElement>('[data-mesh-edge]')?.dataset.meshEdge, origin: positions.value.get(node) };
  } else { blockClick = true; drag = undefined; }
  pointers.set(e.pointerId, at);
}
const midpoint = (a: Point,b: Point) => ({ x: (a.x+b.x)/2, y: (a.y+b.y)/2 });
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
function move(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  const before = [...pointers.values()], at = point(e);
  pointers.set(e.pointerId, at);
  if (pointers.size === 2) {
    const [a,b] = pointers.values(), mid = midpoint(a,b), prev = midpoint(before[0],before[1]);
    zoom(scale.value * distance(a,b)/Math.max(1,distance(before[0],before[1])), prev);
    pan.value = { x: pan.value.x + mid.x-prev.x, y: pan.value.y + mid.y-prev.y };
  } else if (pointers.size === 1 && drag) {
    const dx = at.x-drag.start.x, dy = at.y-drag.start.y;
    if (!blockClick && Math.hypot(dx,dy) < 5) return;
    blockClick = true;
    if (drag.node && drag.origin) {
      offsets.value[props.center+'|'+drag.node] = { x: drag.origin.x+dx/scale.value, y: drag.origin.y+dy/scale.value };
    } else pan.value = { x: drag.pan.x+dx, y: drag.pan.y+dy };
  }
}
function end(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  if (e.type === 'pointerup' && drag?.edge && !blockClick) {
    const link = lines.value.find(row => row.id === drag?.edge);
    if (link) {
      selection.value = link.targetId === props.center ? link.sourceId : link.targetId;
      edgeId.value = link.id;
    }
  }
  pointers.delete(e.pointerId);
  const remaining = pointers.values().next().value;
  drag = remaining ? { start: remaining, pan: pan.value, node: '' } : undefined;
}
function wheel(e: WheelEvent) { zoom(scale.value + (e.deltaY < 0 ? 0.12 : -0.12), point(e)); }
function inspect(link: Edge) { edgeId.value = link.id; }
const relationList = ref<HTMLDetailsElement>();
watch(selected, (n, old) => { if (old?.id !== n.id && relationList.value) relationList.value.open = false; });
function clickNode(event: MouseEvent, id: string) {
  if (!event.detail || !blockClick) choose(id);
}
function openPerson(id: string) { emit('select', id); nextTick(() => frame.value?.scrollIntoView?.({ block: 'nearest' })); }
</script>

<template>
  <RelationshipBlueprint v-if="blueprint" :network="network" :center="center" @profile="emit('profile', $event)">
    <template #directory><slot name="directory" /></template>
    <template #search><slot name="search" /></template>
    <template #mesh><button class="atlas-mesh-toggle" type="button" @click="blueprint = false">打开人物关系网 ›</button></template>
  </RelationshipBlueprint>
  <section v-else class="rel-map" aria-label="人物关系图">
    <slot name="directory" />
    <div class="rel-tabs" role="group" aria-label="关系分类">
      <button v-for="(label, key) in tabs" :key="key" type="button" :aria-pressed="group === key" @click="group = key">{{ label }}</button>
    </div>
    <div class="rel-caption">
      <button type="button" class="rel-network-toggle rel-open-atlas" @click="blueprint = true; menu = false">蓝晒星谱</button>
      <span>以 <strong>{{ centerNode.name }}</strong> 为中心</span>
      <span>{{ nodes.length - 1 }} 位人物</span>
      <button type="button" class="rel-network-toggle" :aria-pressed="mode === 'world'" @click="toggleWorld">全网 {{ network.people.size }}</button>
      <slot name="search" />
      <button class="rel-tool" type="button" aria-label="关系图设置" :aria-expanded="menu" @click="menu = !menu">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7m5 0h6M3 12h12m4 0h2M3 18h3m5 0h10"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>
      </button>
      <div v-if="menu" class="rel-menu" @keydown.esc="menu=false">
        <button v-for="(label, key) in modes" :key="key" :aria-pressed="mode === key" @click="switchMode(key)">{{ label }}</button>
        <button @click="list=!list; menu=false">{{ list ? '切换为关系图' : '切换为列表' }}</button>
        <button @click="fitView">显示整张关系图</button>
        <button @click="resetView(); menu=false">重置缩放与视野</button>
        <button @click="resetPositions">重置节点位置</button>
      </div>
    </div>
    <div v-show="!list" class="rel-stage" @click="menu=false">
      <div ref="frame" class="rel-frame idcard-mesh-svg" @pointerdown="begin" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end" @wheel.prevent="wheel">
        <div class="rel-world" :style="{transform: 'translate('+pan.x+'px,'+pan.y+'px) scale('+scale+')'}">
          <svg class="rel-edges" aria-hidden="true">
            <g v-for="e in lines" :key="e.id" :data-mesh-edge="e.id" :class="{cross:e.kind==='cross', lit:e.id===inspected?.id}">
              <line :x1="positions.get(e.sourceId)?.x" :y1="positions.get(e.sourceId)?.y" :x2="positions.get(e.targetId)?.x" :y2="positions.get(e.targetId)?.y" :stroke="affinityColor(e.affinity)" />
              <line class="rel-line-hit" :x1="positions.get(e.sourceId)?.x" :y1="positions.get(e.sourceId)?.y" :x2="positions.get(e.targetId)?.x" :y2="positions.get(e.targetId)?.y">
                <title>{{ network.people.get(e.sourceId)?.name }} · {{ network.people.get(e.targetId)?.name }}｜{{ e.label }}</title>
              </line>
            </g>
          </svg>
          <button v-for="n in nodes" :key="n.id" type="button" class="rel-node" :class="{center:n.isCenter}" :data-mesh-node="n.id" :aria-label="n.name" :aria-pressed="n.id===selected.id"
            :style="{left:positions.get(n.id)?.x+'px', top:positions.get(n.id)?.y+'px', '--accent':n.isCenter?'var(--rel-gold)':affinityColor(n.id===selected.id && inspected ? score : n.affinity)}"
            @click="clickNode($event, n.id)">
            <MapCharacterAvatar class="rel-face idcard-avatar" :person-id="n.id" :protagonist-id="isProtagonistId(n.id)?n.id:undefined" :name="n.name" />
            <span class="rel-name" :title="n.name">{{ n.name }}</span><small v-if="n.isCenter">{{ n.isCurrentProtagonist ? '当前主角' : '关系中心' }}</small>
          </button>
        </div>
      </div>
      <div class="rel-viewport-tools"><small>拖动 · 双指缩放</small><span><button aria-label="缩小" @click="zoom(scale-.15)">−</button>{{ Math.round(scale*100) }}%<button aria-label="放大" @click="zoom(scale+.15)">＋</button></span></div>
    </div>
    <div v-if="list" class="rel-list">
      <button v-for="n in nodes.filter(n=>!n.isCenter)" :key="n.id" :aria-pressed="n.id===selected.id" @click="choose(n.id)">
        <MapCharacterAvatar class="rel-mini idcard-avatar" :person-id="n.id" :name="n.name" />
        <span>{{ n.name }}<small>{{ n.roleLabel }}</small></span><b :style="{color:affinityColor(n.affinity)}">{{ n.affinity ?? '—' }}</b>
      </button>
    </div>
    <p v-if="nodes.length===1" class="rel-empty">这个圈层还没有记录到其他人物。</p>
    <article class="rel-inspector" :style="{'--accent':affinityColor(score)}" aria-live="polite">
      <div class="rel-detail-head">
        <MapCharacterAvatar class="idcard-avatar idcard-inspector-avatar" :person-id="selected.id" :protagonist-id="isProtagonistId(selected.id)?selected.id:undefined" :name="selected.name" />
        <div><h5>{{ selected.name }}</h5><small>{{ other ? '与'+other.name+'的关系' : network.people.get(selected.id)?.gradeOrTitle }}</small></div>
        <div v-if="inspected && score !== null" class="rel-score">{{ score }}<small>好感度</small></div>
      </div>
      <template v-if="inspected">
        <div v-if="score !== null" class="rel-meter" role="meter" aria-label="好感度" :aria-valuenow="score" aria-valuemin="-100" aria-valuemax="100">
          <i :style="{left:(score<0?50+score/2:50)+'%', width:Math.abs(score)/2+'%'}"></i>
        </div>
        <div v-if="inspected.records.length > 1" class="rel-records">
          <small v-for="r in inspected.records" :key="r.owner" :style="{color:affinityColor(r.affinity)}">{{ network.people.get(r.owner)?.name }}视角 {{ r.affinity }}</small>
        </div>
        <p>{{ inspected.label }}<span v-if="score!==null"> · {{ affinityTier(score).label }}</span></p>
        <p v-if="inspected.note" class="rel-note">{{ inspected.note }}</p>
      </template>
      <details v-if="links.length" ref="relationList" class="rel-peers">
        <summary>{{ selected.name }}的关系 · {{ links.length }}</summary>
        <div v-for="link in links" :key="link.id" class="rel-peer">
          <button :aria-pressed="inspected?.id===link.id" @click="inspect(link)"><strong>{{ network.people.get(peer(link,selected.id))?.name }}</strong><small>{{ link.label }}</small></button>
          <button :aria-label="'以'+network.people.get(peer(link,selected.id))?.name+'为中心'" @click="openPerson(peer(link,selected.id))">查看关系 ›</button>
        </div>
      </details>
      <button v-if="!selected.isCenter" class="rel-recenter" @click="openPerson(selected.id)">以{{ selected.name }}为中心 ›</button>
    </article>
  </section>
</template>
