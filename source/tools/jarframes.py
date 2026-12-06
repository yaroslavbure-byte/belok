# Gemini sprite sheet (6 frames on #00FF00) → aligned transparent webp frames for the supplement show.
# usage: python3 jarframes.py sheet.jpg out_prefix
import sys, numpy as np, cv2
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
spill = g - np.maximum(r, b)
alpha = np.clip(1 - (spill - 25) / 60, 0, 1)            # soft key: strong green → 0
alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.6)
a[..., 1] = np.minimum(g, np.maximum(r, b) + 6)          # despill green fringe
fg = alpha > 0.5
cols = fg.sum(axis=0)
runs, s = [], None
for x, c in enumerate(cols):
    if c > 2 and s is None: s = x
    if c <= 2 and s is not None: runs.append((s, x)); s = None
if s is not None: runs.append((s, len(cols)))
assert len(runs) == 6, runs
H = a.shape[0]
rgba = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
W = 190
for i, (x0, x1) in enumerate(runs):
    m = fg[:, x0:x1]
    bottom = np.where(m.any(axis=1))[0].max()
    body = m[bottom - 60:bottom]                         # jar body (no lid / scoop) gives the anchor
    cx = x0 + int(np.mean(np.where(body.any(axis=0))[0][[0, -1]]))
    pad = np.zeros((H + 20, W, 4), np.uint8)
    l = cx - W // 2
    sl = rgba[:, max(0, l):min(a.shape[1], l + W)]
    # keep only this frame's pixels (neighbours may poke into the window)
    keep = np.zeros(a.shape[1], bool); keep[x0:x1] = True
    sl = sl.copy(); sl[..., 3] *= keep[max(0, l):min(a.shape[1], l + W)][None, :]
    ox = max(0, -l); dy = (H - 1 - bottom) + 10       # all frames share the same jar floor
    yy = slice(max(0, dy), min(H + 20, H + dy))
    pad[yy, ox:ox + sl.shape[1]] = sl[max(0, -dy):H - max(0, dy - 20)][:yy.stop - yy.start]
    im = Image.fromarray(pad, 'RGBA')
    # 2× Lanczos + light unsharp: Gemini sheets are ~125 px per frame, too soft for a phone screen as is
    rgb = im.convert('RGB').resize((W * 2, (H + 20) * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 90, 2))
    big = rgb.convert('RGBA'); big.putalpha(im.getchannel('A').resize(rgb.size, Image.LANCZOS))
    big.save(f'{out}{i + 1}.webp', quality=92)
print('ok', runs)
