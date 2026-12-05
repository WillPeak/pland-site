"""Issue #43: site icon files, their <head> links, and the share card (og.png).

Standard library only: `python3 -m unittest discover tests`.
"""
from __future__ import annotations

import struct
import unittest
import zlib
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAGLINE = "Healthier, Wealthier, Happier."
ICON_LINKS = {
    ("icon", "/favicon.ico"),
    ("icon", "/icon.svg"),
    ("apple-touch-icon", "/apple-touch-icon.png"),
}
# Pages this repo may edit. open/** and plaid/** are protected; browsers still find /favicon.ico there.
PAGES = ("index.html", "privacy/index.html")


def png(path: Path):
    """Decode an 8-bit non-interlaced PNG to (width, height, rows of RGB tuples)."""
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", path
    pos, idat, palette = 8, b"", None
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos : pos + 4])
        kind, body = data[pos + 4 : pos + 8], data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if kind == b"IHDR":
            w, h, depth, ctype, _, _, interlace = struct.unpack(">IIBBBBB", body)
            assert depth == 8 and interlace == 0, (depth, interlace)
        elif kind == b"PLTE":
            palette = [tuple(body[i : i + 3]) for i in range(0, len(body), 3)]
        elif kind == b"IDAT":
            idat += body
    bpp = {2: 3, 6: 4, 3: 1, 0: 1, 4: 2}[ctype]
    raw, stride, prev, rows, i = zlib.decompress(idat), w * bpp, bytearray(w * bpp), [], 0
    for _ in range(h):
        f, line = raw[i], bytearray(raw[i + 1 : i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0
            b = prev[x]
            c = prev[x - bpp] if x >= bpp else 0
            if f == 1:
                line[x] = (line[x] + a) & 255
            elif f == 2:
                line[x] = (line[x] + b) & 255
            elif f == 3:
                line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        prev = line
        if ctype == 3:
            rows.append([palette[v] for v in line])
        elif ctype in (0, 4):
            rows.append([(line[x],) * 3 for x in range(0, stride, bpp)])
        else:
            rows.append([tuple(line[x : x + 3]) for x in range(0, stride, bpp)])
    return w, h, rows


class _Head(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.icons, self.text, self.meta = set(), [], {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and a.get("rel") in ("icon", "apple-touch-icon"):
            self.icons.add((a["rel"], a.get("href")))
        if tag == "meta":
            key = a.get("property") or a.get("name")
            if key:
                self.meta[key] = a.get("content", "")

    def handle_data(self, data):
        self.text.append(data)


def parse(rel: str) -> _Head:
    p = _Head()
    p.feed((ROOT / rel).read_text())
    return p


class IconFiles(unittest.TestCase):
    def test_icon_files_exist_at_their_sizes(self):
        for name, size in (("favicon-32.png", 32), ("apple-touch-icon.png", 180), ("icon-512.png", 512)):
            w, h = struct.unpack(">II", (ROOT / name).read_bytes()[16:24])
            self.assertEqual((w, h), (size, size), name)
        ico = (ROOT / "favicon.ico").read_bytes()
        self.assertEqual(ico[:4], b"\x00\x00\x01\x00")
        count = struct.unpack("<H", ico[4:6])[0]
        sizes = {ico[6 + 16 * i] or 256 for i in range(count)}
        self.assertTrue({16, 32} <= sizes, sizes)
        self.assertIn("<svg", (ROOT / "icon.svg").read_text())

    def test_pages_link_the_icons(self):
        for page in PAGES:
            self.assertEqual(parse(page).icons, ICON_LINKS, page)


class ShareCard(unittest.TestCase):
    def test_card_source_drops_household_and_uses_the_tagline(self):
        src = (ROOT / "scripts" / "og.py").read_text()
        self.assertNotIn("household", src.lower())
        self.assertIn('"Healthier, Wealthier,"', src)
        self.assertIn('"Happier."', src)
        self.assertIn("Three dials: physical, mental, financial.", src)
        self.assertIn("icon-512.png", src)

    def test_card_shows_the_logo_mark_beside_the_wordmark(self):
        w, h, rows = png(ROOT / "og.png")
        self.assertEqual((w, h), (1200, 630))
        # The mark sits at x 76-132, y 70-126, left of the wordmark at x 148. Its orange P and three
        # coloured arcs only appear there if the mark is drawn.
        box = [rows[y][x] for y in range(70, 126) for x in range(76, 132)]

        def near(rgb, target, tol=40):
            return all(abs(a - b) <= tol for a, b in zip(rgb, target))

        for colour in ((0xFE, 0xA6, 0x43), (0x36, 0x6F, 0xD3), (0x33, 0xAD, 0x68), (0xF4, 0xC3, 0x23)):
            self.assertTrue(any(near(p, colour) for p in box), colour)


class Tagline(unittest.TestCase):
    def test_homepage_tagline_is_title_case(self):
        home = parse("index.html")
        self.assertIn(TAGLINE, "".join(home.text))
        for key in ("og:title", "og:image:alt", "twitter:title", "twitter:image:alt"):
            self.assertIn(TAGLINE, home.meta[key], key)
        self.assertNotIn("Healthier, wealthier, happier.", (ROOT / "index.html").read_text())

    def test_browser_check_expects_the_homepage_h1(self):
        # scripts/capture.mjs fails the run unless the live <h1> equals the string it expects.
        import re

        capture = (ROOT / "scripts" / "capture.mjs").read_text()
        expected = re.findall(r'if \(h1 !== "([^"]*)"\) fail\("unexpected h1"\)', capture)
        self.assertEqual(expected, [TAGLINE])
        h1 = re.search(r"<h1>(.*?)</h1>", (ROOT / "index.html").read_text()).group(1)
        self.assertEqual(h1, TAGLINE)


if __name__ == "__main__":
    unittest.main()
