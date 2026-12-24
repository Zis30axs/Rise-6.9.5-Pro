"""Import verified Our Notes model-data ZIPs and retain non-replaced wardrobe assets."""
from __future__ import annotations
import argparse, json, pathlib, tempfile, zipfile
from collections import Counter
from import_bandori_residents_live2d import prepare, sha, encode
from import_mizuho_live2d import TightDeflate
ROOT=pathlib.Path(__file__).resolve().parents[1]
MAIN=('tomori','anon','raana','soyo','taki','uika','mutsumi','umiri','nyamu','sakiko')
SUB={'mana':'sumimi-mana','kiyotsugu':'toyokawa-kiyoaki','minami':'mori-minami','sadaharu':'toyokawa-sadaharu','shifune':'tsuzuki-shifune','mizuho':'toyokawa-mizuho'}
def run(sources,output,limit):
    pins=json.loads((sources/'sources.json').read_bytes())
    archive=output/'unread-city-live2d.zip'
    with zipfile.ZipFile(archive) as old:
        manifest=json.loads(old.read('manifest.json'))
        if sha(old.read('manifest.json'))!=json.loads((output/'pack.json').read_bytes())['sha']:raise ValueError('Manifest mismatch')
        payload={}
        for row in manifest['assets']:
            data=old.read(row['path'])
            if sha(data)!=row['sha256']:raise ValueError('Invalid asset')
            payload[row['sha256']]=(data,row['mime'])
    models=[m for m in manifest['models'] if m['person'] not in MAIN and not m['id'].startswith('ournotes-')]
    new=[]
    for stem,meta in sorted(pins.items()):
        path=sources/(stem+'.zip')
        if sha(path.read_bytes())!=meta['sha256']:raise ValueError('Source mismatch: '+stem)
        prefix,folder=stem.split('_',1)
        if prefix=='sub':
            name,folder=folder.split('_',1)
            person=SUB[name]
            if person=='toyokawa-mizuho':continue # native-resolution original already installed
        else:person=MAIN[int(prefix)-1]
        with zipfile.ZipFile(path) as z:
            names=set(z.namelist())
            if len(names)!=len(z.namelist()):raise ValueError('Duplicate archive entry')
            def read(ref):
                p=pathlib.PurePosixPath(ref)
                if p.is_absolute() or '..' in p.parts or ':' in ref or '\\' in ref or ref not in names:raise ValueError('Invalid ref '+ref)
                if z.getinfo(ref).file_size>32_000_000:raise ValueError('Oversized data')
                return z.read(ref)
            configs=[n for n in names if n.endswith('.model3.json')]
            if len(configs)!=1:raise ValueError('Expected one model')
            config=json.loads(read(configs[0]))
            model,parts=prepare(folder,person,prefix,config,read)
            model['id']='ournotes-'+model['id']
            if 'suits' in folder:model.update(label='正装',description='正装',tags=['formal'])
            elif 'sweat' in folder:model.update(label='运动休闲服',description='运动休闲服',tags=['casual'])
            elif 'casual_spring' in folder:model.update(label='春季常服',description='春季常服',tags=['casual'])
            models.append(model);new.append(model);payload.update(parts)
            print('Prepared',model['id'],sum(len(v[0]) for v in parts.values()),flush=True)
    used=set()
    for model in models:
        if model['bundledSoyo']:continue
        h=model['definitionSha'];used.add(h);used.update(r['sha256'] for r in json.loads(payload[h][0])['files'].values())
    assets=[dict(path='assets/'+h,sha256=h,bytes=len(payload[h][0]),mime=payload[h][1]) for h in sorted(used)]
    raw=encode(dict(schema=manifest['schema'],models=models,assets=assets))
    counts=dict(sorted(Counter(m['person'] for m in models).items()))
    with tempfile.TemporaryDirectory(dir=output) as tmpname:
        tmp=pathlib.Path(tmpname)
        with TightDeflate(),zipfile.ZipFile(tmp/archive.name,'w',allowZip64=False) as z:
            for name,data in [('manifest.json',raw)]+[(r['path'],payload[r['sha256']][0]) for r in assets]:
                info=zipfile.ZipInfo(name,(2026,11,9,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16;z.writestr(info,data,compresslevel=9)
        size=(tmp/archive.name).stat().st_size
        print('Final ZIP',size,'models',len(models),'people',len(counts),flush=True)
        if size>limit:raise ValueError(f'ZIP {size:,} exceeds {limit:,}')
        descriptor=dict(sha=sha(raw),entries=len(assets),manifestBytes=len(raw),maxZipBytes=size+1024,maxEntryBytes=max(r['bytes'] for r in assets),unpackedBytes=sum(r['bytes'] for r in assets),counts=counts)
        (tmp/'manifest.json').write_bytes(raw);(tmp/'pack.json').write_bytes(encode(descriptor))
        (tmp/'ournotes-upgrade.json').write_bytes(encode(dict(source='https://live2d.haneoka.org/',pins=pins,modernTextureMaxSide=1536,newModels=new,counts=counts,zipBytes=size)))
        for name in (archive.name,'manifest.json','pack.json','ournotes-upgrade.json'):(tmp/name).replace(output/name)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('sources',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path,default=ROOT/'assets/live2d-ensemble');p.add_argument('--limit',type=int,default=99_990_000);a=p.parse_args();run(a.sources,a.output,a.limit)
