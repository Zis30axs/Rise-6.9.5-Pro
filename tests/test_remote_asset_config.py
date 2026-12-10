from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from remote_asset_config import remote_offers


class RemoteAssetConfigTest(unittest.TestCase):
    def test_local_build_and_explicit_release_without_mirror(self):
        with patch.dict('os.environ', {}, clear=True):
            self.assertEqual(remote_offers(30, 40, 50), {})
        with patch.dict('os.environ', {'UNREAD_CITY_ASSET_RELEASE_TAG': 'lite-v0.4.0-rc7'}, clear=True):
            offers = remote_offers(30, 40, 50)
            self.assertFalse(any('mirrorUrl' in row for row in offers.values()))
            self.assertTrue(offers['core']['releaseUrl'].endswith('/lite-v0.4.0-rc7/unread-city-lite-v0.4.0-rc7-assets.zip'))

    def test_stable_release_uses_its_exact_tag(self):
        with patch.dict('os.environ', {'UNREAD_CITY_ASSET_RELEASE_TAG': 'lite-v0.4.0'}, clear=True):
            self.assertEqual(
                remote_offers(30, 40, 50)['core']['releaseUrl'],
                'https://github.com/Zis30axs/Rise-6.9.5-Pro/releases/download/lite-v0.4.0/unread-city-lite-v0.4.0-assets.zip',
            )

    def test_separate_exact_archives_and_sizes_with_mirror(self):
        with patch.dict('os.environ', {'UNREAD_CITY_ASSET_RELEASE_TAG': 'lite-v0.4.0-rc7',
                                      'UNREAD_CITY_ASSET_MIRROR_ROOT': 'https://assets.example.test/cards/'}, clear=True):
            offers = remote_offers(30, 40, 50)
            self.assertEqual(set(offers), {'core', 'live2d', 'sandbox'})
            self.assertEqual(offers['live2d']['mirrorUrl'], 'https://assets.example.test/cards/lite-v0.4.0-rc7/unread-city-live2d.zip')
            self.assertEqual(offers['sandbox']['bytes'], 50)

    def test_unsafe_urls_and_floating_tags_never_compile(self):
        for tag, mirror in [('latest', ''), ('', 'https://assets.example.test'), ('lite-v0.4.0-rc7', 'http://assets.example.test'),
                            ('lite-v0.4.0-rc7', 'https://user:pass@assets.example.test'),
                            ('lite-v0.4.0-rc7', 'https://assets.example.test/?secret=foo')]:
            with self.subTest(tag=tag, mirror=mirror), patch.dict('os.environ', {
                'UNREAD_CITY_ASSET_RELEASE_TAG': tag, 'UNREAD_CITY_ASSET_MIRROR_ROOT': mirror}, clear=True):
                with self.assertRaises(ValueError):
                    remote_offers(30, 40, 50)
