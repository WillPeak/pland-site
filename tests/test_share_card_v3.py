"""Issue #53: the share card says "agent". og-v3.png is og-v2.png with a new subhead.

Standard library only: `python3 -m unittest discover tests`.
"""
from __future__ import annotations

import hashlib
import struct
import unittest
from pathlib import Path

from test_icon_and_share_card import parse, png

ROOT = Path(__file__).resolve().parent.parent
CARD_URL = "https://pland.ai/og-v3.png"
CARD_SHA256 = "8f58921dcb6cc8d2addeba2b5f79703e3061b13ebabd2dac0da529eace2b4aae"
SUBHEAD = "An agent for your week, steered by financial, physical and mental health."
ALT = "Pland. Healthier, Wealthier, Happier. " + SUBHEAD


class ShareCardV3(unittest.TestCase):
    def test_card_is_pinned(self):
        data = (ROOT / "og-v3.png").read_bytes()
        self.assertEqual(hashlib.sha256(data).hexdigest(), CARD_SHA256)
        self.assertEqual(struct.unpack(">II", data[16:24]), (1200, 630))

    def test_only_the_subhead_differs_from_og_v2(self):
        w, h, new = png(ROOT / "og-v3.png")
        _, _, old = png(ROOT / "og-v2.png")
        changed = [y for y in range(h) if new[y] != old[y]]
        self.assertTrue(changed)
        self.assertGreaterEqual(min(changed), 485)
        self.assertLessEqual(max(changed), 575)

    def test_script_draws_the_subhead(self):
        src = (ROOT / "scripts" / "og_v3.py").read_text()
        self.assertIn('"An agent for your week, steered by"', src)
        self.assertIn('"financial, physical and mental health."', src)

    def test_pages_point_og_and_twitter_image_at_the_agent_card(self):
        for page in ("index.html", "why/index.html"):
            meta = parse(page).meta
            self.assertEqual(meta["og:image"], CARD_URL, page)
            self.assertEqual(meta["twitter:image"], CARD_URL, page)
            self.assertEqual(meta["og:image:alt"], ALT, page)
            self.assertEqual(meta["twitter:image:alt"], ALT, page)
        meta = parse("index.html").meta
        self.assertEqual(meta["og:image:width"], "1200")
        self.assertEqual(meta["og:image:height"], "630")

    def test_browser_check_expects_the_agent_card(self):
        capture = (ROOT / "scripts" / "capture.mjs").read_text()
        self.assertIn('ogImage.endsWith("/og-v3.png")', capture)


if __name__ == "__main__":
    unittest.main()
