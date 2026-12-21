import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import screen from '../../assets/fonts/reading/screen.woff2?inline';
import screenMore from '../../assets/fonts/reading/screen-more.woff2?inline';
import serif from '../../assets/fonts/reading/serif.woff2?inline';
import serifMore from '../../assets/fonts/reading/serif-more.woff2?inline';
import names from '../../assets/fonts/reading/names.woff2?inline';
import pen from '../../assets/fonts/reading/pen.woff2?inline';
import sans from '../../assets/fonts/reading/sans.woff2?inline';
import type { ReadingPreferences } from './reading-preferences';

const sources = { screen, 'screen-more': screenMore, serif, 'serif-more': serifMore, names, pen, sans };
type FaceKey = keyof typeof sources;
type Supplement = {
  install(file: File): Promise<void>;
  restore(): Promise<void>;
  subscribe(listener: (fonts: Partial<Record<FaceKey, Blob>>) => void): () => void;
};
const supplement = (globalThis as typeof globalThis & { __UC_FONT_PACK__?: Supplement }).__UC_FONT_PACK__;
const maxBytes = 40 * 1024 * 1024;

// Store the validated file alone, outside the story, localStorage and exported preferences.
type LocalFont = { name: string; bytes: ArrayBuffer };
async function localFile(change?: LocalFont | null): Promise<LocalFont | undefined> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('unread-city.reader.font.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('fonts');
    request.onerror = request.onblocked = () => reject(Error('storage'));
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<LocalFont | undefined>((resolve, reject) => {
      const tx = db.transaction('fonts', change === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('fonts');
      const request = change === undefined ? store.get('user') : change ? store.put(change, 'user') : store.delete('user');
      tx.oncomplete = () => resolve(change === undefined ? request.result : undefined);
      tx.onabort = tx.onerror = () => reject(Error('storage'));
    });
  } finally { db.close(); }
}

export function useReadingFonts(element: Ref<HTMLElement | undefined>, prefs: Ref<ReadingPreferences>) {
  const busy = ref(false);
  const message = ref('');
  const fileName = ref('');
  const needsPack = ref(!!supplement);
  const supported = ref(true);
  const faces = new Set<FontFace>();
  const urls: string[] = [];
  let doc: Document;
  let host: Window & typeof globalThis;
  let active: FontFace | undefined;
  let unsubscribe: (() => void) | undefined;
  let disposed = false;
  let restored = false;
  let revision = 0;

  // Register on the document displaying the ShadowRoot, not the helper iframe.
  // URL sources are decoded by the browser only when CSS actually requests a face.
  function register(key: FaceKey, url: string) {
    if (!url || url === 'data:application/octet-stream;base64,') return;
    try {
      const face = new host.FontFace('UC-' + key, 'url(' + JSON.stringify(url) + ') format("woff2")', {
        weight: key === 'names' ? '600' : '400', display: 'swap',
      });
      doc.fonts.add(face);
      faces.add(face);
    } catch { /* A missing face falls through to the device font stack. */ }
  }
  async function decode(data: LocalFont) {
    if (!data.bytes?.byteLength || data.bytes.byteLength > maxBytes || typeof data.name !== 'string') throw Error();
    const face = new host.FontFace('UC-local', data.bytes);
    return await face.load();
  }
  function swap(face?: FontFace, name = '') {
    if (active) doc.fonts.delete(active);
    if (face) doc.fonts.add(face);
    active = face;
    fileName.value = name;
  }
  async function restoreLocal() {
    if (restored || !host || !supported.value || prefs.value.mode !== 'custom') return;
    restored = true;
    const ticket = ++revision;
    try {
      const data = await localFile();
      if (!data || disposed || ticket !== revision) return;
      const face = await decode(data);
      if (!disposed && ticket === revision) swap(face, data.name);
    } catch {
      if (!disposed && ticket === revision) message.value = '暂时无法读取已存字体，可以重新导入。';
    }
  }
  watch(() => prefs.value.mode, restoreLocal);
  onMounted(() => {
    doc = element.value!.ownerDocument;
    host = doc.defaultView!;
    if (!host?.FontFace || !doc.fonts?.add) { supported.value = false; return; }
    for (const key of Object.keys(sources) as FaceKey[]) register(key, sources[key]);
    unsubscribe = supplement?.subscribe(blobs => {
      if (disposed) return;
      for (const key of Object.keys(blobs) as FaceKey[]) {
        const url = host.URL.createObjectURL(blobs[key]!);
        urls.push(url);
        register(key, url);
      }
      needsPack.value = false;
    });
    void supplement?.restore().catch(() => {});
    void restoreLocal();
  });
  onBeforeUnmount(() => {
    disposed = true;
    unsubscribe?.();
    for (const face of faces) doc?.fonts?.delete(face);
    if (active) doc.fonts.delete(active);
    for (const url of urls) host.URL.revokeObjectURL(url);
  });

  async function selectFile(event: Event, pack = false) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || busy.value || !supported.value) return;
    busy.value = true;
    message.value = '';
    try {
      if (pack) {
        await supplement!.install(file);
        message.value = '阅读字库已补全。';
        return;
      }
      if (!/\.(ttf|otf|woff2)$/i.test(file.name) || !file.size || file.size > maxBytes) {
        message.value = '请选择 40 MiB 以内的 TTF、OTF 或 WOFF2 字体。';
        return;
      }
      const data = { name: file.name, bytes: await file.arrayBuffer() };
      const face = await decode(data);
      if (disposed) return;
      ++revision;
      restored = true;
      swap(face, data.name);
      // Replacing a file must not undo an independent choice for the other voice.
      if (prefs.value.narration !== 'local' && prefs.value.dialogue !== 'local') {
        prefs.value.narration = prefs.value.dialogue = 'local';
      }
      prefs.value.mode = 'custom';
      try { await localFile(data); }
      catch { message.value = '字体已启用，设备无法保存，仅本次有效。'; }
    } catch {
      message.value = pack ? '无法补全字库，请检查附属素材包版本和可用空间。' : '无法读取这个字体，已保留原来的字样。';
    } finally { busy.value = false; }
  }
  async function removeFile() {
    if (busy.value) return;
    busy.value = true;
    ++revision;
    try {
      await localFile(null);
      message.value = '';
    } catch { message.value = '本次已停用，设备上的字体未能删除。'; }
    if (!disposed) {
      swap();
      if (prefs.value.narration === 'local') prefs.value.narration = 'serif';
      if (prefs.value.dialogue === 'local') prefs.value.dialogue = 'screen';
    }
    busy.value = false;
  }
  return { busy, message, needsPack, fileName, supported, selectFile, removeFile };
}
