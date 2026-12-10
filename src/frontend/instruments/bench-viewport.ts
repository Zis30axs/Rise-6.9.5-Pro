import * as T from 'three';
import { slots } from '../../runtime/edogawa';
import { benchImage } from './bench-art';
import { makeInstrument } from './bass-model';

interface Vertex {
  v: T.Vector3;
  u: number;
  t: number;
}
interface Projected {
  x: number;
  y: number;
  z: number;
  u: number;
  t: number;
}
interface Face {
  a: Vertex;
  b: Vertex;
  c: Vertex;
  atlas: boolean;
  metal: number;
  rgb: number[];
}
export function createBenchViewport(
  stage: HTMLElement,
  guitar: boolean,
  generic: boolean,
  selectSlot: (index: number) => void,
) {
  const element = <E extends Element>(part: string) => stage.querySelector<E>(`[data-view="${part}"]`)!;
  const rig = element<HTMLDivElement>('rig'),
    poster = element<HTMLImageElement>('poster'),
    leaders = element<SVGSVGElement>('leaders');
  const listeners = new AbortController();
  const posterGroup = document.createElement('div');
  posterGroup.className = 'poster-group';
  rig.insertBefore(posterGroup, poster);
  posterGroup.append(poster);
  const scene = new T.Scene(),
    group = new T.Group(),
    camera = new T.OrthographicCamera(-3, 3, 1, -1, 0.1, 30);
  scene.add(group);
  camera.position.z = 10;
  scene.add(new T.HemisphereLight(0xffeed9, 0x353c3a, 1.55));
  for (const [color, power, x, y, z] of [
    [0xffefe0, 2.1, -3, 4, 6],
    [0xc5ddf3, 1.25, 4, 2, 2],
    [0xe6a16c, 0.65, 0, -3, 3],
  ] as const) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  let renderer: T.WebGLRenderer | undefined,
    ctx: CanvasRenderingContext2D | null = null;
  let canvas: HTMLCanvasElement | undefined, model: T.Group | undefined;
  let selected = 0,
    build = '',
    zoom = 1,
    pitch = 0,
    yaw = 0;
  let focused = false,
    usingMesh = generic,
    compact = false,
    width = 0,
    height = 0,
    pixels = 1,
    frame = 0,
    layerVersion = 0;
  let meshFaces: Face[] = [];
  let disposed = false,
    layerFallback = false;
  const anchorWorld: [number, number, number][] = [
    [0.48, 0.01, 0.16],
    [-0.32, 0, 0.16],
    [3.99, 0.29, 0.12],
    [2.12, 0, 0.18],
  ];
  const labels = slots.map((slot, i) => {
    const button = document.createElement('button');
    button.className = 'pin';
    button.type = 'button';
    button.setAttribute('aria-label', '选择' + slot.name);
    button.textContent = slot.name;
    button.onclick = () => selectSlot(i);
    element('pins').append(button);
    const ns = 'http://www.w3.org/2000/svg',
      line = document.createElementNS(ns, 'polyline'),
      dot = document.createElementNS(ns, 'circle');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke-width', '1');
    dot.setAttribute('r', '3.2');
    leaders.append(line, dot);
    return { button, line, dot };
  });
  const imageLayers = Array.from({ length: 5 }, () => {
    const img = new Image();
    img.alt = '';
    return img;
  });
  const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
  let atlas: ImageData | undefined,
    pixelBuffer: ImageData | undefined,
    depthBuffer = new Float32Array(0);
  function getImage(path: string) {
    if (!imageCache.has(path))
      imageCache.set(
        path,
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject();
          img.src = benchImage(path);
        }).catch(() => null),
      );
    return imageCache.get(path)!;
  }
  async function updateLayers() {
    const revision = ++layerVersion;
    const files = ['fixed-body', ...slots.map((s, i) => 'layer-' + s.id + '-' + Math.floor(+build[i] / 3))];
    const urls = await Promise.all(files.map(getImage));
    if (disposed || revision !== layerVersion) return;
    if (!urls.every((img): img is HTMLImageElement => !!img && img.naturalWidth > 1)) {
      layerFallback = true;
      usingMesh = true;
      prepareMesh();
      draw();
      return;
    }
    layerFallback = false;
    imageLayers.forEach((img, i) => {
      img.src = urls[i].src;
      posterGroup.append(img);
    });
    const texture = document.createElement('canvas');
    texture.width = 1410;
    texture.height = 378;
    const paint = texture.getContext('2d', { willReadFrequently: true });
    if (!paint) return;
    urls.forEach((img) => paint.drawImage(img, 0, 0, texture.width, texture.height));
    atlas = paint.getImageData(0, 0, texture.width, texture.height);
    if (usingMesh) redraw();
    poster.hidden = true;
  }
  function disposeModel() {
    if (!model) return;
    const mats = new Set<T.MeshStandardMaterial>();
    model.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      }
    });
    mats.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    group.remove(model);
  }
  function setBuild(value: string) {
    if (build === value) return;
    build = value;
    disposeModel();
    model = makeInstrument(build, guitar, generic);
    model.position.set(-1.83, -0.018, 0);
    group.add(model);
    meshFaces = [];
    if (generic) prepareMesh();
    else void updateLayers();
    draw();
  }
  function setSelected(value: number) {
    selected = value;
    labels.forEach(({ button }, i) => button.setAttribute('aria-pressed', String(i === value)));
    draw();
  }
  function prepareMesh() {
    if (canvas) return;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0, 0);
      canvas = renderer.domElement;
    } catch {
      canvas = document.createElement('canvas');
      ctx = canvas.getContext('2d', { alpha: true });
    }
    canvas.setAttribute('aria-hidden', 'true');
    rig.append(canvas);
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        renderer?.dispose();
        renderer = undefined;
        canvas?.remove();
        canvas = document.createElement('canvas');
        ctx = canvas.getContext('2d');
        rig.append(canvas);
        meshFaces = [];
        sizeCanvas();
        draw();
      },
      { once: true, signal: listeners.signal },
    );
    sizeCanvas();
  }
  function sizeCanvas() {
    if (renderer) renderer.setSize(width, height, false);
    else if (ctx && canvas && width && height) {
      pixels = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / width);
      canvas.width = Math.round(width * pixels);
      canvas.height = Math.round(height * pixels);
    }
  }
  // Rasterise the same rotating model if WebGL is unavailable.
  function makeFaces() {
    const faces: Face[] = [];
    if (!model) return faces;
    model.updateWorldMatrix(true, true);
    const inv = group.matrixWorld.clone().invert();
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const geometry = o.geometry,
        pos = geometry.attributes.position,
        indices = geometry.index,
        materials = Array.isArray(o.material) ? o.material : [o.material];
      const localMatrix = inv.clone().multiply(o.matrixWorld);
      const points = Array.from({ length: pos.count }, (_, i) => {
        const v = new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(localMatrix);
        const u = 0.5 + v.x / 5.24,
          t = 0.5 - (v.y * 0.97512 + v.z * 0.22162) / ((5.24 * 504) / 1880);
        return { v, u, t };
      });
      const ranges =
        geometry.groups.length && materials.length > 1
          ? geometry.groups
          : [{ start: 0, count: indices?.count ?? pos.count, materialIndex: 0 }];
      for (const range of ranges) {
        const m = materials[range.materialIndex] || materials[0],
          hex = m.map ? (generic ? 0x457378 : 0x9b5630) : m.color.getHex();
        for (let i = range.start; i < range.start + range.count; i += 3) {
          const [a, b, c] = [i, i + 1, i + 2].map((j) => points[indices ? indices.getX(j) : j]);
          if (!a || !b || !c) continue;
          const normal = b.v.clone().sub(a.v).cross(c.v.clone().sub(a.v)).normalize();
          faces.push({
            a,
            b,
            c,
            atlas: normal.z * 0.975 - normal.y * 0.222 > 0.4,
            metal: m.metalness,
            rgb: [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255],
          });
        }
      }
    });
    return faces;
  }
  function drawCPU() {
    if (!ctx || !canvas || !width || !height) return;
    if (!meshFaces.length) meshFaces = makeFaces();
    const w = canvas.width,
      h = canvas.height;
    if (!pixelBuffer || pixelBuffer.width !== w || pixelBuffer.height !== h) {
      pixelBuffer = ctx.createImageData(w, h);
      depthBuffer = new Float32Array(w * h);
    }
    const rgba = pixelBuffer.data,
      tex = atlas?.data,
      tw = atlas?.width || 1,
      th = atlas?.height || 1;
    rgba.fill(0);
    depthBuffer.fill(-Infinity);
    const cache = new Map<Vertex, Projected>(),
      scale = w / (camera.right - camera.left);
    function project(point: Vertex) {
      let out = cache.get(point);
      if (!out) {
        const v = point.v.clone().applyMatrix4(group.matrixWorld);
        out = {
          x: w * 0.5 + v.x * scale,
          y: h * 0.5 - v.y * scale,
          z: v.z,
          u: point.u * (tw - 1),
          t: point.t * (th - 1),
        };
        cache.set(point, out);
      }
      return out;
    }
    for (const f of meshFaces) {
      const a = project(f.a),
        b = project(f.b),
        c = project(f.c);
      const bx = b.x - a.x,
        by = b.y - a.y,
        cx = c.x - a.x,
        cy = c.y - a.y;
      const area = bx * cy - cx * by;
      if (area >= -0.001) continue;
      const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))),
        right = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))),
        bottom = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      const bz = b.z - a.z,
        cz = c.z - a.z,
        du = b.u - a.u,
        dv = c.u - a.u,
        dt = b.t - a.t,
        ds = c.t - a.t;
      const nx = (-by * cz + bz * cy) * scale,
        ny = (bz * cx - bx * cz) * scale,
        nz = -area,
        det = Math.hypot(nx, ny, nz) || 1;
      const direct = Math.max(0, (-0.35 * nx + 0.5 * ny + 0.79 * nz) / det);
      const light = 0.56 + 0.52 * direct,
        shine = f.metal * Math.pow(Math.max(0, (-0.18 * nx + 0.27 * ny + 0.94 * nz) / det), 12) * 100;
      const fallback = f.rgb.map((col) => col * light + shine);
      for (let y = top; y <= bottom; y++) {
        const dy = y + 0.5 - a.y,
          dx = left + 0.5 - a.x;
        let l = (dx * cy - dy * cx) / area,
          r = (bx * dy - by * dx) / area;
        for (let x = left; x <= right; x++, l += cy / area, r -= by / area) {
          if (l < 0 || r < 0 || l + r > 1) continue;
          const idx = y * w + x,
            z = a.z + l * bz + r * cz;
          if (z <= depthBuffer[idx]) continue;
          depthBuffer[idx] = z;
          const out = idx * 4;
          if (f.atlas && tex) {
            const u = Math.min(tw - 1, Math.max(0, Math.round(a.u + l * du + r * dv)));
            const t = Math.min(th - 1, Math.max(0, Math.round(a.t + l * dt + r * ds)));
            const k = (t * tw + u) * 4;
            if (tex[k + 3] > 100) {
              rgba[out] = tex[k];
              rgba[out + 1] = tex[k + 1];
              rgba[out + 2] = tex[k + 2];
              rgba[out + 3] = 255;
              continue;
            }
          }
          rgba[out] = fallback[0];
          rgba[out + 1] = fallback[1];
          rgba[out + 2] = fallback[2];
          rgba[out + 3] = 255;
        }
      }
    }
    ctx.putImageData(pixelBuffer, 0, 0);
  }
  function draw() {
    if (disposed || !width || !height || !model) return;
    const angle = ((focused ? (compact ? 11 : 5) : compact ? 21 : 11) * Math.PI) / 180;
    const displayWidth =
      Math.min(width * (compact ? 0.96 : 0.81), height * (compact ? 1.8 : 3.05)) *
      zoom *
      (focused ? [2.45, 3.0, 2.95, 1.8][selected] : 1);
    const k = displayWidth / 5.24;
    let cx = width * (compact ? 0.5 : 0.523),
      cy = height * (compact ? 0.59 : 0.545);
    camera.left = -width / (2 * k);
    camera.right = -camera.left;
    camera.top = height / (2 * k);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    group.position.set((cx - width / 2) / k, (height / 2 - cy) / k, 0);
    group.rotation.set(-0.2235 + pitch, yaw, angle, 'ZXY');
    scene.updateMatrixWorld(true);
    if (focused) {
      const offset = new T.Vector3(...anchorWorld[selected])
        .applyMatrix4(model.matrixWorld)
        .sub(group.position);
      cx = width * (compact ? 0.5 : 0.55) - offset.x * k;
      cy = height * (compact ? 0.54 : 0.49) + offset.y * k;
      group.position.set((cx - width / 2) / k, (height / 2 - cy) / k, 0);
      scene.updateMatrixWorld(true);
    }
    posterGroup.style.cssText =
      'left:' +
      cx +
      'px;top:' +
      cy +
      'px;width:' +
      displayWidth +
      'px;transform:translate(-50%,-50%) rotate(' +
      -angle +
      'rad)';
    posterGroup.hidden = usingMesh || generic;
    if (canvas) canvas.style.display = usingMesh ? 'block' : 'none';
    if (usingMesh) {
      if (renderer) renderer.render(scene, camera);
      else if (ctx) drawCPU();
    }
    const targets = compact
      ? [
          [0.365, 0.394],
          [0.137, 0.835],
          [0.865, 0.315],
          [0.73, 0.745],
        ]
      : [
          [0.345, 0.325],
          [0.112, 0.805],
          [0.855, 0.135],
          [0.655, 0.785],
        ];
    for (let i = 0; i < 4; i++) {
      const { button, line, dot } = labels[i];
      const anchor = new T.Vector3(...anchorWorld[i]).applyMatrix4(model.matrixWorld).project(camera);
      const x = ((anchor.x + 1) * width) / 2,
        y = ((1 - anchor.y) * height) / 2;
      const [tx, ty] = focused
        ? [width * 0.5 + (i - 1.5) * (compact ? 74 : 94), height - (compact ? 58 : 40)]
        : targets[i].map((n, j) => n * (j ? height : width));
      button.style.left = tx + 'px';
      button.style.top = ty + 'px';
      const endpoint = ty + ((ty < y ? 1 : -1) * button.offsetHeight) / 2;
      line.style.display = focused ? 'none' : '';
      dot.style.display = focused && i !== selected ? 'none' : '';
      line.setAttribute('points', tx + ',' + endpoint + ' ' + x + ',' + y);
      line.setAttribute('stroke', i === selected ? '#ebd4b7' : '#bcb0a9');
      line.setAttribute('opacity', i === selected ? '1' : '.7');
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(y));
      dot.setAttribute('fill', i === selected ? '#f2debc' : '#cfc3ba');
      dot.setAttribute('stroke', '#3c4139');
      dot.setAttribute('stroke-width', '1');
    }
    element<HTMLButtonElement>('minus').disabled = zoom <= 0.8;
    element<HTMLButtonElement>('plus').disabled = zoom >= 1.8;
  }
  function redraw() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    compact = width <= 720;
    sizeCanvas();
    draw();
  }
  function setFocus(on: boolean) {
    focused = on;
    stage.classList.toggle('part-focus', on);
    element<HTMLButtonElement>('whole').hidden = !on;
    element<HTMLElement>('guide').hidden = on;
    zoom = 1;
    yaw = pitch = 0;
    usingMesh = generic || layerFallback;
    draw();
  }
  function reset() {
    setFocus(false);
  }
  element<HTMLButtonElement>('whole').onclick = reset;
  function zoomBy(factor: number) {
    zoom = Math.max(0.8, Math.min(1.8, zoom * factor));
    redraw();
  }
  function rotate(dx: number, dy: number) {
    if (!dx && !dy) return;
    prepareMesh();
    usingMesh = true;
    yaw += dx * 0.009;
    pitch = Math.max(-1.32, Math.min(1.32, pitch + dy * 0.009));
    redraw();
  }
  type Pointer = { x: number; y: number };
  const pointers = new Map<number, Pointer>();
  let start: Pointer | null = null,
    dist = 0,
    dragged = false;
  function spacing() {
    const [a, b] = Array.from(pointers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  rig.onpointerdown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, p);
    rig.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      start = p;
      dragged = false;
    } else {
      dist = spacing();
      dragged = true;
    }
  };
  rig.onpointermove = (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const p = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      const next = spacing();
      if (dist > 1 && next > 1) zoomBy(next / dist);
      dist = next;
      return;
    }
    if (!dragged && start && Math.hypot(p.x - start.x, p.y - start.y) < 4) return;
    dragged = true;
    rotate(p.x - old.x, p.y - old.y);
  };
  function finish(e: PointerEvent) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size || dragged || e.type !== 'pointerup' || !model) return;
    const rect = rig.getBoundingClientRect(),
      nx = e.clientX - rect.left,
      ny = e.clientY - rect.top;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((2 * nx) / width - 1, 1 - (2 * ny) / height), camera);
    const hit = ray.intersectObject(model, true)[0];
    let part: T.Object3D | null = hit?.object ?? null;
    while (part) {
      if (Number.isInteger(part.userData.slot)) {
        selectSlot(part.userData.slot);
        return;
      }
      part = part.parent;
    }
  }
  rig.onpointerup = rig.onpointercancel = rig.onlostpointercapture = finish;
  rig.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1);
    },
    { passive: false, signal: listeners.signal },
  );
  rig.onkeydown = (e) => {
    const commands: Record<string, () => void> = {
      ArrowLeft: () => rotate(-14, 0),
      ArrowRight: () => rotate(14, 0),
      ArrowUp: () => rotate(0, -14),
      ArrowDown: () => rotate(0, 14),
      '+': () => zoomBy(1.15),
      '=': () => zoomBy(1.15),
      '-': () => zoomBy(1 / 1.15),
      Home: reset,
    };
    if (commands[e.key]) {
      e.preventDefault();
      commands[e.key]();
    }
  };
  element<HTMLButtonElement>('minus').onclick = () => zoomBy(1 / 1.15);
  element<HTMLButtonElement>('plus').onclick = () => zoomBy(1.15);
  element<HTMLButtonElement>('resetView').onclick = reset;
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  function dispose() {
    disposed = true;
    observer.disconnect();
    listeners.abort();
    cancelAnimationFrame(frame);
    rig.onpointerdown =
      rig.onpointermove =
      rig.onpointerup =
      rig.onpointercancel =
      rig.onlostpointercapture =
        null;
    rig.onkeydown = null;
    disposeModel();
    renderer?.dispose();
    renderer?.forceContextLoss();
    imageCache.clear();
    meshFaces = [];
    canvas?.remove();
  }
  return { setBuild, setSelected, setFocus, resize, dispose };
}
