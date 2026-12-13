"""Draw og-v3.png: the og-v2.png share card with a subhead that says "agent" (issue #53).

Keeps the approved card's logo, headline and dials byte for byte and redraws only the
subhead lines. Needs Pillow and the macOS system font SF (/System/Library/Fonts/SFNS.ttf),
the closest match to the card's subhead face.

    python3 scripts/og_v3.py            # writes og-v3.png next to og-v2.png
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = "/System/Library/Fonts/SFNS.ttf"
BG = (30, 35, 40)
INK = (150, 154, 162)
LINES = ("An agent for your week, steered by", "financial, physical and mental health.")
LEFT = 71
CAP_TOPS = (498, 536)  # top of the capital/ascender on each line in og-v2.png
OLD_WIDTH = 474  # width of the old first line, "Your financial, physical and mental health,"


def main(out: Path) -> None:
    im = Image.open(ROOT / "og-v2.png").convert("RGB")
    draw = ImageDraw.Draw(im)
    draw.rectangle((60, 485, 680, 575), fill=BG)

    size = 22
    while True:
        font = ImageFont.truetype(FONT, size + 1)
        font.set_variation_by_name("Regular")
        if font.getlength("Your financial, physical and mental health,") > OLD_WIDTH:
            break
        size += 1
    font = ImageFont.truetype(FONT, size)
    font.set_variation_by_name("Regular")
    ascent_top = font.getbbox("Y")[1]
    for line, top in zip(LINES, CAP_TOPS):
        draw.text((LEFT, top - ascent_top), line, font=font, fill=INK)
    im.save(out, optimize=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "og-v3.png")
