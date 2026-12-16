"""Core ZIP storage. Manifest sizes and hashes describe the final browser blobs."""
from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import zipfile
import zlib


_EMBEDDED = re.compile(rb'data:(image/(?:webp|avif|png));base64,([A-Za-z0-9+/]+={0,2})')


def _svg_template(row, data, assets):
    """Remove just the base64 bytes when the identical raster is a core entry."""
    match = _EMBEDDED.search(data)
    if not match:
        return data
    raster = base64.b64decode(match[2], validate=True)
    sha = hashlib.sha256(raster).hexdigest()
    if assets.get(sha) != (match[1].decode('ascii'), raster) or base64.b64encode(raster) != match[2]:
        return data
    start, end = match.span(2)
    row.update(svgImage=sha, svgOffset=start)
    return data[:start] + data[end:]


def pack_core(assets, source_sha):
    entries, members = [], {}
    svg_count = svg_saved = 0
    for sha, (mime, data) in sorted(assets.items()):
        row = {'sha256': sha, 'mime': mime, 'bytes': len(data), 'path': 'assets/' + sha}
        if mime == 'image/svg+xml':
            data = _svg_template(row, data, assets)
            if 'svgImage' in row:
                svg_count += 1
                svg_saved += row['bytes'] - len(data)
        entries.append(row)
        members[row['path']] = data

    manifest = {'schema': 'unread-city-lite-assets-v1', 'sourceSha256': source_sha, 'assets': entries}
    raw = (json.dumps(manifest, separators=(',', ':'), sort_keys=True) + '\n').encode()
    output = io.BytesIO()
    with zipfile.ZipFile(output, 'w', allowZip64=False) as archive:
        for path, data in {'manifest.json': raw, **members}.items():
            member = zipfile.ZipInfo(path, date_time=(2026, 10, 20, 0, 0, 0))
            member.external_attr = 0o644 << 16
            # Keep small or already compact entries directly readable on mobile.
            if len(data) > 1024 and len(zlib.compress(data, 9)) + 1024 < len(data):
                member.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(member, data, compresslevel=9)
        compressed = [item for item in archive.infolist() if item.compress_type == zipfile.ZIP_DEFLATED]
    stats = {'svgImagesReused': svg_count, 'svgBytesSaved': svg_saved,
             'deflatedEntries': len(compressed),
             'deflateBytesSaved': sum(item.file_size - item.compress_size for item in compressed)}
    return entries, hashlib.sha256(raw).hexdigest(), output.getvalue(), stats


def read_core_asset(archive, row):
    """Restore the exact SVG bytes the browser will store, including its original data URL."""
    member = archive.getinfo(row['path'])
    if member.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
        raise ValueError('Unsupported core ZIP method: ' + row['path'])
    raw = archive.read(member)
    if 'svgImage' in row:
        at = row['svgOffset']
        image = archive.read('assets/' + row['svgImage'])
        if row['mime'] != 'image/svg+xml' or not 0 < at < len(raw) or hashlib.sha256(image).hexdigest() != row['svgImage']:
            raise ValueError('Invalid SVG image reference: ' + row['path'])
        raw = raw[:at] + base64.b64encode(image) + raw[at:]
    if len(raw) != row['bytes'] or hashlib.sha256(raw).hexdigest() != row['sha256']:
        raise ValueError('Core asset does not match its manifest: ' + row['path'])
    return raw
