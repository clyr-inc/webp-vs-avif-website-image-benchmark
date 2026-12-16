import json
import os
import statistics
import time
import numpy as np
from PIL import Image

ORIG_DIR = "/work/assets/originals"
OUT_SITE = "/work/site/images"
RES_DIR = "/work/results"
os.makedirs(RES_DIR, exist_ok=True)


def compute_metrics(ref_img: Image.Image, test_path: str) -> tuple[float, float]:
    test_img = Image.open(test_path).convert("RGB")
    ref_arr = np.asarray(ref_img.convert("RGB"), dtype=np.float64)
    test_arr = np.asarray(test_img, dtype=np.float64)

    mse = np.mean((ref_arr - test_arr) ** 2)
    psnr = 99.99 if mse == 0 else float(10.0 * np.log10((255.0 ** 2) / mse))

    r_y = np.asarray(ref_img.convert("L"), dtype=np.float64)
    t_y = np.asarray(test_img.convert("L"), dtype=np.float64)

    sigma = 1.5
    radius = 5
    ax = np.arange(-radius, radius + 1, dtype=np.float64)
    k = np.exp(-0.5 * (ax / sigma) ** 2)
    k /= k.sum()

    def blur(arr: np.ndarray) -> np.ndarray:
        p = np.pad(arr, ((0, 0), (radius, radius)), mode="edge")
        tmp = sum(k[i] * p[:, i : i + arr.shape[1]] for i in range(len(k)))
        p2 = np.pad(tmp, ((radius, radius), (0, 0)), mode="edge")
        return sum(k[i] * p2[i : i + arr.shape[0], :] for i in range(len(k)))

    mu1 = blur(r_y)
    mu2 = blur(t_y)
    mu1_sq = mu1 * mu1
    mu2_sq = mu2 * mu2
    mu1_mu2 = mu1 * mu2
    sigma1_sq = blur(r_y * r_y) - mu1_sq
    sigma2_sq = blur(t_y * t_y) - mu2_sq
    sigma12 = blur(r_y * t_y) - mu1_mu2

    c1 = (0.01 * 255.0) ** 2
    c2 = (0.03 * 255.0) ** 2
    ssim_map = ((2.0 * mu1_mu2 + c1) * (2.0 * sigma12 + c2)) / (
        (mu1_sq + mu2_sq + c1) * (sigma1_sq + sigma2_sq + c2)
    )
    return round(psnr, 2), round(float(np.mean(ssim_map)), 5)


PRESETS = [
    ("png_opt", "png", {"optimize": True}, 1),
    ("jpeg_q82", "jpg", {"format": "JPEG", "quality": 82, "optimize": True, "progressive": True}, 3),
    ("webp_q80", "webp", {"format": "WEBP", "quality": 80, "method": 4}, 3),
    ("webp_lossless", "webp", {"format": "WEBP", "lossless": True, "method": 4}, 3),
    ("avif_q65_s8", "avif", {"format": "AVIF", "quality": 65, "speed": 8}, 3),
    ("avif_q65_s6", "avif", {"format": "AVIF", "quality": 65, "speed": 6}, 3),
    ("avif_q75_s6", "avif", {"format": "AVIF", "quality": 75, "speed": 6}, 3),
    ("avif_q75_s6_444", "avif", {"format": "AVIF", "quality": 75, "speed": 6, "subsampling": "4:4:4"}, 2),
    ("avif_q65_s4", "avif", {"format": "AVIF", "quality": 65, "speed": 4}, 1),
]

SUBJECTS = ["photo_scene", "hero_banner", "ui_screenshot"]

_warm = Image.open(os.path.join(ORIG_DIR, "photo_scene.png")).convert("RGB")
_warm.save("/tmp/warm.webp", format="WEBP", quality=80)
_warm.save("/tmp/warm.avif", format="AVIF", quality=65, speed=8)

single_results = []
out_single_dir = "/work/assets/encoded_single"
os.makedirs(out_single_dir, exist_ok=True)

