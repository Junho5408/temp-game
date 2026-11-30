"""흰(또는 밝은 단색) 배경 그림을 초록 배경으로 바꿈 — Canva 생성 그림은 배경이 흰색으로 나올 때가 있음.
그림 가장자리에서 시작해 밝은 픽셀만 따라 채우므로 검은 외곽선 안쪽(흰 옷)은 그대로 남음.
사용: python3 tools/art/white_to_green.py <입력.png> <출력.webp> [x,y ...]   → 그다음 prepare_sprite.py
   x,y: 팔과 몸 사이처럼 가장자리와 이어지지 않은 배경 조각 안의 한 점 (여러 개 가능)"""
import sys
from collections import deque
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
seeds = [tuple(int(v) for v in s.split(',')) for s in sys.argv[3:]]
a = np.asarray(Image.open(src).convert('RGB')).astype(int)
h, w, _ = a.shape
# 이미 초록 배경이면 그대로
corner = a[2, 2]
if corner[1] > 200 and corner[0] < 90 and corner[2] < 90:
    Image.fromarray(a.astype('uint8')).save(dst, quality=95)
    print('green already', src)
    sys.exit()
light = (a.min(axis=2) > 232) & ((a.max(axis=2) - a.min(axis=2)) < 14)
bg = np.zeros((h, w), bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if light[y, x] and not bg[y, x]:
            bg[y, x] = True
            q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if light[y, x] and not bg[y, x]:
            bg[y, x] = True
            q.append((y, x))
for sx, sy in seeds:
    if light[sy, sx] and not bg[sy, sx]:
        bg[sy, sx] = True
        q.append((sy, sx))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and light[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True
            q.append((ny, nx))
a[bg] = [0, 255, 0]
Image.fromarray(a.astype('uint8')).save(dst, quality=95)
print('bg', round(bg.mean(), 3), src)
