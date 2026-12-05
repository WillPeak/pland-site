"""Issue #45: the banner-style share card, published under a new name so X fetches it fresh.

Standard library only: `python3 -m unittest discover tests`.
"""
from __future__ import annotations

import hashlib
import struct
import unittest
from pathlib import Path

from test_icon_and_share_card import parse

ROOT = Path(__file__).resolve().parent.parent
CARD_URL = "https://pland.ai/og-v2.png"
# sha256 of the approved banner-style card (1200x630), copied byte for byte.
CARD_SHA256 = "eef5a566370754239b213a9711fad1faf7e6497f551e3232bd88e20682042d8c"


class ShareCardV2(unittest.TestCase):
    def test_card_is_the_approved_banner_byte_for_byte(self):
        data = (ROOT / "og-v2.png").read_bytes()
        self.assertEqual(hashlib.sha256(data).hexdigest(), CARD_SHA256)
        self.assertEqual(struct.unpack(">II", data[16:24]), (1200, 630))

    def test_homepage_points_og_and_twitter_image_at_the_new_card(self):
        meta = parse("index.html").meta
        self.assertEqual(meta["og:image"], CARD_URL)
        self.assertEqual(meta["twitter:image"], CARD_URL)
        self.assertEqual(meta["og:image:width"], "1200")
        self.assertEqual(meta["og:image:height"], "630")
        self.assertEqual(meta["og:image:alt"], "Pland. Healthier, Wealthier, Happier.")

    def test_old_card_stays_for_old_links(self):
        self.assertTrue((ROOT / "og.png").is_file())

    def test_browser_check_expects_the_new_card(self):
        capture = (ROOT / "scripts" / "capture.mjs").read_text()
        self.assertIn('ogImage.endsWith("/og-v2.png")', capture)


if __name__ == "__main__":
    unittest.main()
