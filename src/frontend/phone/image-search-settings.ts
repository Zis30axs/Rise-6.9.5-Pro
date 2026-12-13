export const imageSearchNames = { fathom: 'Fathom Search', tavily: 'Tavily', custom: '自定义接口' } as const;
export type SearchProvider = keyof typeof imageSearchNames;
export interface CustomSearch {
  endpoint: string;
  method: 'GET' | 'POST';
  auth: 'none' | 'bearer' | 'x-api-key';
  queryField: string;
  params: string;
  resultsPath: string;
  imagePath: string;
}
export interface ImageSearchSettings {
  provider: SearchProvider;
  custom: CustomSearch;
}

// Keep routes and their keys in one tab-local record so a failed write cannot mix two configurations.
const SESSION = 'unread-city:image-search:v2';
const LEGACY = 'unread-city:fathom-key:v1';
const emptyCustom: CustomSearch = {
  endpoint: '', method: 'GET', auth: 'none', queryField: '', params: '', resultsPath: '', imagePath: '',
};

function readSession() {
  const settings: ImageSearchSettings = { provider: 'fathom', custom: { ...emptyCustom } };
  const keys: Record<SearchProvider, string> = { fathom: '', tavily: '', custom: '' };
  try {
    const saved = globalThis.sessionStorage?.getItem(SESSION);
    if (!saved) keys.fathom = globalThis.sessionStorage?.getItem(LEGACY)?.trim() ?? '';
    else {
      const raw = JSON.parse(saved);
      if (typeof raw.provider !== 'string' || !Object.hasOwn(imageSearchNames, raw.provider)) return { settings, keys };
      settings.provider = raw.provider;
      if (raw.custom && Object.keys(emptyCustom).every(k => typeof raw.custom[k] === 'string')) {
        settings.custom = raw.custom;
      }
      for (const name of Object.keys(keys) as SearchProvider[]) {
        if (typeof raw.keys?.[name] === 'string') keys[name] = raw.keys[name];
      }
    }
  } catch { /* Unavailable or damaged session storage leaves the crawler available. */ }
  return { settings, keys };
}

export function loadImageSearchSettings() {
  return readSession().settings;
}

export function needsImageSearchKey(settings: ImageSearchSettings) {
  return settings.provider !== 'custom' || settings.custom.auth !== 'none';
}

export function loadImageSearchKey(settings: ImageSearchSettings) {
  const { settings: saved, keys } = readSession();
  if (settings.provider === 'custom') {
    const { endpoint, auth, method } = settings.custom;
    if (auth === 'none' || auth !== saved.custom.auth || method !== saved.custom.method ||
        endpoint.trim() !== saved.custom.endpoint) return '';
  }
  return keys[settings.provider];
}

function extraSearchParams(custom: CustomSearch): Record<string, unknown> {
  if (!custom.params.trim()) return {};
  try {
    const params = JSON.parse(custom.params);
    if (params && typeof params === 'object' && !Array.isArray(params)
        && Object.entries(params).every(([field, value]) =>
          !/^(?:__proto__|prototype|constructor|authorization|key|(?:x[-_]?)?api[-_]?key|(?:access[-_]?)?token|password|secret)$/i.test(field)
          && ['string', 'number', 'boolean'].includes(typeof value))) return params;
  } catch { /* Give a single actionable message, without echoing the input. */ }
  throw Error('附加参数请填写 JSON 对象，只使用文本、数字或布尔值。密钥请单独填写。');
}

export function validateCustomSearch(custom: CustomSearch) {
  let url: URL;
  try { url = new URL(custom.endpoint.trim()); }
  catch { throw Error('请填写完整的搜索接口地址。'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw Error('请使用 HTTPS 地址，本机服务也可用 HTTP。');
  }
  if (url.username || url.password || url.search || url.hash) throw Error('地址不能带账号、密码或参数，请将固定参数填在下方。');
  if (!['GET', 'POST'].includes(custom.method) || !['none', 'bearer', 'x-api-key'].includes(custom.auth)) {
    throw Error('请选择请求方式和鉴权方式。');
  }
  if (custom.queryField && !/^[a-zA-Z_][\w-]{0,63}$/.test(custom.queryField)) throw Error('请检查关键词字段名。');
  for (const path of [custom.resultsPath, custom.imagePath]) {
    if (path && !/^[\w-]+(?:\.[\w-]+){0,7}$/.test(path)) throw Error('请用点分隔字段名，例如 data.images。');
  }
  return { url, params: extraSearchParams(custom) };
}

export function validateSearchKey(key: string) {
  if (!key) throw Error('请填写当前服务的 API Key。');
  if (!/^[\x21-\x7e]{1,4096}$/.test(key)) throw Error('密钥包含空格、换行或无效字符。');
}

/** An omitted key reuses only the selected route's own saved key. An empty string clears it. */
export function storeImageSearchSettings(settings: ImageSearchSettings, value?: string) {
  const saved = readSession();
  const { provider, custom } = settings;
  if (provider === 'custom') {
    validateCustomSearch(custom);
    saved.settings.custom = { ...custom, endpoint: custom.endpoint.trim() };
  }
  const key = needsImageSearchKey(settings) ? (value ?? loadImageSearchKey(settings)).trim() : '';
  if (key) validateSearchKey(key);
  saved.keys[provider] = key;
  saved.settings.provider = provider;
  try { globalThis.sessionStorage.setItem(SESSION, JSON.stringify({ ...saved.settings, keys: saved.keys })); }
  catch { throw Error('当前标签页无法保存搜索设置，请检查浏览器存储权限。'); }
  try { globalThis.sessionStorage.removeItem(LEGACY); } catch { /* Superseded by the new record. */ }
}
