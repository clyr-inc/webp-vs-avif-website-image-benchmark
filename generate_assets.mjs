import { chromium } from './browser-runner/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = '/work/assets/originals';
fs.mkdirSync(OUT_DIR, { recursive: true });

function bannerHtml(variant) {
  const palettes = [
    ['#0f172a', '#1e3a8a', '#0284c7'],
    ['#1e1b4b', '#4c1d95', '#db2777'],
    ['#064e3b', '#047857', '#0ea5e9'],
    ['#312e81', '#1d4ed8', '#14b8a6'],
    ['#18181b', '#3f3f46', '#f97316'],
  ];
  const [c1, c2, c3] = palettes[variant % palettes.length];
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1600px; height: 900px; overflow: hidden;
    font-family: "Liberation Sans", sans-serif;
    background: radial-gradient(circle at 20% 25%, ${c3}55 0%, transparent 45%),
                radial-gradient(circle at 80% 75%, ${c2}88 0%, transparent 50%),
                linear-gradient(135deg, ${c1} 0%, ${c2} 60%, ${c3} 100%);
    color: #ffffff;
    display: flex; align-items: center; justify-content: space-between;
    padding: 96px;
  }
  .left { max-width: 780px; }
  .badge {
    display: inline-block; padding: 10px 20px; border-radius: 999px;
    background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.28);
    font-size: 20px; letter-spacing: 0.08em; margin-bottom: 28px;
  }
  h1 { font-size: 72px; line-height: 1.1; font-weight: 700; margin-bottom: 28px; }
  p { font-size: 28px; line-height: 1.5; color: rgba(255,255,255,0.85); margin-bottom: 40px; }
  .cta {
    display: inline-block; padding: 20px 40px; border-radius: 14px;
    background: #ffffff; color: #0f172a; font-size: 24px; font-weight: 700;
  }
  .card {
    width: 560px; padding: 40px; border-radius: 28px;
    background: rgba(255,255,255,0.10); border: 1px solid rgba(255,255,255,0.25);
    box-shadow: 0 32px 80px rgba(0,0,0,0.35);
  }
  .metric-row { display: flex; justify-content: space-between; padding: 18px 0; border-bottom: 1px solid rgba(255,255,255,0.16); }
  .metric-row:last-child { border-bottom: none; }
  .metric-label { font-size: 20px; color: rgba(255,255,255,0.75); }
  .metric-val { font-size: 28px; font-weight: 700; }
</style>
</head>
<body>
  <div class="left">
    <div class="badge">RELEASE BENCHMARK 2026 / SERIES 0${variant + 1}</div>
    <h1>Next-Gen Web Delivery &amp; Visual Pipeline</h1>
    <p>Consistent gradient transitions, crisp display typography, and predictable layout framing across desktop and mobile viewports.</p>
    <div class="cta">Inspect Performance Metrics</div>
  </div>
  <div class="card">
    <div class="metric-row"><span class="metric-label">Viewport Width</span><span class="metric-val">1600 x 900 px</span></div>
    <div class="metric-row"><span class="metric-label">Color Depth</span><span class="metric-val">24-bit sRGB</span></div>
    <div class="metric-row"><span class="metric-label">Gradient Stops</span><span class="metric-val">Smooth Radial</span></div>
    <div class="metric-row"><span class="metric-label">Variant ID</span><span class="metric-val">HERO-B0${variant + 1}</span></div>
  </div>
