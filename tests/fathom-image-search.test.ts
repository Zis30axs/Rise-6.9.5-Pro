import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import ImageSearchSettings from '../src/frontend/ImageSearchSettings.vue';
import { parseFathomThumbnails, testImageSearchApi } from '../src/frontend/phone/image-search-api';
import { loadImageSearchKey, loadImageSearchSettings } from '../src/frontend/phone/image-search-settings';
import {
  backupImageCandidates, onlineImageCandidates, saveImageSearchSettings,
} from '../src/frontend/phone/online-image-search';

const fathom = { ...loadImageSearchSettings(), provider: 'fathom' as const };
const saveImageSearchKey = (key: string) => saveImageSearchSettings(fathom, key);
const apiImage = 'https://tse1.mm.bing.net/th?id=OIP.api';
const bingImage = 'https://tse2.mm.bing.net/th?id=OIP.backup';
const apiResponse = () => Response.json({ results: [{ thumbnail: apiImage }] });
const bingResponse = () => new Response(JSON.stringify({ turl: bingImage }));
const key = 'ft-test-only';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  saveImageSearchKey('');
  sessionStorage.clear();
  localStorage.clear();
});

describe('Fathom image search and the Bing fallback', () => {
  it('keeps only distinct search-engine thumbnails, ignoring source pages, credentials and unrelated hosts', () => {
    expect(parseFathomThumbnails({ results: [
      { url: 'https://example.org/post', thumbnail: apiImage },
      { thumbnail_url: apiImage },
      { thumbnail: 'https://tse1.mm.bing.net.evil.test/th?id=1' },
      { thumbnail: 'https://private@tse1.mm.bing.net/th?id=2' },
      { thumbnail: 'http://tse1.mm.bing.net/th?id=3' },
      { thumbnail: 'https://127.0.0.1/th?id=4' },
      { thumbnail: 'data:image/svg+xml,invalid' },
      null,
    ] })).toEqual([apiImage]);
  });

  it('merges identical searches and keeps the dedicated key out of URLs, local storage and model settings', async () => {
    sessionStorage.setItem('unread-city:story-api-key:v1', 'model-only');
    saveImageSearchKey(' ' + key + ' ');
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => apiResponse());
    vi.stubGlobal('fetch', fetcher);
    expect(await onlineImageCandidates('https://invalid.test')).toEqual([]);
    const first = onlineImageCandidates('  公园   落日 ');
    expect(onlineImageCandidates('公园 落日')).toBe(first);
    expect(await first).toEqual([apiImage]);
    expect(await onlineImageCandidates('公园 落日')).toEqual([apiImage]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [request, init] = fetcher.mock.calls[0];
    const url = new URL(request);
    expect(url.origin + url.pathname).toBe('https://fathomsearch.xyz/image');
    expect(Object.fromEntries(url.searchParams)).toEqual({ text: '公园 落日', limit: '10', format: 'json' });
    expect(init).toMatchObject({ method: 'GET', headers: { 'X-API-KEY': key }, credentials: 'omit',
      redirect: 'error', referrerPolicy: 'no-referrer', mode: 'cors', cache: 'no-store' });
    expect(init.body).toBeUndefined();
    expect(JSON.stringify(localStorage)).not.toContain(key);
    saveImageSearchKey('');
    expect(loadImageSearchKey(fathom)).toBe('');
    expect(sessionStorage.getItem('unread-city:story-api-key:v1')).toBe('model-only');
  });

  it.each([
    ['401', () => new Response('', { status: 401 })],
    ['429', () => new Response('', { status: 429 })],
    ['503', () => new Response('', { status: 503 })],
    ['empty', () => Response.json({ results: [] })],
    ['bad URL', () => Response.json({ results: [{ thumbnail: 'https://example.org/bad.jpg' }] })],
    ['malformed', () => new Response('not JSON')],
    ['oversized', () => new Response('', { headers: { 'Content-Length': '1000001' } })],
    ['offline', () => { throw new TypeError('network'); }],
  ] as const)('uses the crawler without forwarding the key on %s', async (reason, response) => {
    saveImageSearchKey(key);
    const fetcher = vi.fn(async (url: string, _init: RequestInit) =>
      new URL(url).hostname === 'fathomsearch.xyz' ? response() : bingResponse());
    vi.stubGlobal('fetch', fetcher);
    const query = '街道 ' + reason;
    expect(await onlineImageCandidates(query)).toEqual([bingImage]);
    expect(await onlineImageCandidates(query)).toEqual([bingImage]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [request, init] = fetcher.mock.calls[1];
    expect(new URL(request).hostname).toBe('www.bing.com');
    expect(new URL(request).searchParams.get('adlt')).toBe('strict');
    expect(new URL(request).searchParams.get('q')).toBe(query);
    expect(init.headers).toBeUndefined();
    expect(JSON.stringify([request, init, localStorage])).not.toContain(key);
  });

  it('retries the API after timeout cooldown even with a warm crawler cache', async () => {
    vi.useFakeTimers();
    saveImageSearchKey(key);
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => apiResponse())
      .mockImplementationOnce((_url, init) => new Promise<Response>((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })).mockImplementationOnce(async () => bingResponse());
    vi.stubGlobal('fetch', fetcher);
    const first = onlineImageCandidates('雨天公交');
    await vi.advanceTimersByTimeAsync(10_001);
    expect(await first).toEqual([bingImage]);
    expect(await onlineImageCandidates('雨天公交')).toEqual([bingImage]);
    await vi.advanceTimersByTimeAsync(60_001);
    expect(await onlineImageCandidates('雨天公交')).toEqual([apiImage]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('does not let old Bing hits or failures hide the API, and drops broken API thumbnails', async () => {
    const fetcher = vi.fn(async (url: string) => new URL(url).hostname === 'fathomsearch.xyz'
      ? apiResponse() : new Response(JSON.stringify([{ turl: apiImage }, { turl: bingImage }])));
    vi.stubGlobal('fetch', fetcher);
    const query = '校园花坛';
    const original = await onlineImageCandidates(query);
    expect(original).toEqual([apiImage, bingImage]);
    saveImageSearchKey(key);
    const urls = await onlineImageCandidates(query);
    expect(urls).toEqual([apiImage]);
    expect(await backupImageCandidates(query, urls)).toEqual([bingImage]);
    expect(await backupImageCandidates(query, original)).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('stops queued requests when a key is removed without retrying stale work on Bing', async () => {
    saveImageSearchKey(key);
    const fetcher = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    vi.stubGlobal('fetch', fetcher);
    const requests = ['场馆', '咖啡', '电车', '影院'].map(onlineImageCandidates);
    await Promise.resolve();
    expect(fetcher).toHaveBeenCalledTimes(3);
    saveImageSearchKey('');
    expect(await Promise.all(requests)).toEqual([[], [], [], []]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('never hides an authentication failure behind a successful fallback during a manual test', async () => {
    const fetcher = vi.fn(async () => new Response('private server details', { status: 403 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(testImageSearchApi(fathom, key, new AbortController().signal)).rejects.toThrow('密钥');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(loadImageSearchKey(fathom)).toBe('');
  });

  it('saves and clears a masked search key without a request or a plaintext echo', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const target = document.createElement('div');
    const app = createApp(ImageSearchSettings);
    app.mount(target);
    try {
      const input = target.querySelector<HTMLInputElement>('input[type="password"]')!;
      const button = (text: string) => [...target.querySelectorAll('button')].find(el => el.textContent === text)!;
      input.value = key;
      input.dispatchEvent(new Event('input'));
      await nextTick();
      button('保存并使用').click();
      await nextTick();
      expect(loadImageSearchKey(fathom)).toBe(key);
      expect(input.value).toBe('');
      expect(target.textContent).not.toContain(key);
      expect(target.textContent).not.toMatch(/world_actions|LLM|image_search|爬虫/);
      button('清除密钥').click();
      await nextTick();
      expect(loadImageSearchKey(fathom)).toBe('');
      expect(fetcher).not.toHaveBeenCalled();
    } finally { app.unmount(); }
  });
});
