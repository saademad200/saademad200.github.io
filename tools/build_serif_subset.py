#!/usr/bin/env python3
"""Build assets/fonts/CitedSerif-Var.woff2: a renamed Latin subset of Source Serif 4.

Usage: python3 -I tools/build_serif_subset.py SOURCE_WOFF2 OUT_WOFF2

- Weight axis limited to 400-650 (the site uses 400 and 600); optical size kept whole (8-60).
- Characters: Basic Latin, Latin-1, and the punctuation the copy uses (dashes, curly quotes,
  ellipsis, bullet, minus, euro, trademark).
- Renamed to "Cited Serif". Source Serif 4 is under the SIL OFL 1.1 with the Reserved Font Name
  "Source"; a subset is a Modified Version, so it must not carry that name. The copyright (nameID 0),
  version, trademark notice and licence fields (13, 14) are kept, and OFL-CitedSerif.txt ships
  beside the font.

Source file: @fontsource-variable/source-serif-4 5.3.2 on npm,
files/source-serif-4-latin-opsz-normal.woff2 (Adobe Source Serif 4, version 4.004).
Needs fonttools and brotli.
"""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
UNICODES = (
    "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,"
    "U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+20AC,U+2122,U+2212"
)
FEATURES = ["kern", "liga", "lnum", "tnum", "case"]  # ccmp, mark and pnum add about 9 KB; Latin-1 text needs none
RENAME = {"Source Serif 4": "Cited Serif", "SourceSerif4": "CitedSerif"}
KEEP_NAME_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 16, 17, 25]

font = TTFont(str(SRC))
font = instancer.instantiateVariableFont(font, {"wght": (400, 650)})

opts = subset.Options()
opts.layout_features = FEATURES
opts.name_IDs = ["*"]          # keep fvar/STAT instance names; filtered below
opts.name_languages = [0x0409]
opts.notdef_outline = True
sub = subset.Subsetter(opts)
sub.populate(unicodes=subset.parse_unicodes(UNICODES))
sub.subset(font)

name = font["name"]
for rec in list(name.names):
    if rec.nameID < 256 and rec.nameID not in KEEP_NAME_IDS:
        name.removeNames(nameID=rec.nameID)
        continue
    if rec.nameID == 0:
        continue  # copyright notice stays word for word
    text = rec.toUnicode()
    new = text
    for old, repl in RENAME.items():
        new = new.replace(old, repl)
    if new != text:
        rec.string = new

left = [(r.nameID, r.toUnicode()) for r in name.names if r.nameID != 0 and "Source" in r.toUnicode() and r.nameID != 7]
if left:
    sys.exit(f"reserved name still present: {left}")

font.flavor = "woff2"
OUT.parent.mkdir(parents=True, exist_ok=True)
font.save(str(OUT))

check = TTFont(str(OUT))
axes = [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in check["fvar"].axes]
print(f"{OUT} {OUT.stat().st_size} bytes, {len(check.getGlyphOrder())} glyphs, axes {axes}")
for rec in check["name"].names:
    if rec.nameID in (0, 1, 4, 6, 13, 14, 16, 25):
        print(f"  name {rec.nameID}: {rec.toUnicode()[:90]}")
