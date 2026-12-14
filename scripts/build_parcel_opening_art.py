"""Compact offline derivatives of the approved map portraits and desk postcard."""
from base64 import b64decode
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
OUT = ASSETS / 'parcel-opening'
LIMIT = 29_999


def write(image: Image.Image, name: str, quality: int) -> None:
    path = OUT / f'{name}.webp'
    image.save(path, format='WEBP', quality=quality, method=6)
    if path.stat().st_size > LIMIT:
        raise ValueError(f'{name} no longer fits the Lite startup artwork budget')


def main() -> None:
    OUT.mkdir(exist_ok=True)
    for recipient, source in (
        ('sakiko', 'sakiko'), ('emma', 'majo-emma'), ('renako', 'wata-renako'),
    ):
        svg = ElementTree.parse(ASSETS / 'map-avatars' / f'{source}.svg')
        layer = svg.find('.//{http://www.w3.org/2000/svg}image')
        if layer is None:
            raise ValueError(f'Missing source portrait: {source}')
        picture = Image.open(BytesIO(b64decode(layer.attrib['href'].split(',', 1)[1]))).convert('RGBA')
        x, y, width, height = (float(layer.attrib[key]) for key in ('x', 'y', 'width', 'height'))
        # The original SVG maps one transparent image into a clipped 256x256 square.
        # Sample the exact same crop directly, keeping the real transparency.
        size = 224
        crop = picture.transform((size, size), Image.Transform.AFFINE,
                                 (256 / size * picture.width / width, 0, -x * picture.width / width,
                                  0, 256 / size * picture.height / height, -y * picture.height / height),
                                 Image.Resampling.BICUBIC)
        write(crop, recipient, 90)
    street = Image.open(ASSETS / 'backgrounds' / 'street-dusk.webp').convert('RGB')
    street.thumbnail((480, 320), Image.Resampling.LANCZOS)
    write(street, 'postcard', 87)


if __name__ == '__main__':
    main()
