# Clean front/back base bodies for the muscle map from the reference crops F.png/B.png (red glow removed).
# usage: python3 bodybase.py <darkness threshold>
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
bgL = np.array([253, 244, 243.]).mean()
def lum(src, gain=0.3):
    a = np.asarray(Image.open(src)).astype(float)
    return a.mean(axis=2) + gain * np.clip(a[..., 0] - a[..., 2] - 13, 0, None)  # red glow lifted back to skin brightness
def make(src, name, thr, other):
    v = lum(src)
    # front and back share one outline; light highlights punch holes in one view but not the other, the faint halo is in neither
    m = np.asarray(Image.fromarray((((bgL - v) > thr) | ((bgL - lum(other)) > thr)).astype('uint8') * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)))
    m = m.copy()
    for y in range(58, 100):  # shoulder line is bright in both views: solid from shoulder to shoulder, arms not yet apart
        xs = np.where(m[y] > 0)[0]
        if len(xs): m[y, xs[0]:xs[-1] + 1] = 255
    mi = Image.fromarray(m); W, H = mi.size; o = ImageChops.invert(mi)
    for x in range(0, W, 2):
        for p in [(x, 0), (x, H - 1)]:
            if o.getpixel(p) == 255: ImageDraw.floodfill(o, p, 128, thresh=0)
    for y in range(0, H, 2):
        for p in [(0, y), (W - 1, y)]:
            if o.getpixel(p) == 255: ImageDraw.floodfill(o, p, 128, thresh=0)
    mm = o.point(lambda q: 0 if q == 128 else 255).filter(ImageFilter.GaussianBlur(3)).point(lambda q: 255 if q > 128 else 0)
    inside = np.asarray(mm.filter(ImageFilter.MinFilter(9))) > 128
    lo, hi = np.percentile(v[inside], 2), np.percentile(v[inside], 98)
    t = np.clip((v - lo) / (hi - lo), 0, 1) * 62 + 188
    alpha = np.asarray(mm.filter(ImageFilter.GaussianBlur(.7))).astype(float)
    img = Image.fromarray(np.dstack([t - 1, t, t + 3, alpha]).clip(0, 255).astype('uint8'), 'RGBA').resize((W * 2, H * 2), Image.LANCZOS)
    img.save(f'/root/app/src/body_{name}.webp', quality=90)
    return img
thr = float(sys.argv[1])
f = make('F.png', 'front', thr, 'B.png'); b = make('B.png', 'back', thr, 'F.png')
for bgc, n in [((255, 255, 255), 'l'), ((25, 22, 29), 'd')]:
    s = Image.new('RGBA', (f.width * 2 + 20, f.height), bgc + (255,)); s.alpha_composite(f, (0, 0)); s.alpha_composite(b, (f.width + 20, 0))
    s.resize((s.width // 2, s.height // 2)).save(f'clean_{n}.png')
