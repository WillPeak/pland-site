"""Issues #50 and #52: @Planddotai credit, and robots.txt / sitemap.xml for crawlers.

Standard library only: `python3 -m unittest discover tests`.
"""
from __future__ import annotations

import re
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from test_icon_and_share_card import parse

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_PAGES = ["index.html", "privacy/index.html", "why/index.html"]
X_URL = "https://x.com/Planddotai"
SITEMAP_NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def footer(rel: str) -> str:
    html = (ROOT / rel).read_text()
    m = re.search(r"<footer>(.*?)</footer>", html, re.S)
    assert m, rel
    return m.group(1)


class XAccount(unittest.TestCase):
    def test_every_public_page_credits_planddotai(self):
        for rel in PUBLIC_PAGES:
            meta = parse(rel).meta
            self.assertEqual(meta.get("twitter:site"), "@Planddotai", rel)
            self.assertNotIn("twitter:creator", meta, rel)

    def test_footer_links_only_the_product_account(self):
        for rel in PUBLIC_PAGES:
            f = footer(rel)
            self.assertIn(f'<a href="{X_URL}">X</a>', f, rel)
            self.assertNotIn("linkedin", f.lower(), rel)
            links = re.findall(r'href="(https?://[^"]+)"', f)
            self.assertEqual(links, [X_URL], rel)


class CrawlFiles(unittest.TestCase):
    def test_robots_allows_all_and_names_the_sitemap(self):
        robots = (ROOT / "robots.txt").read_text().splitlines()
        self.assertIn("User-agent: *", robots)
        self.assertIn("Allow: /", robots)
        self.assertNotIn("Disallow: /", robots)
        self.assertIn("Sitemap: https://pland.ai/sitemap.xml", robots)

    def test_sitemap_lists_each_public_page_once(self):
        root = ET.parse(ROOT / "sitemap.xml").getroot()
        self.assertEqual(root.tag, SITEMAP_NS + "urlset")
        locs = [u.findtext(SITEMAP_NS + "loc") for u in root]
        self.assertEqual(locs, ["https://pland.ai/", "https://pland.ai/privacy/", "https://pland.ai/why/"])
        for u in root:
            self.assertRegex(u.findtext(SITEMAP_NS + "lastmod"), r"^\d{4}-\d{2}-\d{2}$")

    def test_sitemap_pages_exist(self):
        root = ET.parse(ROOT / "sitemap.xml").getroot()
        for u in root:
            path = u.findtext(SITEMAP_NS + "loc").removeprefix("https://pland.ai/")
            self.assertTrue((ROOT / path / "index.html").is_file(), path)
