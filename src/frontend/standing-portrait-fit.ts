export interface PortraitWindow { x: number; y: number; width: number; height: number }

/** Ignore tiny antialiasing fragments, but keep hair, sleeves and props in frame. */
export function standingSilhouette(data: Uint8ClampedArray, width: number, height: number): PortraitWindow | null {
  if (!width || !height || data.length !== width * height * 4) return null;
  const columns = new Uint16Array(width);
  const rows = new Uint16Array(height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] < 32) continue;
    columns[x]++; rows[y]++;
  }
  const minRow = Math.max(2, Math.ceil(width * .012));
  const minColumn = Math.max(2, Math.ceil(height * .012));
  const start = (values: Uint16Array, minimum: number) => values.findIndex(value => value >= minimum);
  const end = (values: Uint16Array, minimum: number) => {
    for (let i = values.length - 1; i >= 0; i--) if (values[i] >= minimum) return i + 1;
    return 0;
  };
  const x = start(columns, minColumn), y = start(rows, minRow);
  const w = end(columns, minColumn) - x, h = end(rows, minRow) - y;
  if (x < 0 || y < 0 || w < width * .07 || h < height * .2) return null;
  return {x, y, width:w, height:h};
}

/** Fit against the same bottom-centred stage as the Live2D renderer. */
export const STANDING_TORSO_FRACTION = .61;

export function standingPortraitWindow(body: PortraitWindow): PortraitWindow {
  // Soyo's neutral Live2D silhouette occupies about 88% of the height,
  // or 1.1 × the stage width in the narrow paired layout. Wide poses still fit.
  // Source sprites show the entire body; the Live2D model is framed at the skirt.
  // Fit the same shot, rather than shrinking a full-length sprite to waist-shot height.
  const visibleHeight = body.height * STANDING_TORSO_FRACTION;
  const width = Math.max(body.width * 1.07, visibleHeight / 1.1);
  const head = visibleHeight * .137;
  return {x:body.x+(body.width-width)/2, y:body.y-head, width, height:visibleHeight+head};
}

const cache = new Map<string, Map<string, PortraitWindow | null>>();
const cacheLimit = 96;
function sampleImage(image: HTMLImageElement, cell: PortraitWindow) {
  const scale = Math.min(1, 208 / Math.max(cell.width, cell.height));
  const w = Math.max(1, Math.round(cell.width * scale)), h = Math.max(1, Math.round(cell.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) return null;
  ctx.drawImage(image, cell.x, cell.y, cell.width, cell.height, 0, 0, w, h);
  const body = standingSilhouette(ctx.getImageData(0, 0, w, h).data, w, h);
  if (!body) return null;
  return {x:cell.x+body.x*cell.width/w, y:cell.y+body.y*cell.height/h,
    width:body.width*cell.width/w, height:body.height*cell.height/h};
}

export function measureStandingPortrait(image: HTMLImageElement, frame?: PortraitWindow): PortraitWindow | null {
  if (!image.naturalWidth || !image.naturalHeight) return null;
  const src = image.currentSrc || image.src;
  const cell = frame ?? {x:0,y:0,width:image.naturalWidth,height:image.naturalHeight};
  const key = [cell.x,cell.y,cell.width,cell.height].join(':');
  let frames = cache.get(src);
  if (!frames) frames = new Map();
  cache.delete(src); cache.set(src,frames);
  if (cache.size > cacheLimit) cache.delete(cache.keys().next().value!);
  if (frames.has(key)) return frames.get(key) ?? null;
  let result: PortraitWindow | null = null;
  try {
    const body = sampleImage(image, cell);
    if (body) result = standingPortraitWindow(body);
  } catch { /* Asset origin or canvas unavailable: retain normal image fitting. */ }
  frames.set(key, result);
  return result;
}
