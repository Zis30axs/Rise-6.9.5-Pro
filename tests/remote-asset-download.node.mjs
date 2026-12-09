import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const src = readFileSync(new URL('../scripts/remote_asset_download.js', import.meta.url), 'utf8');
const offer = {filename:'pack.zip', bytes:24, mirrorUrl:'https://assets.example.test/release/pack.zip',
  releaseUrl:'https://github.com/example/works/releases/download/r1/pack.zip'};
function init(offers, fetch) {
  const scope = { URL, fetch, File, AbortController, setTimeout, clearTimeout };
  runInNewContext(src.replace('__UC_REMOTE_OFFERS__', JSON.stringify(offers)),scope);
  return scope.__UC_REMOTE_ASSETS__;
}

test('startup is offline; click requests exactly the selected standalone archive without cookies or redirects', async () => {
  const calls = [];
  const bytes = Uint8Array.from({length:24}, (_,i)=>i);
  const api = init({core:offer,live2d:{...offer,mirrorUrl:'https://assets.example.test/release/live2d.zip'}}, async (url,options) => {
    calls.push({url,options});
    return new Response(bytes,{headers:{'content-length':'24'}});
  });
  assert.equal(calls.length,0);
  const msg = [];
  const file = await api.download('live2d', text=>msg.push(text));
  assert.equal(file.name,'pack.zip');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://assets.example.test/release/live2d.zip');
  assert.equal(calls[0].options.credentials,'omit');
  assert.equal(calls[0].options.redirect,'error');
  assert.equal(calls[0].options.mode,'cors');
  assert.equal(calls[0].options.referrerPolicy,'no-referrer');
  assert.match(msg.at(-1),/100%/);
});

test('missing mirror / unknown keys and non-HTTPS sources are rejected without a request', async () => {
  const api = init({core: {...offer,mirrorUrl:undefined}, sandbox:{...offer,mirrorUrl:'http://assets.example.test/pack.zip'}},()=>assert.fail());
  await assert.rejects(api.download('core'),/未配置/);
  await assert.rejects(api.download('toString'),/未配置/);
  await assert.rejects(api.download('sandbox'),/地址无效/);
});

test('rejected HTTP, truncated stream, wrong length and streamed overflow never return an installable File', async () => {
  for (const [response,reason] of [
    [new Response('not found',{status:404}),/下载未完成/],
    [new Response(new Uint8Array(23)),/没有下载完整/],
    [new Response(new Uint8Array(25)),/大小/],
    [new Response(new Uint8Array(24),{headers:{'content-length':'25'}}),/大小/],
  ]) {
    await assert.rejects(init({core:offer},()=>response).download('core'),reason);
  }
});
test('cancellation aborts fetch and no install begins', async () => {
  const cancel = new AbortController();
  let propagated = false;
  const api = init({core:offer}, (_url,{signal}) => new Promise((_resolve,reject)=>{
    signal.addEventListener('abort',()=>{propagated=true;reject(new DOMException('aborted','AbortError'));});
  }));
  const pending = api.download('core',undefined,cancel.signal);
  cancel.abort();
  await assert.rejects(pending,/已取消/);
  assert.equal(propagated,true);
});

test('browser cross-origin denial gets a ZIP fallback instruction', async () => {
  const api = init({core:offer}, runInNewContext('() => { throw new TypeError("Failed to fetch"); }'));
  await assert.rejects(api.download('core'),/浏览器下载后导入 ZIP/);
});
