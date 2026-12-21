/* Used only when the complete type library would exceed the core archive limit.
   The card supplies every filename, length and digest. Never execute ZIP content. */
globalThis.__UC_FONT_PACK__ = (() => {
  const rows = __UC_FONT_EXTRAS__;
  const paths = rows.map(row => row.path);
  const storageKey = rows.map(row => row.sha256).join('.');
  const database = 'unread-city-reader-pack';
  const listeners = new Set();
  let active;
  function activate(blobs) {
    if (active) return;
    active = blobs;
    for (const listener of listeners) listener(blobs);
  }
  async function restore() {
    const db = await __ucLiteDb(database);
    try {
      const blobs = await __ucLiteRead(db, 'assets', storageKey);
      if (rows.every(row => blobs?.[row.key] instanceof Blob && blobs[row.key].size === row.bytes)) activate(blobs);
    } finally { db.close(); }
  }
  async function install(file, entries) {
    if (!entries) entries = await __ucLiteZipEntries(file, paths.length + 1, {
      maxZipBytes: 100_000_000, allowedNames: ['unread-city-live2d.zip', 'unread-city-sandbox.zip', ...paths],
    });
    const blobs = {};
    for (const row of rows) {
      const entry = entries.get(row.path);
      if (!entry || entry.unpacked !== row.bytes) throw Error('请选择与本卡配套的附属素材 ZIP');
      const bytes = await __ucLiteZipRead(file, entry);
      if (await __ucLiteSha256(bytes) !== row.sha256) throw Error('字体包与本卡版本不符');
      blobs[row.key] = new Blob([__ucLocalBuffer(bytes)], {type: 'font/woff2'});
    }
    const db = await __ucLiteDb(database);
    try { await __ucLitePut(db, 'assets', storageKey, blobs); } finally { db.close(); }
    activate(blobs);
  }
  function subscribe(listener) {
    listeners.add(listener);
    if (active) listener(active);
    return () => listeners.delete(listener);
  }
  return {paths, install, restore, subscribe};
})();
