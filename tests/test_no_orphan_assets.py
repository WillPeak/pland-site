"""PR #6 review: the branch must not merge image files that no page uses.

Files under assets/ ship to pland.ai only if a page, stylesheet or script names
them; anything else is dead weight a visitor never sees.
Standard library only: `python3 -m unittest discover tests`.
"""
from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ("*.html", "*.css", "*.js", "*.xml", "*.json")


def referenced_text() -> str:
    parts = []
    for pattern in SOURCES:
        for path in ROOT.rglob(pattern):
            if "tests" in path.relative_to(ROOT).parts or "node_modules" in path.parts:
                continue
            parts.append(path.read_text(encoding="utf-8", errors="ignore"))
    return "\n".join(parts)


class NoOrphanAssets(unittest.TestCase):
    def test_every_asset_is_referenced(self):
        assets = ROOT / "assets"
        files = [p for p in assets.rglob("*") if p.is_file()] if assets.exists() else []
        text = referenced_text()
        orphans = [str(p.relative_to(ROOT)) for p in files if p.name not in text]
        self.assertEqual(orphans, [], f"unreferenced files under assets/: {orphans}")


if __name__ == "__main__":
    unittest.main()
