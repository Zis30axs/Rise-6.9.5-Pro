"""Append selected models from pinned DSH Git trees and verified BANDORI-PET data archives.
No upstream code, audio or network access. Keeps existing model bytes intact.
Cubism 5 atlases are limited to 1536px for mobile GPU memory and package size.
Requires zstandard and Pillow for PET extraction and lossless texture storage.
"""
from __future__ import annotations
import argparse, hashlib, io, json, pathlib, re, subprocess, tarfile, tempfile, zipfile
from collections import Counter
import zlib
from PIL import Image
import zstandard
ROOT=pathlib.Path(__file__).resolve().parents[1]
PINS={
 'hhw':('880be40fc1f06e0a317aa10e5830a0a2d5723749',{'015':('bang-kokoro','kokoro')}),
 'morfonica':('cdef09188bd51d13b6423f49665082cf2e37db6b',{'019':('bang-mashiro','mashiro'),'025':('bang-nanami','nanami')}),
 'pastelpalettes':('56c4ed0ceb7b4e1cd93fe7cfad422e432f336e09',{'005':('bang-aya','aya')}),
 'afterglow':('108e8a811c08baecf3193f93cd5f926896dbe0f5',{'010':('bang-himari','himari')}),
 'roselia':('57da53a60df8f55de0245f7898c3dc0c9021dd55',{'047':('bang-yukina','yukina')}),
 'ras':('5edb32768bbd8b7af538ad33fb5fc158eea010fb',{'017':('bang-rokka','lock')}),
}
PET={
 'asuka':('toyama-asuka','bc7f1be58610f4668b25b1017d2999f13cb5a4df1e43fab4c1dd718fb61aa70a',['casual-2023','school_summer-2023','school_winter-2023']),
 'arale':('bang-arale','eb1f83ee3b9a5d28e447219db861c937fe46356ce1dbdbb6c168251c41dc6360',['casual_spring_01_twintails','school_winter_jhs','live_01','casual_spring_01_hairdown']),
 'nonoka':('bang-nonoka','45129cb4b9d97752b639a117e16cb475a4676b3f600ce48a1bbf3bedd122a77b',['casual_spring_01','school_winter_jhs','live_01']),
 'viola':('bang-viola','9fc20bc1921f86a7591ee0202967ff1e67b0ce3b2e29b149dff260d321dbf31f',['casual_spring_01','school_winter_hs']),
}
# Covers the actual sandbox (10.16MB), all 5.59MB reading fonts and ZIP metadata.
LIMIT=84_100_000
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(v):return (json.dumps(v,ensure_ascii=True,sort_keys=True,separators=(',',':'))+'\n').encode()
def costume_label(name):
 if 'school' in name:return ('夏季校服' if 'summer' in name else '冬季校服',['school','summer' if 'summer' in name else 'warm'])
 if 'live' in name:return ('演出服',['performance'])
 if 'summer' in name:return ('夏季常服',['casual','summer'])
 if 'hairdown' in name:return ('春季常服（散发）',['casual'])
 if 'twintails' in name:return ('春季常服（双马尾）',['casual'])
 return ('常服',['casual'])
def normalize(name,prefix,modern=False):
 name=name.removeprefix(prefix+'_')
 if modern: name=name.removeprefix('exp_').removeprefix('mtn_').removesuffix('_C')
 return name
