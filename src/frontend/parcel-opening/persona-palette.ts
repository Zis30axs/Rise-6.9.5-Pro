import { normalizeParcelAccent } from '../../runtime/parcel-opening-state';

const rgbHex = (channels: readonly number[]) =>
  '#' + channels.map(value => Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0')).join('');
function asRgb(value: string) {
  return [1, 3, 5].map(start => parseInt(value.slice(start, start + 2), 16));
}

export function personaInkColors(value: string): { accent: string; color: string } {
  const normal = normalizeParcelAccent(value) ?? '#9a5a3b';
  const source = asRgb(normal);
  const mix = (other: readonly number[], ratio: number) => rgbHex(source.map((n, index) => n * (1 - ratio) + other[index]! * ratio));
  return { accent: mix([17, 24, 39], .31), color: mix([255, 246, 222], .62) };
}

type Bin = { total: number; weight: number; r: number; g: number; b: number };
export function paletteFromAvatarPixels(pixels: Uint8ClampedArray, maximum = 5): string[] {
  const bins = new Map<string, Bin>();
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    if (a < 125) continue;
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    const high = Math.max(r, g, b), low = Math.min(r, g, b);
    // Transparent borders and nearly white backdrops shouldn't overwhelm a distinctive hue.
    const weight = (a / 255) * (.32 + (high - low) / 130) * (low > 230 ? .19 : high < 31 ? .47 : 1);
    const key = [r, g, b].map(v => v >> 5).join(':');
    const bin = bins.get(key) ?? { total: 0, weight: 0, r: 0, g: 0, b: 0 };
    bin.total++; bin.weight += weight; bin.r += r; bin.g += g; bin.b += b;
    bins.set(key, bin);
  }
  const candidates = [...bins.values()].sort((a, b) => b.weight - a.weight)
    .map(({ total, r, g, b }) => [r / total, g / total, b / total]);
  const distinct: number[][] = [];
  for (const rgb of candidates) {
    if (distinct.every(color => Math.hypot(...rgb.map((n, i) => n - color[i]!)) >= 68)) distinct.push(rgb);
    if (distinct.length >= maximum) break;
  }
  return distinct.map(rgbHex);
}

export function personaAvatarSample(canvas: HTMLCanvasElement, img: HTMLImageElement): string[] {
  if (!img.naturalWidth || !img.naturalHeight) return [];
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return [];
  const size = 80, side = Math.min(img.naturalWidth, img.naturalHeight);
  canvas.width = canvas.height = size;
  context.clearRect(0, 0, size, size);
  context.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  try { return paletteFromAvatarPixels(context.getImageData(0, 0, size, size).data); }
  catch { return []; }
}

export function colorAtCanvasPoint(canvas: HTMLCanvasElement, x: number, y: number): string | null {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const px = Math.max(0, Math.min(canvas.width - 1, Math.floor((x - rect.left) * canvas.width / rect.width)));
  const py = Math.max(0, Math.min(canvas.height - 1, Math.floor((y - rect.top) * canvas.height / rect.height)));
  try {
    const color = canvas.getContext('2d', { willReadFrequently: true })?.getImageData(px, py, 1, 1).data;
    return color && color[3]! >= 125 ? rgbHex(Array.from(color.slice(0, 3))) : null;
  } catch { return null; }
}
