// Exact RGBA copies retain the original atlas coordinates and transparent RGB.
import deepseek from '../../assets/npc-portraits/expression-atlases-v3/lossless/deepseek.webp?inline';
import xiaoyang from '../../assets/npc-portraits/expression-atlases-v3/lossless/xiaoyang.webp?inline';
import claude from '../../assets/npc-portraits/expression-atlases-v3/lossless/claude.webp?inline';
import tsukinomoriShort from '../../assets/npc-portraits/tsukinomori/short.webp?inline';
import tsukinomoriPonytail from '../../assets/npc-portraits/tsukinomori/ponytail.webp?inline';
import tsukinomoriMedium from '../../assets/npc-portraits/tsukinomori/medium.webp?inline';
import busin from '../../assets/npc-portraits/street/busin.webp?inline';
import elder from '../../assets/npc-portraits/street/elder.webp?inline';
import teene from '../../assets/npc-portraits/street/teene.webp?inline';
import woman from '../../assets/npc-portraits/street/woman.webp?inline';
import { campusPortraitIds, campusPortraitHeights, isCampusPortraitId, type CampusPortraitId } from './campus-portrait-ids';
import type { NovelNpcEmotion } from './novel-npc-emotions';
import type { NovelNpcPortraitId } from './novel-npc-portraits';

interface PortraitFrame { x: number; y: number; width: number; height: number }
interface PortraitAtlas { source: string; width: number; height: number; frames: Record<NovelNpcEmotion, PortraitFrame> }
const order: readonly NovelNpcEmotion[] = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'shy', 'thinking', 'serious', 'relieved'];
function frames(columns: readonly number[], rows: readonly number[], width: number, heights: number | readonly number[]) {
  return Object.fromEntries(order.map((emotion, index) => [emotion, {
    x: columns[index % 3], y: rows[Math.floor(index / 3)], width,
    height: typeof heights === 'number' ? heights : heights[Math.floor(index / 3)],
  }])) as Record<NovelNpcEmotion, PortraitFrame>;
}

const campusFiles = import.meta.glob<string>('../../assets/npc-portraits/campus-originals/*.webp',
  { eager: true, query: '?inline', import: 'default' });
function campusSource(id: CampusPortraitId) {
  return campusFiles['../../assets/npc-portraits/campus-originals/' + id + '.webp'];
}
export function campusPortraitAvatar(id: string | null | undefined) {
  if (!isCampusPortraitId(id)) return undefined;
  const src = campusSource(id);
  if (!src) return undefined;
  // 红崎侧身展示相机，脸偏在画布左侧。
  const { x, y } = id === 'oc-hongqi'
    ? { x: 57, y: 29 }
    : { x: 88, y: 626 - campusPortraitHeights[id] };
  return { kind: 'atlas' as const, src, x, y,
    width: 144, height: 144, atlasWidth: 320, atlasHeight: 640 };
}

export const staticNpcPortraitArt = {
  busin, elder, teene, woman,
  'tsukinomori-short': tsukinomoriShort,
  'tsukinomori-ponytail': tsukinomoriPonytail,
  'tsukinomori-medium': tsukinomoriMedium,
};
export function staticNpcPortraitSource(id: NovelNpcPortraitId | null | undefined): string | undefined {
  if (isCampusPortraitId(id)) return campusSource(id);
  return id && Object.hasOwn(staticNpcPortraitArt, id) ? staticNpcPortraitArt[id as keyof typeof staticNpcPortraitArt] : undefined;
}

function staticPortrait(source: string, width = 512, height = 1024): PortraitAtlas {
  return { source, width, height, frames: frames([0, 0, 0], [0, 0, 0], width, height) };
}

// Image-tool output is not an exact equal grid. These inspected view rectangles
// select the original pixels without repainting, scaling or merging the assets.
export const novelNpcAtlases: Record<NovelNpcPortraitId, PortraitAtlas> = {
  ...Object.fromEntries(campusPortraitIds.flatMap(id => {
    const source = campusSource(id);
    return source ? [[id, staticPortrait(source, 320, 640)]] : [];
  })) as Record<CampusPortraitId, PortraitAtlas>,
  busin: staticPortrait(busin, 444, 887),
  elder: staticPortrait(elder, 444, 887),
  teene: staticPortrait(teene, 444, 887),
  woman: staticPortrait(woman, 444, 887),
  'tsukinomori-short': staticPortrait(tsukinomoriShort),
  'tsukinomori-ponytail': staticPortrait(tsukinomoriPonytail),
  'tsukinomori-medium': staticPortrait(tsukinomoriMedium),
  deepseek: { source: deepseek, width: 1024, height: 1536, frames: frames([94, 386, 682], [8, 516, 1024], 256, 512) },
  xiaoyang: { source: xiaoyang, width: 1024, height: 1536, frames: frames([70, 375, 675], [50, 550, 1030], 290, 460) },
  claude: { source: claude, width: 1024, height: 1536, frames: frames([36, 368, 698], [0, 520, 1032], 312, [520, 512, 504]) },
};
