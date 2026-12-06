# Base bodies (front/back) for the muscle map from the user's plain silhouette (base.png), outline helped by mark.png.
from PIL import Image, ImageFilter
import numpy as np, cv2
b = Image.open('base.png').convert('RGB').resize((1376, 768), Image.LANCZOS)
a = np.asarray(b).astype(float)
body = ((a[..., 2] - a[..., 0]) > 3).astype(np.uint8) * 255  # body is blue-grey, background and grid are warm
body = cv2.morphologyEx(cv2.medianBlur(body, 5), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
# same outline in the markup: closes edge notches where base highlights look like background
mk = np.asarray(Image.open('mark.png').convert('RGB')).astype(float)
mb = (np.abs(mk - [246, 243, 234]).sum(axis=2) > 60).astype(np.uint8) * 255
cv2.circle(mb, (573, 363), 18, 0, -1)  # label bubble "10" next to the hand
mb = cv2.medianBlur(mb, 5) & cv2.dilate(body, np.ones((25, 25), np.uint8))
body = cv2.morphologyEx(body | mb, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
body = cv2.morphologyEx(body, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))  # grid line stubs
cs, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
fill = np.zeros_like(body); cv2.drawContours(fill, [c for c in cs if cv2.contourArea(c) > 5000], -1, 255, -1)
fill = cv2.erode(fill, np.ones((3, 3), np.uint8))
img = b.convert('RGBA'); img.putalpha(Image.fromarray(fill).filter(ImageFilter.GaussianBlur(.8)))
for n, box in [('front', (130, 90, 650, 700)), ('back', (730, 90, 1250, 700))]:
    img.crop(box).save(f'/root/app/src/body_{n}.webp', quality=88)
s = Image.new('RGBA', (1050, 610), (25, 22, 29, 255))
s.alpha_composite(Image.open('/root/app/src/body_front.webp'), (0, 0)); s.alpha_composite(Image.open('/root/app/src/body_back.webp'), (530, 0)); s.save('chk.png')
