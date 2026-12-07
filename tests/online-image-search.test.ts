import {describe,it,expect,vi,afterEach} from 'vitest';
import {networkImageSearch} from '../src/runtime/network-media';
import {parseBingThumbnails,safeThumbnail,selectOnlineImage,onlineImageCandidates} from '../src/frontend/phone/online-image-search';

afterEach(()=>vi.unstubAllGlobals());
describe('direct online Xitter media',()=>{
  it('accepts open search topics, normalizes whitespace and rejects non-keyword input',()=>{
    expect(networkImageSearch('  RiNG  演出现场  ')).toBe('RiNG 演出现场');
    expect(networkImageSearch('便利店饭团 商品摄影')).toBe('便利店饭团 商品摄影');
    expect(networkImageSearch('Minecraft shader screenshot')).toBe('Minecraft shader screenshot');
    for(const value of [undefined,'','a'.repeat(101),'https://example.com/a','www.example.com','data:image/png','name@example.com','<script>','a\nb'])expect(networkImageSearch(value)).toBeUndefined();
  });
  it('extracts and deduplicates HTML-escaped thumbnail fields, not arbitrary links',()=>{
    const url='https://tse1.mm.bing.net/th?id=OIP.example&w=300';
    expect(parseBingThumbnails('&quot;turl&quot;:&quot;'+url.replace('&','&amp;')+'&quot; {"turl":"'+url+'"} {"turl":"https://evil.test/th?id=1"}')).toEqual([url]);
    expect(safeThumbnail('http://tse1.mm.bing.net/th?id=1')).toBeUndefined();
    expect(safeThumbnail('https://tse1.mm.bing.net.evil.test/th?id=1')).toBeUndefined();
    expect(safeThumbnail('https://tse1.mm.bing.net@evil.test/th?id=1')).toBeUndefined();
  });
  it('chooses stable thumbnails and skips invalid queries without network requests',async()=>{
    const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
    const rows=['a','b','c'];
    expect(selectOnlineImage(rows,'post:1')).toBe(selectOnlineImage(rows,'post:1'));
    expect(selectOnlineImage([],'post:1')).toBeUndefined();
    expect(await onlineImageCandidates('https://example.invalid')).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('uses model keywords in Bing Fetch, deduplicates pending requests and caches results',async()=>{
    const thumbnail='https://tse2.mm.bing.net/th?id=OIP.example';
    const fetcher=vi.fn(async(_url:string,_options:RequestInit)=>new Response(JSON.stringify({turl:thumbnail})));
    vi.stubGlobal('fetch',fetcher);
    const query='池袋 RiNG 演出舞台';
    const one=onlineImageCandidates(query),two=onlineImageCandidates(query);
    expect(one).toBe(two);
    expect(await one).toEqual([thumbnail]);
    expect(await onlineImageCandidates(query)).toEqual([thumbnail]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url,options]=fetcher.mock.calls[0];
    expect(new URL(url).searchParams.get('q')).toBe(query);
    expect(options.mode).toBe('cors');
    expect(options.credentials).toBe('omit');
  });
});
