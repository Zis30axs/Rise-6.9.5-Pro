"""The one WebP setting for runtime images that go into unread-city-lite-assets.zip.

Lanzou caps a single upload at 100 MB, so the main asset ZIP holds no lossless WebP:
every derived sprite, avatar, wallpaper and background is lossy WebP at quality 88
with a lossless alpha plane. Source PNG/JPEG files stay where they are.
"""
from __future__ import annotations

import base64
import io
import re

from PIL import Image

LOSSY_WEBP = {'format': 'WEBP', 'lossless': False, 'quality': 88, 'alphaQuality': 100, 'method': 6}
LOSSY_WEBP_TAG = 'lossy-webp-q88'
EMBEDDED_WEBP = re.compile(rb'data:image/webp;base64,([A-Za-z0-9+/]+={0,2})')


def has_alpha(image: Image.Image) -> bool:
    return image.mode in ('RGBA', 'LA', 'PA') or (image.mode == 'P' and 'transparency' in image.info)


def encode_lossy_webp(image: Image.Image) -> bytes:
    """Encode with LOSSY_WEBP; transparent images keep an exact alpha channel."""
    mode = 'RGBA' if has_alpha(image) else 'RGB'
    output = io.BytesIO()
    image.convert(mode).save(output, format='WEBP', quality=LOSSY_WEBP['quality'],
                             alpha_quality=LOSSY_WEBP['alphaQuality'], method=LOSSY_WEBP['method'])
    data = output.getvalue()
    if is_lossless_webp(data):
        raise ValueError('Pillow produced a lossless WebP')
    with Image.open(io.BytesIO(data)) as decoded:
        if decoded.size != image.size:
            raise ValueError('WebP encoding changed the image size')
    return data


def is_lossless_webp(data: bytes) -> bool:
    """True when a WebP stores its picture as VP8L (lossless), including inside VP8X."""
    if len(data) < 16 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        return False
    offset = 12
    while offset + 8 <= len(data):
        chunk, size = data[offset:offset + 4], int.from_bytes(data[offset + 4:offset + 8], 'little')
        if chunk == b'VP8L':
            return True
        if chunk == b'VP8 ':
            return False
        offset += 8 + size + (size & 1)
    return False


def lossless_payload(mime: str, data: bytes) -> bool:
    """A WebP file, or an SVG that embeds one, still carrying lossless pixels."""
    if mime == 'image/webp':
        return is_lossless_webp(data)
    if mime == 'image/svg+xml':
        return any(is_lossless_webp(base64.b64decode(match)) for match in EMBEDDED_WEBP.findall(data))
    return False
