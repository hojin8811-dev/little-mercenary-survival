# -*- coding: utf-8 -*-
"""v10 액션 프레임 후처리 v2 — 마젠타 크로마키 → 5포즈 슬라이스 → 공통 스케일·앵커(타이트 크롭) → webp

출력: assets/anim/{name}_{pose}.webp  (내용에 딱 맞게 크롭, 바닥이 곧 지면)
메타: poses[pose] = {h: 높이비(초상 높이=1), ax: 앵커 x 비율(머리 무게중심/발 중심), ar: 가로세로비}
"""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spec import BEASTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REPO = ROOT
GEN = os.path.join(ROOT, 'tools/anim/strips')
OUT = os.path.join(REPO, 'assets/anim')
POSES = ['idle', 'run1', 'run2', 'atk', 'hit']


def chroma(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    m = np.minimum(R, B) - G
    t0, t1 = 18.0, 150.0
    alpha = np.clip(1.0 - (m - t0) / (t1 - t0), 0.0, 1.0)
    al = np.clip(alpha, 0.05, 1.0)[..., None]
    mag = np.array([255.0, 0.0, 255.0], dtype=np.float32)
    rgb = (a - (1 - al) * mag) / al
    rgb = np.clip(rgb, 0, 255)
    small = np.minimum(rgb[:, :, 0], rgb[:, :, 2])
    g = rgb[:, :, 1]
    boost = np.clip(small - g, 0, 60) * 0.55
    rgb[:, :, 1] = np.clip(g + boost, 0, 255)
    rgba = np.dstack([rgb, alpha * 255.0])
    return rgba.astype(np.uint8)


def split5(arr):
    a = arr[:, :, 3].astype(np.float32)
    ink = a.sum(axis=0)
    cols = np.where(ink > 40)[0]
    if cols.size == 0:
        return []
    x0, x1 = int(cols[0]), int(cols[-1]) + 1
    pitch = (x1 - x0) / 5.0
    cuts = [x0]
    for i in range(1, 5):
        exp = x0 + i * pitch
        lo = int(max(cuts[-1] + 4, exp - pitch * 0.22))
        hi = int(min(x1 - 4, exp + pitch * 0.22))
        seg = ink[lo:hi]
        cuts.append(lo + int(np.argmin(seg)) if seg.size else int(round(exp)))
    cuts.append(x1)
    out = []
    for i in range(5):
        s, e = cuts[i], cuts[i + 1]
        if e - s < 8 or ink[s:e].sum() < 200:
            return []
        out.append((s, e))
    return out


def crop_seg(arr, x0, x1):
    sub = arr[:, x0:x1]
    rows = np.where((sub[:, :, 3] > 16).any(axis=1))[0]
    y0, y1 = int(rows[0]), int(rows[-1]) + 1
    return sub[y0:y1]


def body_top(seg):
    """몸통 위끝 — 얇은 무기 자루를 제외하기 위해, 행 폭이 최대 폭의 45% 이상인 첫 행"""
    a = seg[:, :, 3] > 40
    h = a.shape[0]
    widths = a.sum(axis=1)
    mx = float(widths.max()) if widths.size else 1.0
    for y in range(h):
        if widths[y] >= mx * 0.45:
            return y
    return 0


def anchor_x(seg, beast):
    """정렬 기준 x — 발(하단 18%) 무게중심: 포즈가 바뀌어도 지면 접점은 안정적이다"""
    a = seg[:, :, 3]
    h = a.shape[0]
    band = a[int(h * 0.82):, :]
    xs = np.where(band > 40)[1]
    if xs.size == 0:
        xs = np.where(a > 40)[1]
    return float(np.median(xs)) if xs.size else seg.shape[1] / 2.0


def build(name):
    src = os.path.join(GEN, name + '_strip.png')
    if not os.path.exists(src):
        print('MISSING strip', name)
        return None
    arr = chroma(Image.open(src))
    segs = split5(arr)
    if len(segs) != 5:
        print('WARN %s: split failed' % name)
        return None
    crops = [crop_seg(arr, a, b) for a, b in segs]
    portrait = Image.open(os.path.join(REPO, 'assets/portraits', name + '.png')).convert('RGBA')
    portrait = portrait.crop(portrait.getbbox())
    pH = float(portrait.height)
    beast = name in BEASTS
    # 기준: idle 프레임의 전체 높이 = 초상 높이 (기존 portraits 를 hpx 로 그리던 것과 동일한 몸 크기)
    k = pH / crops[0].shape[0]

    os.makedirs(OUT, exist_ok=True)
    poses = {}
    for i, c in enumerate(crops):
        h = max(1, int(round(c.shape[0] * k)))
        w = max(1, int(round(c.shape[1] * k)))
        im = Image.fromarray(c, 'RGBA').resize((w, h), Image.LANCZOS)
        ax = anchor_x(np.asarray(im), beast) / float(w)
        p = os.path.join(OUT, '%s_%s.webp' % (name, POSES[i]))
        im.save(p, 'WEBP', quality=92, method=6)
        poses[POSES[i]] = {'h': round(h / pH, 4), 'ax': round(min(1.0, max(0.0, ax)), 4), 'ar': round(w / float(h), 4)}
    return {'name': name, 'sh': round(portrait.width / pH, 4), 'poses': poses}


if __name__ == '__main__':
    res = {}
    for n in sys.argv[1:]:
        m = build(n)
        if m:
            res[n] = m
            print(json.dumps(m, ensure_ascii=False))
    os.makedirs(GEN, exist_ok=True)
    p = os.path.join(GEN, 'meta.json')
    old = json.load(open(p)) if os.path.exists(p) else {}
    old.update(res)
    json.dump(old, open(p, 'w'), ensure_ascii=False, indent=1)
