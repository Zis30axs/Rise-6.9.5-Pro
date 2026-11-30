// Build the same local Vue screen used by the card, with an isolated synthetic save.
import {build} from 'vite';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)), out=new URL('../outputs/native-xitter-qa/',import.meta.url);
const result=await build({root,configFile:root+'/vite.config.ts',build:{write:false,lib:{entry:root+'/tests/e2e/xitter-fixture.js',formats:['iife'],name:'NativeXitterQA'}}});
const chunk=(Array.isArray(result)?result[0]:result).output.find(i=>i.type==='chunk');if(!chunk)throw Error('Missing preview bundle');
const css=(await Promise.all(['handset','network'].map(name=>readFile(new URL(`../src/frontend/phone/${name}.css`,import.meta.url),'utf8')))).join('\n');await mkdir(out,{recursive:true});
await writeFile(new URL('index.html',out),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Xitter</title><style>${css}\nbody{margin:0}#app{position:relative;margin:auto;width:min(100%,440px);height:100dvh}</style><main id="app" class="handset"></main><script src="data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}"></script></html>`);
