"""Extend the existing optional wardrobe ZIP using the pinned local PPP checkout.
Never executes source code. The original 94 models are preserved.
"""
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
PIN = '463d0f2d4816dc2a51f571713266307695690067'
PEOPLE = {'014':'poppin-kasumi','038':'poppin-tae','031':'poppin-rimi',
          '034':'poppin-saya','003':'poppin-arisa'}
OUTFITS = {
    'casual-2023': ('常服', ['casual']),
    'casual_summer-2023': ('夏季便服', ['casual','summer']),
    'casual_winter-2023': ('冬季便服', ['casual','warm']),
    'school_summer-2023': ('夏季校服', ['school','summer']),
    'school_winter-2023': ('冬季校服', ['school','warm']),
    'live_default': ('乐队演出服', ['performance']),
}
def digest(data):
    return hashlib.sha256(data).hexdigest()
def encode(obj):
    return (json.dumps(obj, ensure_ascii=True, sort_keys=True, separators=(',',':'))+'\n').encode()
def git(repo, *args):
    return subprocess.check_output(['git','-C',str(repo),*args])
def run(repo, output):
    repo = repo.resolve()
    if git(repo,'rev-parse','HEAD').decode().strip() != PIN:
        raise ValueError('Unexpected source revision; checkout '+PIN)
    subprocess.run(['git','-C',str(repo),'diff','--exit-code','HEAD','--','assets/model'],check=True)
    tracked = set(git(repo,'ls-tree','-rz','--name-only','HEAD','assets/model').decode().split('\0'))
    model_tree = (repo/'assets/model').resolve()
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
    models = [m for m in manifest['models'] if not m['person'].startswith('poppin-')]
    if len(models) != 94:
        raise ValueError('Expected original 94 outfits')
    def add(data,mime):
        sha = digest(data)
        if sha in payloads and payloads[sha][1] != mime:
            raise ValueError('Conflicting MIME')
        payloads[sha] = (data,mime)
        return sha
    for prefix, person in PEOPLE.items():
        for suffix, (label,tags) in OUTFITS.items():
            folder = model_tree/(prefix+'_'+suffix)
            files = {}
            def source(ref):
                if not isinstance(ref,str) or not ref or any(c in ref for c in ('\\',':','\0')):
                    raise ValueError('Invalid reference')
                target = (folder/ref).resolve()
                if not target.is_relative_to(model_tree) or target.relative_to(repo).as_posix() not in tracked:
                    raise ValueError('Reference outside tracked model tree: '+ref)
                if target.stat().st_size > 16_000_000:
                    raise ValueError('Oversized resource')
                return target.read_bytes()
            config = json.loads(source('index.json'))
            def resource(ref,kind):
                data = source(ref)
                if kind == 'moc' and not data.startswith(b'moc\x0b'):
                    raise ValueError('Expected Cubism 2 MOC')
                if kind == 'png' and not data.startswith(b'\x89PNG\r\n\x1a\n'):
                    raise ValueError('Expected PNG')
                if kind.endswith('json'):
                    json.loads(data)
                mime = 'image/png' if kind=='png' else 'application/json' if kind.endswith('json') else 'application/octet-stream'
                sha = add(data,mime)
                name = sha+'.'+kind
                files[name] = dict(sha256=sha,bytes=len(data),mime=mime)
                return name
            definition = dict(model=resource(config['model'],'moc'),
                              textures=[resource(ref,'png') for ref in config['textures']],
                              motions={},expressions=[])
            if not definition['textures']:
                raise ValueError('Missing textures')
            if config.get('physics'):
                definition['physics'] = resource(config['physics'],'physics.json')
            for group,motions in config.get('motions',{}).items():
                for m in motions:
                    try:
                        file = resource(m['file'],'mtn')
                    except (ValueError,OSError) as error:
                        print('Optional motion omitted:', folder.name, m.get('file'), error)
                        continue
                    definition['motions'].setdefault(group,[]).append({'file':file})
            for e in config.get('expressions',[]):
                try:
                    definition['expressions'].append({'name':e['name'],'file':resource(e['file'],'exp.json')})
                except (ValueError,OSError) as error:
                    print('Optional expression omitted:',folder.name,e.get('file'),error)
            if isinstance(config.get('layout'),dict):
                definition['layout'] = {k:v for k,v in config['layout'].items()
                    if k in ('center_x','center_y','width','height','x','y') and isinstance(v,(int,float))}
            sha = add(encode(dict(definition=definition,files=files)), 'application/json')
            models.append(dict(id='pp_'+folder.name,person=person,label=label,description=label,
                               tags=tags,definitionSha=sha,bundledSoyo=False))
    used = set()
    for model in models:
        if model['bundledSoyo']:
            continue
        sha = model['definitionSha']
        used.add(sha)
        used.update(row['sha256'] for row in json.loads(payloads[sha][0])['files'].values())
    entries = [dict(path='assets/'+sha,sha256=sha,bytes=len(payloads[sha][0]),mime=payloads[sha][1]) for sha in sorted(used)]
    raw = encode(dict(schema='unread-city-live2d-v1',assets=entries,models=models))
    counts = dict(sorted(Counter(m['person'] for m in models).items()))
    with tempfile.TemporaryDirectory(dir=output) as temp:
        tmp = Path(temp)/archive.name
        with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9,allowZip64=False) as z:
            for name,data in [('manifest.json',raw)]+[(row['path'],payloads[row['sha256']][0]) for row in entries]:
                info = zipfile.ZipInfo(name,(2026,11,9,0,0,0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                z.writestr(info,data,compresslevel=9)
        size = tmp.stat().st_size
        # Reserve 15 MB for the existing optional sandbox and ZIP overhead.
        if size > 85_000_000:
            raise ValueError(f'Live2D pack exceeds conservative extras budget: {size}')
        descriptor = dict(sha=digest(raw),entries=len(entries),manifestBytes=len(raw),
                          maxZipBytes=size+1024,maxEntryBytes=max(r['bytes'] for r in entries),
                          unpackedBytes=sum(r['bytes'] for r in entries),counts=counts)
        (Path(temp)/'pack.json').write_bytes(encode(descriptor))
        (Path(temp)/'manifest.json').write_bytes(raw)
        for name in (archive.name,'pack.json','manifest.json'):
            (Path(temp)/name).replace(output/name)
    print(json.dumps(dict(models=len(models),counts=counts,zipBytes=size,source=PIN),ensure_ascii=False))
if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path,help='Local checkout of dsh-live2d-poppinparty at the pinned revision')
    p.add_argument('--output',type=Path,default=ROOT/'assets/live2d-ensemble')
    a=p.parse_args()
    run(a.source,a.output)
