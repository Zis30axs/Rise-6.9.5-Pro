/** The search credential is independent of all generation and embedding credentials. */
const KEY = 'unread-city:fathom-key:v1';

export function loadImageSearchKey(): string {
  try { return globalThis.sessionStorage?.getItem(KEY)?.trim() ?? ''; }
  catch { return ''; }
}

function validateKey(key: string) {
  if (!/^[\x21-\x7e]{1,4096}$/.test(key)) throw Error('请检查 Fathom 密钥，密钥中不能有空格或换行。');
}

export function storeImageSearchKey(value: string) {
  const key = value.trim();
  if (key) validateKey(key);
  try {
    if (key) globalThis.sessionStorage.setItem(KEY, key);
    else globalThis.sessionStorage.removeItem(KEY);
  } catch { throw Error('当前标签页无法保存密钥，请检查浏览器存储权限。'); }
}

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

export async function fetchFathomImages(query: string, key: string, signal?: AbortSignal): Promise<string[]> {
  validateKey(key);
  const url = new URL('https://fathomsearch.xyz/image');
  url.searchParams.set('text', query);
  url.searchParams.set('limit', '10');
  url.searchParams.set('format', 'json');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 10_000);
  try {
    const response = await fetch(url.href, {
      method: 'GET', headers: { 'X-API-KEY': key }, signal: controller.signal,
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', mode: 'cors', cache: 'no-store',
    });
    if (response.status === 401 || response.status === 403) throw Error('请检查 Fathom 密钥和访问权限。');
    if (response.status === 429) throw Error('Fathom 请求过于频繁或额度不足。');
    if (!response.ok || response.type === 'opaque') throw Error('Fathom 暂不可用，请稍后重试。');
    const body = await readSearchText(response, 1_000_000);
    return parseFathomThumbnails(JSON.parse(body)).filter(link => !link.includes(key));
  } catch (error) {
    if (controller.signal.aborted) throw Error('Fathom 搜索已取消或超时。');
    if (error instanceof SyntaxError) throw Error('无法读取 Fathom 搜索结果。');
    if (error instanceof TypeError) throw Error('无法连接 Fathom，请检查网络或跨域权限。');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

/** A manual test must never report a cached or fallback result as API success. */
export async function testImageSearchApi(key: string, signal: AbortSignal) {
  return (await fetchFathomImages('城市公园', key, signal)).length;
}
