import { framing } from './framing.mjs';
/* Render the Cubism model's own triangles, draw orders and clipping masks on a 2D canvas. */
export function createCanvasRenderer(canvas, model, images) {
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) throw new Error('此窗口无法绘制模型，可观看动作演示。');
  const textures = images.map((image) => {
    const paper = canvas.ownerDocument.createElement('canvas');
    paper.width = image.naturalWidth;
    paper.height = image.naturalHeight;
    const brush = paper.getContext('2d', { willReadFrequently: true });
    brush.drawImage(image, 0, 0);
    const pixels = brush.getImageData(0, 0, paper.width, paper.height).data;
    // Use premultiplied paint while filtering and compositing, just like the GPU path.
    for (let n = 0; n < pixels.length; n += 4) {
      const a = pixels[n + 3] / 255;
      pixels[n] *= a;
      pixels[n + 1] *= a;
      pixels[n + 2] *= a;
    }
    return { pixels, w: paper.width, h: paper.height };
  });
  const draw = model.drawables;
  const surfaces = draw.ids.map((_, index) => {
    const texture = textures[draw.textureIndices[index]];
    const uv = Float32Array.from(
      draw.vertexUvs[index],
      (v, k) => (k % 2 ? (1 - v) * texture.h : v * texture.w) - 0.5,
    );
    return { index, texture, uv, xy: new Float32Array(uv.length), triangles: draw.indices[index] };
  });
  const inOrder = surfaces.slice().sort((a, b) => draw.renderOrders[a.index] - draw.renderOrders[b.index]);
  const masks = new Map();
  let frame;
  let width = 0;
  let height = 0;

  function raster(surface, opacity, mask, writingMask) {
    const { texture, uv, xy, triangles } = surface;
    const tex = texture.pixels,
      stride = texture.w,
      frameBytes = frame.data;
    for (let t = 0; t < triangles.length; t += 3) {
      const a = 2 * triangles[t];
      let b = 2 * triangles[t + 1],
        c = 2 * triangles[t + 2];
      let det = (xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[c] - xy[a]) * (xy[b + 1] - xy[a + 1]);
      if (Math.abs(det) < 0.00001) continue;
      if (det < 0) {
        const swap = b;
        b = c;
        c = swap;
        det = -det;
      }
      const ax = xy[a],
        ay = xy[a + 1],
        bx = xy[b],
        by = xy[b + 1],
        cx = xy[c],
        cy = xy[c + 1];
      const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
      const maxX = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
      const maxY = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      if (minX > maxX || minY > maxY) continue;
      const adx = (by - cy) / det,
        ady = (cx - bx) / det;
      const bdx = (cy - ay) / det,
        bdy = (ax - cx) / det;
      const ua = uv[a] - uv[c],
        ub = uv[b] - uv[c],
        va = uv[a + 1] - uv[c + 1],
        vb = uv[b + 1] - uv[c + 1];
      const dxu = ua * adx + ub * bdx,
        dxv = va * adx + vb * bdx;
      const edgeA = cy < by || (cy === by && cx > bx);
      const edgeB = ay < cy || (ay === cy && ax > cx);
      const edgeC = by < ay || (by === ay && bx > ax);
      for (let y = minY; y <= maxY; y++) {
        let wa = adx * (minX + 0.5 - cx) + ady * (y + 0.5 - cy);
        let wb = bdx * (minX + 0.5 - cx) + bdy * (y + 0.5 - cy);
        let u = uv[c] + wa * ua + wb * ub,
          v = uv[c + 1] + wa * va + wb * vb;
        for (let x = minX, p = y * width + minX; x <= maxX; x++, p++, wa += adx, wb += bdx, u += dxu, v += dxv) {
          const wc = 1 - wa - wb,
            eps = 1e-8;
          if (
            wa < -eps ||
            wb < -eps ||
            wc < -eps ||
            (wa <= eps && !edgeA) ||
            (wb <= eps && !edgeB) ||
            (wc <= eps && !edgeC)
          )
            continue;
          if (!writingMask && mask && !mask[p]) continue;
          const tx = Math.max(0, Math.min(stride - 2, Math.floor(u)));
          const ty = Math.max(0, Math.min(texture.h - 2, Math.floor(v)));
          const fx = u - tx,
            fy = v - ty;
          const t0 = (ty * stride + tx) * 4,
            t1 = t0 + 4,
            t2 = t0 + 4 * stride,
            t3 = t2 + 4;
          const f0 = (1 - fx) * (1 - fy),
            f1 = fx * (1 - fy),
            f2 = (1 - fx) * fy,
            f3 = fx * fy;
          const coverage = !writingMask && mask ? mask[p] / 255 : 1;
          const alpha =
            coverage * (tex[t0 + 3] * f0 + tex[t1 + 3] * f1 + tex[t2 + 3] * f2 + tex[t3 + 3] * f3) * opacity;
          if (writingMask) {
            mask[p] = Math.max(mask[p], Math.round(alpha));
            continue;
          }
          if (alpha < 0.5) continue;
          const keep = 1 - alpha / 255,
            dest = p * 4;
          for (let ch = 0; ch < 3; ch++) {
            const color = tex[t0 + ch] * f0 + tex[t1 + ch] * f1 + tex[t2 + ch] * f2 + tex[t3 + ch] * f3;
            frameBytes[dest + ch] = color * opacity * coverage + frameBytes[dest + ch] * keep;
          }
          frameBytes[dest + 3] = alpha + frameBytes[dest + 3] * keep;
        }
      }
    }
  }
  return {
    paint(near) {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(
        canvas.ownerDocument.defaultView.devicePixelRatio || 1,
        1,
        460 / Math.max(1, rect.width),
        580 / Math.max(1, rect.height),
      );
      const w = Math.max(1, Math.round(rect.width * ratio));
      const h = Math.max(1, Math.round(rect.height * ratio));
      if (w !== width || h !== height) {
        width = canvas.width = w;
        height = canvas.height = h;
        frame = context.createImageData(w, h);
        masks.clear();
      } else {
        frame.data.fill(0);
      }
      const { scale, centerY } = framing(w, h, near);
      for (const s of surfaces) {
        const points = draw.vertexPositions[s.index];
        for (let k = 0; k < points.length; k += 2) {
          s.xy[k] = w * 0.5 + points[k] * scale;
          s.xy[k + 1] = h * 0.5 - (points[k + 1] - centerY) * scale;
        }
      }
      const renderedMasks = new Set();
      for (const s of inOrder) {
        const idx = s.index,
          opacity = draw.opacities[idx];
        if (opacity < 0.001) continue;
        let mask = null;
        if (draw.maskCounts[idx]) {
          mask = masks.get(idx);
          if (!mask) {
            mask = new Uint8Array(w * h);
            masks.set(idx, mask);
          }
          if (!renderedMasks.has(idx)) {
            mask.fill(0);
            for (const source of draw.masks[idx]) raster(surfaces[source], 1, mask, true);
            renderedMasks.add(idx);
          }
        }
        raster(s, opacity, mask, false);
      }
      const rgba = frame.data;
      for (let p = 0; p < rgba.length; p += 4) {
        const a = rgba[p + 3];
        if (a && a !== 255) {
          const inv = 255 / a;
          rgba[p] *= inv;
          rgba[p + 1] *= inv;
          rgba[p + 2] *= inv;
        }
      }
      context.putImageData(frame, 0, 0);
    },
    dispose() {
      masks.clear();
      frame = null;
    },
  };
}
