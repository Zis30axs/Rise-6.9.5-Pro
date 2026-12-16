import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {zipSync} from 'fflate';

const loader = readFileSync(new URL('../scripts/lite_asset_loader.js', import.meta.url), 'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const row = (bytes, mime) => ({sha256:sha(bytes), bytes:bytes.length, mime, path:'assets/' + sha(bytes)});

function fixture() {
  // Non-ASCII prefix, multiple base64 chunks and a padded final chunk.
  const raster = Buffer.alloc(32768, 41);
  const prefix = '<svg><title>头像</title><image href="data:image/webp;base64,';
  const suffix = '"/></svg>';
  const original = Buffer.from(prefix + raster.toString('base64') + suffix);
  const image = row(raster, 'image/webp');
  const svg = {...row(original, 'image/svg+xml'), svgImage:image.sha256, svgOffset:Buffer.byteLength(prefix)};
  const entries = [svg, image]; // Source appears after the dependent SVG.
  const manifest = Buffer.from(JSON.stringify({schema:'unread-city-lite-assets-v1',assets:entries}));
  const members = {'manifest.json':manifest, [svg.path]:[Buffer.from(prefix + suffix), {level:0}], [image.path]:raster};
  const scope = {Blob, crypto, TextEncoder, TextDecoder, DecompressionStream, btoa};
  runInNewContext(loader.replace('__UC_LITE_ASSET_LIST__','[]').replace('__UC_LITE_PACK_DIGEST__','"test"'),scope);
  const cache = new Map();
  scope.__ucLiteDb = async () => ({close() {}});
  scope.__ucLitePut = async (_, store, key, value) => cache.set(key, value);
  const pack = {entries, sha:sha(manifest)};
  const install = () => scope.__ucPackImport(new Blob([zipSync(members)]),pack,()=>{});
  return {install, cache, members, svg, image, original, pack};
}

test('mixed STORE and DEFLATE entries restore the original self-contained SVG', async () => {
  const {install, cache, svg, original, pack} = fixture();
  await install();
  assert.equal(cache.get('ready'),pack.sha);
  assert.deepEqual(Buffer.from(await cache.get(svg.sha256).arrayBuffer()),original);
});

test('the importer refuses missing, truncated or changed shared images before activation', async () => {
  for (const replacement of [null, Buffer.alloc(10), Buffer.alloc(32768, 42)]) {
    const {install, cache, members, image, pack} = fixture();
    if (replacement) members[image.path] = replacement;
    else delete members[image.path];
    await assert.rejects(install,/文件数|长度|校验/);
    assert.notEqual(cache.get('ready'),pack.sha);
  }
});

test('a matching list with a different SVG offset cannot pass the UI-only update check', async () => {
  const {install, members, cache} = fixture();
  const manifest = JSON.parse(members['manifest.json']);
  manifest.assets[0].svgOffset++;
  members['manifest.json'] = Buffer.from(JSON.stringify(manifest));
  await assert.rejects(install,/版本不匹配/);
  assert.equal(cache.size,0);
});
