"""Builds the hero images from a headshot: a transparent colour cutout and a gray halftone avatar.
Run: python scripts/make-avatar.py <headshot> <out-prefix>   e.g. assets/portrait-2
Writes <out-prefix>-cutout.webp and <out-prefix>-avatar.webp (same size as the headshot).
The background must be a plain, smooth backdrop. Needs numpy, scipy and pillow."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, prefix = sys.argv[1], sys.argv[2]
rgb = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
h, w, _ = rgb.shape
yy, xx = np.mgrid[0:h, 0:w]

# 1. Backdrop model: a cubic surface fitted to known backdrop pixels, refitted twice from the mask it finds.
nx, ny = xx.ravel() / w, yy.ravel() / h
X = np.stack([nx ** i * ny ** j for i in range(4) for j in range(4 - i)], 1)
thresh = float(sys.argv[3]) if len(sys.argv) > 3 else 30
known = (yy < 0.12 * h) | (((xx < 0.08 * w) | (xx > 0.92 * w)) & (yy < 0.55 * h))
for _ in range(3):
    bg = np.zeros_like(rgb)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(X[known.ravel()], rgb[..., c].ravel()[known.ravel()], rcond=None)
        bg[..., c] = (X @ coef).reshape(h, w)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))

    # 2. Subject mask: far from the backdrop, holes filled, ragged edge smoothed.
    fg = ndi.gaussian_filter(dist, 1.0) > thresh
    fg = ndi.binary_opening(fg, iterations=2)
    lab, n = ndi.label(fg)
    if n > 1:
        sizes = ndi.sum(fg, lab, range(1, n + 1))
        fg = lab == (1 + int(np.argmax(sizes)))
    fg = ndi.binary_fill_holes(fg)
    fg = ndi.binary_closing(fg, iterations=3)
    known = ~ndi.binary_dilation(fg, iterations=14)  # all backdrop pixels, for the next fit
alpha = np.clip(ndi.gaussian_filter(fg.astype(np.float32), 1.3) * 1.6 - 0.3, 0, 1)

lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)

# 3. Cutout: the real photo in colour with a little more contrast, on the mask. Add "gray" for a grayscale one.
sub = lum[fg]
lo, hi = np.percentile(sub, 1), np.percentile(sub, 99.5)
gray = np.clip((lum - lo) / (hi - lo), 0, 1) ** 0.95 * 255
body = np.clip((rgb - lo) / (hi - lo), 0, 1) ** 0.95 * 255
if 'gray' in sys.argv[4:]:
    body = np.dstack([gray] * 3)
cut = np.dstack([body, alpha * 255]).astype(np.uint8)
Image.fromarray(cut).save(prefix + '-cutout.webp', quality=88)

# 4. Avatar: dark / dotted / light / highlight, ink lines on the features, black outline and white halo.
# Gray by default, like the original avatar. Add "skin" as a 4th argument for a warm skin palette.
sm = ndi.gaussian_filter(gray, 2.2)
ang = np.deg2rad(45)
u = (xx * np.cos(ang) + yy * np.sin(ang)) / 9.0
v = (-xx * np.sin(ang) + yy * np.cos(ang)) / 9.0
cell = np.sqrt((u - np.round(u)) ** 2 + (v - np.round(v)) ** 2)  # 0 at dot centre
t_dark, t_dot, t_light = 62, 150, 225
DARK, DOT, MIDBG, LIGHT, HI, INK, HALO = range(7)
cat = np.full((h, w), LIGHT, np.uint8)
cat[sm < t_dark] = DARK
band = (sm >= t_dark) & (sm < t_dot)
rad = 0.1 + 0.62 * (1 - (sm - t_dark) / (t_dot - t_dark))
cat[band] = np.where(cell[band] < rad[band], DOT, MIDBG)
cat[sm >= t_light] = HI
ink = ((ndi.gaussian_filter(gray, 4) - ndi.gaussian_filter(gray, 1.2)) > 16) & fg  # eyes, brows, lips, nostrils
cat[ink] = INK

# Smooth silhouette, so the border is clean: black outline just inside it, white halo just outside.
sil = ndi.gaussian_filter(fg.astype(np.float32), 5) > 0.5
outline = sil & ~ndi.binary_erosion(sil, iterations=6)
halo = ndi.binary_dilation(sil, iterations=9) & ~sil
cat[outline] = INK
cat[halo] = HALO

GRAY = np.array([[38] * 3, [76] * 3, [128] * 3, [184] * 3, [247] * 3, [8] * 3, [247] * 3], np.float32)
SKIN = np.array([[84, 52, 38], [128, 82, 58], [176, 118, 86], [222, 168, 128], [250, 222, 196], [30, 16, 12], [247] * 3], np.float32)
img = GRAY[cat]
if 'skin' in sys.argv[4:]:
    chroma = ndi.gaussian_filter((rgb[..., 0] - rgb[..., 2]) / np.maximum(rgb.sum(-1), 1), 3)
    skin = (chroma > 0.06) & (ndi.gaussian_filter(lum, 3) > 45) & sil
    skin = ndi.binary_closing(skin, iterations=4)
    skin = ndi.binary_fill_holes(skin)
    skin = ndi.binary_opening(skin, iterations=3)
    skin &= ~outline & ~halo
    img[skin] = SKIN[cat[skin]]
av_alpha = np.clip(ndi.gaussian_filter((sil | halo).astype(np.float32), 0.8) * 1.4 - 0.2, 0, 1)
Image.fromarray(np.dstack([img, av_alpha[..., None] * 255]).astype(np.uint8)).save(prefix + '-avatar.webp', quality=90)
print('saved', prefix, 'subject share', round(float(fg.mean()), 3))
