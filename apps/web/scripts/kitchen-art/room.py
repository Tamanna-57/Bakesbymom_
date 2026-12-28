"""Turns a plain render of the kitchen into the pencil and watercolour of the family: ink on every edge, softer colour, paper grain."""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

color, normal, out = sys.argv[1:4]
rng = np.random.default_rng(4)
C = np.asarray(Image.open(color).convert('RGBA')).astype(np.float32) / 255
N = np.asarray(Image.open(normal).convert('RGBA')).astype(np.float32) / 255
h, w = C.shape[:2]


def noise(sigma):
    n = nd.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), sigma)
    return n / n.std()


def grad(a, s):
    g = np.zeros((h, w), np.float32)
    for k in range(a.shape[2]):
        b = nd.gaussian_filter(a[..., k], s)
        g = np.maximum(g, np.hypot(nd.sobel(b, 0), nd.sobel(b, 1)))
    return g


# Where shapes end (normals, silhouettes) the line is firm; where only the paint changes it is light
form = np.clip((grad(N, 1.1) - 0.55) / 0.9, 0, 1)
tint = np.clip((grad(C[..., :3], 1.1) - 0.55) / 1.1, 0, 1) * 0.5
# Lettering stays as it was written: x0, y0, x1, y1
LETTERS = [(1580, 335, 1745, 385), (2550, 245, 2965, 300), (600, 925, 850, 1010), (1390, 1040, 1660, 1110)]
for x0, y0, x1, y1 in LETTERS:
    tint[y0:y1, x0:x1] = 0
line = np.clip(np.maximum(form, tint) * (0.86 + 0.14 * noise(9)), 0, 1)

# A hand never draws dead straight
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
at = [yy + noise(26) * 0.9, xx + noise(26) * 0.9]
move = lambda a: nd.map_coordinates(a, at, order=1, mode='nearest')
rgb = np.stack([move(C[..., k]) for k in range(3)], -1)
alpha = move(C[..., 3])
line = move(line) * np.clip(move(nd.maximum_filter(C[..., 3], 3)) * 1.3, 0, 1)

# Watercolour: smooth within a shape, pooled a little unevenly, on toothy paper
soft = np.stack([nd.median_filter(rgb[..., k], 5) for k in range(3)], -1)
for x0, y0, x1, y1 in LETTERS:
    soft[y0:y1, x0:x1] = rgb[y0:y1, x0:x1]
soft = np.clip(soft * (1 + 0.018 * noise(40)[..., None]), 0, 1) ** 0.93
grey = soft.mean(-1, keepdims=True)
soft = grey + (soft - grey) * 0.92
soft = soft * 0.95 + np.array([1, 0.96, 0.9]) * 0.05
grain = np.clip(noise(0.9) * 0.5 + noise(1.8) * 0.5 + 0.2, 0, 1.4)[..., None] * 0.034
soft = soft * (1 - grain * np.array([0.7, 1, 1.15]))
INK = np.array([0x5B, 0x30, 0x22]) / 255
res = soft * (1 - line[..., None]) + INK * line[..., None]
A = np.maximum(alpha, line)
Image.fromarray((np.dstack([np.clip(res, 0, 1), A]) * 255).astype(np.uint8)).save(out)
