/* Lite core ZIP. Verify final asset bytes after bounded STORE/DEFLATE reads
   and reconstruction of any SVG that shares its raster with another entry. */
const __UC_LITE_ENTRIES__ = __UC_LITE_ASSET_LIST__;
const __UC_LITE_PACK_SHA__ = __UC_LITE_PACK_DIGEST__;
const __UC_LITE_DB_NAME__ = 'unread-city-lite-assets-v1';
const __UC_LITE_URLS__ = new Map();
const __UC_LITE_FALLBACK_IMAGE__ = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const __UC_CORE_PACK__ = {
  db: __UC_LITE_DB_NAME__, sha: __UC_LITE_PACK_SHA__, entries: __UC_LITE_ENTRIES__, urls: __UC_LITE_URLS__,
  buttonId: 'unread-city-lite-import', label: '📦 安装 Lite 素材 ZIP',
  title: '导入与本卡匹配的本地 ZIP。', top: '12px', width: '190px', accept: '.zip,application/zip',
};
function __UC_LITE_ASSET__(sha, mime) {
  return __UC_LITE_URLS__.get(sha) || (mime.startsWith('image/') ? __UC_LITE_FALLBACK_IMAGE__ : 'data:application/octet-stream;base64,');
}
function __UC_TOKYO_SANDBOX_ASSET__(sha, mime) {
  return __UC_LITE_ASSET__(sha, mime);
}
// Always hand the host the exact byte range in an ArrayBuffer from its own realm.
function __ucLocalBuffer(value) {
  if (value instanceof ArrayBuffer) return value;
  const view = ArrayBuffer.isView(value)
    ? new Uint8Array(value.buffer,value.byteOffset,value.byteLength) : new Uint8Array(value);
  if (view.buffer instanceof ArrayBuffer && view.byteOffset === 0 && view.byteLength === view.buffer.byteLength)
    return view.buffer;
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}
function __ucLiteRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || Error('IndexedDB request failed'));
  });
}
async function __ucLiteDb(name) {
  if (!('indexedDB' in globalThis)) throw Error('当前浏览器不支持 IndexedDB');
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets');
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || Error('无法打开素材库'));
    request.onblocked = () => reject(Error('素材库被另一页面占用'));
  });
}
async function __ucLitePut(db, store, key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || Error('保存素材失败'));
    tx.onabort = () => reject(tx.error || Error('素材保存已取消'));
    tx.objectStore(store).put(value, key);
  });
}
async function __ucLiteRead(db, store, key) {
  return __ucLiteRequest(db.transaction(store, 'readonly').objectStore(store).get(key));
}
function __ucLiteZipDirectory(file, view) {
  let end = -1;
  for (let i = view.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50 && i + 22 + view.getUint16(i + 20, true) === view.byteLength) {
      end = i; break;
    }
  }
  if (end === -1) throw Error('ZIP 中找不到有效结束记录');
  if (view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) throw Error('不支持多卷 ZIP');
  const count = view.getUint16(end + 10, true);
  if (count !== view.getUint16(end + 8, true)) throw Error('ZIP 文件数量不一致');
  const size = view.getUint32(end + 12, true), offset = view.getUint32(end + 16, true);
  if (offset === 0xffffffff || size === 0xffffffff || count === 0xffff || offset + size > file.size) {
    throw Error('不支持 ZIP64 或无效的 ZIP 目录');
  }
  return {count, size, offset};
}
async function __ucLiteZipEntries(file, expectedAssets, limits = {}) {
  if (file.size < 22 || file.size > (limits.maxZipBytes || 250 * 1024 * 1024)) throw Error('素材 ZIP 大小异常');
  const tail = new DataView(__ucLocalBuffer(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()));
  const {count, size, offset} = __ucLiteZipDirectory(file, tail);
  if (count > (limits.maxEntries || 1024) || size > 2 * 1024 * 1024) throw Error('素材 ZIP 目录超出限制');
  const bytes = new Uint8Array(__ucLocalBuffer(await file.slice(offset, offset + size).arrayBuffer()));
  const view = new DataView(bytes.buffer);
  const decode = new TextDecoder('utf-8', {fatal: true});
  const entries = new Map();
  let at = 0;
  for (let i = 0; i < count; i++) {
    if (at + 46 > size || view.getUint32(at, true) !== 0x02014b50) throw Error('ZIP 目录已损坏');
    const flags = view.getUint16(at + 8, true), method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true), unpacked = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true), extra = view.getUint16(at + 30, true), comment = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const next = at + 46 + nameLength + extra + comment;
    if (next > size || flags & 1 || !(method === 0 || (limits.deflate && method === 8)) || (method === 0 && packed !== unpacked) || local === 0xffffffff || (limits.maxEntryBytes && unpacked > limits.maxEntryBytes)) {
      throw Error('素材包加密、压缩方式不支持或大小异常');
    }
    const name = decode.decode(__ucLocalBuffer(bytes.subarray(at + 46, at + 46 + nameLength)));
    const allowed = limits.allowedNames ? limits.allowedNames.includes(name) : /^(manifest\.json|assets\/[0-9a-f]{64})$/.test(name);
    if (!allowed || entries.has(name)) throw Error('素材 ZIP 路径或文件重复');
    entries.set(name, {local, length: packed, unpacked, method, name, directory: offset});
    at = next;
  }
  if (at !== size || entries.size !== expectedAssets + 1) throw Error('素材 ZIP 文件数不符合本卡版本');
  return entries;
}
async function __ucLiteZipSlice(file, entry) {
  if (entry.local + 30 > file.size) throw Error('ZIP 数据偏移错误');
  const header = new DataView(__ucLocalBuffer(await file.slice(entry.local, entry.local + 30).arrayBuffer()));
  if (header.getUint32(0, true) !== 0x04034b50 || header.getUint16(8, true) !== (entry.method || 0) || header.getUint16(6, true) & 1) throw Error('ZIP 数据头错误');
  const start = entry.local + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  if (start + entry.length > (entry.directory || file.size)) throw Error('ZIP 素材数据越界');
  if (entry.name) {
    const name = new TextDecoder('utf-8', {fatal: true}).decode(__ucLocalBuffer(await file.slice(entry.local + 30, entry.local + 30 + header.getUint16(26, true)).arrayBuffer()));
    if (name !== entry.name) throw Error('ZIP 文件名不一致');
  }
  return file.slice(start, start + entry.length);
}
/* __UC_INSERT_OFFLINE_CODECS__ */
async function __ucLiteZipRead(file, entry) {
  const blob = await __ucLiteZipSlice(file, entry);
  const raw = new Uint8Array(__ucLocalBuffer(await blob.arrayBuffer()));
  if (raw.length !== entry.length) throw Error('读取不完整，请先把 ZIP 保存到“我的 iPhone”');
  if (entry.method !== 8) return raw;
  // Keep the expected output bounded. Do not depend on WebKit's raw stream implementation.
  const bytes = new Uint8Array(entry.unpacked);
  const stream = new __ucOfflineCodecs.Inflate({raw:true,chunkSize:32768});
  let offset = 0;
  stream.onData = chunk => {
    if (offset + chunk.length > bytes.length) throw Error('解压长度超出清单');
    bytes.set(chunk, offset);
    offset += chunk.length;
  };
  if (!stream.push(raw, true) || stream.err || offset !== bytes.length) throw Error('文件解压失败，请确认下载完整');
  return bytes;
}
async function __ucLiteSha256(value) {
  const buffer = __ucLocalBuffer(value);
  const bytes = new Uint8Array(buffer);
  if (globalThis.crypto?.subtle?.digest) {
    try {
      const hash = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer));
      return [...hash].map(v => v.toString(16).padStart(2, '0')).join('');
    } catch (error) {
      if (!['NotSupportedError','SecurityError','TypeError'].includes(error?.name)
          && !/should be ArrayBuffer/i.test(error?.message || '')) throw error;
    }
  }
  const digest = new __ucOfflineCodecs.SHA256();
  for (let p = 0; p < bytes.length; p += 32768) digest.update(bytes.subarray(p, p + 32768));
  return digest.digest('hex');
}
function __ucInstallDetail(error) {
  const name = error?.name || '';
  const detail = String(error?.message || error || '未知错误').slice(0,180);
  const hint = ({
    QuotaExceededError:'本地存储空间不足，请释放设备空间后重试。',
    SecurityError:'当前页面无法访问本地存储。',
    NotReadableError:'文件无法读取，请先把 ZIP 保存到“我的 iPhone”。',
    NotFoundError:'文件不可用，请重新选择下载完成的 ZIP。',
    InvalidStateError:'素材库当前不可用，请关掉重复打开的聊天后重试。',
    VersionError:'本地素材库版本与当前客户端不符。'
  })[name] || '';
  return hint + (name && name!=='Error' ? '（'+name+'）' : '') + detail;
}
let __ucBinaryStore = false;
async function __ucHostSave(db,row,data) {
  const buffer = __ucLocalBuffer(data);
  if (!__ucBinaryStore) {
    try { await __ucLitePut(db,'assets',row.sha256,new Blob([buffer],{type:row.mime})); return; }
    catch (error) {
      if (!['DataCloneError','UnknownError','DataError','NotSupportedError'].includes(error?.name)
          && !/should be ArrayBuffer/i.test(error?.message || '')) throw error;
      __ucBinaryStore = true;
    }
  }
  await __ucLitePut(db,'assets',row.sha256,buffer);
}
async function __ucHostLoad(db,row,label) {
  const value = await __ucLiteRead(db,'assets',row.sha256);
  const isBlob = value && typeof value.arrayBuffer==='function';
  if (!value || (isBlob ? value.size : value.byteLength) !== row.bytes) throw Error(label+'素材缺失或损坏');
  const data = __ucLocalBuffer(isBlob ? await value.arrayBuffer() : value);
  if (data.byteLength!==row.bytes || await __ucLiteSha256(data)!==row.sha256) throw Error(label+'素材缺失或损坏');
  return value instanceof Blob && value.type===row.mime ? value : new Blob([data],{type:row.mime});
}
async function __ucPackImport(file, pack, report) {
  if (/(?:extras|live2d|sandbox)\s*(?:\(\d+\))?\.zip$/i.test(file.name || '')) throw Error('选到了附属素材。请选择本版本的核心素材 ZIP。');
  report('正在读取 ZIP 目录');
  const entries = await __ucLiteZipEntries(file, pack.entries.length, {
    deflate: true, maxEntryBytes: Math.max(2_000_000, ...pack.entries.map(row => row.bytes)),
  });
  const manifest = entries.get('manifest.json');
  if (!manifest || manifest.unpacked > 2_000_000) throw Error('缺少有效的核心素材清单');
  report('正在校验核心清单');
  const manifestBytes = await __ucLiteZipRead(file, manifest);
  if (await __ucLiteSha256(manifestBytes) !== pack.sha) {
    // A UI-only release changes sourceSha256. Accept the old pack only if every expected asset agrees.
    const old = JSON.parse(new TextDecoder().decode(manifestBytes));
    if (old.schema !== 'unread-city-lite-assets-v1' || !Array.isArray(old.assets) ||
        old.assets.length !== pack.entries.length || !pack.entries.every((row, i) =>
          ['sha256','mime','bytes','path','svgImage','svgOffset'].every(key => old.assets[i]?.[key] === row[key]))) {
      throw Error('资源包与 Lite 角色卡版本不匹配');
    }
  }
  report('正在打开本地素材库');
  const db = await __ucLiteDb(pack.db);
  let storeBytes = false;
  try {
    await __ucLitePut(db, 'meta', 'ready', 'installing');
    for (let index = 0; index < pack.entries.length; index++) {
      const row = pack.entries[index];
      if (!/^[0-9a-f]{64}$/.test(row.sha256) || !/^[-a-zA-Z0-9.+]+\/[-a-zA-Z0-9.+]+$/.test(row.mime)) throw Error('无效的资源清单');
      report('校验素材 ' + (index + 1) + '/' + pack.entries.length);
      const bytes = await __ucLiteCoreBytes(file, entries, row);
      if (await __ucLiteSha256(bytes) !== row.sha256) throw Error('素材校验失败：' + row.sha256.slice(0, 8));
      report('保存素材 ' + (index + 1) + '/' + pack.entries.length);
      if (!storeBytes) {
        try { await __ucLitePut(db, 'assets', row.sha256, new Blob([__ucLocalBuffer(bytes)], {type: row.mime})); }
        catch (error) {
          if (!['DataCloneError','UnknownError','DataError','NotSupportedError'].includes(error?.name) && !/should be ArrayBuffer/i.test(error?.message || '')) throw error;
          storeBytes = true;
        }
      }
      if (storeBytes) await __ucLitePut(db, 'assets', row.sha256, {data:bytes.buffer, type:row.mime});
      if (index % 8 === 0 || index === pack.entries.length - 1) report((index + 1) + '/' + pack.entries.length + ' 张素材已校验');
    }
    report('正在完成安装');
    await __ucLitePut(db, 'meta', 'ready', pack.sha);
  } finally { db.close(); }
}
async function __ucLiteCoreBytes(file, entries, row) {
  const entry = entries.get(row.path);
  if (!row.svgImage) {
    if (!entry || entry.unpacked !== row.bytes) throw Error('素材缺失或长度不正确');
    return __ucLiteZipRead(file, entry);
  }
  // Read directly from the ZIP so hash ordering never affects shared images.
  const image = entries.get('assets/' + row.svgImage);
  const offset = row.svgOffset;
  if (!entry || !image || row.mime !== 'image/svg+xml' || !Number.isInteger(offset) ||
      offset <= 0 || offset >= entry.unpacked ||
      entry.unpacked + 4 * Math.ceil(image.unpacked / 3) !== row.bytes) {
    throw Error('头像引用或长度不正确');
  }
  const template = await __ucLiteZipRead(file, entry);
  const raster = await __ucLiteZipRead(file, image);
  const result = new Uint8Array(row.bytes);
  result.set(template.subarray(0, offset));
  // Offsets count UTF-8 bytes. Multiples of three avoid padding between chunks.
  const encoder = new TextEncoder();
  let at = offset;
  for (let i = 0; i < raster.length; i += 12288) {
    const chunk = raster.subarray(i, i + 12288);
    const text = btoa(String.fromCharCode(...chunk));
    result.set(encoder.encode(text), at);
    at += text.length;
  }
  result.set(template.subarray(offset), at);
  return result;
}
async function __ucPackHydrate(pack) {
  let db;
  try {
    db = await __ucLiteDb(pack.db);
    // A release-only script change also changes the manifest digest. A previous
    // completed install can supply the same already-verified content hashes.
    const ready = await __ucLiteRead(db, 'meta', 'ready');
    if (typeof ready !== 'string' || !/^[0-9a-f]{64}$/.test(ready)) return false;
    const tx = db.transaction('assets', 'readonly');
    const store = tx.objectStore('assets');
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error('读取外置素材失败'));
      for (const row of pack.entries) {
        const request = store.get(row.sha256);
        request.onsuccess = () => {
          const saved = request.result;
          const blob = saved?.data instanceof ArrayBuffer && saved.type === row.mime && saved.data.byteLength === row.bytes
             ? new Blob([saved.data], {type:row.mime}) : saved;
          if (blob instanceof Blob && blob.size === row.bytes && blob.type === row.mime) {
            pack.urls.set(row.sha256, URL.createObjectURL(blob));
          }
        };
      }
    });
    return pack.urls.size === pack.entries.length;
  } catch (error) {
    console.warn('[UnreadCity Lite] 无法读取素材，使用缺省外观：', error);
    return false;
  } finally { db?.close(); }
}
function __ucPackButton(pack, installed) {
  let host;
  try { host = window.parent?.document || document; void host.body; } catch { host = document; }
  if (!host.body) return;
  host.getElementById(pack.buttonId)?.remove();
  host.getElementById(pack.buttonId + '-options')?.remove();
  if (installed) return;
  const root = host.createElement('div');
  root.id = pack.buttonId + '-options';
  root.style.cssText = 'position:fixed;right:12px;top:' + pack.top + ';z-index:2147483646;display:grid;gap:5px;justify-items:stretch;max-width:calc(100vw - 24px);max-height:80vh;overflow:auto;';
  const control = node => {
    node.style.cssText = 'background:#173b50;color:white;border:1px solid #abd3e3;border-radius:10px;padding:9px 11px;font:13px system-ui;text-align:center;';
    root.append(node);
    return node;
  };
  const button = control(host.createElement('button'));
  button.id = pack.buttonId;
  button.type = 'button';
  button.textContent = pack.label;
  button.title = pack.title;
  const input = host.createElement('input');
  input.type = 'file'; input.accept = pack.accept; input.hidden = true;
  root.append(input);
  const remote = globalThis.__UC_REMOTE_ASSETS__;
  const offer = remote?.offers.core;
  let downloadButton, cancelButton, controller, working = false;
  const message = host.createElement('span');
  message.setAttribute('role', 'status');
  message.hidden = true;
  const show = value => { message.hidden = false; message.textContent = value; };
  if (offer?.mirrorUrl) {
    downloadButton = control(host.createElement('button'));
    downloadButton.type = 'button';
    downloadButton.id = 'unread-city-core-download';
    downloadButton.textContent = '下载并安装核心素材 · ' + (offer.bytes / 1_000_000).toFixed(1) + ' MB';
    cancelButton = control(host.createElement('button'));
    cancelButton.type = 'button';
    cancelButton.textContent = '取消下载';
    cancelButton.hidden = true;
    cancelButton.addEventListener('click', () => controller?.abort());
    downloadButton.addEventListener('click', () => { void install(async () => {
      controller = new AbortController();
      cancelButton.hidden = false;
      try { return await remote.download('core', show, controller.signal); }
      finally { controller = undefined; cancelButton.hidden = true; }
    }, true); });
    root.prepend(downloadButton);
  }
  if (offer?.releaseUrl) {
    const link = control(host.createElement('a'));
    link.href = offer.releaseUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = '用浏览器下载 ZIP';
  }
  control(message);
  message.style.cssText += ';white-space:normal;overflow-wrap:anywhere;max-width:min(280px,75vw);line-height:1.45;';
  let stage = '准备导入';
  async function install(getFile, fromRemote = false) {
    if (working) return;
    working = true;
    button.disabled = true;
    if (downloadButton) downloadButton.disabled = true;
    try {
      const file = await getFile();
      message.hidden = true;
      stage = '读取文件';
      button.textContent = '正在校验 ZIP...';
      await __ucPackImport(file, pack, progress => { stage = progress; button.textContent = progress; });
      button.textContent = '✅ 已安装，请刷新页面';
      button.title = '素材安装成功。刷新酒馆页面并重新进入角色，即可加载完整资源。';
      message.hidden = true;
      if (downloadButton) downloadButton.hidden = true;
    } catch (error) {
      const detail = stage + ' · ' + __ucInstallDetail(error);
      if (fromRemote) {
        button.textContent = pack.label;
        show(detail);
      } else {
        console.error('[UnreadCity Lite] ZIP import failed', error);
        button.textContent = '安装未完成 · 重新选择';
        show(detail);
        button.title = detail;
      }
    } finally {
      working = false; input.value = ''; button.disabled = false;
      if (downloadButton) downloadButton.disabled = false;
    }
  }
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) void install(() => file);
  });
  host.body.append(root);
  window.addEventListener('pagehide', () => { controller?.abort(); root.remove(); }, { once: true });
}
async function __uc_lite_init__() {
  let closed = false;
  const release = () => {
    for (const url of __UC_LITE_URLS__.values()) URL.revokeObjectURL(url);
    __UC_LITE_URLS__.clear();
  };
  window.addEventListener('pagehide', () => {
    closed = true;
    release();
  }, {once: true});
  const installed = await __ucPackHydrate(__UC_CORE_PACK__);
  if (closed || !installed) release();
  if (closed) return false;
  __ucPackButton(__UC_CORE_PACK__, installed);
  return installed;
}
