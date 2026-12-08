import type { ProtagonistId } from './dual-protagonists';

export const TIKTOK_MINUTES = 5;
export const TIKTOK_STRESS_RELIEF = 3;
export const TIKTOK_CLIPS = [
  { id:'box-cat', art:'🐈', author:'巷口观察室', title:'猫咪与它没打算分享的纸箱', text:'便利店门口的纸箱又换了租客。它瞟了一眼镜头，继续睡。', colors:['#703e7c','#26214b'] },
  { id:'last-tram', art:'🚋', author:'车窗放映厅', title:'最后一班车穿过雨后街道', text:'玻璃上有两层倒影，一层是站台灯，一层是回家的乘客。', colors:['#296987','#151f43'] },
  { id:'rehearsal', art:'🎸', author:'排练室门缝', title:'今天的前奏终于对上了', text:'鼓棒敲了四下，贝斯这次没有抢进。大家都忍不住笑。', colors:['#b65063','#442744'] },
  { id:'pudding', art:'🍮', author:'周末试吃员', title:'焦糖布丁的第一勺', text:'焦糖脆壳薄得刚好，勺子轻轻一碰就裂成两半。', colors:['#a25934','#492739'] },
  { id:'park-lights', art:'🌙', author:'夜跑途中', title:'公园灯亮起来的那一刻', text:'上到坡顶，山下的车灯像一条慢慢移动的河。', colors:['#426f67','#242d3d'] },
] as const;
export type TikTokClipId = typeof TIKTOK_CLIPS[number]['id'];
export interface TikTokInstall { liked: TikTokClipId[] }
export const OPTIONAL_APPS = ['tiktok', 'radio', 'snapbook'] as const;
export type OptionalApp = typeof OPTIONAL_APPS[number];
export const SNAP_SCENES = ['railway', 'classroom', 'park', 'aquarium'] as const;
export type SnapScene = typeof SNAP_SCENES[number];
export interface AlbumPhoto { scene: SnapScene; at: number; note: string }
export const PHOTO_LIMIT = 48;
export function isSnapScene(value: unknown): value is SnapScene {
  return SNAP_SCENES.some(scene => scene === value);
}
export type HandsetStoreAction = { type:'handset_store'; owner:ProtagonistId } & (
  { operation:'install'|'uninstall'; app?: OptionalApp } | { operation:'watch' }
  | { operation:'save_photo'; scene: SnapScene; note: string } | { operation:'like'; clipId:TikTokClipId }
);
export const isTikTokClip = (id: unknown): id is TikTokClipId => TIKTOK_CLIPS.some(clip=>clip.id===id);
