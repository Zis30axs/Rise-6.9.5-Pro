"""Ship the original two data-only add-ons together without recompressing them."""
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
EXTRAS_NAME = 'unread-city-extras.zip'
LIVE2D_SOURCE = ROOT / 'assets/live2d-ensemble/unread-city-live2d.zip'
MAX_EXTRAS_BYTES = 100_000_000


def build_extras(output: Path, sandbox: bytes) -> None:
    members = [(LIVE2D_SOURCE.name, LIVE2D_SOURCE.read_bytes()), ('unread-city-sandbox.zip', sandbox)]
    # ZIP headers, two central directory entries and the end record. No comments or extras.
    size = 22 + sum(len(data) + 76 + 2 * len(name) for name, data in members)
    if size > MAX_EXTRAS_BYTES:
        raise ValueError(f'附属整合包 {size:,} 字节，超过 100 MB')
    with ZipFile(output, 'w', allowZip64=False) as archive:
        for name, data in members:
            member = ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
            member.compress_type = ZIP_STORED
            member.external_attr = 0o644 << 16
            archive.writestr(member, data)