for subj in SUBJECTS:
    orig_path = os.path.join(ORIG_DIR, f"{subj}.png")
    orig_img = Image.open(orig_path).convert("RGB")
    orig_bytes = os.path.getsize(orig_path)

    for name, ext, kwargs, runs in PRESETS:
        target = os.path.join(out_single_dir, f"{subj}_{name}.{ext}")
        enc_times = []
        for _ in range(runs):
            t0 = time.perf_counter()
            orig_img.save(target, **kwargs)
            enc_times.append((time.perf_counter() - t0) * 1000.0)

        dec_times = []
        for _ in range(3):
            t0 = time.perf_counter()
            im_dec = Image.open(target)
            im_dec.load()
            _ = im_dec.convert("RGB")
            dec_times.append((time.perf_counter() - t0) * 1000.0)

        size_bytes = os.path.getsize(target)
        psnr, ssim = compute_metrics(orig_img, target)
        row = {
            "subject": subj,
            "preset": name,
            "ext": ext,
            "orig_kb": round(orig_bytes / 1024, 1),
            "size_kb": round(size_bytes / 1024, 1),
            "size_bytes": size_bytes,
            "encode_ms_median": round(statistics.median(enc_times), 1),
            "decode_ms_median": round(statistics.median(dec_times), 1),
            "psnr_db": psnr,
            "ssim": ssim,
        }
        single_results.append(row)
        print(
            f"{subj:14s} | {name:16s} | {row['size_kb']:7.1f} KB | enc {row['encode_ms_median']:7.1f} ms | dec {row['decode_ms_median']:5.1f} ms | PSNR {psnr:5.2f} | SSIM {ssim:.5f}",
            flush=True,
        )

gallery_files = (
    [f"gallery_photo_{i}.png" for i in range(1, 11)]
    + [f"gallery_banner_{i}.png" for i in range(1, 6)]
    + [f"gallery_ui_{i}.png" for i in range(1, 6)]
)

batch_presets = {
    "jpeg": ("jpg", {"format": "JPEG", "quality": 82, "optimize": True, "progressive": True}),
    "webp": ("webp", {"format": "WEBP", "quality": 80, "method": 4}),
    "avif_s8": ("avif", {"format": "AVIF", "quality": 65, "speed": 8}),
    "avif_s6": ("avif", {"format": "AVIF", "quality": 65, "speed": 6}),
}

batch_results = []
for fmt_key, (ext, kwargs) in batch_presets.items():
    fmt_dir = os.path.join(OUT_SITE, fmt_key)
    os.makedirs(fmt_dir, exist_ok=True)
    t_start = time.perf_counter()
    total_bytes = 0
    for idx, fname in enumerate(gallery_files, start=1):
        im = Image.open(os.path.join(ORIG_DIR, fname)).convert("RGB")
        out_p = os.path.join(fmt_dir, f"img_{idx:02d}.{ext}")
        im.save(out_p, **kwargs)
        total_bytes += os.path.getsize(out_p)
    elapsed_s = time.perf_counter() - t_start
    res = {
        "preset": fmt_key,
        "count": len(gallery_files),
        "total_kb": round(total_bytes / 1024, 1),
        "total_mb": round(total_bytes / (1024 * 1024), 2),
        "batch_encode_sec": round(elapsed_s, 2),
        "per_image_ms": round((elapsed_s * 1000.0) / len(gallery_files), 1),
    }
    batch_results.append(res)
    print(
        f"BATCH-20 | {fmt_key:8s} | {res['total_kb']:7.1f} KB ({res['total_mb']} MB) | {res['batch_encode_sec']:6.2f} s ({res['per_image_ms']} ms/img)",
        flush=True,
    )

with open(os.path.join(RES_DIR, "encode_metrics.json"), "w") as f:
    json.dump({"single": single_results, "batch_20": batch_results}, f, indent=2)
print("SAVED_ENCODE_METRICS", flush=True)
