// Local two-pose sheets. Search for the two closed outlines rather than
// cutting the picture in half, which can clip hair or a hand near the center.
interface Outline { pixels: Int32Array; left: number; right: number; top: number; bottom: number }
export function sheetPoses(frame: ImageData) {
  const { width: w, height: h, data } = frame;
  const size = w * h;
  const queue = new Int32Array(size);
  const edges = [-w, -1, 1, w];
  const near = [...edges, -w-1, -w+1, w-1, w+1];
  const opaque = new Uint8Array(size), ink = new Uint8Array(size);
  const color = (i: number) => (data[4*i] >> 4) * 256 + (data[4*i+1] >> 4) * 16 + (data[4*i+2] >> 4);
  for (let i = 0; i < size; i++) {
    if (data[i*4+3] < 80) continue;
    opaque[i] = 1;
    const r = data[i*4], g = data[i*4+1], b = data[i*4+2];
    const hi = Math.max(r,g,b), lo = Math.min(r,g,b);
    if (hi < 139 && hi-lo < 58 && lo < 106) ink[i] = 1;
  }

  function pair(mask: Uint8Array) {
    const found: Outline[] = [];
    const seen = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      if (!mask[i] || seen[i]) continue;
      let count = 1, left = w, right = 0, top = h, bottom = 0;
      queue[0] = i;
      seen[i] = 1;
      for (let j = 0; j < count; j++) {
        const p = queue[j], x = p % w, y = Math.floor(p/w);
        left = Math.min(left,x); right = Math.max(right,x);
        top = Math.min(top,y); bottom = Math.max(bottom,y);
        for (const d of near) {
          const q = p+d;
          if (!mask[q] || seen[q] || Math.abs(q % w - x) > 1) continue;
          seen[q] = 1;
          queue[count++] = q;
        }
      }
      if (bottom-top > h*.32 && right-left > w*.07 && right-left < w*.7 && count > size*.0007)
        found.push({ left, right, top, bottom, pixels: queue.slice(0,count) });
    }
    const largest = found.sort((a,b) => (b.bottom-b.top)-(a.bottom-a.top)).slice(0,2);
    if (largest.length !== 2) return;
    const [a,b] = largest.sort((p,q)=>p.left-q.left);
    if (a.right < b.left + w*.12 && Math.abs(a.bottom-b.bottom) < h*.2) return [a,b];
  }

  const plain = pair(opaque);
  const outlines = plain ?? pair(ink);
  if (!outlines) throw Error('请使用左边正面、右边侧身的完整双人形图。');
  const background = new Uint32Array(4096);
  if (!plain) for (let i = 0; i < size; i++) {
    const x = i%w, y = Math.floor(i/w);
    if (opaque[i] && outlines.every(o=>x<o.left || x>o.right || y<o.top || y>o.bottom))
      background[color(i)]++;
  }

  function pose({ pixels, left, right, top, bottom }: Outline) {
    const core = new Uint8Array(size);
    for (const i of pixels) core[i] = 1;
    const outside = new Uint8Array(size);
    if (!plain) {
      // Close single-pixel seams around the ink, then fill from all four edges.
      const border = core.slice();
      for (const i of pixels) for (const d of near) border[i+d] = 1;
      let count = 0;
      const push = (i: number) => {
        if (!border[i] && !outside[i]) { outside[i] = 1; queue[count++] = i; }
      };
      for (let x=0;x<w;x++) { push(x); push(size-1-x); }
      for (let y=0;y<h;y++) { push(y*w); push((y+1)*w-1); }
      for (let j=0;j<count;j++) {
        const i=queue[j];
        if (i>=w) push(i-w);
        if (i<size-w) push(i+w);
        if (i%w) push(i-1);
        if (i%w<w-1) push(i+1);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = right-left+1; canvas.height = bottom-top+1;
    const ctx = canvas.getContext('2d')!;
    const art = ctx.createImageData(canvas.width, canvas.height);
    let filled = 0;
    for (let y=top;y<=bottom;y++) for (let x=left;x<=right;x++) {
      const i=y*w+x, src=i*4, dst=((y-top)*canvas.width+x-left)*4;
      if (!opaque[i] || outside[i] || (plain && !core[i])) continue;
      if (!core[i]) {
        const r=data[src], g=data[src+1], b=data[src+2];
        if (background[color(i)] > .003*size && Math.max(r,g,b)-Math.min(r,g,b) > 74) continue;
        if (near.some(d=>outside[i+d])) continue;
      }
      art.data.set(data.subarray(src,src+4),dst);
      filled++;
    }
    if (filled < canvas.width*canvas.height*.2) throw Error('图片轮廓不完整。');
    ctx.putImageData(art,0,0);
    return canvas.toDataURL('image/webp', .91);
  }
  return { front: pose(outlines[0]), side: pose(outlines[1]) };
}
