#!/usr/bin/env python3
"""Check the native handset's actual Lite card, local artwork and matched offline ZIP."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile
from build_card import ROOT, IMMERSIVE_SCRIPT_ID
from verify_downtown_art import extract_v2

APPS = ('worldmessages', 'worldshop', 'worlddelivery', 'worldcalendar', 'appie', 'worldstock', 'forum', 'music', 'law', 'code', 'econ', 'design', 'lit', 'math', 'psych', 'bio', 'twiitch', 'peek', 'settings')
OWNERS = ('soyo', 'sakiko', 'emma', 'renako')


def require_handset(bundle):
    if 'data-handset-screen' not in bundle:
        raise ValueError('Missing native handset screen')
    for token in ('UNREAD_CITY_EMBEDDED_PHONE', 'STiPhoniePanelHost', 'STiPhonieStoryHost'):
        if token in bundle:
            raise ValueError('Legacy phone runtime in release: ' + token)


def audit(card):
    bundle = (ROOT / 'dist/immersive-shell-lite.js').read_text('utf-8')
    scripts = extract_v2(card.read_bytes())['data']['extensions']['tavern_helper']['scripts']
    if [s.get('content') for s in scripts if s.get('id') == IMMERSIVE_SCRIPT_ID] != [bundle]:
        raise ValueError('Lite card does not carry exactly one matching game script')
    require_handset(bundle)
    art = ROOT / 'assets/phone-visuals'
    manifest = json.loads((art / 'manifest.json').read_text('utf-8'))['assets']
    cards = ('gpt', 'claude', 'gemini')
    for owner in OWNERS:
        for folder, keys in (('icons', APPS), ('cards', cards)):
            for key in keys:
                path = f'{owner}/{folder}/{key}.svg'
                raw = (art / path).read_bytes()
                if len(raw) != manifest[path]['bytes'] or hashlib.sha256(raw).hexdigest() != manifest[path]['sha256']:
                    raise ValueError('Phone artwork differs from source manifest: ' + path)
                if path not in bundle:
                    raise ValueError('Phone artwork key missing from final script: ' + path)
    with ZipFile(ROOT / 'dist/unread-city-lite-assets.zip') as archive:
        entries = json.loads(archive.read('manifest.json'))['assets']
        stage = json.loads((ROOT / 'assets/kaguya-live/manifest.json').read_text('utf-8'))
        if not any(e['sha256'] == stage['modelSha256'] and e['bytes'] == stage['modelBytes'] for e in entries):
            raise ValueError('Moon stage VRM missing from the offline asset pack')
        for e in entries:
            data = archive.read(e['path'])
            if len(data) != e['bytes'] or hashlib.sha256(data).hexdigest() != e['sha256'] or archive.getinfo(e['path']).compress_type != 0:
                raise ValueError('Invalid offline asset: ' + e['path'])
    return {'status':'passed-packaging-audit', 'nativeHandset':True, 'desktopIconKeys':len(APPS)*len(OWNERS), 'walletCardKeys':len(cards)*len(OWNERS), 'externalAssets':len(entries), 'physicalDeviceTested':False}


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--card',type=Path,default=ROOT/'dist/unread-city-lite-tauri.png')
    parser.add_argument('--lite',action='store_true',help=argparse.SUPPRESS)
    parser.add_argument('--report',type=Path,default=ROOT/'outputs/native-phone-visuals-audit.json')
    args=parser.parse_args(); result=audit(args.card)
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result))
