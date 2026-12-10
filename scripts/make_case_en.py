"""Make the English copies of the case-study screenshots (assets/cases/*-en.webp) from the Korean ones.

Each Korean label is painted over with the background colour and redrawn in English at the same size and baseline.
Needs Pillow and the Windows fonts Malgun Gothic and Consolas. Run: python scripts/make_case_en.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

CASES = Path(__file__).resolve().parent.parent / "assets" / "cases"
FONTS = Path(r"C:\Windows\Fonts")
SANS = str(FONTS / "malgun.ttf")
MONO = str(FONTS / "consola.ttf")


def brightest(img, box):
    px = img.load()
    return max((px[x, y] for x in range(box[0], box[2] + 1) for y in range(box[1], box[3] + 1)), key=sum)


def match_size(ko, height, font):
    """The font size at which the Korean text is as tall as it is in the screenshot."""
    best = None
    for s in range(8, 120):
        b = ImageFont.truetype(font, s).getbbox(ko)
        d = abs((b[3] - b[1]) - height)
        if best is None or d < best[0]:
            best = (d, s)
    return best[1]


def relabel(img, box, ko, en, bg, max_x=None, center=False, font=SANS, pad=2):
    """Replace the Korean text inside box (its tight pixel bounds) with English text on the same baseline."""
    x0, y0, x1, y1 = box
    color = brightest(img, box)
    size = match_size(ko, y1 - y0 + 1, font)
    f = ImageFont.truetype(font, size)
    kb = f.getbbox(ko)
    origin = (x0 - kb[0], y0 - kb[1])  # where the Korean text was drawn from
    draw = ImageDraw.Draw(img)
    draw.rectangle((x0 - pad, y0 - pad, x1 + pad, y1 + pad), fill=bg)
    limit = (max_x if max_x else img.width - 4) - x0
    while f.getlength(en) > limit and size > 8:
        size -= 1
        f = ImageFont.truetype(font, size)
    x = origin[0]
    if center:
        x = (x0 + x1) / 2 - f.getlength(en) / 2
    # Keep the baseline: shift by the difference in ascent between the sizes.
    base = origin[1] + ImageFont.truetype(font, match_size(ko, y1 - y0 + 1, font)).getmetrics()[0]
    draw.text((x, base), en, font=f, fill=color, anchor="ls")


def floorplan():
    img = Image.open(CASES / "acad-floorplan.webp").convert("RGB")
    bg = (35, 40, 50)
    relabel(img, (1, 5, 209, 21), "[−][평면도][2D 와이어프레임]", "[-][Top][2D Wireframe]", bg)
    relabel(img, (299, 15, 867, 77), "18평 주택 평면계획", "18-Pyeong House Floor Plan", bg)
    relabel(img, (295, 101, 858, 130), "방 2 · 거실 1 · 화장실 1 · 주방 / 단위 mm",
            "2 Bedrooms · 1 Living · 1 Bath · Kitchen / Unit: mm", bg)
    relabel(img, (1191, 489, 1297, 528), "화장실", "Bath", bg, max_x=1300)
    relabel(img, (961, 652, 1036, 692), "방 2", "Room 2", bg, max_x=1150)
    relabel(img, (365, 693, 576, 735), "방 1 / 안방", "Room 1", bg, max_x=618)
    relabel(img, (1232, 779, 1288, 806), "현관", "Entry", bg, center=True)
    relabel(img, (734, 967, 810, 1007), "거실", "Living", bg)
    relabel(img, (731, 1023, 938, 1046), "주방·현관과 개방형", "Open to kitchen & entry", bg, max_x=995)
    relabel(img, (1061, 1146, 1269, 1186), "주방 / 식당", "Kitchen / Dining", bg, max_x=1338)
    img.save(CASES / "acad-floorplan-en.webp", quality=90, method=6)


def steps():
    img = Image.open(CASES / "acad-steps.webp").convert("RGB")
    bg = (21, 34, 27)
    draw = ImageDraw.Draw(img)
    # The plan paragraph (two lines of Korean).
    color = brightest(img, (31, 47, 300, 61))
    draw.rectangle((28, 44, 860, 84), fill=bg)
    f = ImageFont.truetype(SANS, 14)
    text = ("Placed the 2 bedrooms and the bathroom at the top, and the living room, kitchen and entry at the bottom. "
            "Next, I'll add furniture, fixtures, and overall, interior and opening dimensions, then check door "
            "clearances and overlapping labels.")
    words, lines, line = text.split(), [], ""
    for w in words:
        if f.getlength(line + " " + w) > 800 and line:
            lines.append(line)
            line = w
        else:
            line = (line + " " + w).strip()
    lines.append(line)
    for i, ln in enumerate(lines[:2]):
        draw.text((31, 59 + i * 20), ln, font=f, fill=color, anchor="ls")
    mono = ImageFont.truetype(MONO, 16)
    rows = {  # row bounds -> (erase to x, new text)
        (15, 27): (60, "Wait"), (128, 140): (60, "Wait"), (188, 199): (60, "Wait"), (247, 259): (60, "Wait"),
        (306, 318): (60, "Wait"), (454, 466): (60, "Wait"), (514, 525): (60, "Wait"),
        (159, 169): (115, "Key: Enter"), (277, 288): (115, "Key: Enter"), (484, 495): (115, "Key: Enter"),
        (366, 377): (95, "Key: Esc"), (396, 407): (95, "Key: Esc"),
        (336, 348): (125, "Click: input box"),
        # Typed lines are redrawn whole, so the English label and the code share one font and spacing.
        (98, 113): (480, "Type: (defun rc (x y w h l) (entmake (list '(…"),
        (216, 230): (480, 'Type: (command "_-LAYER" "_C" "2" "A-DOOR" "_…'),
        (424, 438): (480, 'Type: (defun rc(x y w h l)(setvar "CLAYER" l)…'),
        (542, 556): (480, 'Type: (command "_-LAYER" "_M" "A-FURN" "_C" "…'),
    }
    code_color = brightest(img, (81, 98, 133, 113))
    px = img.load()
    for (a, b), (x1, txt) in rows.items():
        # The Korean label sits on the baseline: its lowest text pixel in the label column.
        base = max(y for y in range(a, b + 1) for x in range(31, 56) if max(px[x, y]) > 110) + 1
        draw.rectangle((29, a - 2, x1, b + 2), fill=bg)
        draw.text((31, base), txt, font=mono, fill=code_color, anchor="ls")
    img.save(CASES / "acad-steps-en.webp", quality=90, method=6)


if __name__ == "__main__":
    floorplan()
    steps()
