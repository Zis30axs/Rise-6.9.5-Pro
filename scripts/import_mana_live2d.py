"""Append Mana's original data-only Cubism 2 stage model to the existing wardrobe."""
from __future__ import annotations
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PIN = '5da138eee99d87854181e78cc75fd9394894b5dc'
MODEL = '018_sumimi'
PERSON = 'sumimi-mana'
LABEL = 'sumimi 演出服'
DESCRIPTION = '白色压褶上衣、黑色腰带与短裙，配金色链饰。'

def digest(data): return hashlib.sha256(data).hexdigest()
def encode(value): return (json.dumps(value,ensure_ascii=True,sort_keys=True,separators=(',',':'))+'\n').encode()

def run(repo: Path, output: Path):
    repo = repo.resolve()
    def git(*args): return subprocess.check_output(['git','-C',str(repo),*args])
    if git('rev-parse','HEAD').decode().strip() != PIN:
        raise ValueError('Wrong pinned source revision')
    subprocess.run(['git','-C',str(repo),'diff','--exit-code','HEAD','--','assets/model'],check=True)
    tree = (repo/'assets/model').resolve()
    folder = tree/MODEL
    tracked = set(git('ls-tree','-rz','--name-only','HEAD','assets/model').decode().split('\0'))
    archive = output/'unread-city-live2d.zip'
    payloads = {}
    with zipfile.ZipFile(archive) as old:
        raw = old.read('manifest.json')
        if digest(raw) != json.loads((output/'pack.json').read_bytes())['sha']:
            raise ValueError('Existing pack descriptor mismatch')
        manifest = json.loads(raw)
        if manifest['schema'] != 'unread-city-live2d-v1':
            raise ValueError('Existing pack schema mismatch')
        for row in manifest['assets']:
            data = old.read(row['path'])
            if len(data) != row['bytes'] or digest(data) != row['sha256']:
                raise ValueError('Existing pack resource mismatch')
            payloads[row['sha256']] = (data,row['mime'])
    models = [m for m in manifest['models'] if m['person'] != PERSON]
    if len(models) != 124:
        raise ValueError('Expected complete 124-outfit wardrobe before adding Mana')
    def add(data,mime):
        sha = digest(data)
        if sha in payloads and payloads[sha][1] != mime: raise ValueError('Conflicting MIME')
        payloads[sha] = (data,mime)
        return sha
    files = {}
    references = {}
    def source(ref):
        if not isinstance(ref,str) or not ref or any(c in ref for c in ('\\',':','\0')):
            raise ValueError('Invalid reference')
        target = (folder/ref).resolve()
        if not target.is_relative_to(tree) or target.relative_to(repo).as_posix() not in tracked:
            raise ValueError('Reference outside tracked model tree: '+ref)
        if target.stat().st_size > 16_000_000: raise ValueError('Oversized resource')
        return target.read_bytes()
    def resource(ref,kind):
        data = source(ref)
        if kind=='moc' and not data.startswith(b'moc\x0b'): raise ValueError('Expected Cubism 2 MOC')
        if kind=='png' and not data.startswith(b'\x89PNG\r\n\x1a\n'): raise ValueError('Expected PNG')
        if kind.endswith('json'): json.loads(data)
        mime='image/png' if kind=='png' else 'application/json' if kind.endswith('json') else 'application/octet-stream'
        sha=add(data,mime);name=sha+'.'+kind
        files[name]=dict(sha256=sha,bytes=len(data),mime=mime)
        references[ref]=name
        return name
    config=json.loads(source('index.json'))
    definition=dict(model=resource(config['model'],'moc'),textures=[resource(ref,'png') for ref in config['textures']],motions={},expressions=[])
    if not definition['textures']: raise ValueError('Missing textures')
    if config.get('physics'): definition['physics']=resource(config['physics'],'physics.json')
    for group,motions in config.get('motions',{}).items():
        definition['motions'][group]=[{'file':resource(m['file'],'mtn')} for m in motions]
    for e in config.get('expressions',[]):
        # Upstream uniquely prefixes Mana's expression names. Keep the bytes,
        # but expose the normal name to the existing emotion selector.
        definition['expressions'].append({'name':e['name'].removeprefix('mana_'),'file':resource(e['file'],'exp.json')})
    if isinstance(config.get('layout'),dict):
        definition['layout']={k:v for k,v in config['layout'].items() if k in ('center_x','center_y','width','height','x','y') and isinstance(v,(int,float))}
    sha=add(encode(dict(definition=definition,files=files)),'application/json')
    models.append(dict(id=MODEL,person=PERSON,label=LABEL,description=DESCRIPTION,tags=['performance'],definitionSha=sha,bundledSoyo=False))
    used=set()
    for m in models:
        if m['bundledSoyo']: continue
        d=m['definitionSha'];used.add(d)
        used.update(r['sha256'] for r in json.loads(payloads[d][0])['files'].values())
    entries=[dict(path='assets/'+s,sha256=s,bytes=len(payloads[s][0]),mime=payloads[s][1]) for s in sorted(used)]
    raw=encode(dict(schema=manifest['schema'],assets=entries,models=models))
    counts=dict(sorted(Counter(m['person'] for m in models).items()))
    with tempfile.TemporaryDirectory(dir=output) as temp:
        tmp=Path(temp)/archive.name
        with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9,allowZip64=False) as z:
            for name,data in [('manifest.json',raw)]+[(r['path'],payloads[r['sha256']][0]) for r in entries]:
                info=zipfile.ZipInfo(name,(2026,11,9,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16
                z.writestr(info,data,compresslevel=9)
        size=tmp.stat().st_size
        if size>85_000_000: raise ValueError('Live2D pack exceeds conservative extras budget')
        desc=dict(sha=digest(raw),entries=len(entries),manifestBytes=len(raw),maxZipBytes=size+1024,maxEntryBytes=max(r['bytes'] for r in entries),unpackedBytes=sum(r['bytes'] for r in entries),counts=counts)
        (Path(temp)/'pack.json').write_bytes(encode(desc))
        (Path(temp)/'manifest.json').write_bytes(raw)
        for name in (archive.name,'pack.json','manifest.json'): (Path(temp)/name).replace(output/name)
    print(json.dumps(dict(models=len(models),counts=counts,zipBytes=size,manaDefinition=sha,motions=len(definition['motions']),expressions=len(definition['expressions']),source=PIN),ensure_ascii=False))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('--output',type=Path,default=ROOT/'assets/live2d-ensemble')
    args=parser.parse_args()
    run(args.source,args.output)
