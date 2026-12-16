import fs from 'node:fs';
import path from 'node:path';

const SITE_DIR = '/work/site';
fs.mkdirSync(SITE_DIR, { recursive: true });

// Put gallery_banner_1 (img_11) as hero LCP image, then the rest 19 images
const order = [11, 1, 2, 3, 4, 5, 16, 17, 6, 7, 8, 9, 10, 12, 13, 14, 15, 18, 19, 20];

function renderPage(mode) {
  const folderMap = {
    jpeg: { dir: 'jpeg', ext: 'jpg' },
    webp: { dir: 'webp', ext: 'webp' },
    avif: { dir: 'avif_s6', ext: 'avif' },
  };

  const imgTag = (idx, isHero) => {
    const id = String(idx).padStart(2, '0');
    const attrs = `width="1600" height="900" decoding="async" ${isHero ? 'fetchpriority="high"' : ''} alt="Sample ${id}"`;
    if (mode === 'picture') {
      return `<picture>
        <source srcset="/images/avif_s6/img_${id}.avif" type="image/avif">
        <source srcset="/images/webp/img_${id}.webp" type="image/webp">
        <img src="/images/jpeg/img_${id}.jpg" ${attrs}>
      </picture>`;
    }
    const { dir, ext } = folderMap[mode];
    return `<img src="/images/${dir}/img_${id}.${ext}" ${attrs}>`;
  };

  const hero = imgTag(order[0], true);
  const cards = order
    .slice(1)
    .map(
      (idx) => `<article class="card">
        ${imgTag(idx, false)}
        <div class="meta">Asset #${String(idx).padStart(2, '0')}</div>
      </article>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Image Format Benchmark (${mode})</title>
<style>
  body { margin: 0; font-family: sans-serif; background: #f8fafc; color: #0f172a; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 24px; }
  .hero img { width: 100%; height: auto; border-radius: 12px; display: block; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-top: 24px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
  .card img { width: 100%; height: auto; display: block; }
  .meta { padding: 10px 14px; font-size: 13px; color: #475569; }
</style>
</head>
<body>
  <div class="wrap">
    <section class="hero">${hero}</section>
    <section class="grid">${cards}</section>
  </div>
</body>
</html>`;
}

for (const mode of ['jpeg', 'webp', 'avif', 'picture']) {
  fs.writeFileSync(path.join(SITE_DIR, `${mode}.html`), renderPage(mode));
}
console.log('Generated HTML pages in', SITE_DIR);
