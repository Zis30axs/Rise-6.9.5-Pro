import {describe,it,expect} from 'vitest';
import {onlineImageQuery,parseBingThumbnails,safeThumbnail,selectOnlineImage,onlineImageCandidates} from '../src/frontend/phone/online-image-search';

describe('direct online Xitter media',()=>{
  it('uses fixed topic labels and never names or raw text',()=>{
    expect(onlineImageQuery('千早爱音今天喝了拿铁')).toBe('日本 咖啡店 咖啡 摄影');
    expect(onlineImageQuery('和素世一起喝咖啡自拍')).toBeUndefined();
    expect(onlineImageQuery('今天很开心')).toBeUndefined();
  });
  it('extracts and deduplicates HTML-escaped thumbnail fields, not arbitrary links',()=>{
    const url='https://tse1.mm.bing.net/th?id=OIP.example&w=300';
    expect(parseBingThumbnails('&quot;turl&quot;:&quot;'+url.replace('&','&amp;')+'&quot; {"turl":"'+url+'"} {"turl":"https://evil.test/th?id=1"}')).toEqual([url]);
    expect(safeThumbnail('http://tse1.mm.bing.net/th?id=1')).toBeUndefined();
    expect(safeThumbnail('https://tse1.mm.bing.net.evil.test/th?id=1')).toBeUndefined();
    expect(safeThumbnail('https://tse1.mm.bing.net@evil.test/th?id=1')).toBeUndefined();
  });
  it('chooses stable thumbnails and skips arbitrary external queries',async()=>{
    const rows=['a','b','c'];
    expect(selectOnlineImage(rows,'post:1')).toBe(selectOnlineImage(rows,'post:1'));
    expect(selectOnlineImage([],'post:1')).toBeUndefined();
    expect(await onlineImageCandidates('private raw text')).toEqual([]);
  });
});
