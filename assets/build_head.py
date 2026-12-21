# -*- coding: utf-8 -*-
"""重做 Q 版头像素材：
   1) 眼睛：几何圆形虹膜 + 径向外推眼白底图（移动时不露馅）
   2) 只保留头部：去掉肩膀/衣服，底部沿脖子画一道圆弧收口
   输出：qdoll_face.png（透明底、只含头部、无虹膜）、qdoll_iris.png（同画布、只有两个虹膜圆片）
"""
import numpy as np
from PIL import Image
from scipy import ndimage

ORIG = np.array(Image.open('qdoll_orig.png').convert('RGB')).astype(np.float32)
H, W, _ = ORIG.shape
V = ORIG.max(axis=2)
sat = V - ORIG.min(axis=2)

CIRCLES = {'L': (807.0, 1007.0, 68.5), 'R': (1235.0, 1000.0, 72.0)}

face = ORIG.copy()
iris_rgb = np.zeros((H, W, 3), dtype=np.float32)
iris_a = np.zeros((H, W), dtype=np.float32)

yy_all, xx_all = np.mgrid[0:H, 0:W].astype(np.float32)

for name, (cx, cy, r) in CIRCLES.items():
    dist = np.sqrt((xx_all - cx) ** 2 + (yy_all - cy) ** 2)
    # 虹膜圆片：边缘 2px 羽化
    disc_a = np.clip((r + 0.6 - dist) / 2.0, 0, 1)
    iris_rgb = np.where((disc_a > 0)[..., None], ORIG, iris_rgb)
    iris_a = np.maximum(iris_a, disc_a * 255)

    # 眼白底图：用虹膜外圈较亮像素的中值作单一眼白基色，避免逐角度取色产生"风车"条纹
    n_ang = 720
    ang = np.linspace(0, 2 * np.pi, n_ang, endpoint=False)
    ring_r = r + 6.0
    sx = np.clip(cx + ring_r * np.cos(ang), 0, W - 2)
    sy = np.clip(cy + ring_r * np.sin(ang), 0, H - 2)
    ix = sx.astype(int); iy = sy.astype(int)
    fx = (sx - ix)[:, None]; fy = (sy - iy)[:, None]
    ring = (ORIG[iy, ix] * (1 - fx) * (1 - fy) + ORIG[iy, ix + 1] * fx * (1 - fy) +
            ORIG[iy + 1, ix] * (1 - fx) * fy + ORIG[iy + 1, ix + 1] * fx * fy)
    lum = ring.mean(axis=1)
    keep = ring[lum >= np.percentile(lum, 55)]     # 排除睫毛/眼线等暗像素
    eye_white = np.median(keep, axis=0)
    eye_white = np.clip(eye_white, 205, 255)       # 保证是干净的眼白

    x0 = max(0, int(cx - r - 8)); x1 = min(W, int(cx + r + 8))
    y0 = max(0, int(cy - r - 8)); y1 = min(H, int(cy + r + 8))
    ys2, xs2 = np.where((dist < r + 5.0)[y0:y1, x0:x1])
    ys2 = ys2 + y0; xs2 = xs2 + x0
    d = dist[ys2, xs2]
    # 轻微径向渐变：中心略亮、靠虹膜边缘略暗，形成眼球立体感（无角度条纹）
    shade = 1.0 - 0.06 * np.clip((d - r * 0.35) / (r * 0.65), 0, 1)
    col = np.clip(np.tile(eye_white, (len(ys2), 1)) * shade[:, None], 0, 255)
    edge = np.clip((r + 5.0 - d) / 3.0, 0, 1)[:, None]
    face[ys2, xs2] = face[ys2, xs2] * (1 - edge) + col * edge
    print(name, 'circle', cx, cy, r)

# ---------- 只保留头部：去掉白色背景 + 底部沿脖子圆弧收口 ----------
mn = ORIG.min(axis=2); mx = ORIG.max(axis=2)
white = (mn >= 236) & ((mx - mn) <= 16)
lab, n = ndimage.label(white)
border_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
border_ids = border_ids[border_ids > 0]
bg = np.isin(lab, border_ids)
alpha = np.where(bg, 0.0, 255.0)

# 脖子底部圆弧收口：脸中心 x≈1024，脖子底部约 y≈1695
cxh, cyh, rx, ry = 1024.0, 1600.0, 175.0, 98.0
xx = np.arange(W, dtype=np.float32)[None, :]
yy = np.arange(H, dtype=np.float32)[:, None]
u = np.clip((xx - cxh) / rx, -1, 1)
ycut = cyh + ry * np.sqrt(np.maximum(0, 1 - u * u))     # 中间低、两侧高
# 脖子两侧 |x-cxh|>rx 时：头发下缘约 1580
ycut = np.where(np.abs(xx - cxh) < rx, ycut, 1575.0)
cutmask = yy > ycut
alpha = np.where(cutmask, 0.0, alpha)
# 圆弧边缘柔化 5px
soft = ndimage.gaussian_filter((ycut - yy), sigma=2.5)  # 距边界的软过渡
edge_soft = np.clip((soft + 2.0) / 5.0, 0, 1)
alpha = np.where(yy > 1500, np.minimum(alpha, edge_soft * 255.0), alpha)
# 透明区域外扩羽化一点点边缘
alpha = ndimage.gaussian_filter(alpha, sigma=0.8)

# 裁切到内容包围盒（留 12px 边距）
ys, xs = np.where(alpha > 4)
x_a, x_b = max(0, xs.min() - 12), min(W, xs.max() + 13)
y_a, y_b = max(0, ys.min() - 12), min(H, ys.max() + 13)
print('crop box', x_a, y_a, x_b, y_b, 'size', x_b - x_a, y_b - y_a)

face_rgba = np.dstack([np.clip(face, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
iris_rgba = np.dstack([np.clip(iris_rgb, 0, 255), np.clip(iris_a, 0, 255)]).astype(np.uint8)

Image.fromarray(face_rgba, 'RGBA').crop((x_a, y_a, x_b, y_b)).save('qdoll_face.png')
Image.fromarray(iris_rgba, 'RGBA').crop((x_a, y_a, x_b, y_b)).save('qdoll_iris.png')

# ---------- 预览 ----------
face_img = Image.fromarray(face_rgba, 'RGBA')
iris_img = Image.fromarray(iris_rgba, 'RGBA')
print('face alpha bbox', face_img.getbbox(), 'iris bbox', iris_img.getbbox())

bgc = Image.new('RGBA', (W, H), (176, 205, 246, 255))
comp = Image.alpha_composite(Image.alpha_composite(bgc, face_img), iris_img).convert('RGB')
comp.crop((x_a, y_a, x_b, y_b)).resize((520, int(520 * (y_b - y_a) / (x_b - x_a)))).save('_v_head.png')

def shifted(dx, dy):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.paste(iris_img, (dx, dy))
    c = Image.alpha_composite(Image.alpha_composite(bgc, face_img), layer).convert('RGB')
    return c.crop((620, 880, 1460, 1150))

sheet = Image.new('RGB', (840, 270 * 3), (255, 255, 255))
for k, (dx, dy) in enumerate([(0, 0), (22, -10), (-22, 10)]):
    sheet.paste(shifted(dx, dy), (0, 270 * k))
sheet.save('_v_shift.png')
print('done')
