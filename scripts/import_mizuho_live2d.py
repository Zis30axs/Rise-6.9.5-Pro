"""Append the source-exact Our Notes Mizuho still model and losslessly repack.
The Haneoka ZIP is data only. Uses libdeflate IF available for better DEFLATE
packing; model resources are never transcoded, regenerated, or removed.
"""
from __future__ import annotations
import argparse, ctypes as c, ctypes.util, hashlib, json, pathlib, tempfile, zipfile, zlib
from collections import Counter
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE_SHA='c0e33686cd4203c7f45c42f1864560c77b973d7405731bb735b7086341c6bb37'
PERSON='toyokawa-mizuho'
MODEL='sub_mizuho_casual_spring_01_still'
LIMIT=84_200_000 # includes all reading fonts and actual 3D sandbox in 100 MB.
def sha(data):return hashlib.sha256(data).hexdigest()
def encode(v):return (json.dumps(v,ensure_ascii=True,sort_keys=True,separators=(',',':'))+'\n').encode()
class TightDeflate:
    """Scope a standard raw DEFLATE compressor to this ZIP writer only."""
    def __enter__(self):
        name=ctypes.util.find_library('deflate')
        if not name:raise RuntimeError('libdeflate required to preserve every existing model under the extras budget')
        self.lib=c.CDLL(name)
        self.lib.libdeflate_alloc_compressor.argtypes=[c.c_int]
        self.lib.libdeflate_alloc_compressor.restype=c.c_void_p
        self.lib.libdeflate_deflate_compress_bound.argtypes=[c.c_void_p,c.c_size_t]
        self.lib.libdeflate_deflate_compress_bound.restype=c.c_size_t
        self.lib.libdeflate_deflate_compress.argtypes=[c.c_void_p,c.c_void_p,c.c_size_t,c.c_void_p,c.c_size_t]
        self.lib.libdeflate_deflate_compress.restype=c.c_size_t
        self.lib.libdeflate_free_compressor.argtypes=[c.c_void_p]
        self.ptr=self.lib.libdeflate_alloc_compressor(12)
        if not self.ptr:raise RuntimeError('libdeflate could not allocate compressor')
        self.original=zipfile._get_compressor
        def factory(method,level=None):
            if method!=zipfile.ZIP_DEFLATED:return self.original(method,level)
            outer=self
            class Compressor:
                def __init__(self):self.buffer=bytearray()
                def compress(self,data):self.buffer.extend(data);return b''
                def flush(self):
                    data=bytes(self.buffer);self.buffer.clear()
                    z=zlib.compress(data,9)[2:-4]
                    out=c.create_string_buffer(outer.lib.libdeflate_deflate_compress_bound(outer.ptr,len(data)))
                    count=outer.lib.libdeflate_deflate_compress(outer.ptr,data,len(data),out,len(out))
                    return out.raw[:count] if count and count<len(z) else z
            return Compressor()
        zipfile._get_compressor=factory
        return self
    def __exit__(self,*_):
        zipfile._get_compressor=self.original
        self.lib.libdeflate_free_compressor(self.ptr)
