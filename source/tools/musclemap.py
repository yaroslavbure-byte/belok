# Muscle outlines from the user's colour markup (mark.png) -> SVG paths in base.png pixels (1376x768).
# Each muscle: box + hue of its colour in the markup; mask = saturated pixels of that hue inside the box.
import cv2, numpy as np, json
im = cv2.imread('mark.png')
M = {  # name: (box x0,y0,x1,y1 list, samples)
 'front': {
  'traps': ([(330,160,430,205)], [(360,185),(400,185)]),
  'delts': ([(265,190,335,255),(420,190,495,255)], [(300,220),(440,212)]),
  'chest': ([(315,200,445,268)], [(350,240),(420,250)]),
  'biceps': ([(225,230,320,300),(440,230,535,300)], [(280,265),(465,250)]),
  'forearms': ([(140,260,265,365),(495,260,625,365)], [(210,315),(575,330)]),
  'abs': ([(340,255,420,425)], [(380,290)]),
  'obliques': ([(305,290,352,395),(408,290,455,395)], [(333,340),(432,360)]),
  'quads': ([(295,360,465,535)], [(345,440),(400,430)]),
  'calves': ([(295,500,465,690)], [(330,570),(432,610)])},
 'back': {
  'traps': ([(920,140,1080,315)], [(1000,250),(985,160)]),
  'delts': ([(885,190,955,250),(1040,190,1115,250)], [(920,215),(1075,215)]),
  'triceps': ([(815,215,945,305),(1055,215,1185,305)], [(890,260),(1090,250)]),
  'forearms': ([(750,260,885,375),(1105,260,1245,375)], [(830,320),(1170,320)]),
  'upperBack': ([(925,200,1075,270)], [(950,240)]),
  'lats': ([(915,215,1085,335)], [(950,270),(1040,270)]),
  'lowerBack': ([(935,310,1065,368)], [(970,345),(1035,345)]),
  'glutes': ([(925,345,1075,445)], [(965,400),(1050,410)]),
  'hamstrings': ([(925,400,1075,535)], [(960,480),(1050,500)]),
  'calves': ([(915,520,1085,692)], [(940,620),(1035,580)])},
}
HUE = {'front': dict(traps=140, delts=95, chest=10, biceps=19, forearms=165, abs=90, obliques=2, quads=53, calves=130),
       'back': dict(traps=137, upperBack=30, delts=95, triceps=3, forearms=162, lats=52, lowerBack=82, glutes=115, hamstrings=0, calves=115)}
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(int)
out, dbg = {}, im.copy()
K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
for view, ms in M.items():
    out[view] = {}
    for i, (k, (boxes, samples)) in enumerate(ms.items()):
        dh = np.abs(hsv[..., 0] - HUE[view][k]); dh = np.minimum(dh, 180 - dh)
        box = np.zeros(im.shape[:2], np.uint8)
        for x0, y0, x1, y1 in boxes: box[y0:y1, x0:x1] = 1
        m = ((dh <= 9) & (hsv[..., 1] > 35) & (box > 0)).astype(np.uint8) * 255
        m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, K(3)), cv2.MORPH_CLOSE, K(15))
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cs = [cv2.approxPolyDP(c, 1.2, True) for c in cs if cv2.contourArea(c) > 120]
        out[view][k] = ' '.join('M' + 'L'.join(f'{p[0][0]} {p[0][1]}' for p in c) + 'Z' for c in cs)
        cv2.drawContours(dbg, cs, -1, [(0,0,0),(255,255,255),(0,0,255)][i % 3], 2)
        print(view, k, [int(cv2.contourArea(c)) for c in cs])
cv2.imwrite('dbg.png', dbg)
json.dump(out, open('paths.json', 'w'))
