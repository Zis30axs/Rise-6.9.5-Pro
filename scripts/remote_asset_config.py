"""Only versioned, configured public artifacts are embedded in a packaged card."""
from __future__ import annotations

import os
import re
from urllib.parse import urlsplit, urlunsplit


_TAG = re.compile(r'lite-v\d+\.\d+\.\d+(?:-rc\d+(?:\.\d+)?)?\Z')
_REPO = re.compile(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\Z')


def remote_offers(core_bytes: int, live2d_bytes: int, sandbox_bytes: int) -> dict:
    tag = os.environ.get('UNREAD_CITY_ASSET_RELEASE_TAG', '').strip()
    mirror = os.environ.get('UNREAD_CITY_ASSET_MIRROR_ROOT', '').strip()
    if not tag and not mirror:
        return {}
    # No latest alias, no signed links, and no embedded user credentials.
    if not _TAG.fullmatch(tag):
        raise ValueError('远程素材需要明确的 Lite 发布标签')
    repo = os.environ.get('UNREAD_CITY_ASSET_RELEASE_REPO', 'Zis30axs/Rise-6.9.5-Pro')
    if not _REPO.fullmatch(repo):
        raise ValueError('远程素材仓库名无效')
    mirror_base = ''
    if mirror:
        parts = urlsplit(mirror)
        if (parts.scheme != 'https' or not parts.hostname or parts.username or parts.password
                or parts.query or parts.fragment or not re.fullmatch(r'[/a-zA-Z0-9._-]*', parts.path)
                or any(segment in ('.', '..') for segment in parts.path.split('/'))
                or not re.fullmatch(r'[A-Za-z0-9.-]+(?::\d+)?', parts.netloc)):
            raise ValueError('素材镜像必须是无认证参数的 HTTPS 目录')
        mirror_base = urlunsplit(parts).rstrip('/') + '/' + tag + '/'
    release_base = f'https://github.com/{repo}/releases/download/{tag}/'
    artifacts = {
        'core': (f'unread-city-{tag}-assets.zip', core_bytes),
        'live2d': ('unread-city-live2d.zip', live2d_bytes),
        'sandbox': ('unread-city-sandbox.zip', sandbox_bytes),
    }
    return {
        key: {'filename': name, 'bytes': size, 'releaseUrl': release_base + name,
              **({'mirrorUrl': mirror_base + name} if mirror_base else {})}
        for key, (name, size) in artifacts.items()
    }
