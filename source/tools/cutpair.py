# Cut two frames of one exercise out of a sheet on a flat light background and align them.
# anchor: 'bench' (dark bench, right/bottom edge), 'feet' (centre of feet, bottom), 'feetLeft' (back foot stays: left edge of feet)
from PIL import Image, ImageDraw, ImageChops, ImageFilter


def figure(im, box):
    c = im.crop(box); W, H = c.size; px = c.load()
    bg = im.getpixel((box[0] + 3, box[1] + 3))
    # colour key: everything close to the panel colour is background, enclosed gaps included
    d = ImageChops.difference(c, Image.new('RGB', (W, H), bg)).split()
    m = ImageChops.lighter(ImageChops.lighter(d[0], d[1]), d[2]).point(lambda v: 255 if v > 10 else 0)
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    # keep the biggest blob (the figure); drops captions and neighbouring frames cut by the box
    best, area = None, 0
    probe = m.copy()
    for y in range(0, H, 4):
        for x in range(0, W, 4):
            if probe.getpixel((x, y)) == 255:
                ImageDraw.floodfill(probe, (x, y), 100, thresh=0)
                blob = probe.point(lambda v: 255 if v == 100 else 0)
                a = blob.histogram()[255]
                if a > area: best, area = blob, a
                probe = Image.composite(Image.new('L', (W, H), 0), probe, blob)
    f = c.convert('RGBA'); f.putalpha(best.filter(ImageFilter.GaussianBlur(.5)))
    return f, best


def anchor_point(f, m, mode):
    W, H = m.size; bb = m.getbbox()
    if mode == 'bench':
        px = f.load(); xs = []; ys = []
        for y in range(H):
            for x in range(W):
                r, g, b, a = px[x, y]
                if a > 200 and r < 55 and g < 55 and b < 60: xs.append(x); ys.append(y)
        return max(xs), max(ys)
    band = m.crop((0, bb[3] - max(12, (bb[3] - bb[1]) // 10), W, bb[3])).getbbox()
    return ((band[0] + band[2]) / 2 if mode == 'feet' else band[0]), bb[3]


def make(src, box1, box2, mode, out1, out2, height=320):
    im = Image.open(src).convert('RGB')
    (f1, m1), (f2, m2) = figure(im, box1), figure(im, box2)
    a1, a2 = anchor_point(f1, m1, mode), anchor_point(f2, m2, mode)
    dx, dy = round(a1[0] - a2[0]), round(a1[1] - a2[1])
    W = max(f1.width, f2.width) + abs(dx) + 20; H = max(f1.height, f2.height) + abs(dy) + 20
    ox, oy = 10 + max(0, -dx), 10 + max(0, -dy)
    c1 = Image.new('RGBA', (W, H)); c1.alpha_composite(f1, (ox, oy))
    c2 = Image.new('RGBA', (W, H)); c2.alpha_composite(f2, (ox + dx, oy + dy))
    b1, b2 = c1.getbbox(), c2.getbbox()
    bb = (min(b1[0], b2[0]) - 2, min(b1[1], b2[1]) - 2, max(b1[2], b2[2]) + 2, max(b1[3], b2[3]) + 2)
    size = (round((bb[2] - bb[0]) * height / (bb[3] - bb[1])), height)
    r1, r2 = c1.crop(bb).resize(size, Image.LANCZOS), c2.crop(bb).resize(size, Image.LANCZOS)
    r1.save(out1, quality=88); r2.save(out2, quality=88)
    return r1, r2
