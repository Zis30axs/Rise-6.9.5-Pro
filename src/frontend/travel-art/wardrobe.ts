import { unzipSync } from 'fflate';
import { shallowRef } from 'vue';
import { residentById } from '../../runtime/npc-cast';
import { residents, type Resident } from './residents';
import { sheetPoses } from './sheet';

type Pictures = Partial<Record<Resident, ReturnType<typeof sheetPoses>>>;
export class SheetError extends Error {}
const storageKey = 'unread-city.travel.residents.v1';
const raster = (value: unknown) => typeof value === 'string' &&
  /^data:image\/(?:webp|png);base64,[a-zA-Z0-9+/]+=*$/.test(value);
function readPictures(): Pictures {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const result: Pictures = {};
    for (const id of residents) {
      const pair = saved[id];
      if (raster(pair?.front) && raster(pair?.side)) result[id] = pair;
    }
    return result;
  } catch { return {}; }
}

// Never put uploaded pictures in a save, a contact profile or a story prompt.
export const pictures = shallowRef(readPictures());
export function setPictures(next: Pictures) {
  pictures.value = next;
  try {
    if (Object.keys(next).length) localStorage.setItem(storageKey, JSON.stringify(next));
    else localStorage.removeItem(storageKey);
    return true;
  } catch { return false; }
}

function identify(name: string) {
  if (!/\.png$/i.test(name) || name.startsWith('__MACOSX/')) return;
  const stem = name.split('/').pop()!.replace(/^\d+[-_ ]*/, '').slice(0,-4);
  return residents.find(id => stem === id || stem === residentById(id)?.name);
}

async function decode(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  if (view.byteLength < 24 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(16) > 1600 || view.getUint32(20) > 1600) throw Error('请使用长宽均在 1600 像素以内的 PNG。');
  const url = URL.createObjectURL(new Blob([bytes.slice()],{ type: 'image/png' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img,0,0);
    return sheetPoses(ctx.getImageData(0,0,canvas.width,canvas.height));
  } finally { URL.revokeObjectURL(url); }
}

export async function readSheets(file: File) {
  if (file.size > 8_000_000) throw new SheetError('请使用 8 MB 以内的压缩包。');
  const selected = new Set<Resident>();
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      const id = identify(entry.name);
      if (!id || selected.has(id) || !entry.originalSize || entry.originalSize > 2_000_000) return false;
      selected.add(id);
      return true;
    },
  });
  const next: Pictures = {};
  const skipped: string[] = [];
  for (const [name,bytes] of Object.entries(files)) {
    const id = identify(name)!;
    try { next[id] = await decode(bytes); }
    catch { skipped.push(residentById(id)!.name); }
  }
  if (!Object.keys(next).length) throw new SheetError('没找到可用的双视图，请检查图片和人物姓名。');
  const saved = setPictures({ ...pictures.value, ...next });
  return { saved, count: Object.keys(next).length, skipped };
}
