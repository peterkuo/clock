import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isAllowedPreviewFile } from './preview.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 },
    { name: 'portrait', width: 375, height: 812 },
    { name: 'narrow', width: 320, height: 568 },
    { name: 'landscape', width: 844, height: 390 }
  ];

  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.width <= 700 });
      const page = await context.newPage();
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const layout = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const buttons = [...document.querySelectorAll('header button:not([hidden])')].map(b => {
          const r = b.getBoundingClientRect();
          return { id: b.id, w: Math.round(r.width), h: Math.round(r.height) };
        });
        const picker = document.getElementById('faces');
        const row = getComputedStyle(picker).flexDirection === 'row';
        const thumbs = [...picker.querySelectorAll('button')].map(b => {
          const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { w: r.width, h: r.height, x: r.left, right: r.right, top: r.top, reachable: hit?.closest('button') === b };
        });
        return { overflow, buttons, thumbs, row, available: picker.clientWidth, content: picker.scrollWidth,
          version: document.getElementById('version')?.textContent || '' };
      });
      if (layout.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (!/^v\d{3,}$/.test(layout.version)) failures.push(`[${vp.name}] invalid version: ${layout.version}`);
      for (const b of layout.buttons) {
        if (b.w < 44 || b.h < 44) failures.push(`[${vp.name}] header button #${b.id} too small: ${b.w}x${b.h}`);
      }
      // keep-clock: the nine portrait targets share one row, even on 320px screens.
      const compact = layout.row && vp.width <= 700 && vp.height >= vp.width;
      if (layout.thumbs.length !== 9) failures.push(`[${vp.name}] expected nine faces`);
      if (compact && (layout.content > layout.available || layout.available < vp.width - 8)) {
        failures.push(`[${vp.name}] face row clipped or inset too far`);
      }
      for (const [i, th] of layout.thumbs.entries()) {
        const minWidth = compact ? Math.min(44, layout.available / 9) : 44;
        if (th.w < minWidth - 0.05 || th.h < 44) failures.push(`[${vp.name}] face ${i} too small: ${th.w}x${th.h}`);
        if (compact && (!th.reachable || th.x < 0 || th.right > vp.width + 0.05 ||
            Math.abs(th.top - layout.thumbs[0].top) > 0.5 ||
            (i && layout.thumbs[i - 1].right > th.x + 0.05))) {
          failures.push(`[${vp.name}] face ${i} not individually reachable`);
        }
      }
      if (compact) {
        const faces = page.locator('#faces button');
        for (let i = 0; i < layout.thumbs.length; i++) {
          const button = faces.nth(i);
          await button.tap({ timeout: 3000 });
          if (await button.getAttribute('aria-pressed') !== 'true') failures.push(`[${vp.name}] tap missed face ${i}`);
        }
      }
      await context.close();
    }

    // Core interactions, shortcuts, share toast stability, and localStorage recovery.
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('clock.face', 'corrupted-face');
        localStorage.setItem('clock.seconds', '{bad-json');
      } catch {}
    });
    const page = await context.newPage();
    page.on('console', msg => { if (msg.type() === 'error') failures.push(`[flow] console.error: ${msg.text()}`); });
    page.on('pageerror', err => failures.push(`[flow] pageerror: ${err.message}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    const recovered = await page.evaluate(() => ({
      face: document.getElementById('clock')?.classList.contains('minimal'),
      schema: localStorage.getItem('clock.schemaVersion')
    }));
    if (!recovered.face || recovered.schema !== '1') failures.push(`[flow] storage recovery failed: ${JSON.stringify(recovered)}`);
    await context.close();

    // Switch face, toggle night mode, reload and verify persistence.
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p2 = await ctx2.newPage();
    p2.on('console', msg => { if (msg.type() === 'error') failures.push(`[persist] console.error: ${msg.text()}`); });
    p2.on('pageerror', err => failures.push(`[persist] pageerror: ${err.message}`));
    await p2.goto(url, { waitUntil: 'networkidle' });
    await p2.locator('#faces button').nth(2).click();
    await p2.locator('#night').click();
    await p2.reload({ waitUntil: 'networkidle' });
    const persisted = await p2.evaluate(() => ({
      face: localStorage.getItem('clock.face'),
      night: document.documentElement.classList.contains('dark'),
      headerOpacity: parseFloat(getComputedStyle(document.querySelector('header')).opacity),
      facesOpacity: parseFloat(getComputedStyle(document.getElementById('faces')).opacity)
    }));
    if (persisted.face !== 'led' || !persisted.night) failures.push(`[persist] state not restored: ${JSON.stringify(persisted)}`);
    if (persisted.headerOpacity > 0.5 || persisted.facesOpacity > 0.5) failures.push(`[persist] night mode did not dim header/faces: ${JSON.stringify(persisted)}`);

    // '?' shortcut opens Help; Share clipboard fallback copies ?face=led and shows non-shifting toast that auto-fades (~1.8s).
    await p2.keyboard.press('?');
    const helpOpen = await p2.evaluate(() => document.getElementById('instructions')?.open);
    if (!helpOpen) failures.push('[flow] ? shortcut did not open Help');
    const beforeY = await p2.evaluate(() => document.getElementById('usage')?.getBoundingClientRect().top);
    await p2.evaluate(() => {
      window.__copiedUrl = '';
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.__copiedUrl = text; } }, configurable: true });
    });
    await p2.locator('#share').click();
    const toastCheck = await p2.evaluate(() => ({
      usageTop: document.getElementById('usage')?.getBoundingClientRect().top,
      toastText: document.getElementById('toast')?.textContent || '',
      toastShow: document.getElementById('toast')?.classList.contains('show'),
      copiedUrl: window.__copiedUrl || ''
    }));
    if (Math.abs(toastCheck.usageTop - beforeY) > 0.5) failures.push(`[flow] share toast shifted layout: ${beforeY} -> ${toastCheck.usageTop}`);
    if (!toastCheck.toastShow || !toastCheck.toastText) failures.push('[flow] share toast did not appear');
    if (toastCheck.copiedUrl !== 'https://peterkuo.github.io/clock/?face=led') failures.push(`[flow] share URL expected ?face=led, got: ${toastCheck.copiedUrl}`);
    await p2.waitForTimeout(2150);
    const toastHidden = await p2.evaluate(() => !document.getElementById('toast')?.classList.contains('show'));
    if (!toastHidden) failures.push('[flow] share toast did not auto-fade');
    await p2.keyboard.press('Escape');
    if (await p2.evaluate(() => document.getElementById('instructions')?.open)) failures.push('[flow] Escape did not close Help');
    await ctx2.close();

    // Offline single-file smoke test over file://.
    const offlineCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, offline: true });
    const offlinePage = await offlineCtx.newPage();
    offlinePage.on('pageerror', err => failures.push(`[offline] pageerror: ${err.message}`));
    const offlineUrl = pathToFileURL(fileURLToPath(new URL('../offline.html', import.meta.url))).href;
    await offlinePage.goto(offlineUrl, { waitUntil: 'load' });
    const offlineState = await offlinePage.evaluate(() => ({
      version: document.getElementById('version')?.textContent || '',
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    }));
    if (!/^v\d{3,}$/.test(offlineState.version)) failures.push(`[offline] invalid version: ${offlineState.version}`);
    if (offlineState.overflow) failures.push('[offline] horizontal overflow on file://');
    await offlineCtx.close();
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: 5 viewports (1280x800, 390x844, 375x812, 320x568, 844x390), 44px controls and nine tappable portrait faces, storage/R053/toast/shortcuts/file:// OK, 0 errors');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
