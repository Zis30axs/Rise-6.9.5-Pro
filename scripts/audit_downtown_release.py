"""Inspect a matching Lite/Tauri release without opening a player save or another repository."""
import argparse
import hashlib
import json
import zlib
from zipfile import ZipFile
from build_card import ROOT
from card_codec import read_chunks
from verify_downtown_art import extract_v2, validate_assets
from verify_lite_release import verify
from audit_phone_visuals import require_handset
from pathlib import Path


def audit(card_path: Path) -> dict:
    # Reads the built pair, confirms matching card JSON, worldbook, script and ZIP contract.
    release = verify()
    raw = card_path.read_bytes()
    plain = (ROOT/'dist/unread-city-lite.png').read_bytes()
    if extract_v2(raw) != extract_v2(plain):
        raise ValueError('Card is not from this Lite release')
    chunks = [(b'tEXt', b'chara\0' + zlib.decompress(p[7:])) if k==b'zTXt' and p.startswith(b'chara\0\0') else (k,p) for k,p in read_chunks(raw)]
    if chunks != list(read_chunks(plain)):
        raise ValueError('Tauri conversion changed another PNG chunk')
    image_kinds = {b'IHDR', b'PLTE', b'IDAT', b'tRNS', b'IEND'}
    if [(k,p) for k,p in chunks if k in image_kinds] != [(k,p) for k,p in read_chunks((ROOT/'assets/cover.png').read_bytes()) if k in image_kinds]:
        raise ValueError('Cover image changed')
    require_handset((ROOT/'dist/immersive-shell-lite.js').read_text('utf-8'))
    art = validate_assets(ROOT/'assets/downtown-art',ROOT/'integration/downtown-art/manifest.json')
    with ZipFile(ROOT/'dist/unread-city-lite-assets.zip') as archive:
        for item in art['assets']:
            raw_asset = archive.read('assets/'+item['sha256'])
            if hashlib.sha256(raw_asset).hexdigest()!=item['sha256']:
                raise ValueError('Approved image missing from the release: '+item['path'])
    return {'status':'passed-build-audit', 'card':release,'approvedArtCount':art['assetCount'], 'coverUnchanged':True,'nativeHandset':True,'physicalDeviceTested':False}


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--card',type=Path,default=ROOT/'dist/unread-city-lite-tauri.png');p.add_argument('--report',type=Path,default=ROOT/'outputs/native-downtown-packaging-audit.json');args=p.parse_args()
    report=audit(args.card);args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report))
