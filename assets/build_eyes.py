# -*- coding: utf-8 -*-
"""把 qdoll_orig.png 拆成：qdoll_face.png（眼白底图）+ qdoll_iris.png（透明虹膜层）
   用暗色连通域精确抠出虹膜形状（含高光），底图虹膜处填眼白。
"""
import numpy as np
from PIL import Image
from scipy import ndimage

orig = np.array(Image.open('qdoll_orig.png').convert('RGB')).astype(np.float32)
H, W, _ = orig.shape
V = orig.max(axis=2)
sat = V - orig.min(axis=2)

REGIONS = {'L': (620, 980, 880, 1160), 'R': (1100, 1460, 880, 1160)}
face = orig.copy()
iris_rgb = np.zeros((H, W, 3), dtype=np.float32)
iris_a = np.zeros((H, W), dtype=np.float32)

for name, (x0, x1, y0, y1) in REGIONS.items():
    v = V[y0:y1, x0:x1]
    dark = v < 130
    lab, n = ndimage.label(dark)
    sizes = ndimage.sum(dark, lab, range(1, n + 1))
    m = (lab == (int(np.argmax(sizes)) + 1))
    # 填掉虹膜内的高光白点
    m = ndimage.binary_closing(m, structure=np.ones((11, 11)))
    m = ndimage.binary_fill_holes(m)
    # 去掉粘住的睫毛/镜框细刺
    m = ndimage.binary_opening(m, structure=np.ones((13, 13)))
    lab2, n2 = ndimage.label(m)
    if n2 > 1:
        s2 = ndimage.sum(m, lab2, range(1, n2 + 1))
        m = (lab2 == (int(np.argmax(s2)) + 1))
    ys, xs = np.where(m)
    print(name, 'iris bbox x[%d,%d] y[%d,%d] w=%d h=%d' % (xs.min() + x0, xs.max() + x0, ys.min() + y0, ys.max() + y0, xs.max() - xs.min() + 1, ys.max() - ys.min() + 1))

    # 虹膜层：掩膜外扩 1px + 轻微羽化
    m_d = ndimage.binary_dilation(m, iterations=1)
    soft = np.clip(ndimage.gaussian_filter(m_d.astype(np.float32), 1.1), 0, 1)
    sub = orig[y0:y1, x0:x1]
    iris_rgb[y0:y1, x0:x1] = sub
    iris_a[y0:y1, x0:x1] = soft * 255

    # 采样眼白：离虹膜 8~30px 的亮像素
    dist = ndimage.distance_transform_edt(~m)
    band = (dist > 8) & (dist < 30) & (v > 190) & (sat[y0:y1, x0:x1] < 40)
    if band.sum() < 50:
        band = (dist > 8) & (dist < 30) & (v > 170) & (sat[y0:y1, x0:x1] < 55)
    ew = sub[band].mean(axis=0)
    print('  eye white rgb', ew.round(1), 'px', int(band.sum()))

    # 底图：虹膜区域填眼白，顶部略带阴影
    yy = np.arange(y0, y1, dtype=np.float32)[:, None]
    top, bot = ys.min() + y0, ys.max() + y0
    t = np.clip((yy - top) / max(1.0, bot - top), 0, 1)
    shade = 0.90 + 0.10 * t
    fill = ew[None, None, :] * shade[..., None]
    w = np.clip(ndimage.gaussian_filter(ndimage.binary_dilation(m, iterations=2).astype(np.float32), 1.6), 0, 1)[..., None]
    face[y0:y1, x0:x1] = sub * (1 - w) + fill * w

face_img = Image.fromarray(np.clip(face, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
iris_img = Image.fromarray(np.dstack([np.clip(iris_rgb, 0, 255), np.clip(iris_a, 0, 255)]).astype(np.uint8), 'RGBA')
face_img.save('qdoll_face.png')
iris_img.save('qdoll_iris.png')

CROP = (600, 860, 1460, 1160)
face_img.convert('RGB').crop(CROP).resize((860, 300)).save('_new_face_eyes.png')
Image.alpha_composite(face_img, iris_img).convert('RGB').crop(CROP).resize((860, 300)).save('_new_eyes_comp.png')

def shifted(dx, dy):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.paste(iris_img, (dx, dy))
    return Image.alpha_composite(face_img, layer).convert('RGB').crop(CROP).resize((860, 300))
shifted(-24, -16).save('_new_eyes_left.png')
shifted(24, 18).save('_new_eyes_right.png')
print('done')
