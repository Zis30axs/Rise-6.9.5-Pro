<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import * as T from 'three';
import { makeInstrument } from './bass-model';

const props = defineProps<{ build: string; guitar: boolean; generic: boolean; focus: number }>();
const emit = defineEmits<{ select: [number] }>();
const host = ref<HTMLDivElement>(),
  ready = ref(false);
let renderer: T.WebGLRenderer | undefined,
  camera: T.OrthographicCamera,
  scene: T.Scene,
  pivot: T.Group,
  model: T.Group;
let size: ResizeObserver | undefined, start: { x: number; y: number; ax: number; ay: number } | undefined;
let zoom = 1;
function draw() {
  if (!renderer || !host.value) return;
  const w = host.value.clientWidth,
    h = host.value.clientHeight;
  if (!w || !h) return;
  const half = Math.max(1.02, (2.87 * h) / w) / zoom;
  camera.left = (-half * w) / h;
  camera.right = -camera.left;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  renderer.render(scene, camera);
}
function disposeModel() {
  if (!model) return;
  const materials = new Set<T.Material>();
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    obj.geometry.dispose();
    for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat);
  });
  for (const mat of materials) {
    if (mat instanceof T.MeshStandardMaterial) mat.map?.dispose();
    mat.dispose();
  }
  pivot.remove(model);
}
function focusHardware() {
  if (!model) return;
  for (const group of model.children.filter((child) => typeof child.userData.slot === 'number')) {
    group.traverse((obj) => {
      if (!(obj instanceof T.Mesh) || !(obj.material instanceof T.MeshStandardMaterial)) return;
      obj.material.emissive.setHex(0xd4a950);
      obj.material.emissiveIntensity = group.userData.slot === props.focus ? 0.13 : 0;
    });
  }
  draw();
}
function update() {
  if (!renderer) return;
  disposeModel();
  model = makeInstrument(props.build, props.guitar, props.generic);
  pivot.add(model);
  focusHardware();
}
function reset() {
  if (!renderer) return;
  zoom = 1;
  pivot.rotation.set(-0.12, -0.09, 0.15);
  draw();
}
function scale(factor: number) {
  zoom = Math.min(2, Math.max(0.8, zoom * factor));
  draw();
}
function down(e: PointerEvent) {
  if (!renderer) return;
  start = { x: e.clientX, y: e.clientY, ax: pivot.rotation.x, ay: pivot.rotation.y };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  if (!start) return;
  pivot.rotation.y = start.ay + (e.clientX - start.x) * 0.012;
  pivot.rotation.x = Math.max(-1.1, Math.min(1.1, start.ax + (e.clientY - start.y) * 0.012));
  draw();
}
function up(e: PointerEvent) {
  if (!start || !host.value) return;
  const tap = Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5;
  start = undefined;
  if (!tap) return;
  const rect = host.value.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    ),
    camera,
  );
  let obj: T.Object3D | null = ray.intersectObject(model, true)[0]?.object ?? null;
  while (obj) {
    if (typeof obj.userData.slot === 'number') {
      emit('select', obj.userData.slot);
      return;
    }
    obj = obj.parent;
  }
}
onMounted(() => {
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  host.value!.prepend(renderer.domElement);
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-3, 3, 1, -1, 0.1, 30);
  camera.position.set(0, 0, 8);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xfff4db, 0xa7aaa8, 2.45));
  const light = new T.DirectionalLight(0xffedc5, 3.4);
  light.position.set(-2, 4, 6);
  scene.add(light);
  pivot = new T.Group();
  scene.add(pivot);
  ready.value = true;
  reset();
  update();
  size = new ResizeObserver(draw);
  size.observe(host.value!);
});
watch(() => props.focus, focusHardware);
watch(() => [props.build, props.guitar, props.generic], update);
onBeforeUnmount(() => {
  size?.disconnect();
  disposeModel();
  renderer?.dispose();
  renderer?.forceContextLoss();
});
</script>
<template>
  <div
    class="instrument-viewport"
    ref="host"
    aria-label="可旋转的乐器模型"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="start = undefined"
  >
    <svg v-if="!ready" viewBox="0 0 540 150" aria-label="乐器部件位置图">
      <defs>
        <radialGradient id="bench-burst">
          <stop stop-color="#dca149" />
          <stop offset=".73" stop-color="#ad5930" />
          <stop offset="1" stop-color="#432d30" />
        </radialGradient>
      </defs>
      <g transform="rotate(-7 260 78)">
        <path
          d="M43 76C31 27 74 12 109 42Q131 63 158 39Q183 23 193 38Q188 47 176 46Q156 48 160 68L156 88Q145 103 166 111Q171 127 147 119Q121 100 105 112C69 150 29 120 43 76Z"
          fill="url(#bench-burst)"
        />
        <path
          d="M90 71Q119 68 151 54L173 43Q154 56 158 65L154 89Q144 100 156 113Q134 110 122 98L89 95Z"
          fill="#e6dec6"
        />
        <path
          d="M148 66L436 69V82L148 86Z M433 69Q437 56 459 56L506 52Q521 54 516 65L443 82H433Z"
          fill="#d6ab72"
        />
        <path d="M96 62v30m30-30v30" stroke="#313537" stroke-width="10" @click="emit('select', 0)" />
        <path d="M65 62v33" stroke="#b8bdba" stroke-width="12" @click="emit('select', 1)" />
        <path
          v-for="n in guitar ? 6 : 4"
          :key="n"
          :d="'M66 ' + (64 + n * 4) + ' L438 ' + (69 + n * 2)"
          stroke="#e0dfce"
          stroke-width=".9"
        />
        <circle v-for="n in guitar ? 6 : 4" :key="'t' + n" :cx="442 + n * 9" cy="55" r="3" fill="#b8bdba" />
      </g>
    </svg>
  </div>
  <div class="instrument-viewtools" v-if="ready">
    <small>拖动旋转 · 点选部件</small><button @click="scale(0.85)" aria-label="缩小">−</button
    ><button @click="scale(1.18)" aria-label="放大">＋</button><button @click="reset">正视</button>
  </div>
</template>
