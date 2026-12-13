import { afterEach, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import ImageSearchSettingsPanel from '../src/frontend/ImageSearchSettings.vue';
import { parseTavilyImages, testImageSearchApi } from '../src/frontend/phone/image-search-api';
import {
  loadImageSearchKey, loadImageSearchSettings, type CustomSearch, type ImageSearchSettings,
} from '../src/frontend/phone/image-search-settings';
import { onlineImageCandidates, saveImageSearchSettings } from '../src/frontend/phone/online-image-search';

const photo = 'https://cdn.example.org/sky.jpg';
const bing = 'https://tse1.mm.bing.net/th?id=OIP.backup';
const fathom: ImageSearchSettings = { ...loadImageSearchSettings(), provider: 'fathom' };
const tavily: ImageSearchSettings = { ...fathom, provider: 'tavily' };
function custom(options: Partial<CustomSearch> = {}): ImageSearchSettings {
  return { provider: 'custom', custom: { ...fathom.custom, endpoint: 'https://images.example.org/search', ...options } };
}

afterEach(() => {
  vi.unstubAllGlobals();
  saveImageSearchSettings(fathom, '');
  sessionStorage.clear();
  localStorage.clear();
});

it('uses only Tavily image collections and excludes unsafe links and source pages', () => {
  expect(parseTavilyImages({
    images: [photo, { url: photo }, 'data:image/png,1', 'https://127.0.0.1/x', 'https://[::1]/x',
      'https://intranet.local/x', 'http://cdn.example.org/a', 'https://user@cdn.example.org/a'],
    results: [{ url: 'https://example.org/article', images: [{ url: 'https://cdn.example.org/other.jpg' }] }],
  })).toEqual([photo, 'https://cdn.example.org/other.jpg']);
});

it('retains a legacy Fathom key but isolates providers, cache hits and request credentials', async () => {
  sessionStorage.setItem('unread-city:fathom-key:v1', 'ft-old');
  const request = vi.fn(async (url: string, _init: RequestInit) => url === 'https://api.tavily.com/search'
    ? Response.json({ images: [photo] }) : Response.json({ results: [{ thumbnail: bing }] }));
  vi.stubGlobal('fetch', request);
  const topic = '天台 蓝天';
  expect(await onlineImageCandidates(topic)).toEqual([bing]);
  saveImageSearchSettings(tavily, 'tvly-sample');
  expect(await onlineImageCandidates(topic)).toEqual([photo]);
  expect(await onlineImageCandidates(topic)).toEqual([photo]);
  const [url, init] = request.mock.calls[1];
  expect(url).toBe('https://api.tavily.com/search');
  expect(init.method).toBe('POST');
  expect(init.headers).toEqual({ Authorization: 'Bearer tvly-sample', 'Content-Type': 'application/json' });
  expect(JSON.parse(String(init.body))).toMatchObject({ query: topic, include_images: true, safe_search: true, search_depth: 'basic' });
  expect(JSON.stringify(init)).not.toContain('ft-old');
  saveImageSearchSettings(fathom);
  expect(await onlineImageCandidates(topic)).toEqual([bing]);
  expect(request).toHaveBeenCalledTimes(3);
  expect(request.mock.calls[2][1].headers).toEqual({ 'X-API-KEY': 'ft-old' });
  expect(loadImageSearchKey(tavily)).toBe('tvly-sample');
  expect(JSON.stringify(localStorage)).not.toMatch(/ft-old|tvly-sample/);
});

it('uses a custom unauthenticated GET with fixed parameters and nested image fields', async () => {
  const request = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ data: { hits: [{ preview: { href: photo }, url: 'https://example.org/article' }] } }));
  vi.stubGlobal('fetch', request);
  saveImageSearchSettings(custom({ endpoint: 'http://localhost:8787/search', queryField: 'text',
    params: '{"format":"json","limit":5,"text":"old"}', resultsPath: 'data.hits', imagePath: 'preview.href' }));
  expect(await onlineImageCandidates('云 & 天空')).toEqual([photo]);
  const [url, init] = request.mock.calls[0];
  expect(Object.fromEntries(new URL(url).searchParams)).toEqual({ text: '云 & 天空', format: 'json', limit: '5' });
  expect(init.headers).toEqual({});
  expect(init.body).toBeUndefined();
  expect(init.redirect).toBe('error');
});

