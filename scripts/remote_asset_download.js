/* Generated cards provide immutable release/mirror URLs and archive sizes.
   These calls only fetch pack data, then use the same manifest verifier as local ZIPs. */
(() => {
  const offers = Object.freeze(__UC_REMOTE_OFFERS__);
  const byteLimit = 100_000_000;

  function assertMirror(url) {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw Error('素材下载地址无效。');
    }
    return parsed.href;
  }

  async function download(kind, report = () => {}, signal) {
    const pack = Object.hasOwn(offers, kind) ? offers[kind] : undefined;
    if (!pack?.mirrorUrl || !Number.isSafeInteger(pack.bytes) || pack.bytes < 22 || pack.bytes > byteLimit) {
      throw Error('未配置可直接下载的素材地址。');
    }
    const url = assertMirror(pack.mirrorUrl);
    const controller = new AbortController();
    let stalled = false;
    let timer;
    const rearm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { stalled = true; controller.abort(); }, 45_000);
    };
    const cancel = () => controller.abort();
    if (signal?.aborted) throw Error('已取消下载。');
    signal?.addEventListener('abort', cancel, { once: true });
    rearm();
    let reader;
    let complete = false;
    try {
      report('正在连接素材下载…');
      const response = await fetch(url, {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
        redirect: 'error', mode: 'cors', cache: 'no-store',
      });
      if (!response.ok || response.status !== 200 || !response.body) throw Error('素材下载未完成，请重试或导入 ZIP。');
      const size = response.headers.get('content-length');
      if (size !== null && Number(size) !== pack.bytes) throw Error('ZIP 大小与本卡版本不符。');
      reader = response.body.getReader();
      const chunks = [];
      let total = 0, lastPercent = -1;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        rearm();
        total += value.byteLength;
        if (total > pack.bytes) throw Error('ZIP 大小与本卡版本不符。');
        chunks.push(value);
        const percent = Math.floor(total * 100 / pack.bytes);
        if (percent !== lastPercent) {
          lastPercent = percent;
          report('正在下载素材 ' + percent + '%');
        }
      }
      if (total !== pack.bytes) throw Error('素材文件没有下载完整。');
      complete = true;
      return new File(chunks, pack.filename, { type: 'application/zip' });
    } catch (error) {
      if (signal?.aborted) throw Error('已取消下载。');
      if (stalled) throw Error('素材下载超时，请重试或导入 ZIP。');
      if (error?.name === 'TypeError') throw Error('无法直接下载素材，请在浏览器下载后导入 ZIP。');
      throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      if (reader && !complete) {
        void reader.cancel().catch(() => {});
        controller.abort();
      }
      reader?.releaseLock();
    }
  }

  for (const pack of Object.values(offers)) Object.freeze(pack);
  globalThis.__UC_REMOTE_ASSETS__ = Object.freeze({ offers, download });
})();
