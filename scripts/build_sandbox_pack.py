#!/usr/bin/env python3
"""Pack the optional 3D sandbox files into one data-only ZIP.

The card only carries the descriptor, so its size does not depend on the models.
The ids match src/runtime/sandbox-pack.ts.
"""
from __future__ import annotations

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PACK_PATH = ROOT / 'dist/unread-city-sandbox.zip'
GLB = 'model/gltf-binary'
GZIPPED = 'application/octet-stream'
STILLS = ('paris', 'eiffel', 'arc', 'louvre', 'notre-dame', 'invalides',
          'alexandre', 'cdg', 'cdg-airport', 'paris-roissypole')
SOURCES: dict[str, tuple[str, str]] = {
    'tokyo': ('assets/models/unread-city-tokyo-sandbox.glb', GLB),
    'toyokawa': ('assets/models/toyokawa-executive-tower.glb', GLB),
    'beijing': ('assets/beijing-sandbox/sandbox.glb', GLB),
    'california': ('assets/california-sandbox/sandbox.glb', GLB),
    'paris': ('assets/paris-sandbox/sandbox.glb.gz.bin', GZIPPED),
    'paris-airport': ('assets/paris-sandbox/airport.glb.gz.bin', GZIPPED),
    'atlas': ('src/frontend/atlas-data.json', 'application/json'),
    **{f'still-{name}': (f'assets/paris-sandbox/stills/{name}.webp', 'image/webp') for name in STILLS},
}


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build_pack() -> tuple[bytes, dict]:
    """Return the ZIP and the descriptor the card uses to recognise it."""
    files: dict[str, bytes] = {}
    rows = []
    for name, (relative, mime) in sorted(SOURCES.items()):
        data = (ROOT / relative).read_bytes()
        if mime == 'application/json':
            # A checkout may use CRLF; the pack must not depend on it.
            data = data.replace(b'\r\n', b'\n')
        sha = digest(data)
        files[sha] = data
        rows.append({'id': name, 'sha256': sha, 'mime': mime, 'bytes': len(data), 'path': 'assets/' + sha})
    manifest = (json.dumps({'schema': 'unread-city-sandbox-v1', 'assets': rows},
                           ensure_ascii=True, separators=(',', ':'), sort_keys=True) + '\n').encode('utf-8')
    if len(files) != len(rows):
        raise ValueError('立体沙盘素材重复')
    output = BytesIO()
    with zipfile.ZipFile(output, 'w', allowZip64=False) as archive:
        for path, data in [('manifest.json', manifest)] + [('assets/' + sha, files[sha]) for sha in sorted(files)]:
            member = zipfile.ZipInfo(path, date_time=(2026, 12, 1, 0, 0, 0))
            member.compress_type = zipfile.ZIP_DEFLATED
            member.external_attr = 0o644 << 16
            archive.writestr(member, data, compresslevel=9)
    packed = output.getvalue()
    descriptor = {'sha': digest(manifest), 'manifestBytes': len(manifest), 'entries': len(rows),
                  'maxEntryBytes': max(row['bytes'] for row in rows),
                  'maxZipBytes': sum(row['bytes'] for row in rows) + 1_000_000}
    return packed, descriptor


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=PACK_PATH)
    args = parser.parse_args()
    packed, descriptor = build_pack()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(packed)
    print(json.dumps({'path': str(args.output), 'zipBytes': len(packed), **descriptor}, ensure_ascii=False))


if __name__ == '__main__':
    main()
