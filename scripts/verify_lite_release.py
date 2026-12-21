#!/usr/bin/env python3
"""Fail-closed audit of Lite PNG plus its matching, data-only offline asset archive.

Read the same final bytes as the installer, including deduplicated map portraits.
"""
from __future__ import annotations
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
from build_card import ROOT, IMMERSIVE_SCRIPT_ID
from card_codec import extract_card
from build_lite_release import PNG_LIMIT
from lite_archive import read_core_asset
from reading_fonts import reading_fonts
from build_extras_pack import EXTRAS_NAME, LIVE2D_SOURCE, MAX_EXTRAS_BYTES
from build_sandbox_pack import PACK_PATH, SOURCES as SANDBOX_SOURCES
from verify_downtown_art import extract_v2


def verify_talent_overlay(script: str) -> None:
    # Tavern Helper receives only the card script. An extracted Vue CSS file
    # cannot style its parent ShadowRoot, even when the DOM tests find buttons.
    required = {
        '[data-talent-native]': ('position:absolute', 'z-index:12000', 'pointer-events:auto'),
        '.tn-body': ('overflow:auto',),
        '.tn-star': ('position:absolute',),
    }
    for selector, declarations in required.items():
        rule = re.search(re.escape(selector) + r'\s*\{([^{}]*)\}', script)
        actual = set(''.join(rule.group(1).split()).split(';')) if rule else set()
        if not actual.issuperset(declarations):
            raise ValueError('Lite PNG 缺少天赋树内嵌样式：' + selector)


