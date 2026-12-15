"""Copy the patrol coloring art without its fill palette; keep all line geometry identical."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
color = (root / "patrol-coloring.svg").read_text(encoding="utf-8")
dry, palettes = re.subn(r"<style>[^<]*</style>\n", "", color)
if palettes != 1:
    raise ValueError("Expected one palette in patrol-coloring.svg")
(root / "patrol-coloring-dry.svg").write_text(dry, encoding="utf-8")
