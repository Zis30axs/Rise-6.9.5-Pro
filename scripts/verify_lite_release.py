#!/usr/bin/env python3
"""Fail-closed audit of Lite PNG plus its matching, data-only offline asset archive.

Read the same final bytes as the installer, including deduplicated map portraits.
"""
from __future__ import annotations
import hashlib
import base64
import filecmp
import json
import re
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
from build_card import ROOT, IMMERSIVE_SCRIPT_ID
from card_codec import extract_card
from build_lite_release import MAX_ASSET_ZIP_BYTES, PNG_LIMIT
from lite_archive import read_core_asset
from reading_fonts import reading_fonts
from build_extras_pack import LIVE2D_SOURCE, MAX_ADDON_BYTES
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
    if any(token in scripts[0]['content'] for token in (
        '__UC_INSTALL_EXTRAS__', '__UC_SANDBOX__', '__UC_FONT_PACK__',
        '切换立体沙盘', 'unread-city-extras.zip', 'unread-city-sandbox.zip',
    )):
        raise ValueError('Lite 角色卡仍引用已移除的附属素材')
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
        zip_sizes = Counter(asset['bytes'] for asset in assets)
        missing_sizes = Counter(path.stat().st_size for path in art_files) - zip_sizes
        if missing_sizes:
            raise ValueError('市区立绘没有按清单数量进入素材包')
    addon = archive.with_name(LIVE2D_SOURCE.name)
    if not filecmp.cmp(addon, LIVE2D_SOURCE, shallow=False) or addon.stat().st_size != report['live2dPackBytes']:
        raise ValueError('Live2D 附属包与衣橱源包不同')
    if max(addon.stat().st_size, normal.stat().st_size) > MAX_ADDON_BYTES or archive.stat().st_size > MAX_ASSET_ZIP_BYTES:
        raise ValueError('发行文件超过镜像的单文件限制')
    with ZipFile(addon) as wardrobe:
        index = wardrobe.read('manifest.json')
        desc = json.loads((LIVE2D_SOURCE.parent / 'pack.json').read_text('utf-8'))
        live = json.loads(index)
        if (hashlib.sha256(index).hexdigest() != desc['sha'] or live['schema'] != 'unread-city-live2d-v1'
                or sorted(wardrobe.namelist()) != sorted(['manifest.json', *(r['path'] for r in live['assets'])])):
            raise ValueError('附属包并非本卡的独立衣橱')
    expected = reading_fonts()
    core_fonts = {r['sha256'] for r in assets if r['mime'] == 'font/woff2'}
    inline = set()
    for row in report['inlineFonts']:
        sha = row['sha256']
        key, raw = expected[sha]
        if (sha in core_fonts or sha in inline or key != row['key'] or len(raw) != row['bytes']
                or 'data:font/woff2;base64,' + base64.b64encode(raw).decode() not in scripts[0]['content']):
            raise ValueError('内嵌阅读字体与本卡不符：' + key)
        inline.add(sha)
    if core_fonts | inline != set(expected):
        raise ValueError('离线阅读字库不完整')
    packs = data['extensions']['unread_city']['immersive'].get('assetPacks')
    expected_packs = [
        {'id': 'lite-assets', 'archive': 'unread-city-lite-assets.zip', 'required': True},
        {'id': 'live2d', 'archive': 'unread-city-live2d.zip', 'required': False},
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
            'live2dArchive': addon.name, 'live2dPackBytes': addon.stat().st_size,
            'readingFontsInCore': len(core_fonts), 'readingFontsInCard': len(inline)}

if __name__ == '__main__':
    result = verify()
    (ROOT / 'dist/lite-verification.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False))
