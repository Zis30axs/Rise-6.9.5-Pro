"""Verify every normalized reference and byte in the independent optional ZIP."""
from pathlib import Path
import hashlib, json, zipfile
ROOT=Path(__file__).resolve().parents[1]
def verify():
    folder=ROOT/'assets/live2d-ensemble'
    descriptor=json.loads((folder/'pack.json').read_bytes())
    with zipfile.ZipFile(folder/'unread-city-live2d.zip') as archive:
        raw=archive.read('manifest.json')
        assert hashlib.sha256(raw).hexdigest()==descriptor['sha']
        manifest=json.loads(raw)
        assert len(archive.namelist())==len(set(archive.namelist()))==len(manifest['assets'])+1
        assets={row['sha256']:row for row in manifest['assets']}
        for sha,row in assets.items():
            data=archive.read(row['path'])
            assert len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==sha
        core_reused=0
        for model in manifest['models']:
            if model['bundledSoyo']:
                assert model['person']=='soyo' and model['id']=='039_school_winter-2023'
                core_reused+=1
                continue
            payload=json.loads(archive.read('assets/'+model['definitionSha']))
            definition=payload['definition'];files=payload['files']
            refs=[definition['model'],*definition['textures']]
            if definition.get('physics'): refs.append(definition['physics'])
            if definition.get('pose'): refs.append(definition['pose'])
            refs += [r['file'] for r in definition['expressions']]
            refs += [r['file'] for group in definition['motions'].values() for r in group]
            for ref in refs:
                assert '/' not in ref and '\\' not in ref and ':' not in ref
                row=files[ref];assert row['sha256'] in assets
                assert row['bytes']==assets[row['sha256']]['bytes']
            assert archive.read('assets/'+files[definition['model']]['sha256']).startswith(b'MOC3' if definition.get('format')=='cubism4' else b'moc\x0b')
            for texture in definition['textures']:
                image=archive.read('assets/'+files[texture]['sha256'])
                assert image.startswith(b'\x89PNG\r\n\x1a\n') or (image.startswith(b'RIFF') and image[8:12]==b'WEBP')
        from collections import Counter
        counts = dict(Counter(model['person'] for model in manifest['models']))
        assert counts == descriptor['counts']
        upgraded=folder/'ournotes-upgrade.json'
        if upgraded.exists():
            report=json.loads(upgraded.read_bytes())
            assert counts==report['counts']
            assert core_reused==0
            main={'soyo','anon','tomori','raana','taki','sakiko','mutsumi','uika','umiri','nyamu'}
            for person in main:
                selected=[model for model in manifest['models'] if model['person']==person]
                assert selected and all(model['id'].startswith('ournotes-') for model in selected)
                assert any('casual' in model['tags'] for model in selected)
            for person in ['toyokawa-kiyoaki','toyokawa-mizuho','toyokawa-sadaharu','mori-minami','tsuzuki-shifune']:
                selected=[model for model in manifest['models'] if model['person']==person]
                assert selected
                for model in selected:
                    definition=json.loads(archive.read('assets/'+model['definitionSha']))['definition']
                    assert definition['format']=='cubism4' and len(definition['motions'])==1 and not definition['expressions']
            assert counts['sumimi-mana']==2
            assert any(model['id']=='018_sumimi' for model in manifest['models'])
        else:
            assert core_reused==1
            assert sum(counts.get(k,0) for k in ['soyo','anon','tomori','raana','taki','sakiko','mutsumi','uika','umiri','nyamu'])==94
            assert counts.get('sumimi-mana')==1
        assert len({model['id'] for model in manifest['models']}) == len(manifest['models'])
        pp = {k:v for k,v in counts.items() if k.startswith('poppin-')}
        if pp:
            assert pp == dict.fromkeys(['poppin-kasumi','poppin-tae','poppin-rimi','poppin-saya','poppin-arisa'],6)
    report={'models':len(manifest['models']),'assets':len(assets),'coreReused':core_reused,'allReferencesAndHashes':'passed'}
    print(json.dumps(report))
    return report
if __name__=='__main__':verify()
