// Usage: node scripts/check.mjs apps/<folder> [outDir]
import { createRequire } from 'module';
// Opens every screen of a prototype in a phone viewport, fails on JS errors,
// and saves a screenshot per screen for visual review.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

import path from 'path';
import fs from 'fs';
import os from 'os';
import { execSync } from 'child_process';

const dir = process.argv[2];
if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) { console.error('usage: node scripts/check.mjs apps/<folder> [outDir]'); process.exit(2); }
const out = process.argv[3] || path.join(process.env.TMPDIR || '/tmp', 'proto-shots', path.basename(dir));
fs.mkdirSync(out, { recursive: true });

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
const errors = [];
const url = 'file://' + path.resolve(dir, 'index.html');

for (const [label, vp] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  // Serve jsdelivr npm files from a local npm cache, so checks work even where CDNs are blocked.
  await page.route('https://cdn.jsdelivr.net/npm/**', async route => {
    const m = new URL(route.request().url()).pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/);
    if (!m) return route.continue();
    const [, pkg, ver, file] = m;
    const cache = path.join(os.tmpdir(), 'proto-vendor', `${pkg.replace('/', '__')}@${ver}`);
    const local = path.join(cache, 'node_modules', pkg, file);
    try {
      if (!fs.existsSync(local)) execSync(`npm i --silent --no-save --prefix "${cache}" "${pkg}@${ver}"`, { stdio: 'ignore' });
      return route.fulfill({ path: local, contentType: file.endsWith('.css') ? 'text/css' : 'application/javascript' });
    } catch { return route.continue(); }
  });
  page.on('pageerror', e => errors.push(`[${label}] ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${label}] console: ${m.text()}`); });
  await page.goto(url, { waitUntil: 'networkidle' });
  const screens = await page.$$eval('.screen[data-screen]', els => els.map(e => e.dataset.screen));
  if (!screens.length) errors.push('no .screen[data-screen] found');
  const shots = label === 'phone' ? screens : screens.slice(0, 1);
  for (const s of shots) {
    await page.evaluate(n => { location.hash = n; }, s);
    await page.waitForTimeout(350);
    const visible = await page.$eval(`.screen[data-screen="${s}"]`, el => el.classList.contains('active'));
    if (!visible) errors.push(`[${label}] screen "${s}" did not become active`);
    await page.screenshot({ path: path.join(out, `${label}-${s}.png`) });
  }
  // every data-go / data-tab target must exist
  const missing = await page.$$eval('[data-go],[data-tab]', (els) => {
    const names = new Set([...document.querySelectorAll('.screen[data-screen]')].map(e => e.dataset.screen));
    return [...new Set(els.map(e => e.dataset.go || e.dataset.tab))].filter(n => !names.has(n));
  });
  missing.forEach(m => errors.push(`[${label}] link to missing screen "${m}"`));
  const sheets = await page.$$eval('[data-sheet]', els => [...new Set(els.map(e => e.dataset.sheet))].filter(id => !document.getElementById(id)));
  sheets.forEach(m => errors.push(`[${label}] link to missing sheet "${m}"`));
  await ctx.close();
}
await browser.close();

console.log(`screenshots: ${out}`);
if (errors.length) { console.error('PROBLEMS:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log('OK — no errors');
