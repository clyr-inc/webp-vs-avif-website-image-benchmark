import { chromium } from './browser-runner/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const BASE_URL = process.env.TARGET_URL || 'http://web:8080';
const PROFILES = [
  { name: 'mobile_4g_mid', downKbps: 2500, upKbps: 1000, rttMs: 70 },
  { name: 'mobile_3g_slow', downKbps: 1200, upKbps: 500, rttMs: 140 },
];
const PAGES = ['jpeg.html', 'webp.html', 'avif.html', 'picture.html'];
const RUNS = 5;

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const browser = await chromium.launch({ headless: true });
const results = [];

for (const prof of PROFILES) {
  for (const pageName of PAGES) {
    const lcps = [];
    const loads = [];
    const bytesList = [];
    const imageMimes = new Set();

    for (let r = 0; r < RUNS; r++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();

      await page.addInitScript(() => {
        window.__lcpMs = 0;
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length > 0) {
            window.__lcpMs = entries[entries.length - 1].startTime;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });

      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: prof.rttMs,
        downloadThroughput: (prof.downKbps * 1024) / 8,
        uploadThroughput: (prof.upKbps * 1024) / 8,
      });

      let totalEncodedBytes = 0;
      cdp.on('Network.loadingFinished', (ev) => {
        totalEncodedBytes += ev.encodedDataLength || 0;
      });
      cdp.on('Network.responseReceived', (ev) => {
        if (ev.type === 'Image' && ev.response?.mimeType) {
          imageMimes.add(ev.response.mimeType);
        }
      });

      const t0 = performance.now();
      await page.goto(`${BASE_URL}/${pageName}`, { waitUntil: 'load', timeout: 120000 });
      // Ensure every image finished decoding as well
      const stats = await page.evaluate(async () => {
        const imgs = Array.from(document.images);
        await Promise.all(imgs.map((im) => im.decode().catch(() => {})));
        return { lcpMs: window.__lcpMs, imgCount: imgs.length };
      });
      const fullLoadMs = performance.now() - t0;

      lcps.push(stats.lcpMs);
      loads.push(fullLoadMs);
      bytesList.push(totalEncodedBytes);
      await context.close();
    }

    const row = {
      profile: prof.name,
      page: pageName,
      lcp_ms_median: Math.round(median(lcps)),
      full_load_ms_median: Math.round(median(loads)),
      transfer_kb_median: Math.round((median(bytesList) / 1024) * 10) / 10,
      image_mimes: Array.from(imageMimes),
    };
    results.push(row);
    console.log(
      `${prof.name.padEnd(15)} | ${pageName.padEnd(12)} | LCP ${String(row.lcp_ms_median).padStart(5)} ms | Full ${String(row.full_load_ms_median).padStart(5)} ms | ${String(row.transfer_kb_median).padStart(7)} KB | MIME ${row.image_mimes.join(',')}`
    );
  }
}

await browser.close();
fs.mkdirSync('/work/results', { recursive: true });
fs.writeFileSync('/work/results/browser_metrics.json', JSON.stringify(results, null, 2));
