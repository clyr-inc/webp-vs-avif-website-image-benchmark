# WebP vs AVIF vs JPEG Website Image Benchmark

Reproducible isolated Docker benchmark comparing **JPEG**, **WebP (lossy & lossless)**, and **AVIF** across three common web image categories (`1600x900` photo-like scene, gradient hero banner, and crisp UI screenshot) as well as real Chromium LCP / full-load timing over Nginx in an air-gapped Compose network (`internal: true`).

## What Is Measured

1. **Single-image compression, quality, and CPU time (`bench_encode.py`)**
   - File size (KB), encode time (ms), decode time (ms), PSNR (dB), and luminance SSIM.
   - Tested across JPEG (`q=82`), WebP (`q=80`, `lossless`), and AVIF (`q=65 speed=8/6/4`, `q=75 speed=6`, `4:4:4` subsampling).
2. **20-image batch conversion (`bench_encode.py`)**
   - 10 photo-like scenes + 5 hero banners + 5 UI screenshots converted sequentially.
3. **Browser transfer & LCP (`bench_browser.mjs`)**
   - Nginx `1.28.2` serving 20-image gallery pages (`jpeg.html`, `webp.html`, `avif.html`, `picture.html`) to Playwright Chromium (`v1.55.0-noble`) inside an `internal: true` bridge network under emulated mobile throttling (`2.5 Mbps / 70 ms RTT` and `1.2 Mbps / 140 ms RTT`).

## Reproduction (Container-Isolated)

All dependency installation and execution run inside containers without installing packages on the host.

```bash
# 1. Install pinned Python wheels & Node playwright-core inside containers
docker run --rm --cap-drop=ALL --security-opt=no-new-privileges \
  -v "$PWD:/work" -w /work python:3.12-slim \
  pip install --no-cache-dir --only-binary=:all: --target /work/pydeps -r /work/requirements.txt

docker run --rm --cap-drop=ALL --security-opt=no-new-privileges \
  -v "$PWD:/work" -w /work node:22-slim \
  npm install --ignore-scripts --prefix /work/browser-runner playwright-core@1.55.0

# 2. Generate deterministic 1600x900 test assets (air-gapped)
docker run --rm --network=none --cap-drop=ALL --security-opt=no-new-privileges \
  -v "$PWD:/work" -w /work mcr.microsoft.com/playwright:v1.55.0-noble \
  node /work/generate_assets.mjs

docker run --rm --network=none --cap-drop=ALL --security-opt=no-new-privileges \
  -e PYTHONPATH=/work/pydeps -v "$PWD:/work" -w /work python:3.12-slim \
  python3 -u /work/generate_photos.py

# 3. Run encoding, SSIM/PSNR, and batch benchmark (air-gapped)
docker run --rm --network=none --cap-drop=ALL --security-opt=no-new-privileges \
  -e PYTHONPATH=/work/pydeps -v "$PWD:/work" -w /work python:3.12-slim \
  python3 -u /work/bench_encode.py

# 4. Build HTML pages and run Nginx + Chromium LCP benchmark (internal: true network)
docker run --rm --network=none --cap-drop=ALL --security-opt=no-new-privileges \
  -v "$PWD:/work" -w /work node:22-slim node /work/build_site.mjs

docker compose up --abort-on-container-exit --exit-code-from runner
docker compose down -v
```

## Recorded Outputs

- `results/encode_metrics.json`: Single-image and 20-image batch metrics (note: Python `python:3.12-slim` measurements in the committed snapshot ran inside a `linux/amd64` container on Apple Silicon; relative speed ratios across formats were measured under identical container conditions).
- `results/browser_metrics.json`: Median LCP, full load time, and transfer KB across 5 runs per profile.
