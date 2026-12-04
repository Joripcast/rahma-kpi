import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtmlUrl = pathToFileURL(path.join(__dirname, 'index.html')).href;
const outDir = path.join(__dirname, 'out');
fs.mkdirSync(outDir, { recursive: true });

function parseArgs(argv) {
  const opts = {
    mode: 'full',     // full | user | cpmd | bod
    ratio: '16:9',    // 16:9 | 9:16
    format: 'mp4',    // mp4 | webm
    audio: 'on',      // on | off
    fps: 30,
    out: ''
  };
  for (const arg of argv) {
    const m = arg.match(/^--([^=]+)=(.+)$/);
    if (m) opts[m[1]] = m[2];
  }
  return opts;
}

function findFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    try {
      const staticPath = require('ffmpeg-static');
      if (staticPath && fs.existsSync(staticPath)) return staticPath;
    } catch {}
  }
  return null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outName = opts.out || `rahma-${opts.mode}-${opts.ratio.replace(':', 'x')}.${opts.format}`;
  const outPath = path.isAbsolute(outName) ? outName : path.join(outDir, outName);

  const ffmpegBin = findFfmpeg();
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ headless: true }));

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await page.goto(indexHtmlUrl, { waitUntil: 'networkidle' });

    // Apply mode, ratio, format, and audio settings
    await page.locator(`.mode-btn[data-mode="${opts.mode}"]`).click();
    await page.locator(`.ratio-btn[data-ratio="${opts.ratio}"]`).click();
    await page.locator(`.format-btn[data-format="${opts.format}"]`).click();

    if (opts.audio === 'on') {
      await page.locator('#btnToggleBgm').click();
      await page.locator('#btnToggleAudio').click();
    }

    const duration = await page.evaluate(() => window.__rahmaStudio.getDuration());
    const dims = await page.evaluate(() => window.__rahmaStudio.getDimensions());

    // If ffmpeg is available and format is mp4, render deterministic frame-by-frame PNG pipe (0 dropped frames)
    if (ffmpegBin && opts.format === 'mp4') {
      const fps = Number(opts.fps) || 30;
      const totalFrames = Math.ceil(duration * fps);
      console.log(`Rendering ${totalFrames} frames (${duration}s @ ${fps}fps, ${dims.width}x${dims.height}) via ffmpeg -> ${outPath}`);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'png',
        '-r', String(fps),
        '-i', '-',
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'medium',
        '-crf', '18',
        '-movflags', '+faststart',
        outPath
      ];

      const ff = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f <= totalFrames; f++) {
        const t = Math.min(duration, f / fps);
        await page.evaluate((tm) => window.__rahmaStudio.renderAt(tm), t);
        const dataUrl = await page.evaluate(() => document.getElementById('motionCanvas').toDataURL('image/png'));
        const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
        if (!ff.stdin.write(buf)) {
          await new Promise((res) => ff.stdin.once('drain', res));
        }
        if (f % fps === 0 || f === totalFrames) {
          process.stdout.write(`\rProgress: ${f}/${totalFrames} frames (${Math.round((f / totalFrames) * 100)}%)`);
        }
      }
      ff.stdin.end();
      await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)))));
      console.log(`\nDone! Saved to ${outPath}`);
      return;
    }

    // Otherwise use native Chrome MediaRecorder export directly to disk (includes BGM + SFX!)
    console.log(`Recording ${duration}s (${opts.ratio}, mode=${opts.mode}, audio=${opts.audio}) via Chrome MediaRecorder -> ${outPath}`);
    const dlPromise = page.waitForEvent('download', { timeout: Math.ceil((duration + 25) * 1000) });
    await page.locator('#btnExportVideo').click();

    const timer = setInterval(async () => {
      try {
        const meta = await page.evaluate(() => document.getElementById('exportMeta').textContent);
        process.stdout.write(`\r${meta}   `);
      } catch {}
    }, 500);

    const dl = await dlPromise;
    clearInterval(timer);
    await dl.saveAs(outPath);
    const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
    console.log(`\nDone! Saved ${sizeMb} MB to ${outPath}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
