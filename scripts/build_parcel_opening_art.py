"""Check the four shared ID photos and refresh the offline desk postcard."""
from pathlib import Path

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
OUT = ASSETS / 'parcel-opening'
LIMIT = 29_999


def check_size(path: Path) -> None:
    if path.stat().st_size > LIMIT:
        raise ValueError(f'{path.name} no longer fits the Lite startup artwork budget')


def main() -> None:
    # The approved photos are source assets. Never regenerate them from map sprites.
    for recipient in ('soyo', 'sakiko', 'emma', 'renako'):
        path = OUT / f'{recipient}.webp'
        check_size(path)
        with Image.open(path) as photo:
            if photo.format != 'WEBP' or photo.size != (360, 480):
                raise ValueError(f'Expected a 360x480 WebP portrait: {path.name}')
            photo.load()

    with Image.open(ASSETS / 'backgrounds' / 'street-dusk.webp') as source:
        street = source.convert('RGB')
    street.thumbnail((480, 320), Image.Resampling.LANCZOS)
    postcard = OUT / 'postcard.webp'
    street.save(postcard, format='WEBP', quality=87, method=6)
    check_size(postcard)


if __name__ == '__main__':
    main()
