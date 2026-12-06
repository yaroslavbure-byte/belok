# Clean matte for the muscle-map bodies from base.png (cream background, blue-grey body).
# Body is bluish (B>R), background warm (B-R≈-12): B-R is linear in pixel mixing, so it gives a soft edge alpha;
# then edge colours are un-mixed from the background so no light fringe shows on dark themes.
import numpy as np, cv2
from PIL import Image
BG = np.array([245, 242, 233.])
a = np.asarray(Image.open('base.png').convert('RGB')).astype(float)
d = a[..., 2] - a[..., 0]
key = np.clip((d + 11) / 14, 0, 1)                      # bg −12 → 0, body ≥ +3 → 1
key *= np.clip((238 - a.min(axis=2)) / 14, 0, 1)        # near-white JPEG specks read bluish; the figure's outer part is never that light
hard = (key > 0.5).astype(np.uint8) * 255
hard = cv2.morphologyEx(hard, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
cs, _ = cv2.findContours(hard, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
body = np.zeros_like(hard); cv2.drawContours(body, [c for c in cs if cv2.contourArea(c) > 4000], -1, 255, -1)  # fills highlight holes
body = (cv2.GaussianBlur(body, (0, 0), 2.2) > 140).astype(np.uint8) * 255  # smooth JPEG-ragged outline
body = cv2.morphologyEx(body, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
core = cv2.erode(body, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
near = cv2.dilate(body, np.ones((3, 3), np.uint8)) > 0  # drops grid / text specks
# the source has a thin light rim around the figure: drop ~1.5 px of edge, ramp the rest by distance inside the body
dist = cv2.distanceTransform(body, cv2.DIST_L2, 5)
ramp = np.clip((dist - 1.5) / 1.5, 0, 1)                # smooth edge from the smoothed outline, not the noisy key
inner = (key > 0.35) | ((dist > 9) & (d > -5) & ((a.min(axis=2) < 228) | (dist > 16)))                      # deep highlights stay solid; background wedges at armpits drop out
alpha = ramp * np.where(inner, 1, key) * near
for x0, y0 in [(270, 296), (732, 296)]:  # slit between the thighs (front, back): background seen through it
    box = (slice(y0, y0 + 46), slice(x0, x0 + 26))
    m = a[box].min(axis=2)
    zone = cv2.dilate((m > 200).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0   # the slit plus its light rim only
    alpha[box] = np.where(zone & (m > 140), 0, alpha[box])
alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.6)
al = np.maximum(alpha, 1e-3)[..., None]
fg = np.clip((a - (1 - al) * BG) / al, 0, 255)          # un-mix the cream background
fg = np.where(al > 0.05, fg, 0)
rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
img = Image.fromarray(rgba, 'RGBA')
# scale to markup coords (1376 wide) premultiplied, so edges stay clean
pm = np.asarray(img).astype(float); pm[..., :3] *= pm[..., 3:] / 255
big = np.asarray(Image.fromarray(pm.astype(np.uint8), 'RGBA').resize((1376, 768), Image.LANCZOS)).astype(float)
big[..., :3] = np.where(big[..., 3:] > 0, big[..., :3] * 255 / np.maximum(big[..., 3:], 1), 0)
big = Image.fromarray(big.clip(0, 255).astype(np.uint8), 'RGBA')
for n, box in [('front', (130, 90, 650, 700)), ('back', (730, 90, 1250, 700))]:
    big.crop(box).save(f'/root/app/src/body_{n}.webp', quality=90)
s = Image.new('RGBA', (1050, 610), (23, 20, 27, 255))
s.alpha_composite(big.crop((130, 90, 650, 700)), (0, 0)); s.alpha_composite(big.crop((730, 90, 1250, 700)), (530, 0)); s.save('chk.png')
s.crop((0, 60, 520, 330)).resize((1040, 540), Image.LANCZOS).save('chk_zoom.png')
