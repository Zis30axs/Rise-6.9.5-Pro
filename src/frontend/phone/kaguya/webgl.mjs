import { framing } from './framing.mjs';
function shader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}
export function createGlRenderer(cvs, gl, m, images) {
  const uvPrecision =
    gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 ? 'highp' : 'mediump';
  const smoothMask = gl.getContextAttributes().antialias && gl.getParameter(gl.SAMPLES) > 1;
  const vert = shader(
    gl,
    gl.VERTEX_SHADER,
    'attribute vec2 pos;attribute vec2 uv;uniform vec2 scale;uniform vec2 center;varying ' +
      uvPrecision +
      ' vec2 tex;void main(){tex=vec2(uv.x,1.0-uv.y);gl_Position=vec4((pos-center)*scale,0.,1.);}',
  );
  const frag = shader(
    gl,
    gl.FRAGMENT_SHADER,
    'precision ' +
      uvPrecision +
      ' float;varying ' +
      uvPrecision +
      ' vec2 tex;uniform sampler2D art;uniform float opacity;uniform float cutoff;void main(){vec4 pixel=texture2D(art,tex);if(pixel.a<cutoff)discard;gl_FragColor=pixel*opacity;}',
  );
  const pr = gl.createProgram();
  gl.attachShader(pr, vert);
  gl.attachShader(pr, frag);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  gl.useProgram(pr);
  const textures = images.map((img) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  });
  gl.uniform1i(gl.getUniformLocation(pr, 'art'), 0);
  const pos = gl.getAttribLocation(pr, 'pos'),
    uv = gl.getAttribLocation(pr, 'uv'),
    scale = gl.getUniformLocation(pr, 'scale'),
    center = gl.getUniformLocation(pr, 'center'),
    alpha = gl.getUniformLocation(pr, 'opacity');
  const cutoff = gl.getUniformLocation(pr, 'cutoff');
  gl.enableVertexAttribArray(pos);
  gl.enableVertexAttribArray(uv);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const d = m.drawables;
  function buffer(target, values, usage) {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, values, usage);
    return b;
  }
  const surfaces = d.ids
    .map((_, i) => ({
      i,
      vertices: buffer(gl.ARRAY_BUFFER, d.vertexPositions[i], gl.DYNAMIC_DRAW),
      uv: buffer(gl.ARRAY_BUFFER, d.vertexUvs[i], gl.STATIC_DRAW),
      indices: buffer(gl.ELEMENT_ARRAY_BUFFER, d.indices[i], gl.STATIC_DRAW),
    }))
    .sort((a, b) => d.renderOrders[a.i] - d.renderOrders[b.i]);
  const byIndex = new Map(surfaces.map((surface) => [surface.i, surface]));
  function drawSurface(b, opacity, threshold) {
    const i = b.i;
    gl.bindTexture(gl.TEXTURE_2D, textures[d.textureIndices[i]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.vertices);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.vertexPositions[i]);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.indices);
    gl.uniform1f(alpha, opacity);
    gl.uniform1f(cutoff, threshold);
    gl.drawElements(gl.TRIANGLES, d.indices[i].length, gl.UNSIGNED_SHORT, 0);
  }
  return {
    paint(near) {
      const rect = cvs.getBoundingClientRect(),
        px = Math.min(cvs.ownerDocument.defaultView.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * px)),
        h = Math.max(1, Math.round(rect.height * px));
      if (cvs.width !== w || cvs.height !== h) {
        cvs.width = w;
        cvs.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const { scale: s, centerY } = framing(w, h, near);
      gl.uniform2f(scale, (2 * s) / w, (2 * s) / h);
      gl.uniform2f(center, 0, centerY);
      for (const b of surfaces) {
        const i = b.i;
        if (d.opacities[i] < 0.001) continue;
        const count = d.maskCounts[i];
        if (count) {
          gl.enable(gl.STENCIL_TEST);
          gl.stencilMask(0xff);
          gl.clearStencil(0);
          gl.clear(gl.STENCIL_BUFFER_BIT);
          gl.colorMask(false, false, false, false);
          gl.stencilFunc(gl.ALWAYS, 1, 0xff);
          gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
          if (smoothMask) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
          for (const index of d.masks[i]) drawSurface(byIndex.get(index), 1, smoothMask ? 0.004 : 0.45);
          if (smoothMask) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
          gl.colorMask(true, true, true, true);
          gl.stencilMask(0);
          gl.stencilFunc(gl.EQUAL, 1, 0xff);
          gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        }
        drawSurface(b, d.opacities[i], 0);
        if (count) gl.disable(gl.STENCIL_TEST);
      }
    },
    dispose() {
      for (const b of surfaces) for (const key of ['vertices', 'uv', 'indices']) gl.deleteBuffer(b[key]);
      for (const texture of textures) gl.deleteTexture(texture);
      gl.deleteProgram(pr);
    },
  };
}