def prepare(folder,person,prefix,config,read):
 files={};payload={}
 def resource(ref,kind):
  data=read(ref)
  if kind=='moc' and not data.startswith(b'moc\x0b'):raise ValueError('not Cubism 2')
  if kind=='moc3' and not data.startswith(b'MOC3'):raise ValueError('not Cubism 3+')
  if kind=='png':
   if not data.startswith(b'\x89PNG\r\n\x1a\n'):raise ValueError('not PNG')
   # The three modern models have 2048-pixel atlases; proportional 1536px
   # mobile atlases preserve UVs. Keep legacy models at their original size.
   im=Image.open(io.BytesIO(data)).convert('RGBA')
   resized=modern and max(im.size)>1536
   if resized:
    im.thumbnail((1536,1536),Image.Resampling.LANCZOS)
   out=io.BytesIO();im.save(out,'WEBP',lossless=True,method=3,exact=True)
   webp=out.getvalue()
   if Image.open(io.BytesIO(webp)).convert('RGBA').tobytes()==im.tobytes() and (resized or len(webp)<len(data)):data,kind=webp,'webp'
   elif resized:
    out=io.BytesIO();im.save(out,'PNG');data=out.getvalue()
  if kind.endswith('json'):json.loads(data)
  mime={'png':'image/png','webp':'image/webp'}.get(kind,'application/json' if kind.endswith('json') else 'application/octet-stream')
  h=sha(data);key=h+'.'+kind
  payload[h]=(data,mime);files[key]=dict(sha256=h,bytes=len(data),mime=mime)
  return key
 modern='FileReferences' in config
 if modern:
  refs=config['FileReferences']
  definition=dict(format='cubism4',model=resource(refs['Moc'],'moc3'),textures=[resource(x,'png') for x in refs['Textures']],motions={},expressions=[])
  if refs.get('Physics'):definition['physics']=resource(refs['Physics'],'physics3.json')
  if refs.get('Pose'):definition['pose']=resource(refs['Pose'],'pose3.json')
  if config.get('Groups'):definition['groups']=[g for g in config['Groups'] if g.get('Target')=='Parameter' and g.get('Name') in ('EyeBlink','LipSync')]
  for k,rows in refs.get('Motions',{}).items():
   definition['motions'][normalize(k,prefix,True)]=[{'file':resource(r['File'],'motion3.json')} for r in rows]
  for row in refs.get('Expressions',[]):
   definition['expressions'].append({'name':normalize(row['Name'],prefix,True),'file':resource(row['File'],'exp3.json')})
 else:
  definition=dict(model=resource(config['model'],'moc'),textures=[resource(x,'png') for x in config['textures']],motions={},expressions=[])
  if config.get('physics'):definition['physics']=resource(config['physics'],'physics.json')
  for k,rows in config.get('motions',{}).items():definition['motions'][k]=[{'file':resource(r['file'],'mtn')} for r in rows]
  expressions={}
  for row in config.get('expressions',[]):
   try:expressions.setdefault(normalize(row['name'],prefix),resource(row['file'],'exp.json'))
   except FileNotFoundError:continue
  definition['expressions']=[dict(name=k,file=v) for k,v in expressions.items()]
  if isinstance(config.get('layout'),dict):definition['layout']={k:v for k,v in config['layout'].items() if k in ('center_x','center_y','width','height','x','y') and isinstance(v,(int,float))}
 if not definition['textures']:raise ValueError('No textures')
 raw=encode(dict(definition=definition,files=files));h=sha(raw);payload[h]=(raw,'application/json')
 label,tags=costume_label(folder)
 model=dict(id=person+'-'+folder,person=person,label=label,description=label,tags=tags,definitionSha=h,bundledSoyo=False)
 return model,payload
