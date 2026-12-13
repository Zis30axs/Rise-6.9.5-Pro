import {
  imageSearchNames, needsImageSearchKey, validateCustomSearch, validateSearchKey,
  type CustomSearch, type ImageSearchSettings,
} from './image-search-settings';

/** Accept search-engine thumbnails only, never arbitrary publisher pages or original files. */
export function safeThumbnail(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length > 1800) return;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
    if (/^(?:tse\d*\.mm\.bing\.net|tse\d+-mm\.cn\.bing\.net|th\.bing\.com)$/.test(url.hostname)
        && (url.pathname === '/th' || url.pathname.startsWith('/th/'))) return url.href;
    if (/^encrypted-tbn\d*\.gstatic\.com$/.test(url.hostname) && url.pathname === '/images') return url.href;
  } catch { /* Skip malformed results. */ }
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
}

export function parseFathomThumbnails(payload: unknown): string[] {
  const root = record(payload);
  const data = record(root?.data);
  if (root?.error || root?.success === false) return [];
  const rows = [root?.results, root?.images, data?.results, data?.images, root?.data, payload].find(Array.isArray);
  if (!rows) return [];
  const found = new Set<string>();
  for (const item of rows.slice(0, 64)) {
    const row = record(item);
    const thumbnail = [row?.thumbnail, row?.thumbnail_url, row?.thumbnailUrl, row?.thumb, row?.thumb_url, row?.turl,
      record(row?.thumbnail)?.url, row?.image, row?.image_url, row?.imageUrl, row?.url, item]
      .map(safeThumbnail).find(Boolean);
    if (thumbnail) found.add(thumbnail);
    if (found.size >= 12) break;
  }
  return [...found];
}

/** Limit decoded bytes even for chunked or compressed responses. */
export async function readSearchText(response: Response, limit: number): Promise<string> {
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw Error('搜索结果过大。');
  }
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '', size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw Error('搜索结果过大。');
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally { reader.releaseLock(); }
}

// Tavily and custom services return publisher images, unlike Bing's fixed thumbnail hosts.
function publicImage(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length > 4096) return;
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
    if (!/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(host)
        || /\.(?:localhost|local|internal|lan|home|arpa|onion)$/.test(host)) return;
    return url.href;
  } catch { return; }
}

function field(value: unknown, path: string): unknown {
  if (!path) return value;
  for (const part of path.split('.')) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, part)) return;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function imageList(rows: unknown[], path = ''): string[] {
  const urls = new Set<string>();
  for (const item of rows.slice(0, 64)) {
    const row = record(item);
    const candidates = path ? [field(item, path)] : [item, row?.thumbnailUrl, row?.thumbnail_url, row?.thumbnail,
      record(row?.thumbnail)?.url, row?.thumb, row?.thumbnail_src, row?.image_url, row?.imageUrl,
      row?.image, row?.img_src, row?.src, row?.url];
    for (const value of candidates) {
      const url = publicImage(value);
      if (url) { urls.add(url); break; }
    }
    if (urls.size >= 10) break;
  }
  return [...urls];
}

export function parseTavilyImages(payload: unknown): string[] {
  const body = record(payload);
  if (!body || body.error) return [];
  // Source page URLs are not images. Only read the two documented image collections.
  const images = Array.isArray(body.images) ? body.images.slice(0, 64) : [];
  if (Array.isArray(body.results)) {
    for (const result of body.results.slice(0, 10)) {
      const nested = record(result)?.images;
      if (Array.isArray(nested)) images.push(...nested.slice(0, 10));
    }
  }
  return imageList(images);
}

export function parseCustomImages(payload: unknown, custom: CustomSearch): string[] {
  const body = record(payload);
  if (body?.error || body?.success === false) return [];
  const data = record(body?.data);
  const rows = custom.resultsPath ? field(payload, custom.resultsPath)
    : [payload, body?.images, data?.images, body?.results, data?.results, body?.data].find(Array.isArray);
  return Array.isArray(rows) ? imageList(rows, custom.imagePath) : [];
}

function searchRequest(query: string, settings: ImageSearchSettings, key: string) {
  const { provider, custom } = settings;
  const headers: Record<string, string> = {};
  if (needsImageSearchKey(settings)) validateSearchKey(key);
  if (provider === 'fathom') {
    const url = new URL('https://fathomsearch.xyz/image');
    url.searchParams.set('text', query);
    url.searchParams.set('limit', '10');
    url.searchParams.set('format', 'json');
    headers['X-API-KEY'] = key;
    return { url, headers, method: 'GET', parse: parseFathomThumbnails };
  }
  if (provider === 'tavily') {
    headers.Authorization = 'Bearer ' + key;
    headers['Content-Type'] = 'application/json';
    const body = JSON.stringify({
      query, search_depth: 'basic', max_results: 10, include_images: true, safe_search: true,
      include_answer: false, include_raw_content: false,
    });
    return { url: new URL('https://api.tavily.com/search'), headers, method: 'POST', body, parse: parseTavilyImages };
  }
  const { url, params } = validateCustomSearch(custom);
  if (custom.auth === 'bearer') headers.Authorization = 'Bearer ' + key;
  if (custom.auth === 'x-api-key') headers['X-API-KEY'] = key;
  const fieldName = custom.queryField || (custom.method === 'GET' ? 'q' : 'query');
  params[fieldName] = query;
  let body: string | undefined;
  if (custom.method === 'GET') {
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(params);
  }
  return { url, headers, method: custom.method, body, parse: (data: unknown) => parseCustomImages(data, custom) };
}

export async function fetchSearchImages(query: string, settings: ImageSearchSettings, key: string, signal: AbortSignal): Promise<string[]> {
  const request = searchRequest(query, settings, key);
  const name = imageSearchNames[settings.provider];
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 10_000);
  try {
    const response = await fetch(request.url.href, {
      method: request.method, headers: request.headers, body: request.body, signal: controller.signal,
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', mode: 'cors', cache: 'no-store',
    });
    if (response.status === 401 || response.status === 403) throw Error('请检查' + name + '的密钥和访问权限。');
    if ([429, 432, 433].includes(response.status)) throw Error(name + '请求过于频繁或额度不足。');
    if (!response.ok || response.type === 'opaque') throw Error(name + '暂不可用，请稍后重试。');
    const body = await readSearchText(response, 1_000_000);
    return request.parse(JSON.parse(body)).filter(link => !key || !link.includes(key));
  } catch (error) {
    if (controller.signal.aborted) throw Error(name + '搜索已取消或超时。');
    if (error instanceof SyntaxError) throw Error('无法读取' + name + '的 JSON 结果。');
    if (error instanceof TypeError) throw Error('无法连接' + name + '，请检查网络或跨域权限。');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}

/** A manual test never contacts a fallback or changes the saved provider. */
export async function testImageSearchApi(settings: ImageSearchSettings, key: string, signal: AbortSignal) {
  return (await fetchSearchImages('城市公园', settings, key, signal)).length;
}
