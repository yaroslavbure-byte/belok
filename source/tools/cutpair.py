# Cut two frames of one exercise out of a sheet on a flat light background and align them.
# anchor: 'bench' (dark bench, right/bottom edge), 'feet' (centre of feet, bottom), 'feetLeft' (back foot stays: left edge of feet)
from PIL import Image, ImageDraw, ImageChops, ImageFilter, ImageStat


def figure(im, box, exclude=()):
    c = im.crop(box); W, H = c.size; px = c.load()
    bg = im.getpixel((box[0] + 3, box[1] + 3))
    # colour key: background = close to the panel colour AND pinkish; neutral whites (shoes, t-shirt) stay
    import numpy as np
    a = np.asarray(c).astype(int); bgv = np.array(bg)
    near = np.abs(a - bgv).max(axis=2) <= 14
    pink = (a[..., 0] - np.minimum(a[..., 1], a[..., 2])) >= 6
    m = Image.fromarray(np.where(near & pink, 0, 255).astype('uint8'))
    for r in exclude:  # pieces of the neighbouring frame inside this box (absolute coords)
        ImageDraw.Draw(m).rectangle((r[0] - box[0], r[1] - box[1], r[2] - box[0], r[3] - box[1]), fill=0)
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    # keep the biggest blob (the figure) plus detached bits inside its frame (a shoe split off by a white edge);
    # drops captions and pieces of the neighbouring frame cut by the box
    blobs = []
    probe = m.copy()
    for y in range(0, H, 3):
        for x in range(0, W, 3):
            if probe.getpixel((x, y)) == 255:
                ImageDraw.floodfill(probe, (x, y), 100, thresh=0)
                blob = probe.point(lambda v: 255 if v == 100 else 0)
                blobs.append((blob.histogram()[255], blob.getbbox(), blob))
                probe = Image.composite(Image.new('L', (W, H), 0), probe, blob)
    blobs.sort(key=lambda b: -b[0])
    best = blobs[0][2]; fb = blobs[0][1]
    for area, bb, blob in blobs[1:]:
        inside = bb[0] >= fb[0] - 6 and bb[2] <= fb[2] + 6 and bb[1] >= fb[1] - 6 and bb[3] <= fb[3] + 14
        near = bb[0] >= fb[0] - 45 and bb[2] <= fb[2] + 45 and bb[1] >= fb[1] and bb[3] <= fb[3] + 70
        light = ImageStat.Stat(c.convert('L'), blob).mean[0] > 205  # white sneakers
        if area > 25 and (inside or (near and light)): best = ImageChops.lighter(best, blob)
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


def make(src, box1, box2, mode, out1, out2, height=320, ex1=(), ex2=()):
    im = Image.open(src).convert('RGB')
    (f1, m1), (f2, m2) = figure(im, box1, ex1), figure(im, box2, ex2)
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
