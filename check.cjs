// Run with: node tests/check.cjs (requires Playwright and Chromium).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    // Generate local PNG icons from the editable SVG; no image service required.
    const iconPage = await browser.newPage();
    const svg = fs.readFileSync('icons/icon.svg', 'utf8');
    for (const [size, name] of [[192, 'icon-192'], [512, 'icon-512'], [180, 'apple-touch-icon']]) {
      await iconPage.setViewportSize({ width: size, height: size });
      await iconPage.setContent(`<style>body{margin:0}svg{width:100vw;height:100vh;display:block}</style>${svg}`);
      await iconPage.screenshot({ path: `icons/${name}.png` });
    }
    await iconPage.close();

    // Isolate random-number logic so rejection and boundary cases are deterministic.
    const source = fs.readFileSync('app.js', 'utf8').split('const history =')[0];
    let samples = [], calls = 0;
    const sandbox = { crypto: { getRandomValues(buffer) { calls++; buffer[0] = samples.shift(); } } };
    vm.createContext(sandbox);
    vm.runInContext(source, sandbox);
    for (const sides of [4, 6, 8, 10, 12, 20, 100]) {
      samples = [0]; assert.equal(sandbox.rollDie(sides), 1);
      samples = [sides - 1]; assert.equal(sandbox.rollDie(sides), sides);
    }
    calls = 0; samples = [4294967295, 19];
    assert.equal(sandbox.rollDie(20), 20);
    assert.equal(calls, 2, 'Biased tail must be rejected');
    assert.throws(() => sandbox.rollDie(0));
    vm.runInContext('crypto = undefined', sandbox);
    assert.ok(sandbox.rollDie(100) >= 1 && sandbox.rollDie(100) <= 100);

    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://localhost:8000/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    for (const sides of [4, 6, 8, 10, 12, 20, 100]) {
      await page.locator(`[data-sides="${sides}"]`).click();
      const value = Number(await page.locator('#result').textContent());
      assert.ok(value >= 1 && value <= sides);
    }
    assert.equal(await page.locator('#history li').count(), 5);
    assert.match(await page.locator('#history li').first().textContent(), /d100/);
    await page.evaluate(() => { window.savedRandom = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = buffer => { buffer[0] = 19; return buffer; }; });
    await page.locator('[data-sides="20"]').click();
    assert.match(await page.locator('#message').textContent(), /Natural 20/);
    assert.ok(await page.locator('.critical').count());
    await page.evaluate(() => { crypto.getRandomValues = buffer => { buffer[0] = 0; return buffer; }; });
    await page.locator('[data-sides="20"]').click();
    assert.match(await page.locator('#message').textContent(), /Natural 1/);
    await page.locator('[data-sides="6"]').click();
    assert.equal(await page.locator('.fumble').count(), 0);
    for (const width of [320, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}px`);
      for (const button of await page.locator('button').all()) {
        const box = await button.boundingBox();
        assert.ok(box.width >= 44 && box.height >= 44);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: '/tmp/orins-dice-mobile.png', fullPage: true });
    await context.setOffline(true);
    await page.reload();
    await page.locator('[data-sides="100"]').click();
    assert.ok(Number(await page.locator('#result').textContent()) >= 1);
    assert.equal(errors.length, 0, errors.join('\n'));
    await context.close();
    console.log('PASS: random boundaries, rejection sampling, all dice, history, critical rolls, mobile sizing, offline reload, and no browser errors.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
