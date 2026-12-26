"""Import the common-clothing subset of the public Our Notes Live2D index (data only).
Usage: python scripts/import_ournotes_catalog.py catalog.json characters.json
The optional offline ZIP is deliberately unchanged. Matching source variants reuse it.
"""
from __future__ import annotations
import json, pathlib, re, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
KNOWN=dict(zip((f'{i:03}' for i in range(1,13)),('tomori','anon','raana','soyo','taki','uika','mutsumi','umiri','nyamu','sakiko','bang-arale','bang-nonoka')))
KNOWN.update(sub_mana='sumimi-mana',sub_viola='bang-viola',sub_kiyotsugu='toyokawa-kiyoaki',sub_mizuho='toyokawa-mizuho',sub_minami='mori-minami',sub_sadaharu='toyokawa-sadaharu',sub_shifune='tsuzuki-shifune')
NAMES=dict(soyo='长崎素世')
BASES={'casual_spring':'春季常服','casual_winter':'冬季常服','casual_summer':'夏季常服','school_summer_hs':'高中夏季校服','school_winter_hs':'高中冬季校服','school_summer_jhs':'初中夏季校服','school_winter_jhs':'初中冬季校服','arbeit_livehouse':'Live House 工作服','arbeit_ring':'RiNG 工作服','live':'演出服','birthday2627':'生日演出服','halloween':'万圣节服装','roomwear':'家居服','suits':'正装','sweat':'运动休闲服','tracksuit':'运动服','virtual':'虚拟形象','caretaker':'看护服','detective':'侦探服','idol':'偶像服','knight':'骑士服','princess':'公主服','servant':'侍从服','sister':'修女服'}
SUFFIX={'outer':'外套','glasses':'眼镜','hairdown':'散发','twintails':'双马尾','hat':'帽子','sunglasses':'墨镜','nose':'鼻梁眼镜','marukun':'玩偶','mask':'面具','still':'静态差分','silhouette':'剪影','low':'低模','1st':'一年级','2nd':'二年级','3rd':'三年级','01':'','02':'2'}
def costume(key,label,mode):
 child=label.startswith(('child_','jhs_')); text=re.sub(r'^child_(?:age\d+_)?|^jhs_','',label)
 base=next((b for b in sorted(BASES,key=len,reverse=True) if text==b or text.startswith(b+'_')),None)
 if base:
  rest=text[len(base):].strip('_').split('_'); tail='、'.join(SUFFIX.get(x,x) for x in rest if x and SUFFIX.get(x,x))
  name=BASES[base]+('（'+tail+'）' if tail else '')
 else: name=label
 if child:name='童年／前史 · '+name
 if mode=='live':name+=' · 舞台模型'
 tags=(['school'] if 'school' in label else ['performance'] if mode=='live' or 'live' in label or 'birthday' in label else ['work'] if 'arbeit' in label else ['formal'] if 'suits' in label else ['casual'] if any(x in label for x in ('casual','roomwear','sweat','tracksuit')) else [])
 if 'summer' in label:tags.append('summer')
 if 'winter' in label or 'outer' in label:tags.append('warm')
 return name,tags,not (child or mode=='live' or any(x in label for x in ('silhouette','soundonly','virtual','halloween','knight','detective','princess','servant','sister')))
COMMON=re.compile(r'(?:casual_(?:spring|summer|winter)_01(?:_outer|_twintails|_still)?|school_(?:summer|winter)_(?:hs|jhs)(?:_[123](?:st|nd|rd))?|live_01|roomwear_01|arbeit_(?:livehouse|ring)_01|suits_01(?:_still)?|sweat_01(?:_still)?|tracksuit_01|01_still)\Z')

def source_folder(row):
 key=row['key']; person=row['person']
 if re.match(r'^\d{3}_',key):return key.split('_',1)[1]
 prefix=next((source for source,value in KNOWN.items() if value==person),None)
 if prefix is None:prefix=person.removeprefix('ournotes-person-').replace('-','_')
 assert key.startswith(prefix+'_'),key
 return key[len(prefix)+1:]

# User-approved ordinary glasses variants of Anon only.
COMMON_EXCEPTIONS={'002_casual_spring_01_glasses','002_roomwear_01_glasses','002_school_winter_hs_1st_glasses'}

def select_common(rows):
 """One normal uniform per season; preserve ordinary still-only supporting cast."""
 selected={row['key'] for row in rows if row['key'] in COMMON_EXCEPTIONS}
 for person in dict.fromkeys(row['person'] for row in rows):
  candidates=[row for row in rows if row['person']==person and COMMON.fullmatch(source_folder(row))]
  selected.update(row['key'] for row in candidates if not source_folder(row).startswith('school_') or row['offline'])
  for season in ('summer','winter'):
   options=[row for row in candidates if source_folder(row).startswith('school_'+season+'_')]
   def rank(row):
    folder=source_folder(row);grade=re.search(r'_([123])(?:st|nd|rd)$',folder)
    return -(100 if '_hs' in folder else 0)-(int(grade.group(1)) if grade else 0),row['key']
   if options:selected.add(min(options,key=rank)['key'])
 return [row for row in rows if row['key'] in selected]

def main():
 index=json.loads(pathlib.Path(sys.argv[1]).read_bytes()); characters=json.loads(pathlib.Path(sys.argv[2]).read_bytes())['characters']
 names={}
 for c in characters:
  key=c['id'].replace('-','_');display=re.sub(r'^(?:\d{3}|sub)\s+','',c['name']); names[key]=display
 names.update(NAMES)
 rows=[]; people={}
 existing=json.loads((ROOT/'assets/live2d-ensemble/manifest.json').read_text())['models']; local={m['id'] for m in existing}
 for k,v in sorted(index.items()):
  assert re.fullmatch(r'[a-z0-9_-]+',k) and v['live2dKey']==k, k
  key=v['characterKey'];person=KNOWN.get(key,'ournotes-person-'+key.replace('_','-')); name=names.get(key,key)
  if key=='004':name='长崎素世'
  people[person]=name
  label,tags,auto=costume(k,v['label'],v['mode']);folder=k.removeprefix(key+'_');assert folder!=k
  # Exact previously ingested Our Notes model ids are retained. PET's exact
  # source variants (including Mizuho) already have usable offline resources.
  candidates=['ournotes-'+person+'-'+folder,person+'-'+folder]; old=next((c for c in candidates if c in local),None)
  rows.append(dict(key=k,id=old or 'ournotes-'+person+'-'+folder,person=person,label=label,tags=tags,auto=auto,offline=bool(old)))
 rows=select_common(rows)
 kept={row['person'] for row in rows};people={key:name for key,name in people.items() if key in kept}
 assert len({r['id'] for r in rows})==len(rows)
 result={'source':'https://haneoka.org/api/v1/live2d?server=intl','people':people,'models':rows}
 (ROOT/'src/runtime/ournotes-catalog.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
 print('Imported',len(rows),'source models',len(people),'people,',sum(r['offline'] for r in rows),'matched local models')
if __name__=='__main__': main()
