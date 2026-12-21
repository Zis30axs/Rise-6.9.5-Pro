"""Reading fonts come from local, OFL-licensed web subsets, never from the network."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from lite_archive import pack_core

FONT_ROOT = Path(__file__).resolve().parents[1] / 'assets/fonts/reading'
# Keep the most visible glyphs in the main pack first. Each face carries its OFL notice.
ORDER = ('screen', 'serif', 'names', 'screen-more', 'serif-more', 'pen', 'sans')


def reading_fonts():
    result = {}
    for key in ORDER:
        data = (FONT_ROOT / (key + '.woff2')).read_bytes()
        if not data.startswith(b'wOF2'):
            raise ValueError('无效的阅读字体：' + key)
        result[sha256(data).hexdigest()] = (key, data)
    return result


def pack_with_fonts(assets, fonts, source_sha, limit):
    # Leave all original artwork untouched. WOFF2 is stored without recompression.
    all_assets = {**assets, **{sha: ('font/woff2', data) for sha, (_, data) in fonts.items()}}
    packed = pack_core(all_assets, source_sha)
    pending = []
    # The core installer counts the manifest as one of its 1024 entries.
    slots = 1023 - len(assets)
    if len(packed[2]) > limit or slots < len(fonts):
        # Use actual stored lengths, including the local and central ZIP headers.
        remaining = limit - len(packed[2])
        with ZipFile(BytesIO(packed[2])) as archive:
            sizes = {sha: archive.getinfo('assets/' + sha).compress_size + 76 + 2 * len('assets/' + sha)
                     for sha in fonts}
        remaining += sum(sizes.values())
        for sha, (key, data) in fonts.items():
            if slots > 0 and sizes[sha] <= remaining:
                slots -= 1
                remaining -= sizes[sha]
            else:
                del all_assets[sha]
                pending.append({'key': key, 'path': 'fonts/' + key + '.woff2', 'sha256': sha, 'bytes': len(data)})
        packed = pack_core(all_assets, source_sha)
    return packed, pending
