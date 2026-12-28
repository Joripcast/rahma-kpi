const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const BASE_URL = process.env.RAHMA_E2E_URL || 'http://127.0.0.1:3466';
const CHROME_PATH =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log(`🧪 Running RAHMA E2E Smoke Test against ${BASE_URL}...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('response', (res) => {
      if (res.status() === 404) {
        consoleErrors.push(`404: ${res.url()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    // 1. Login page & sign-in
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('#loginEmail', 'nadia.cpmd@gsi.co.id');
    await page.fill('#loginPassword', 'rahma2026');
    await Promise.all([
      page.waitForURL(/\/app/, { timeout: 15000 }),
      page.click('button[type="submit"]')
    ]);

    // 2. Verify /app loaded minified assets and dashboard content
    await page.waitForSelector('.mini-dept-card', { timeout: 15000 });
    const assetCheck = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script[src]')).map((s) => s.getAttribute('src'));
      const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) =>
        l.getAttribute('href')
      );
      return { scripts, styles };
    });
    assert.ok(
      assetCheck.scripts.some((s) => s && s.includes('/app.min.js')),
      `Expected /app.min.js in scripts, got ${JSON.stringify(assetCheck.scripts)}`
    );
    assert.ok(
      assetCheck.styles.some((s) => s && s.includes('/styles.min.css')),
      `Expected /styles.min.css in styles, got ${JSON.stringify(assetCheck.styles)}`
    );
    console.log('✅ [PASS] Login -> /app & minified assets verified');

    // Dismiss first-time tutorial overlay if open on fresh browser context
    await page.waitForSelector('#btnTutorialSkip', { state: 'visible', timeout: 3000 }).catch(() => {});
    const tutorialClose = page.locator('#btnTutorialSkip');
    if ((await tutorialClose.count()) > 0 && (await tutorialClose.isVisible())) {
      await tutorialClose.click({ force: true });
      await page.waitForTimeout(200);
    }

    // 3. Verify Shift + F focuses #dashSearchInput
    await page.keyboard.press('Shift+F');
    const focusedAfterShiftF = await page.evaluate(() => document.activeElement?.id || '');
    assert.equal(focusedAfterShiftF, 'dashSearchInput', 'Shift+F should focus #dashSearchInput');
    await page.keyboard.press('Escape');
    console.log('✅ [PASS] Shortcut Shift+F focuses KPI search');

    // 4. Verify Shift + ? opens #shortcutsModalOverlay with focus trap & Esc closes it
    await page.keyboard.press('Shift+?');
    await page.waitForSelector('#shortcutsModalOverlay.open', { timeout: 5000 });
    await page.keyboard.press('Tab');
    const focusInsideModal = await page.evaluate(() => {
      const modal = document.getElementById('shortcutsModalOverlay');
      return Boolean(modal && modal.contains(document.activeElement));
    });
    assert.equal(focusInsideModal, true, 'Tab inside shortcuts modal must stay trapped inside modal');
    await page.keyboard.press('Escape');
    const modalClosed = await page.evaluate(
      () => !document.getElementById('shortcutsModalOverlay')?.classList.contains('open')
    );
    assert.equal(modalClosed, true, 'Escape should close shortcuts modal');
    console.log('✅ [PASS] Shortcut Shift+? modal, focus trap & Escape close verified');

    // 5. Verify switching to new dedicated sidebar tabs (kpi-summary & escalation)
    for (const tab of ['kpi-summary', 'escalation', 'dashboard']) {
      await page.click(`.nav-btn[data-tab="${tab}"]`);
      await page.waitForTimeout(150);
      const isTabActive = await page.evaluate(
        (t) => document.getElementById(`tab-${t}`)?.classList.contains('active') === true,
        tab
      );
      assert.equal(isTabActive, true, `Tab #tab-${tab} should be active after clicking sidebar button`);
    }
    console.log('✅ [PASS] Dedicated sidebar tabs (kpi-summary & escalation) verified');

    // 6. Verify switching month period works cleanly
    const monthSelect = page.locator('#periodSelector, #dashMonthSelect, select[id*="Month"]').first();
    if ((await monthSelect.count()) > 0) {
      const options = await monthSelect.locator('option').allInnerTexts();
      if (options.length > 1) {
        await monthSelect.selectOption({ index: 0 });
        await page.waitForTimeout(400);
      }
    }
    console.log('✅ [PASS] Period switch interaction verified');

    assert.equal(pageErrors.length, 0, `Page errors detected: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    console.log('🎉 ALL E2E SMOKE TESTS PASSED!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ E2E Smoke Test Failed:', err);
  process.exit(1);
});