it.each(['bearer', 'x-api-key'] as const)('binds a custom POST key to its endpoint and %s authentication', async auth => {
  const route = custom({ auth, method: 'POST', params: '{"include_images":true}' });
  const request = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ images: [photo] }));
  vi.stubGlobal('fetch', request);
  saveImageSearchSettings(route, 'sample-key');
  expect(await onlineImageCandidates('校园夜景')).toEqual([photo]);
  const [url, init] = request.mock.calls[0];
  expect(url).toBe(route.custom.endpoint);
  expect(init.method).toBe('POST');
  expect(init.headers).toEqual({ 'Content-Type': 'application/json',
    ...(auth === 'bearer' ? { Authorization: 'Bearer sample-key' } : { 'X-API-KEY': 'sample-key' }) });
  expect(JSON.parse(String(init.body))).toEqual({ query: '校园夜景', include_images: true });
  expect(loadImageSearchKey(custom({ ...route.custom, endpoint: 'https://other.example.org/search' }))).toBe('');
  expect(loadImageSearchKey(custom({ ...route.custom, method: 'GET' }))).toBe('');
  expect(loadImageSearchKey(custom({ ...route.custom, auth: auth === 'bearer' ? 'x-api-key' : 'bearer' }))).toBe('');
});

it('rejects invalid custom settings before changing the active provider or sending a test', async () => {
  saveImageSearchSettings(tavily, 'tvly-sample');
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  for (const options of [{ endpoint: 'http://example.org/' }, { endpoint: 'https://example.org/?key=value' },
    { endpoint: 'https://user@s.example.org/' }, { params: '{"api_key":"value"}' }, { resultsPath: 'items[0]' }]) {
    const invalid = custom(options);
    expect(() => saveImageSearchSettings(invalid)).toThrow();
    await expect(testImageSearchApi(invalid, '', new AbortController().signal)).rejects.toThrow();
  }
  expect(loadImageSearchSettings().provider).toBe('tavily');
  expect(request).not.toHaveBeenCalled();
});

it('falls back directly to Bing instead of trying a second paid service', async () => {
  saveImageSearchSettings(fathom, 'ft-old');
  saveImageSearchSettings(tavily, 'tvly-sample');
  const request = vi.fn(async (url: string, _init: RequestInit) => url.startsWith('https://api.tavily.com/')
    ? new Response('', { status: 429 }) : new Response(JSON.stringify({ turl: bing })));
  vi.stubGlobal('fetch', request);
  expect(await onlineImageCandidates('公园 水池')).toEqual([bing]);
  expect(request.mock.calls.map(([url]) => new URL(url).hostname)).toEqual(['api.tavily.com', 'www.bing.com']);
  expect(request.mock.calls[1][1].headers).toBeUndefined();
});

it('isolates unsaved credentials and tests only the selected draft without switching the saved provider', async () => {
  saveImageSearchSettings(fathom, 'ft-old');
  const request = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ images: [photo] }));
  vi.stubGlobal('fetch', request);
  const root = document.createElement('div');
  const app = createApp(ImageSearchSettingsPanel);
  app.mount(root);
  try {
    const select = root.querySelector<HTMLSelectElement>('[data-image-search-provider]')!;
    expect([...select.options].map(option => option.value)).toEqual(['fathom', 'tavily', 'custom']);
    const input = root.querySelector<HTMLInputElement>('input[type=password]')!;
    input.value = 'ft-unsaved';
    input.dispatchEvent(new Event('input'));
    select.value = 'tavily';
    select.dispatchEvent(new Event('change'));
    await nextTick();
    expect(input.value).toBe('');
    const test = root.querySelector<HTMLButtonElement>('[data-image-search-test]')!;
    expect(test.disabled).toBe(true);
    input.value = 'tvly-draft';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    test.click();
    await vi.waitFor(() => expect(root.textContent).toContain('返回了 1 个图片链接'));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe('https://api.tavily.com/search');
    expect(loadImageSearchSettings().provider).toBe('fathom');
    expect(loadImageSearchKey(tavily)).toBe('');
    expect(loadImageSearchKey(fathom)).toBe('ft-old');
  } finally { app.unmount(); }
});
