import os
import numpy as np
from PIL import Image, ImageFilter

OUT_DIR = "/work/assets/originals"
os.makedirs(OUT_DIR, exist_ok=True)


def fbm_noise(h: int, w: int, seed: int, octaves: list[tuple[int, float]]) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    for grid, weight in octaves:
        small = rng.random((grid, max(1, int(grid * w / h))), dtype=np.float32)
        img = Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
        acc += (np.asarray(img, dtype=np.float32) / 255.0) * weight
    acc -= acc.min()
    if acc.max() > 0:
        acc /= acc.max()
    return acc


def make_photo_like(seed: int, palette: tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]) -> Image.Image:
    h, w = 900, 1600
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = x / w
    ny = y / h

    # Sky / studio gradient + multi-octave landscape/material texture
    n_low = fbm_noise(h, w, seed, [(6, 0.55), (16, 0.30), (40, 0.15)])
    n_mid = fbm_noise(h, w, seed + 101, [(32, 0.5), (96, 0.35), (240, 0.15)])
    n_fine = fbm_noise(h, w, seed + 202, [(180, 0.6), (480, 0.4)])

    c0, c1, c2 = [np.array(c, dtype=np.float32) for c in palette]
    bg_mix = np.clip(0.55 * ny + 0.35 * n_low + 0.1 * nx, 0.0, 1.0)[..., None]
    img = c0 * (1.0 - bg_mix) + c1 * bg_mix

    # Organic foreground silhouette / product-like curved form with specular shading & texture
    cx = 0.52 + ((seed % 7) - 3) * 0.04
    cy = 0.54 + ((seed % 5) - 2) * 0.03
    dist = np.sqrt(((nx - cx) * 1.45) ** 2 + (ny - cy) ** 2)
    mask = np.clip((0.36 - dist) * 28.0, 0.0, 1.0)

    # Lighting across object surface
    light = np.clip(0.75 - ((nx - (cx - 0.12)) * 1.6) - ((ny - (cy - 0.14)) * 1.4), 0.12, 1.15)
    surface_tex = 0.80 + 0.35 * n_mid
    fg = np.clip(c2[None, None, :] * light[..., None] * surface_tex[..., None], 0, 255)

    # Background depth-of-field bokeh spots + fine micro-detail on foreground
    img = img * (0.75 + 0.40 * n_mid[..., None])
    img = img * (1.0 - mask[..., None]) + fg * mask[..., None]

    # Subtle realistic sensor grain & micro-texture (breaks flat areas like real camera photos)
    rng = np.random.default_rng(seed + 999)
    grain = rng.normal(0.0, 3.2, (h, w, 3)).astype(np.float32)
    detail = (n_fine[..., None] - 0.5) * (14.0 + 26.0 * mask[..., None])
    final = np.clip(img + detail + grain, 0, 255).astype(np.uint8)
    out = Image.fromarray(final, mode="RGB")
    # Slight optical softening only on very sharp edges
    return out.filter(ImageFilter.GaussianBlur(radius=0.35))


PALETTES = [
    ((228, 214, 198), (74, 96, 84), (186, 118, 72)),
    ((212, 224, 238), (44, 68, 102), (205, 162, 118)),
    ((238, 226, 216), (112, 72, 58), (64, 128, 134)),
    ((200, 212, 206), (52, 76, 62), (178, 136, 94)),
    ((226, 218, 232), (66, 60, 92), (196, 124, 110)),
    ((234, 230, 214), (82, 88, 64), (144, 96, 68)),
    ((208, 222, 230), (48, 74, 88), (190, 146, 96)),
    ((236, 220, 212), (96, 64, 72), (98, 136, 116)),
    ((218, 228, 216), (62, 86, 74), (172, 116, 86)),
    ((224, 222, 236), (58, 70, 98), (184, 138, 104)),
]

main_photo = make_photo_like(42, PALETTES[0])
main_photo.save(os.path.join(OUT_DIR, "photo_scene.png"), optimize=True)

for idx, pal in enumerate(PALETTES, start=1):
    im = make_photo_like(100 + idx * 17, pal)
    im.save(os.path.join(OUT_DIR, f"gallery_photo_{idx}.png"), optimize=True)

print("Generated photo_scene.png and 10 gallery_photo_*.png in", OUT_DIR)
