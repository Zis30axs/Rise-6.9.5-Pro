/* Runs in the card realm. Slice each stored member directly from disk on mobile.
   Each existing installer still authenticates its manifest and every asset. */
globalThis.__UC_INSTALL_EXTRAS__ = async function(file, report) {
  const maxBytes = 100_000_000;
  if (file.size < 22 || file.size > maxBytes) throw Error('请选择 100 MB 以内的附属素材 ZIP');
  const live = {name: 'Live2D 衣橱', path: 'unread-city-live2d.zip', api: globalThis.__UC_LIVE2D__};
  const sandbox = {name: '立体沙盘', path: 'unread-city-sandbox.zip', api: globalThis.__UC_SANDBOX__};
  const packs = [live, sandbox];
  async function layout(source) {
    const tail = new DataView(__ucLocalBuffer(await source.slice(-65557).arrayBuffer()));
    return __ucLiteZipDirectory(source, tail);
  }
  async function manifestSha(source, count) {
    const entries = await __ucLiteZipEntries(source, count - 1, {
      maxZipBytes: maxBytes, maxEntries: 4096, maxEntryBytes: maxBytes, deflate: true,
    });
    const index = entries.get('manifest.json');
    if (!index || index.unpacked > 2_000_000) throw Error('没有找到附属素材清单');
    return __ucLiteSha256(await __ucLiteZipRead(source, index));
  }
  const {count} = await layout(file);
  const fonts = globalThis.__UC_FONT_PACK__;
  const withFonts = fonts && count === packs.length + fonts.paths.length;
  if (count !== packs.length && !withFonts) {
    // Allow the two original single-pack downloads in the same picker.
    const sha = await manifestSha(file, count);
    const pack = packs.find(item => item.api.status().pack === sha);
    if (!pack) throw Error('请选择本卡的附属素材包');
    await pack.api.install(file, message => report(pack.name + ' · ' + message));
    return;
  }
  const entries = await __ucLiteZipEntries(file, count - 1, {
    maxZipBytes: maxBytes, maxEntries: count,
    allowedNames: [...packs.map(pack => pack.path), ...(withFonts ? fonts.paths : [])],
  });
  // Validate both inner directories and manifests before activating either component.
  for (const pack of packs) {
    pack.source = await __ucLiteZipSlice(file, entries.get(pack.path));
    const directory = await layout(pack.source);
    if (await manifestSha(pack.source, directory.count) !== pack.api.status().pack) {
      throw Error(pack.name + '与本卡版本不匹配');
    }
  }
  if (withFonts) {
    report('正在安装阅读字体…');
    await fonts.install(file, entries);
  }
  for (const pack of packs) {
    await pack.api.restore?.();
    if (pack.api.status().installed) continue; // Preserve previously installed components and their on/off choices.
    try {
      await pack.api.install(pack.source, message => report(pack.name + ' · ' + message));
    } catch (error) {
      throw Error(pack.name + '安装未完成：' + (error?.message || '请重新选择整合包'));
    }
  }
};
