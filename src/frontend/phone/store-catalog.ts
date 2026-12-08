import type {OptionalApp} from '../../runtime/handset-store';
import openAiMark from '../../../assets/openai-mark.svg?inline';
import {storeIcon} from './store-icons';

export type CatalogId = OptionalApp | 'chatgpt';
export type StoreTab = 'today' | 'games' | 'apps' | 'search';

export const catalog = {
  tiktok: {name:'TikTok', subtitle:'发现校园生活短片', icon:storeIcon('tiktok'), keywords:'娱乐 短视频 抖音'},
  chatgpt: {name:'ChatGPT', subtitle:'随手问问学习和生活', icon:openAiMark, keywords:'AI 人工智能 助手 聊天'},
  radio: {name:'校园电台', subtitle:'听听大家的歌单', icon:storeIcon('radio'), keywords:'音乐 播放 广播 radio'},
  snapbook: {name:'拍立记', subtitle:'把日常存成照片', icon:storeIcon('snapbook'), keywords:'相册 记录 摄影 相机'},
} as const;
export const catalogIds: CatalogId[] = ['tiktok', 'chatgpt', 'radio', 'snapbook'];
