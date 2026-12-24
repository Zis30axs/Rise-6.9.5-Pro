"""Publish exactly one optional archive, byte-for-byte identical to the wardrobe source."""
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
LIVE2D_SOURCE = ROOT / 'assets/live2d-ensemble/unread-city-live2d.zip'
MAX_ADDON_BYTES = 100_000_000


def publish_live2d(directory: Path) -> Path:
    if not 22 <= LIVE2D_SOURCE.stat().st_size <= MAX_ADDON_BYTES:
        raise ValueError('Live2D 衣橱超出 100 MB 上限')
    directory.mkdir(parents=True, exist_ok=True)
    output = directory / LIVE2D_SOURCE.name
    copyfile(LIVE2D_SOURCE, output)
    # A rebuild in a reused dist must not expose archives from a previous release.
    for obsolete in ('unread-city-extras.zip', 'unread-city-sandbox.zip'):
        (directory / obsolete).unlink(missing_ok=True)
    return output
