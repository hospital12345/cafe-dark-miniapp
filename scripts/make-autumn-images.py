from PIL import Image, ImageFilter
import os

SRC = r"assets/img/incoming/autumn-collage.jpg"
OUT = "assets/img"
im = Image.open(SRC).convert("RGB")

# 2x2 collage, white gutters at col 431-432 and row 575-576
cells = {
    "raf-persian":         (0, 0, 431, 574),
    "raf-aperol":          (434, 0, 864, 574),
    "glintwein":           (0, 577, 431, 1152),
    "raf-raspberry-ginger": (434, 577, 864, 1152),
}

# vertical bias: shift the square crop up a little to keep the glass top
bias = {
    "raf-persian": 18,
    "raf-aperol": 0,
    "glintwein": 10,
    "raf-raspberry-ginger": 6,
}

def square(cell, b):
    x0, y0, x1, y1 = cell
    w = x1 - x0
    h = y1 - y0
    side = min(w, h)
    cx = x0 + (w - side) // 2
    cy = y0 + (h - side) // 2 - b
    cy = max(y0, min(cy, y1 - side))
    return im.crop((cx, cy, cx + side, cy + side))

def sharp(im2):
    return im2.filter(ImageFilter.UnsharpMask(radius=1.4, percent=55, threshold=2))

for name, cell in cells.items():
    sq = square(cell, bias[name])
    full = sharp(sq.resize((820, 820), Image.LANCZOS))
    full.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=88, method=6)
    thumb = sharp(sq.resize((480, 480), Image.LANCZOS))
    thumb.save(os.path.join(OUT, "thumbs", name + ".webp"), "WEBP", quality=84, method=6)
    wide_src = im.crop(cell).resize((750, int(750 * (cell[3] - cell[1]) / (cell[2] - cell[0]))), Image.LANCZOS)
    wh = wide_src.size[1]
    top = max(0, (wh - 300) // 2 - 40)
    wide = sharp(wide_src.crop((0, top, 750, top + 300)))
    wide.save(os.path.join(OUT, "wide", name + ".webp"), "WEBP", quality=84, method=6)
    print(name, "cell", cell, "square", sq.size, "wide", wide.size)

print("done")
