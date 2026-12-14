/**
 * RAHMA Presentation PDF Generator (Playwright 16:9 Widescreen)
 * PT Global Service Indonesia (GSI) — Production Edition
 *
 * Merender docs-manual/presentation.html menjadi docs-manual/rahma-ppt.pdf
 * berukuran 16:9 (13.333in x 7.5in) dengan font Bricolage Grotesque & Figtree tertanam di PDF.
 */

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const DOCS_DIR = __dirname;
const PRESENTATION_HTML = path.join(DOCS_DIR, 'presentation.html');
const OUTPUT_PDF = path.join(DOCS_DIR, 'rahma-ppt.pdf');

function resolveBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Tidak ditemukan instalasi Google Chrome atau Microsoft Edge untuk Playwright.');
}

async function main() {
  const executablePath = resolveBrowserExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    await page.goto(pathToFileURL(PRESENTATION_HTML).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(500);

    await page.pdf({
      path: OUTPUT_PDF,
      preferCSSPageSize: true,
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });

    const sizeKb = (fs.statSync(OUTPUT_PDF).size / 1024).toFixed(1);
    console.log(`✅ Presentasi PDF (16:9) berhasil dibuat: ${OUTPUT_PDF} (${sizeKb} KB)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('❌ Gagal membuat PDF presentasi:', err);
  process.exit(1);
});
