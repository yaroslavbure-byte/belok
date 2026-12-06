# Gemini sheet where frames grow left→right → frames 3..6 cut out, scaled to one size, bottom-aligned, transparent.
# usage: python3 bagframes.py sheet.jpg out_prefix [frames=6] [skip=2] [width=300]
import os, sys, numpy as np, cv2
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
N, SKIP, BW_ARG = (int(x) for x in (sys.argv[3:] + ['6', '2', '300'][len(sys.argv[3:]):]))
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - (g - np.maximum(r, b) - 25) / 60, 0, 1)
alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.6)
a[..., 1] = np.minimum(g, np.maximum(r, b))
alpha = cv2.erode(alpha, np.ones((2, 2), np.uint8))  # eat the last green rim
fg = (alpha > 0.5).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
# group components into frames by x-overlap (scoop is a separate blob above its bag)
boxes = sorted([st[i] for i in range(1, n) if st[i][4] > 150], key=lambda s: s[0])
frames = []
for x, y, w, h, area in boxes:
    for f in frames:
        if x < f[2] and x + w > f[0]: f[0] = min(f[0], x); f[1] = min(f[1], y); f[2] = max(f[2], x + w); f[3] = max(f[3], y + h); break
    else: frames.append([x, y, x + w, y + h])
assert len(frames) == N, frames
rgba = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
BW = BW_ARG; CW, CH = int(BW * 1.2), int(BW * 2.13)   # canvas, pack width on canvas
for k, (x0, y0, x1, y1) in enumerate(frames[SKIP:], start=1):   # leading frames may be too small to use
    crop = rgba[y0:y1, x0:x1]
    m = crop[..., 3] > 128
    TOP = os.environ.get('ALIGN') == 'top'  # blisters: things fall out below, so measure and align by the top
    bot = m[:int(m.shape[0] * .3)] if TOP else m[int(m.shape[0] * .7):]
    cols = np.where(bot.any(axis=0))[0]
    s = BW / (cols[-1] - cols[0] + 1)                        # same bag width in every frame
    im = Image.fromarray(crop, 'RGBA')
    rgb = im.convert('RGB').resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 70, 2))
    big = rgb.convert('RGBA'); big.putalpha(im.getchannel('A').resize(rgb.size, Image.LANCZOS))
    cx = (cols[0] + cols[-1]) / 2 * s
    canvas = Image.new('RGBA', (CW, CH))
    canvas.alpha_composite(big, (round(CW / 2 - cx), 10 if TOP else CH - 10 - big.height))
    canvas.save(f'{out}{k}.webp', quality=92)
print('ok', frames)
