#!/usr/bin/env python3
"""Split a production IIFE into a Lite IIFE plus a verified data-only offline ZIP.

The optional 3D sandbox ships as its own ZIP (scripts/build_sandbox_pack.py). Neither the
card nor unread-city-lite-assets.zip contains its models.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

from build_extras_pack import EXTRAS_NAME, LIVE2D_SOURCE, build_extras
from remote_asset_config import remote_offers
from build_sandbox_pack import SOURCES as SANDBOX_SOURCES, build_pack as build_sandbox_pack
from reading_fonts import pack_with_fonts, reading_fonts
from lossy_webp import compact_background, compact_core_png, lossless_payload

ROOT = Path(__file__).resolve().parents[1]
# Only complete JavaScript string literals are candidates. Small icons stay inline.
DATA_URL = re.compile(
    r'(?P<quote>[\x22\x27\x60])data:(?P<mime>[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+);base64,'
    r'(?P<encoded>[A-Za-z0-9+/]{40000,}={0,2})(?P=quote)'
)
MIN_REMOVED_BYTES = 20_000_000
# Lanzou rejects files over 100 MB; keep headroom for the main asset ZIP.
MAX_ASSET_ZIP_BYTES = 99_000_000  # Keep 1 MB clear of the mirror’s 100 MB limit.
PNG_LIMIT = 25_000_000


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def externalize(source: str, bootstrap: str) -> tuple[str, bytes, bytes, dict]:
    if 'UNREAD_CITY_IMMERSIVE_BUNDLE' not in source[:512]:
        raise ValueError('Not a known production IIFE')
    assets: dict[str, tuple[str, bytes]] = {}
    # Vite emits data URLs without filenames. Only known scene art gets a second WebP pass.
    backgrounds = {digest(path.read_bytes()) for path in (ROOT / 'assets/backgrounds').rglob('*.webp')
                   if 'sources' not in path.parts}
    replacements: dict[str, str] = {}
    counts = {'pngsConvertedToWebp': 0, 'pngBytesSaved': 0, 'backgroundsCompressed': 0, 'backgroundBytesSaved': 0}
    # Enrollment is the first screen, before the offline art pack is installed.
    enrollment_art = {digest(path.read_bytes()) for path in (ROOT / 'assets/story-cg/academic-selection').glob('*.webp')}
    occurrences = 0
    fonts = reading_fonts()
    used_fonts = set()

    def replace(match: re.Match[str]) -> str:
        nonlocal occurrences
        mime, encoded = match.group('mime'), match.group('encoded')
        if 'woff' in mime or (mime == 'application/octet-stream' and encoded.startswith('d09G')):
            font_sha = digest(base64.b64decode(encoded, validate=True))
            if font_sha in fonts:
                occurrences += 1
                used_fonts.add(font_sha)
                return f'__UC_LITE_ASSET__("{font_sha}","font/woff2")'
        if not (mime.startswith('image/') or mime.startswith('model/') or mime in
                ('application/octet-stream', 'application/json', 'audio/mpeg', 'video/mp4')):
            return match.group(0)
        binary = base64.b64decode(encoded, validate=True)
        if len(binary) < 30_000:
            return match.group(0)
        sha = digest(binary)
        if sha in enrollment_art:
            return match.group(0)
        if sha in replacements:
            sha = replacements[sha]
            mime, binary = assets[sha]
        elif sha not in assets and (mime == 'image/png' or (mime == 'image/webp' and sha in backgrounds)):
            png = mime == 'image/png'
            webp = compact_core_png(binary) if png else compact_background(binary)
            if webp is not None:
                counts['pngsConvertedToWebp' if png else 'backgroundsCompressed'] += 1
                counts['pngBytesSaved' if png else 'backgroundBytesSaved'] += len(binary) - len(webp)
                replacements[sha] = digest(webp)
                sha, mime, binary = replacements[sha], 'image/webp', webp
        original = assets.setdefault(sha, (mime, binary))
        if original != (mime, binary):
            raise ValueError('SHA collision / conflicting MIME: ' + sha)
        occurrences += 1
        return f'__UC_LITE_ASSET__("{sha}","{mime}")'

    compact = DATA_URL.sub(replace, source)
    payloads = {binary for _, binary in assets.values()}
    marina_dir = ROOT / 'assets/downtown-art/characters/marina/casual'
    marina_missing = [pose for pose in ('neutral', 'smile', 'surprised', 'cheerful')
                      if (marina_dir / f'{pose}.webp').read_bytes() not in payloads]
    if marina_missing:
        raise ValueError('麻里奈立绘未被拆进 Lite ZIP：' + ','.join(marina_missing))
    uika_dir = ROOT / 'assets/downtown-art/characters/uika/casual'
    uika_missing = [pose for pose in ('neutral', 'reserved', 'confident', 'shy', 'happy')
                    if (uika_dir / f'{pose}.webp').read_bytes() not in payloads]
    if uika_missing:
        raise ValueError('初华便服立绘未被拆进 Lite ZIP：' + ','.join(uika_missing))
    umiri_dir = ROOT / 'assets/downtown-art/characters/umiri/casual'
    umiri_missing = [pose for pose in ('neutral', 'aside', 'smile', 'serious', 'happy')
                     if (umiri_dir / f'{pose}.webp').read_bytes() not in payloads]
    if umiri_missing:
        raise ValueError('海铃便服立绘未被拆进 Lite ZIP：' + ','.join(umiri_missing))
    nyamu_dir = ROOT / 'assets/downtown-art/characters/nyamu/casual'
    nyamu_missing = [pose for pose in ('neutral', 'smirk', 'wave', 'thinking', 'happy')
                     if (nyamu_dir / f'{pose}.webp').read_bytes() not in payloads]
    if nyamu_missing:
        raise ValueError('若麦便服立绘未被拆进 Lite ZIP：' + ','.join(nyamu_missing))
    sakiko_uniform_dir = ROOT / 'assets/downtown-art/characters/sakiko/uniform'
    sakiko_uniform_poses = ('neutral', 'wave', 'shy', 'annoyed', 'confident', 'surprised', 'thinking', 'cheerful', 'sad')
    sakiko_uniform_missing = [pose for pose in sakiko_uniform_poses
                              if (sakiko_uniform_dir / f'{pose}.webp').read_bytes() not in payloads]
    if sakiko_uniform_missing:
        raise ValueError('祥子制服立绘未被拆进 Lite ZIP：' + ','.join(sakiko_uniform_missing))
    sakiko_indoor_dir = ROOT / 'assets/downtown-art/characters/sakiko/indoor'
    sakiko_indoor_poses = ('neutral', 'wave', 'confident', 'thinking', 'shy')
    sakiko_indoor_missing = [pose for pose in sakiko_indoor_poses
                             if (sakiko_indoor_dir / f'{pose}.webp').read_bytes() not in payloads]
    if sakiko_indoor_missing:
        raise ValueError('祥子室内私服未被拆进 Lite ZIP：' + ','.join(sakiko_indoor_missing))
    sandbox_shas = {digest((ROOT / path).read_bytes()) for path, _ in SANDBOX_SOURCES.values()}
    leaked = sorted(sandbox_shas & set(assets))
    if leaked:
        raise ValueError('立体沙盘素材混进了主素材包：' + ','.join(leaked))
    lossless = sorted(sha for sha, (mime, raw) in assets.items() if lossless_payload(mime, raw))
    if lossless:
        raise ValueError('主素材包里还有无损 WebP，先用 scripts/lossy_webp.py 的设置转成有损：' + ','.join(lossless))
    total = sum(len(data) for _, data in assets.values())
    if len(assets) < 18 or total < MIN_REMOVED_BYTES or len(compact) >= len(source) - 15_000_000:
        raise ValueError(f'Lite resource extraction too small: {len(assets)} resources, {total} bytes')
    if used_fonts != set(fonts):
        raise ValueError('阅读字体未完整拆出，请检查前端字体引用')
    packed, font_extras = pack_with_fonts(assets, fonts, digest(source.encode('utf-8')), MAX_ASSET_ZIP_BYTES)
    entries, manifest_sha, archive_bytes, zip_stats = packed
    if len(entries) >= 1024:
        raise ValueError('核心素材条目超过安装器上限')
    if bootstrap.count('__UC_LITE_ASSET_LIST__') != 1 or bootstrap.count('__UC_LITE_PACK_DIGEST__') != 1:
        raise ValueError('Asset loader template has changed')
    codecs = (ROOT / 'scripts/lite_offline_codecs.js').read_text(encoding='utf-8')
    bootstrap = bootstrap.replace('/* __UC_INSERT_OFFLINE_CODECS__ */', codecs)
    loader = bootstrap.replace('__UC_LITE_ASSET_LIST__', json.dumps(entries, separators=(',', ':')))
    loader = loader.replace('__UC_LITE_PACK_DIGEST__', json.dumps(manifest_sha))
    # Keep pending imports and pack data available across Tavern script iframe changes.
    # Execute only our own trusted bootstraps in the parent document's realm;
    # pack files never supply code. Reuse the exact shared data helper source.
    shared = loader[loader.index('function __ucLocalBuffer'):loader.index('async function __ucPackImport')]
    loader += '\nconst __ucHostIO = ' + json.dumps(shared) + ';\n'

    def host_bootstrap(source_name: str, placeholder: str, name: str, descriptor: dict, before: str = '') -> str:
        source = (ROOT / 'scripts' / source_name).read_text(encoding='utf-8')
        if source.count(placeholder) != 1:
            raise ValueError('素材包加载模板已改变：' + source_name)
        source = source.replace(placeholder, json.dumps(descriptor, separators=(',', ':')))
        source += f'\nObject.defineProperty(globalThis.{name},"__ucImportRev",{{value:"ios-3.6"}});\n}})();'
        return ('\n(function(){let host=window;try{if(window.parent.document.body)host=window.parent;}catch{}\n' + before
                + f'if(host.{name}?.__ucImportRev!=="ios-3.6"||host.{name}?.status().pack!==' + json.dumps(descriptor['sha']) + f'||typeof host.{name}?.restore!=="function"){{\n'
                + 'const script=host.document.createElement("script");script.textContent="(function(){\\n"+__ucHostIO+' + json.dumps(source) + ';\n'
                + '(host.document.head||host.document.body).append(script);script.remove();}\n'
                + f'globalThis.{name}=host.{name};}})();\n')

    loader += host_bootstrap(
        'live2d_asset_loader.js', '__UC_LIVE2D_DESCRIPTOR__', '__UC_LIVE2D__',
        json.loads((ROOT / 'assets/live2d-ensemble/pack.json').read_text(encoding='utf-8')),
        'const legacy=host.document.getElementById("unread-city-live2d-import");legacy?.__ucDispose?.();legacy?.remove();\n')
    sandbox_zip, sandbox_descriptor = build_sandbox_pack()
    loader += host_bootstrap('sandbox_asset_loader.js', '__UC_SANDBOX_DESCRIPTOR__', '__UC_SANDBOX__', sandbox_descriptor)
    if font_extras:
        font_loader = (ROOT / 'scripts/reading_font_loader.js').read_text(encoding='utf-8')
        loader += font_loader.replace('__UC_FONT_EXTRAS__', json.dumps(font_extras, separators=(',', ':')))
    loader += (ROOT / 'scripts/extras_asset_loader.js').read_text(encoding='utf-8')
    if len(archive_bytes) > MAX_ASSET_ZIP_BYTES:
        raise ValueError(f'主素材包 {len(archive_bytes):,} 字节，超过 {MAX_ASSET_ZIP_BYTES:,} 字节上限（蓝奏云单文件 100 MB）')
    offers = remote_offers(len(archive_bytes), LIVE2D_SOURCE.stat().st_size, len(sandbox_zip))
    remote = (ROOT / 'scripts/remote_asset_download.js').read_text(encoding='utf-8')
    loader += '\n' + remote.replace('__UC_REMOTE_OFFERS__', json.dumps(offers, separators=(',', ':')))
    script = ('/* UNREAD_CITY_IMMERSIVE_BUNDLE LITE; extracted assets are data-only. */\n'
              '(async function(){\n' + loader + '\nif (await __uc_lite_init__()) {\n' + compact + '\n}\n' +
              '\n})().catch(error => console.error("[UnreadCity Lite] launch failed",error));\n')
    report = {'status': 'offline-assets-extracted', 'fullScriptBytes': len(source.encode('utf-8')),
              'liteScriptBytes': len(script.encode('utf-8')), 'assets': len(entries),
              'fontExtras': font_extras, 'extractedBytes': sum(row['bytes'] for row in entries), 'replacedLiteralOccurrences': occurrences,
              **counts, **zip_stats,
              'manifestSha256': manifest_sha, 'zipBytes': len(archive_bytes),
              'zipSha256': digest(archive_bytes), 'reconstructionMode': 'IndexedDB Blob URLs after pack verification',
              'remotePackMode': 'mirror' if offers.get('core', {}).get('mirrorUrl') else 'release-link' if offers else 'local-only',
              'deviceTested': False, 'sha256Verification': 'not-required',
              'sandboxPackSha256': sandbox_descriptor['sha'], 'sandboxPackBytes': len(sandbox_zip),
              'marinaPortraitsExternalized': 4,
              'uikaCasualPortraitsExternalized': 5, 'umiriCasualPortraitsExternalized': 5,
              'nyamuCasualPortraitsExternalized': 5, 'sakikoUniformPortraitsExternalized': 9, 'sakikoIndoorPortraitsExternalized': 5}
    return script, archive_bytes, sandbox_zip, report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--full', type=Path, default=ROOT / 'dist/immersive-shell.js')
    parser.add_argument('--loader', type=Path, default=ROOT / 'scripts/lite_asset_loader.js')
    parser.add_argument('--lite', type=Path, default=ROOT / 'dist/immersive-shell-lite.js')
    parser.add_argument('--zip', type=Path, default=ROOT / 'dist/unread-city-lite-assets.zip')
    parser.add_argument('--sandbox-zip', type=Path, default=ROOT / 'dist/unread-city-sandbox.zip')
    parser.add_argument('--report', type=Path, default=ROOT / 'dist/lite-assets-report.json')
    args = parser.parse_args()
    script, archive, sandbox_zip, report = externalize(args.full.read_text('utf-8'), args.loader.read_text('utf-8'))
    for path in (args.lite, args.zip, args.sandbox_zip, args.report):
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.resolve() == args.full.resolve():
            raise ValueError('Never overwrite the original production IIFE')
    args.lite.write_text(script, encoding='utf-8')
    args.zip.write_bytes(archive)
    args.sandbox_zip.write_bytes(sandbox_zip)
    extras_path = args.zip.with_name(EXTRAS_NAME)
    build_extras(extras_path, sandbox_zip, report['fontExtras'])
    report['extrasPackBytes'] = extras_path.stat().st_size
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False))


if __name__ == '__main__':
    main()
