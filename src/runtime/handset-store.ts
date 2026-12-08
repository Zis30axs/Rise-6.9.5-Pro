import type { ProtagonistId } from './dual-protagonists';

export const TIKTOK_MINUTES = 5;
export const TIKTOK_STRESS_RELIEF = 3;
export const TIKTOK_CLIPS = [
  { id:'last-tram', author:'车窗放映厅', title:'雨后，末班电车到了。', text:'栏杆还没抬起来，水里的灯光已经走远了。', place:'池袋', campus:false },
  { id:'box-cat', author:'巷口观察室', title:'这只纸箱有主人了', text:'第二天路过，它又把同一只爪子搭在箱沿。', place:'杂司谷', campus:false },
  { id:'rehearsal', author:'排练室门缝', title:'数到四，一起进', text:'听了好几遍，这次贝斯终于踩在鼓点上。', place:'RiNG', campus:true },
  { id:'pudding', author:'周末试吃员', title:'焦糖刚好流到盘边', text:'本来想等朋友拍完，勺子还是先伸过去了。', place:'街边咖啡馆', campus:false },
  { id:'park-lights', author:'夜跑途中', title:'跑过弯道的时候，灯亮了', text:'花丛旁的长椅空着，正好坐下来系个鞋带。', place:'飞鸟山公园', campus:false },
  { id:'aquarium', author:'蓝色观察簿', title:'头顶的鱼群同时转了个弯', text:'站在玻璃前没动，看完了整整一圈。', place:'阳光水族馆', campus:false },
  { id:'classroom', author:'窗边第三排', title:'下课后留下来的风', text:'收书包慢了一步，正好看见窗帘鼓起来。', place:'星见丘大学', campus:true },
  { id:'bakery', author:'面包出炉表', title:'托盘刚刚从炉子里出来', text:'还没推开门，黄油香已经飘到人行道上。', place:'池袋', campus:false },
  { id:'sakura-tram', author:'沿线散步', title:'春天搭过的那班电车', text:'翻到四月拍的画面，花瓣落在车头之前。', place:'都电沿线', campus:false },
  { id:'rooftop', author:'晚自习以后', title:'月亮已经挂到楼顶了', text:'走出教学楼才发现，操场上的灯比天还亮。', place:'星见丘大学', campus:true },
] as const;
export type TikTokClipId = typeof TIKTOK_CLIPS[number]['id'];
export interface RecommendedClip {
  id: string; author: string; title: string; text: string; imageSearch: string; footage: TikTokClipId;
}
export const RECOMMENDATION_LIMIT = 10;
export interface TikTokInstall { liked: string[]; feed?: RecommendedClip[] }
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
  | { operation:'refresh_feed'; feed:RecommendedClip[] }
  | { operation:'save_photo'; scene: SnapScene; note: string } | { operation:'like'; clipId:string }
);
export const isTikTokClip = (id: unknown): id is TikTokClipId => TIKTOK_CLIPS.some(clip=>clip.id===id);
