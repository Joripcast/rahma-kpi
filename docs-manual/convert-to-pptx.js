/**
 * RAHMA High-Fidelity PPTX Converter (Powered by PptxGenJS + Playwright)
 * PT Global Service Indonesia (GSI)
 *
 * Merender setiap slide dari docs-manual/presentation.html (sumber yang sama dengan rahma-ppt.pdf)
 * pada resolusi 2560x1440 (16:9 @2x) via Playwright, lalu mengemasnya dengan PptxGenJS
 * menjadi docs-manual/rahma-ppt.pptx yang 100% valid di Microsoft PowerPoint Desktop.
 */

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const PptxGenJS = require('pptxgenjs');

const DOCS_DIR = __dirname;
const PRESENTATION_HTML = path.join(DOCS_DIR, 'presentation.html');
const OUTPUT_PPTX = path.join(DOCS_DIR, 'rahma-ppt.pptx');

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

  const slideBuffers = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    await page.goto(pathToFileURL(PRESENTATION_HTML).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);

    await page.addStyleTag({
      content: `
        .nav-dots, .presenter-hud { display: none !important; }
        .anim { opacity: 1 !important; transform: none !important; animation: none !important; }
        .slide-content { max-width: 100% !important; padding: 62px 84px !important; gap: 26px !important; }
        .split { grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr) !important; gap: 44px !important; }
        .shot-frame img { max-height: 410px !important; object-fit: contain !important; }
      `
    });
    await page.waitForTimeout(400);

    const slides = await page.$$('.slide');
    console.log(`📸 Merender ${slides.length} slide untuk rahma-ppt.pptx...`);
    for (let i = 0; i < slides.length; i++) {
      await slides[i].scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
      const pngBuf = await slides[i].screenshot({ type: 'png' });
      slideBuffers.push(pngBuf);
    }
  } finally {
    await browser.close();
  }

  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'RAHMA_16_9', width: 13.333, height: 7.5 });
  pptx.layout = 'RAHMA_16_9';
  pptx.author = 'PT Global Service Indonesia (CPMD)';
  pptx.company = 'PT Global Service Indonesia';
  pptx.title = 'Presentasi Program RAHMA — Production Edition';

  slideBuffers.forEach((buf) => {
    const slide = pptx.addSlide();
    slide.addImage({
      data: 'image/png;base64,' + buf.toString('base64'),
      x: 0,
      y: 0,
      w: 13.333,
      h: 7.5
    });
  });

  await pptx.writeFile({ fileName: OUTPUT_PPTX });
  const sizeKb = (fs.statSync(OUTPUT_PPTX).size / 1024).toFixed(1);
  console.log(`✅ rahma-ppt.pptx (${slideBuffers.length} slide 16:9) berhasil dibuat: ${OUTPUT_PPTX} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error('❌ Gagal mengonversi ke PPTX:', err);
  process.exit(1);
});