def run(source,output,limit):
    if sha(source.read_bytes())!=SOURCE_SHA:raise ValueError('Unexpected source ZIP bytes')
    archive=output/'unread-city-live2d.zip'
    payload={}
    with zipfile.ZipFile(archive) as old:
        raw=old.read('manifest.json')
        if sha(raw)!=json.loads((output/'pack.json').read_bytes())['sha']:raise ValueError('Existing manifest mismatch')
        manifest=json.loads(raw)
        for row in manifest['assets']:
            data=old.read(row['path'])
            if len(data)!=row['bytes'] or sha(data)!=row['sha256']:raise ValueError('Existing asset mismatch')
            payload[row['sha256']]=(data,row['mime'])
    models=[r for r in manifest['models'] if r['person']!=PERSON]
    if len(models)!=137:raise ValueError('Expected existing 137-outfit wardrobe')
    files={}
    with zipfile.ZipFile(source) as z:
        names=set(z.namelist())
        if len(names)!=len(z.namelist()):raise ValueError('Duplicate source paths')
        def add(ref,kind):
            if not isinstance(ref,str) or not ref or pathlib.PurePosixPath(ref).is_absolute() or '..' in pathlib.PurePosixPath(ref).parts or '\\' in ref or ':' in ref or ref not in names:raise ValueError('Invalid model reference')
            if z.getinfo(ref).file_size>16_000_000:raise ValueError('Oversized model resource')
            data=z.read(ref)
            if kind=='moc3' and not data.startswith(b'MOC3'):raise ValueError('Not a MOC3')
            if kind=='png' and not data.startswith(b'\x89PNG\r\n\x1a\n'):raise ValueError('Not PNG')
            if kind.endswith('.json'):json.loads(data)
            key=sha(data);mime='image/png' if kind=='png' else 'application/json' if kind.endswith('.json') else 'application/octet-stream'
            payload[key]=(data,mime);name=key+'.'+kind;files[name]=dict(sha256=key,bytes=len(data),mime=mime);return name
        config=json.loads(z.read(MODEL+'.model3.json'));r=config['FileReferences']
        definition=dict(format='cubism4',model=add(r['Moc'],'moc3'),textures=[add(x,'png') for x in r['Textures']],motions={},expressions=[],groups=config['Groups'])
        if r.get('Physics'):definition['physics']=add(r['Physics'],'physics3.json')
        for key,rows in r.get('Motions',{}).items():
            definition['motions'][key.removeprefix('mtn_').removesuffix('_C')]=[dict(file=add(x['File'],'motion3.json')) for x in rows]
        for row in r.get('Expressions',[]):definition['expressions'].append(dict(name=row['Name'],file=add(row['File'],'exp3.json')))
    assert list(definition['motions'])==['idle01'] and not definition['expressions'],'Unexpected source content'
    raw=encode(dict(definition=definition,files=files));h=sha(raw);payload[h]=(raw,'application/json')
    models.append(dict(id='toyokawa-mizuho-casual_spring_01_still',person=PERSON,label='春季常服',description='春季常服',tags=['casual'],definitionSha=h,bundledSoyo=False))
    used=set()
    for m in models:
        if m['bundledSoyo']:continue
        h=m['definitionSha'];used.add(h);used.update(f['sha256'] for f in json.loads(payload[h][0])['files'].values())
    assets=[dict(path='assets/'+h,sha256=h,bytes=len(payload[h][0]),mime=payload[h][1]) for h in sorted(used)]
    raw=encode(dict(schema=manifest['schema'],models=models,assets=assets))
    counts=dict(sorted(Counter(m['person'] for m in models).items()))
    with tempfile.TemporaryDirectory(dir=output) as temp:
        tmp=pathlib.Path(temp)
        with TightDeflate(),zipfile.ZipFile(tmp/archive.name,'w',allowZip64=False) as z:
            for name,data in [('manifest.json',raw)]+[(r['path'],payload[r['sha256']][0]) for r in assets]:
                info=zipfile.ZipInfo(name,(2026,11,9,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16;z.writestr(info,data,compresslevel=9)
        size=(tmp/archive.name).stat().st_size
        if size>limit:raise ValueError(f'ZIP size {size:,} exceeds verified budget {limit:,}')
        descriptor=dict(sha=sha(raw),entries=len(assets),manifestBytes=len(raw),maxZipBytes=size+1024,maxEntryBytes=max(r['bytes'] for r in assets),unpackedBytes=sum(r['bytes'] for r in assets),counts=counts)
        (tmp/'manifest.json').write_bytes(raw);(tmp/'pack.json').write_bytes(encode(descriptor))
        report=json.loads((output/'residents-import.json').read_bytes())
        report['sources']=[r for r in report['sources'] if r['person']!=PERSON]+[dict(person=PERSON,repo='https://live2d.haneoka.org/',model=MODEL,archiveSha256=SOURCE_SHA,textureMaxSide=2048)]
        report['newModels']=[r for r in report['newModels'] if r['person']!=PERSON]+[models[-1]]
        report.update(zipBytes=size,counts=counts)
        (tmp/'residents-import.json').write_bytes(encode(report))
        for name in (archive.name,'manifest.json','pack.json','residents-import.json'):(tmp/name).replace(output/name)
        print(json.dumps({'models':len(models),'people':len(counts),'zipBytes':size,'assets':len(assets),'definition':models[-1]['definitionSha']},ensure_ascii=False))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path,default=ROOT/'assets/live2d-ensemble');p.add_argument('--limit',type=int,default=LIMIT);a=p.parse_args();run(a.source,a.output,a.limit)
