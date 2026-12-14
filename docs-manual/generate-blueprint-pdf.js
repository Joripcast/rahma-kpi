/**
 * RAHMA Blueprint PDF Generator (BRD, FRD, & Rendered System Flows)
 * PT Global Service Indonesia (GSI)
 *
 * Merender docs-manual/blueprint.html menjadi docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf (A4 Portrait)
 */

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const DOCS_DIR = __dirname;
const BLUEPRINT_HTML = path.join(DOCS_DIR, 'blueprint.html');
const OUTPUT_PDF = path.join(DOCS_DIR, 'RAHMA-Blueprint-BRD-FRD-Flow.pdf');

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
      viewport: { width: 1240, height: 1754 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    await page.goto(pathToFileURL(BLUEPRINT_HTML).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(500);

    await page.pdf({
      path: OUTPUT_PDF,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate:
        '<div style="width:100%;font-size:7.5pt;font-family:Figtree,sans-serif;color:#64748b;padding:0 14mm;display:flex;justify-content:space-between;">' +
        '<span>RAHMA &mdash; Blueprint Sistem (BRD, FRD &amp; System Flow)</span>' +
        '<span>PT Global Service Indonesia (GSI)</span>' +
        '</div>',
      footerTemplate:
        '<div style="width:100%;font-size:7.5pt;font-family:Figtree,sans-serif;color:#64748b;padding:0 14mm;display:flex;justify-content:space-between;">' +
        '<span>Dokumen Arsitektur &amp; Tata Kelola KPI Korporasi</span>' +
        '<span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span>' +
        '</div>',
      margin: {
        top: '18mm',
        right: '14mm',
        bottom: '18mm',
        left: '14mm'
      }
    });

    const sizeKb = (fs.statSync(OUTPUT_PDF).size / 1024).toFixed(1);
    console.log(`✅ Blueprint PDF berhasil dibuat: ${OUTPUT_PDF} (${sizeKb} KB)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('❌ Gagal membuat Blueprint PDF:', err);
  process.exit(1);
});
