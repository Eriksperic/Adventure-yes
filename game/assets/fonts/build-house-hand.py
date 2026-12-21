"""Builds house-hand.woff2: a pixel font traced from Nanum Pen Script (SIL OFL 1.1), so handwriting shares the game's pixel grid.

  npm i @fontsource/nanum-pen-script && pip install fonttools brotli pillow
  python3 build-house-hand.py node_modules/@fontsource/nanum-pen-script/files/nanum-pen-script-latin-400-normal.woff2

One font pixel is 1/16 em, the same as DotGothic16: font-size 16 units gives one font pixel per screen pixel.
The derived font is renamed ("House Hand") and stays under the OFL, as the licence asks. See house-hand-OFL.txt.
"""
import io, os, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

SIZE, THRESHOLD, PX, EM = 19, 110, 100, 1600
CHARS = [chr(c) for c in [*range(0x20, 0x7F), *range(0xA0, 0x100)]] + list('–—‘’“”•…')

src = TTFont(sys.argv[1]); src.flavor = None
buf = io.BytesIO(); src.save(buf); buf.seek(0)
face, cmap = ImageFont.truetype(buf, SIZE), src.getBestCmap()


# Drawn by hand: the original I and 1 are one bare stroke and read as an l at this size. Rows from the top down to the baseline.
REDRAWN = {'I': ['.####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '####.'],
           '1': ['..#', '.##', '#.#', '..#', '..#', '..#', '..#', '..#', '..#']}


def bitmap(ch):
    if ch in REDRAWN: return {(x + 1, len(REDRAWN[ch]) - 1 - y) for y, row in enumerate(REDRAWN[ch]) for x, c in enumerate(row) if c == '#'}
    W, H, ox, base = 40, 40, 8, 26
    img = Image.new('L', (W, H), 0)
    ImageDraw.Draw(img).text((ox, base), ch, font=face, fill=255, anchor='ls')
    p = img.load()
    return {(x - ox, base - 1 - y) for x in range(W) for y in range(H) if p[x, y] > THRESHOLD}  # y up, 0 = on the baseline


def contours(px):
    """Outline of the filled cells, filled side on the right (TrueType outer contours run clockwise)."""
    edges = {}
    for x, y in px:
        if (x, y + 1) not in px: edges.setdefault((x, y + 1), []).append((x + 1, y + 1))
        if (x + 1, y) not in px: edges.setdefault((x + 1, y + 1), []).append((x + 1, y))
        if (x, y - 1) not in px: edges.setdefault((x + 1, y), []).append((x, y))
        if (x - 1, y) not in px: edges.setdefault((x, y), []).append((x, y + 1))
    while edges:
        start = cur = next(iter(edges)); path, d = [], None
        while True:
            outs = edges[cur]
            # where two cells touch only at a corner, turn right so that each cell keeps its own outline
            nxt = next((o for o in outs if d and (o[0] - cur[0], o[1] - cur[1]) == (d[1], -d[0])), outs[0])
            outs.remove(nxt)
            if not outs: del edges[cur]
            nd = (nxt[0] - cur[0], nxt[1] - cur[1])
            if nd != d: path.append(cur)
            cur, d = nxt, nd
            if cur == start: break
        yield path


glyphs, metrics, mapping, order = {}, {}, {}, ['.notdef']
glyphs['.notdef'] = TTGlyphPen(None).glyph(); metrics['.notdef'] = (8 * PX, 0)
for ch in CHARS:
    if ord(ch) not in cmap and ch != '\u00a0': continue
    name = f'uni{ord(ch):04X}'; px = set() if ch in ' \u00a0' else bitmap(ch); pen = TTGlyphPen(None)
    for path in contours(px):
        pen.moveTo((path[0][0] * PX, path[0][1] * PX))
        for x, y in path[1:]: pen.lineTo((x * PX, y * PX))
        pen.closePath()
    adv = 5 if ch in ' \u00a0' else max(round(face.getlength(ch)), max((x for x, _ in px), default=0) + 2)
    order.append(name); mapping[ord(ch)] = name; glyphs[name] = pen.glyph()
    metrics[name] = (adv * PX, min((x for x, _ in px), default=0) * PX)

fb = FontBuilder(EM, isTTF=True)
fb.setupGlyphOrder(order); fb.setupCharacterMap(mapping); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=14 * PX, descent=-4 * PX)
fb.setupNameTable({'familyName': 'House Hand', 'styleName': 'Regular', 'uniqueFontIdentifier': 'House Hand 1', 'fullName': 'House Hand', 'psName': 'HouseHand-Regular', 'version': 'Version 1.000',
                   'copyright': 'Pixel tracing for The House. Derived from a font copyright (c) 2010 NHN Corporation, designed by Sandoll Communications Inc.',
                   'licenseDescription': 'This Font Software is licensed under the SIL Open Font License, Version 1.1.', 'licenseInfoURL': 'https://openfontlicense.org'})
fb.setupOS2(sTypoAscender=14 * PX, sTypoDescender=-4 * PX, usWinAscent=16 * PX, usWinDescent=6 * PX); fb.setupPost()
fb.font.flavor = 'woff2'
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'house-hand.woff2')
fb.save(out); print(len(mapping), 'glyphs,', os.path.getsize(out), 'bytes')
