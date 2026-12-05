# usage: python3 cut2.py image.jpg out1.webp out2.webp  — two side-by-side frames on a flat light background
import sys
from PIL import Image, ImageDraw, ImageChops, ImageFilter
src, o1, o2 = sys.argv[1:4]
im = Image.open(src).convert('RGB'); W0, H0 = im.size; px = im.load()
bgc = im.getpixel((60, 160))
def dark_box(x0, x1):  # the black bench is the alignment anchor
    xs = []; ys = []
    for y in range(int(H0 * .45), int(H0 * .8)):
        for x in range(x0, x1):
            r, g, b = px[x, y]
            if r < 50 and g < 50 and b < 50: xs.append(x); ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)
mid = W0 // 2
a = dark_box(60, mid); b = dark_box(mid, W0 - 60)
dx, dy = b[2] - a[2], b[3] - a[3]  # right bench edge: dumbbells never reach it
top = int(H0 * .16); bot = int(H0 * .79)
left = 100; width = mid - left
crops = [im.crop((left, top, left + width, bot)), im.crop((left + dx, top + dy, left + dx + width, bot + dy))]
W, H = crops[0].size; frames = []
for c in crops:
    w = c.copy()
    for x in range(0, W, 5):
        for p in [(x, 0), (x, H - 1)]: ImageDraw.floodfill(w, p, (255, 0, 255), thresh=9)
    for y in range(0, H, 5):
        for p in [(0, y), (W - 1, y)]: ImageDraw.floodfill(w, p, (255, 0, 255), thresh=9)
    S = ImageChops.difference(w, Image.new('RGB', (W, H), (255, 0, 255))).convert('L').point(lambda v: 0 if v < 6 else 255)
    S = S.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.5))
    f = c.convert('RGBA'); f.putalpha(S); frames.append(f)
box = None
for f in frames:
    bb = f.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    box = bb if box is None else (min(box[0], bb[0]), min(box[1], bb[1]), max(box[2], bb[2]), max(box[3], bb[3]))
box = (box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2)
size = (round((box[2] - box[0]) * 320 / (box[3] - box[1])), 320)
out = [f.crop(box).resize(size, Image.LANCZOS) for f in frames]
out[0].save(o1, quality=88); out[1].save(o2, quality=88)
s = Image.new('RGBA', (size[0] * 2 + 10, size[1]), (25, 22, 29, 255)); s.alpha_composite(out[0], (0, 0)); s.alpha_composite(out[1], (size[0] + 10, 0)); s.save('/tmp/cut2_preview.png')
print('bench L', a, 'R', b, 'shift', dx, dy, 'size', size)