def run(root,output,limit):
 source_rows=[]
 buckets={}
 for repo,(pin,people) in PINS.items():
  path=root/repo
  def git(*args):return subprocess.check_output(['git','-C',str(path),*args])
  if git('rev-parse','HEAD').decode().strip()!=pin:raise ValueError('wrong pin '+repo)
  subprocess.run(['git','-C',str(path),'diff','--exit-code','HEAD','--','assets/model'],check=True)
  tracked=set(git('ls-tree','-rz','--name-only','HEAD','assets/model').decode().split('\0'))
  tree=path/'assets/model'
  for num,(person,prefix) in people.items():
   items=[]
   # Select exactly the same three candidates even from a full upstream checkout.
   selected=[]
   for category in (('casual_summer-2023','casual-2023','casual'),('school_summer-2023','school_summer_s2','school_summer'),('live_r_2023','live_default')):
    for costume in category:
     candidate=tree/(num+'_'+costume)
     if (candidate/'index.json').relative_to(path).as_posix() in tracked:
      selected.append(candidate)
      break
   for d in selected:
    if not (d/'index.json').is_file():raise ValueError('Check out '+d.relative_to(path).as_posix())
    name=d.name[4:]
    def read(ref):
     if not isinstance(ref,str) or not ref or ':' in ref or '\\' in ref:raise ValueError('invalid ref')
     dest=(d/ref).resolve()
     if not dest.is_relative_to(tree.resolve()) or dest.relative_to(path.resolve()).as_posix() not in tracked:raise ValueError('untracked ref '+ref)
     if dest.stat().st_size>16_000_000:raise ValueError('resource too large')
     return dest.read_bytes()
    try:items.append(prepare(name,person,prefix,json.loads(read('index.json')),read))
    except (ValueError,OSError,KeyError) as e:print('SKIP',person,name,e)
   buckets[person]=sorted(items,key=lambda r:({'casual':0,'school':1,'performance':2}.get(r[0]['tags'][0],3),r[0]['id']))
   source_rows.append(dict(person=person,repo='https://github.com/U1s1-king/dsh-live2d-'+repo,revision=pin))
 for prefix,(person,digest,folders) in PET.items():
  path=root/(prefix+'.zst')
  if sha(path.read_bytes())!=digest:raise ValueError('wrong PET archive hash '+prefix)
  entries={}
  with path.open('rb') as file,zstandard.ZstdDecompressor().stream_reader(file) as stream,tarfile.open(fileobj=stream,mode='r|') as archive:
   for m in archive:
    p=pathlib.PurePosixPath(m.name)
    if p.parts and p.parts[0] in folders and m.isfile() and not p.is_absolute() and '..' not in p.parts and m.size<=16_000_000:
     entries[p.as_posix()]=archive.extractfile(m).read()
  items=[]
  for name in folders:
   configs=[k for k in entries if k.startswith(name+'/') and (k.endswith('.model3.json') or k==name+'/model.json')]
   if len(configs)!=1:continue
   config=json.loads(entries[configs[0]])
   def read(ref):
    p=pathlib.PurePosixPath(ref)
    if not ref or p.is_absolute() or '..' in p.parts or ':' in ref or '\\' in ref:raise ValueError('invalid PET ref')
    key=(pathlib.PurePosixPath(name)/p).as_posix()
    if key not in entries:raise FileNotFoundError(key)
    return entries[key]
   try:items.append(prepare(name,person,prefix,config,read))
   except (ValueError,OSError,KeyError) as e:print('SKIP',person,name,e)
  buckets[person]=items
  source_rows.append(dict(person=person,repo='https://modelscope.cn/datasets/HELPMEEADICE/BanG-Dream-Live2D',archive=prefix+'.zst',sha256=digest))
 archive=output/'unread-city-live2d.zip'
 payloads={}
 with zipfile.ZipFile(archive) as old:
  raw=old.read('manifest.json');descriptor=json.loads((output/'pack.json').read_bytes())
  if sha(raw)!=descriptor['sha']:raise ValueError('existing manifest mismatch')
  manifest=json.loads(raw)
  models=[m for m in manifest['models'] if m['person'] not in buckets]
  for row in manifest['assets']:
   data=old.read(row['path'])
   if len(data)!=row['bytes'] or sha(data)!=row['sha256']:raise ValueError('existing resource mismatch')
   payloads[row['sha256']]=(data,row['mime'])
 if len(models)!=125:raise ValueError('existing 125 models required')
 used=set()
 for m in models:
  if m['bundledSoyo']:continue
  key=m['definitionSha'];used.add(key);used.update(r['sha256'] for r in json.loads(payloads[key][0])['files'].values())
 payloads={k:v for k,v in payloads.items() if k in used}
 def compressed_size(data):return len(zlib.compress(data,9))-6+210  # include ZIP local/central headers
 estimate=sum(compressed_size(v[0]) for v in payloads.values())+220_000
 def add(candidate,required=False):
  nonlocal estimate
  m,new=candidate;delta=sum(compressed_size(v[0]) for k,v in new.items() if k not in payloads)+160
  if estimate+delta>limit:
   if required:raise ValueError('Budget cannot cover '+m['person']+' at '+str(estimate+delta))
   return False
  estimate+=delta;models.append(m);payloads.update(new);print('ADD',m['id'],delta,estimate,flush=True);return True
 for person,items in buckets.items():
  if not items:raise ValueError('No complete model for '+person)
  add(items[0],True)
 # Round-robin additional costumes, preserving coverage over collecting large variants.
 for i in range(1,max(map(len,buckets.values()))):
  for items in buckets.values():
   if i<len(items):add(items[i])
 assets=[dict(path='assets/'+k,sha256=k,bytes=len(v[0]),mime=v[1]) for k,v in sorted(payloads.items())]
 raw=encode(dict(schema=manifest['schema'],assets=assets,models=models))
 with tempfile.TemporaryDirectory(dir=output) as temp:
  tmp=pathlib.Path(temp)
  with zipfile.ZipFile(tmp/archive.name,'w',allowZip64=False) as z:
   for name,data in [('manifest.json',raw)]+[(r['path'],payloads[r['sha256']][0]) for r in assets]:
    info=zipfile.ZipInfo(name,(2026,11,9,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16;z.writestr(info,data,compresslevel=9)
  size=(tmp/archive.name).stat().st_size
  if size>limit:raise ValueError('Final ZIP exceeds limit')
  desc=dict(sha=sha(raw),entries=len(assets),manifestBytes=len(raw),maxZipBytes=size+1024,maxEntryBytes=max(r['bytes'] for r in assets),unpackedBytes=sum(r['bytes'] for r in assets),counts=dict(sorted(Counter(m['person'] for m in models).items())))
  (tmp/'manifest.json').write_bytes(raw);(tmp/'pack.json').write_bytes(encode(desc))
  for name in (archive.name,'manifest.json','pack.json'):(tmp/name).replace(output/name)
  report=dict(modernTextureMaxSide=1536,sources=source_rows,zipBytes=size,newModels=[m for m in models if m['person'] in buckets],counts=desc['counts'])
  (output/'residents-import.json').write_bytes(encode(report));print(json.dumps(report['counts'],ensure_ascii=False),size)
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('sources',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path,default=ROOT/'assets/live2d-ensemble');p.add_argument('--limit',type=int,default=LIMIT);a=p.parse_args();run(a.sources.resolve(),a.output.resolve(),a.limit)
