import { RECOMMENDATION_LIMIT, TIKTOK_CLIPS, type RecommendedClip, type TikTokClipId } from './handset-store';
import { networkImageSearch } from './network-media';

export const SHORT_VIDEO_TEMPLATE = '写一组不同的短视频推荐，每行：作者｜标题｜一句文案｜可选的公开画面搜图词。人物按名单，私人关系只作背景。';
const footageTopics: readonly [RegExp, TikTokClipId][] = [
  [/樱花|花瓣|春日/, 'sakura-tram'], [/电车|铁道|列车|站台|车窗/, 'last-tram'],
  [/猫|纸箱/, 'box-cat'], [/乐队|排练|吉他|贝斯|鼓手|演出/, 'rehearsal'],
  [/布丁|甜点|焦糖|咖啡/, 'pudding'], [/公园|散步|夜跑|花丛/, 'park-lights'],
  [/水族|海洋|鱼群|水下/, 'aquarium'], [/教室|下课|自习|窗帘/, 'classroom'],
  [/面包|烘焙|可颂/, 'bakery'], [/天台|屋顶|月亮|夜空/, 'rooftop'],
];
export function readShortVideos(reply: string): RecommendedClip[] {
  const clips = new Map<string, RecommendedClip>();
  for (const raw of reply.split(/\r?\n/)) {
    const line = raw.trim().replace(/^(?:[-*•]|\d+[.)、])\s*/, '').replace(/[\u0000-\u001f\u007f]/g,'');
    if (!line || line.startsWith('```')) continue;
    const [name, headline, caption = '', query = ''] = line.split(/[｜|]/).map(part=>part.trim());
    if (!name || !headline) continue;
    const author = name.replace(/^@/, '').trim().slice(0,48) || '街角随拍';
    const title = headline.slice(0,96), text = caption.slice(0,300), imageSearch = networkImageSearch(query) ?? '';
    let hash = 2166136261;
    for (const char of [author,title,text].join('|')) hash = Math.imul(hash ^ char.charCodeAt(0),16777619);
    const id = 'rec-' + (hash >>> 0).toString(36);
    const footage = footageTopics.find(([pattern])=>pattern.test([title,text,imageSearch].join(' ')))?.[1]
      ?? TIKTOK_CLIPS[(hash >>> 0) % TIKTOK_CLIPS.length]!.id;
    clips.set(id,{id,author,title,text,imageSearch,footage});
    if (clips.size >= RECOMMENDATION_LIMIT) break;
  }
  return [...clips.values()];
}
