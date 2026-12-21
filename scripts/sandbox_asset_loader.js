/* Optional 3D sandbox files. Data only: the pack never carries code. Reuses Lite's
   bounded ZIP, SHA and IndexedDB helpers; the final meta write activates a pack
   only after every entry has been verified. Nothing is read until a sandbox opens. */
const __UC_SANDBOX_PACK__ = __UC_SANDBOX_DESCRIPTOR__;
function __ucSandboxCreateApi() {
  const descriptor = __UC_SANDBOX_PACK__;
  const dbName = 'unread-city-sandbox-v1';
  let manifest = null, enabled = false, hydrating = true, generation = 0, queue = Promise.resolve();
  let restoration;
  let assets = new Map();
  const listeners = new Set();
  const emit = () => { generation++; for (const fn of listeners) { try { fn(); } catch (error) { console.error(error); } } };
  const serial = fn => { const result = queue.then(fn); queue = result.catch(() => {}); return result; };
  async function readManifest(bytes) {
    if (bytes.byteLength !== descriptor.manifestBytes || await __ucLiteSha256(bytes) !== descriptor.sha) throw Error('请选择与本卡匹配的立体沙盘素材包');
    const value = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(__ucLocalBuffer(bytes)));
    if (value.schema !== 'unread-city-sandbox-v1' || value.assets.length !== descriptor.entries) throw Error('素材清单不完整');
    return value;
  }
  function activate(candidate, active) {
    manifest = candidate;
    enabled = active;
    assets = new Map(candidate?.assets.map(row => [row.id, row]));
    hydrating = false;
    emit();
  }
  return {
    status: () => ({ installed: !!manifest, enabled: !!manifest && enabled, hydrating, generation, pack: descriptor.sha }),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    install(file, report = () => {}) { return serial(async () => {
      let phase = '读取目录';
      try {
        const entries = await __ucLiteZipEntries(file, descriptor.entries, {
          maxZipBytes: descriptor.maxZipBytes, maxEntries: descriptor.entries + 1,
          maxEntryBytes: Math.max(descriptor.manifestBytes, descriptor.maxEntryBytes), deflate: true,
        });
        const index = entries.get('manifest.json');
        if (!index || index.unpacked !== descriptor.manifestBytes) throw Error('立体沙盘清单缺失');
        phase = '解压并校验清单';
        const bytes = await __ucLiteZipRead(file, index);
        const candidate = await readManifest(bytes);
        phase = '打开素材库';
        const db = await __ucLiteDb(dbName);
        try {
          let completed = 0;
          for (const row of candidate.assets) {
            const entry = entries.get(row.path);
            if (!entry || entry.unpacked !== row.bytes) throw Error('立体沙盘素材不完整');
            phase = '解压第 ' + (completed+1) + '/' + candidate.assets.length + ' 项';
            const data = await __ucLiteZipRead(file, entry);
            phase = '校验第 ' + (completed+1) + '/' + candidate.assets.length + ' 项';
            if (await __ucLiteSha256(data) !== row.sha256) throw Error('立体沙盘素材校验失败');
            phase = '保存第 ' + (completed+1) + '/' + candidate.assets.length + ' 项';
            await __ucHostSave(db,row,data);
            report(`正在安装 ${++completed}/${candidate.assets.length}`);
          }
          phase = '保存素材清单';
          await __ucLitePut(db, 'meta', 'ready', {sha:descriptor.sha, bytes:__ucLocalBuffer(bytes), enabled:true});
          activate(candidate, true);
        } finally { db.close(); }
      } catch(error) { throw Error(phase + ' · ' + __ucInstallDetail(error)); }
    }); },
    restore() { return restoration ??= serial(async () => {
      if (!hydrating) return;
      let db, candidate = null, active = false;
      try {
        db = await __ucLiteDb(dbName);
        const ready = await __ucLiteRead(db, 'meta', 'ready');
        if (ready?.sha === descriptor.sha) {
          candidate = await readManifest(ready.bytes);
          active = ready.enabled === true;
        }
      } catch (error) { console.warn('[UnreadCity Sandbox]', error); }
      finally { db?.close(); activate(candidate, active); }
    }); },
    setEnabled(value) { return serial(async () => {
      if (!manifest) return;
      const db = await __ucLiteDb(dbName);
      try {
        const ready = await __ucLiteRead(db, 'meta', 'ready');
        if (!ready || ready.sha !== descriptor.sha) throw Error('请重新安装立体沙盘素材包');
        await __ucLitePut(db, 'meta', 'ready', {...ready, enabled: value === true});
        enabled = value === true; emit();
      } finally { db.close(); }
    }); },
    remove() { return serial(async () => {
      const db = await __ucLiteDb(dbName);
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(['assets','meta'], 'readwrite');
          tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error || Error('移除失败'));
          tx.objectStore('assets').clear(); tx.objectStore('meta').clear();
        });
        activate(null, false);
      } finally { db.close(); }
    }); },
    async getAsset(id) {
      const revision = generation;
      const row = enabled && assets.get(id);
      if (!row) throw Error('立体沙盘未启用');
      const db = await __ucLiteDb(dbName);
      try {
        const blob = await __ucHostLoad(db,row,'立体沙盘');
        if (revision !== generation || !enabled) throw Error('立体沙盘已切换');
        return blob;
      } finally { db.close(); }
    },
  };
}
globalThis.__UC_SANDBOX__ = __ucSandboxCreateApi();