</body>
</html>`;
}

function uiHtml(variant) {
  const rows = Array.from({ length: 10 }, (_, i) => {
    const id = 1040 + variant * 10 + i;
    const status = i % 3 === 0 ? 'Active' : i % 3 === 1 ? 'Pending' : 'Verified';
    const cls = i % 3 === 0 ? 'st-ok' : i % 3 === 1 ? 'st-warn' : 'st-info';
    const latency = (12.4 + ((i * 7 + variant * 3) % 45) * 0.8).toFixed(1);
    const size = 180 + ((i * 37 + variant * 19) % 420);
    return `<tr>
      <td>ORD-${id}</td>
      <td>catalog-asset-${id}.webp</td>
      <td><span class="pill ${cls}">${status}</span></td>
      <td class="num">${size} KB</td>
      <td class="num">${latency} ms</td>
      <td>2026-12-${String((i % 15) + 1).padStart(2, '0')}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1600px; height: 900px; overflow: hidden;
    font-family: "Liberation Sans", sans-serif;
    background: #f8fafc; color: #0f172a; display: flex;
  }
  .sidebar { width: 250px; background: #0f172a; color: #cbd5e1; padding: 32px 24px; }
  .logo { font-size: 24px; font-weight: 700; color: #ffffff; margin-bottom: 36px; }
  .nav-item { padding: 12px 16px; border-radius: 8px; margin-bottom: 8px; font-size: 16px; }
  .nav-item.active { background: #1e293b; color: #ffffff; font-weight: 700; }
  .main { flex: 1; padding: 36px 44px; }
  .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; }
  .header h1 { font-size: 28px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 28px; }
  .kpi { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
  .kpi-title { font-size: 14px; color: #64748b; margin-bottom: 8px; }
  .kpi-num { font-size: 30px; font-weight: 700; color: #0f172a; }
  .panel { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
  .panel-head { padding: 16px 24px; border-bottom: 1px solid #e2e8f0; font-weight: 700; font-size: 17px; display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  th, td { padding: 12px 20px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f1f5f9; color: #475569; font-weight: 700; font-size: 13px; text-transform: uppercase; }
  td.num { text-align: right; font-family: "Liberation Mono", monospace; }
  .pill { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  .st-ok { background: #dcfce7; color: #166534; }
  .st-warn { background: #fef3c7; color: #92400e; }
  .st-info { background: #dbeafe; color: #1e40af; }
</style>
</head>
<body>
  <div class="sidebar">
    <div class="logo">AssetOps Console</div>
    <div class="nav-item active">Media Pipeline</div>
    <div class="nav-item">CDN Cache Rules</div>
    <div class="nav-item">Origin Storage</div>
    <div class="nav-item">Core Web Vitals</div>
    <div class="nav-item">Audit Logs</div>
  </div>
  <div class="main">
    <div class="header">
      <h1>Image Delivery &amp; Asset Status (Batch #${variant + 1})</h1>
      <div style="font-size:14px;color:#64748b;">1px borders / 15px table text / sRGB</div>
    </div>
    <div class="kpis">
      <div class="kpi"><div class="kpi-title">Total Assets</div><div class="kpi-num">${1240 + variant * 120}</div></div>
      <div class="kpi"><div class="kpi-title">Median Transfer</div><div class="kpi-num">${210 + variant * 14} KB</div></div>
      <div class="kpi"><div class="kpi-title">Cache Hit Ratio</div><div class="kpi-num">98.${4 + variant}%</div></div>
      <div class="kpi"><div class="kpi-title">Error Rate</div><div class="kpi-num">0.02%</div></div>
    </div>
    <div class="panel">
      <div class="panel-head"><span>Recent Asset Pipeline Jobs</span><span style="color:#64748b;font-weight:400;">Showing 10 rows</span></div>
      <table>
        <thead><tr><th>Job ID</th><th>Filename</th><th>State</th><th style="text-align:right">Payload</th><th style="text-align:right">Encode</th><th>Updated</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

// Main hero_banner and ui_screenshot + 5 gallery variants each
await page.setContent(bannerHtml(0));
await page.screenshot({ path: path.join(OUT_DIR, 'hero_banner.png') });
await page.setContent(uiHtml(0));
await page.screenshot({ path: path.join(OUT_DIR, 'ui_screenshot.png') });

for (let i = 0; i < 5; i++) {
  await page.setContent(bannerHtml(i));
  await page.screenshot({ path: path.join(OUT_DIR, `gallery_banner_${i + 1}.png`) });
  await page.setContent(uiHtml(i));
  await page.screenshot({ path: path.join(OUT_DIR, `gallery_ui_${i + 1}.png`) });
}

await browser.close();
console.log('Generated Chromium UI & banner PNG assets in', OUT_DIR);
