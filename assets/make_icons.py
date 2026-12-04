"""Regenerates the icons (needs Pillow): python3 assets/make_icons.py"""

from pathlib import Path

from PIL import Image, ImageDraw

here = Path(__file__).parent
PLUM, PEACH, CREAM = (91, 33, 82), (251, 146, 110), (255, 247, 237)

base = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
d = ImageDraw.Draw(base)
d.rounded_rectangle((32, 32, 992, 992), 230, fill=PLUM)
# two overlapping speech bubbles
d.rounded_rectangle((176, 200, 690, 560), 150, fill=PEACH)
d.polygon([(250, 480), (220, 660), (390, 545)], fill=PEACH)
d.rounded_rectangle((330, 420, 858, 780), 150, fill=CREAM, outline=PLUM, width=28)
d.polygon([(660, 760), (800, 872), (790, 720)], fill=CREAM)
for x in (480, 594, 708):
    d.ellipse((x - 36, 564, x + 36, 636), fill=PLUM)

(here / "icons").mkdir(exist_ok=True)
for size in (16, 32, 48, 64, 128, 256, 512):
    base.resize((size, size), Image.LANCZOS).save(here / "icons" / f"{size}x{size}.png")