def verify() -> dict:
    lite = ROOT / 'dist/immersive-shell-lite.js'
    card = ROOT / 'dist/unread-city-lite-tauri.png'
    normal = ROOT / 'dist/unread-city-lite.png'
    archive = ROOT / 'dist/unread-city-lite-assets.zip'
    report = json.loads((ROOT / 'dist/lite-assets-report.json').read_text('utf-8'))
    if card.stat().st_size >= PNG_LIMIT:
        raise ValueError(f'Lite PNG too large: {card.stat().st_size} >= {PNG_LIMIT}')
    parsed = extract_v2(card.read_bytes())
    if parsed != extract_card(normal.read_bytes()):
        raise ValueError('Compressed Lite differs from canonical Lite card')
    data = parsed['data']
    scripts = [x for x in data['extensions']['tavern_helper']['scripts'] if x.get('id') == IMMERSIVE_SCRIPT_ID]
    if len(scripts) != 1 or scripts[0]['content'] != lite.read_text('utf-8'):
        raise ValueError('Lite script differs from the built Lite IIFE')
    verify_talent_overlay(scripts[0]['content'])
    if data['extensions']['unread_city']['immersive']['bundle'] != 'lite-offline-zip-v1':
        raise ValueError('Lite card has incorrect metadata')
    if not any('丰川祥子' in x.get('name','') for x in data['character_book']['entries']):
        raise ValueError('Sakiko worldbook missing')
    source_art = json.loads((ROOT / 'integration/downtown-art/manifest.json').read_text('utf-8'))
    approved = source_art['assets']
    if not isinstance(approved, list) or not approved:
        raise ValueError('市区立绘清单为空')
    art_root = ROOT / 'assets/downtown-art'
    art_files = []
    for item in approved:
        path = art_root / item['path']
        if not path.is_file():
            raise ValueError('市区立绘清单缺少文件：' + str(item.get('path')))
        art_files.append(path)
    approved_count = len(art_files)
    with ZipFile(archive) as zip_file:
        manifest = json.loads(zip_file.read('manifest.json'))
        assets = manifest['assets']
        if len(assets) != report['assets'] or len(zip_file.infolist()) != len(assets) + 1:
            raise ValueError('ZIP asset count does not match report')
        if set(zip_file.namelist()) != {'manifest.json', *(x['path'] for x in assets)}:
            raise ValueError('ZIP entries mismatch')
        svg_payloads = set()
        for asset in assets:
            raw = read_core_asset(zip_file, asset)
            if asset['mime'] == 'image/svg+xml':
                svg_payloads.add(raw)
        for avatar in sorted((ROOT / 'assets/map-avatars').glob('*.svg')):
            if avatar.read_bytes() not in svg_payloads:
                raise ValueError('Lite ZIP 缺少地图 SVG 头像：' + avatar.name)
        sandbox_files = {hashlib.sha256((ROOT / path).read_bytes()).hexdigest() for path, _ in SANDBOX_SOURCES.values()}
        if sandbox_files & {asset['sha256'] for asset in assets}:
            raise ValueError('立体沙盘素材混进了主素材包')
        with ZipFile(PACK_PATH) as sandbox:
            sandbox_rows = json.loads(sandbox.read('manifest.json'))['assets']
            if {row['id'] for row in sandbox_rows} != set(SANDBOX_SOURCES):
                raise ValueError('立体沙盘素材包的内容与登记不一致')
            if any(sandbox.getinfo(row['path']).file_size != row['bytes'] for row in sandbox_rows):
                raise ValueError('立体沙盘素材包长度不正确')
        if PACK_PATH.stat().st_size != report['sandboxPackBytes'] or report['sandboxPackSha256'] not in scripts[0]['content']:
            raise ValueError('立体沙盘素材包与本次角色卡不匹配')
        zip_sizes = Counter(asset['bytes'] for asset in assets)
        missing_sizes = Counter(path.stat().st_size for path in art_files) - zip_sizes
        if missing_sizes:
            raise ValueError('市区立绘没有按清单数量进入素材包')
    extras = archive.with_name(EXTRAS_NAME)
    if extras.stat().st_size > MAX_EXTRAS_BYTES or extras.stat().st_size != report['extrasPackBytes']:
        raise ValueError('附属整合包大小不正确')
    with ZipFile(extras) as combined:
        members = [LIVE2D_SOURCE, PACK_PATH]
        fonts = report.get('fontExtras', [])
        if sorted(combined.namelist()) != sorted([p.name for p in members] + [row['path'] for row in fonts]):
            raise ValueError('附属整合包目录不正确')
        for path in members:
            if combined.getinfo(path.name).compress_type != 0 or combined.read(path.name) != path.read_bytes():
                raise ValueError('附属素材与原包不一致：' + path.name)
        expected = reading_fonts()
        core_fonts = {row['sha256'] for row in assets if row['mime'] == 'font/woff2'}
        seen = set(core_fonts)
        for row in fonts:
            raw = combined.read(row['path'])
            sha = hashlib.sha256(raw).hexdigest()
            if (sha in seen or sha != row['sha256'] or sha not in expected or expected[sha][0] != row['key']
                    or row['path'] != 'fonts/' + row['key'] + '.woff2' or len(raw) != row['bytes']
                    or combined.getinfo(row['path']).compress_type != 0):
                raise ValueError('附属字库与本卡不匹配')
            seen.add(sha)
        if seen != set(expected):
            raise ValueError('离线阅读字库不完整')
    packs = data['extensions']['unread_city']['immersive'].get('assetPacks')
    expected_packs = [
        {'id': 'lite-assets', 'archive': 'unread-city-lite-assets.zip', 'required': True},
        {'id': 'extras', 'archive': 'unread-city-extras.zip', 'required': False},
    ]
    if packs != expected_packs:
        raise ValueError('Lite 角色卡素材包登记不正确')
    return {'status': 'passed-build-only-not-tested-on-iphone',
            'sha256Verification': 'not-required',
            'liteCardBytes': card.stat().st_size,
            'liteBundleBytes': lite.stat().st_size, 'zipBytes': archive.stat().st_size,
            'externalAssets': report['assets'],
            'approvedNewArtExternalized': approved_count, 'offline': True,
            'physicalDeviceTested': False,
            'sandboxArchive': PACK_PATH.name, 'sandboxPackBytes': PACK_PATH.stat().st_size,
            'sandboxInCoreZip': False, 'extrasArchive': EXTRAS_NAME, 'extrasPackBytes': extras.stat().st_size}

if __name__ == '__main__':
    result = verify()
    (ROOT / 'dist/lite-verification.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False))
