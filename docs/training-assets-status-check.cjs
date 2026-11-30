// Compare this export with an independently built, untouched staging export.
// Does not write historical snapshots or change comparison tolerances.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('../Frontend/ece-website/node_modules/@playwright/test');
const sharp = require('../Frontend/ece-website/node_modules/sharp');
const front = path.resolve(__dirname, '../Frontend/ece-website');
const control = process.env.EKE_TRAINING_CONTROL;
if (!control || !fs.existsSync(path.join(control, 'out/training/index.html'))) throw Error('Set EKE_TRAINING_CONTROL to the untouched staging frontend export directory');
const evidence = path.join(__dirname, 'training-assets-status');
fs.mkdirSync(evidence, { recursive: true });
const run = process.env.EKE_TRAINING_COMPARE_RUN || 'unchanged';
if (!/^[a-z0-9-]+$/.test(run)) throw Error('Invalid evidence run name');
const output = path.join(evidence, `${run}-comparison.json`);
if (fs.existsSync(output)) throw Error('Refusing to replace comparison evidence');
const servers = [front, control].map((cwd, i) => spawn(process.execPath, ['scripts/serve.mjs'], {
  cwd, windowsHide: true, stdio: 'ignore', env: { ...process.env, PORT: String(3236 + i), API_PROXY_TARGET: '' },
}));
async function ready(port) {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/training/`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Error('Local server did not become ready');
}
async function difference(a, b) {
  const aa = await sharp(a).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bb = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (aa.info.width !== bb.info.width || aa.info.height !== bb.info.height) return { dimensionsDiffer: true };
  let changedPixels = 0, minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  for (let i = 0; i < aa.data.length; i += 4) if (!aa.data.subarray(i, i + 4).equals(bb.data.subarray(i, i + 4))) {
    changedPixels++;
    const pixel = i / 4, x = pixel % aa.info.width, y = Math.floor(pixel / aa.info.width);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { changedPixels, ...(changedPixels ? { bounds: { minX, minY, maxX, maxY } } : {}) };
}
(async () => {
  let browser;
  try {
    await Promise.all([ready(3236), ready(3237)]);
    browser = await chromium.launch({ channel: 'msedge', args: ['--force_low_power_gpu'] });
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send('SystemInfo.getInfo');
    await cdp.detach();
    const result = { browser: browser.version(), renderer: gpu.auxAttributes?.glRenderer, backend: gpu.auxAttributes?.skiaBackendType, controlCommit: 'fb9fe11f', sameExportControl: path.resolve(control) === front, comparisons: [] };
    for (const width of (process.env.EKE_TRAINING_COMPARE_WIDTHS?.split(',').map(Number) || [1440, 768, 390])) {
      for (const route of (process.env.EKE_TRAINING_COMPARE_ROUTES?.split(',') || ['/', '/about/', '/projects/', '/news/', '/opportunities/', '/contact/', '/privacy-policy/', '/training/'])) {
        const captures = [];
        for (const port of [3236, 3237]) {
          const page = await browser.newPage({ viewport: { width, height: 1000 }, locale: 'en-GB', timezoneId: 'Europe/Skopje', reducedMotion: 'reduce' });
          await page.clock.install({ time: new Date('2026-11-30T20:32:05Z') });
          await page.route('**/api/**', r => r.fulfill({ json: r.request().url().includes('/news/public') ? { content: [], totalPages: 0, totalElements: 0, number: 0 } : [] }));
          await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'networkidle' });
          await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })); scrollTo({ top: 0, behavior: 'instant' }); });
          if (route === '/training/') {
            const sections = {};
            for (const [name, selector] of Object.entries({ hero: 'main > section:first-child', intro: 'main > div', approachCard: '[aria-label="Our training approach"] article:first-child', contact: '[aria-label="Partner with EKE"]', footer: 'footer' })) {
              const box = await page.locator(selector).boundingBox();
              sections[name] = await page.screenshot({ fullPage: true, clip: box, animations: 'disabled' });
            }
            captures.push(sections);
          } else captures.push(await page.screenshot({ fullPage: true, animations: 'disabled' }));
          await page.close();
        }
        if (route === '/training/') {
          for (const name of Object.keys(captures[0])) result.comparisons.push({ width, route, section: name, ...await difference(captures[0][name], captures[1][name]) });
        } else {
          const diff = await difference(...captures);
          result.comparisons.push({ width, route, ...diff });
          if (diff.changedPixels || diff.dimensionsDiffer) {
            const label = route.replaceAll('/', '') || 'home';
            captures.forEach((png, i) => fs.writeFileSync(path.join(evidence, `${run}-${label}-${width}-${i}.png`), png));
          }
        }
        console.log(width, route);
      }
    }
    fs.writeFileSync(output, JSON.stringify(result, null, 2));
    const changed = result.comparisons.filter(r => r.dimensionsDiffer || r.changedPixels);
    console.log(JSON.stringify({ comparisons: result.comparisons.length, changed }, null, 2));
    if (changed.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    for (const server of servers) server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
