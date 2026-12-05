import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, 'out');
fs.mkdirSync(outDir, { recursive: true });

function startLocalServer(rootDir) {
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.js': 'application/javascript',
    '.css': 'text/css'
  };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(rootDir, rel);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ server: srv, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
}

function parseArgs(argv) {
  const opts = {
    mode: 'full',     // full | user | cpmd | bod | venn-bg
    ratio: '16:9',    // 16:9 | 9:16
    format: 'mp4',    // mp4 | webm
    audio: 'on',      // on | off
    speed: '1',       // e.g. 0.5, 1, 1.5, 2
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

async function renderOfflineAudioWav(page, duration, mode) {
  const base64Wav = await page.evaluate(async ({ dur, m }) => {
    const sampleRate = 44100;
    const length = Math.ceil(dur * sampleRate);
    const offCtx = new OfflineAudioContext(2, length, sampleRate);
    const masterGain = offCtx.createGain();
    masterGain.gain.value = 0.34;
    masterGain.connect(offCtx.destination);

    // 1. Nostalgic, bigger-than-life BGM: Fmaj9 -> Cmaj7/E -> G6 -> Am9 @ 124 BPM
    const stepSec = 60 / 124 / 2;
    const totalSteps = Math.floor(dur / stepSec);
    const bassFreqs = [174.61, 164.81, 196.00, 110.00];
    const padChords = [
      [220.00, 261.63, 329.63, 392.00],
      [196.00, 261.63, 329.63, 493.88],
      [246.94, 293.66, 329.63, 392.00],
      [220.00, 261.63, 329.63, 493.88]
    ];
    const arpChords = [
      [349.23, 440.00, 523.25, 783.99],
      [329.63, 392.00, 493.88, 659.25],
      [293.66, 392.00, 493.88, 659.25],
      [329.63, 440.00, 493.88, 523.25]
    ];

    for (let stepIdx = 0; stepIdx < totalSteps; stepIdx++) {
      const t = stepIdx * stepSec;
      const stepInBar = stepIdx % 16;
      const barIdx = Math.floor(stepIdx / 8) % 4;

      if (stepIdx % 8 === 0) {
        padChords[barIdx].forEach((freq, pIdx) => {
          const osc = offCtx.createOscillator();
          const flt = offCtx.createBiquadFilter();
          const g = offCtx.createGain();
          osc.type = pIdx % 2 === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          osc.detune.setValueAtTime(pIdx % 2 === 0 ? -6 : 6, t);
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(950, t);
          flt.frequency.linearRampToValueAtTime(1450, t + 0.9);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.032, t + 0.35);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
          osc.connect(flt);
          flt.connect(g);
          g.connect(masterGain);
          osc.start(t);
          osc.stop(t + 1.95);
        });
      }

      if (stepInBar % 2 === 0) {
        const ko = offCtx.createOscillator();
        const kg = offCtx.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(118, t);
        ko.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        kg.gain.setValueAtTime(0.22, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        ko.connect(kg);
        kg.connect(masterGain);
        ko.start(t);
        ko.stop(t + 0.14);
      }

      if (stepInBar % 2 === 1) {
        const bufLen = Math.floor(sampleRate * 0.045);
        const buf = offCtx.createBuffer(1, bufLen, sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
        const hat = offCtx.createBufferSource();
        hat.buffer = buf;
        const hp = offCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const hg = offCtx.createGain();
        hg.gain.setValueAtTime(0.07, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        hat.connect(hp);
        hp.connect(hg);
        hg.connect(masterGain);
        hat.start(t);
      }

      if (stepInBar % 2 === 0 || stepInBar % 8 === 7) {
        const bo = offCtx.createOscillator();
        const bg = offCtx.createGain();
        bo.type = 'triangle';
        bo.frequency.setValueAtTime(bassFreqs[barIdx], t);
        bg.gain.setValueAtTime(0.14, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        bo.connect(bg);
        bg.connect(masterGain);
        bo.start(t);
        bo.stop(t + 0.2);
      }

      const noteFreq = arpChords[barIdx][stepIdx % 4];
      const ao = offCtx.createOscillator();
      const af = offCtx.createBiquadFilter();
      const ag = offCtx.createGain();
      ao.type = 'triangle';
      ao.frequency.setValueAtTime(noteFreq, t);
      af.type = 'lowpass';
      af.frequency.setValueAtTime(2200, t);
      ag.gain.setValueAtTime(0.085, t);
      ag.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      ao.connect(af);
      af.connect(ag);
      ag.connect(masterGain);
      ao.start(t);
      ao.stop(t + 0.22);
    }

    // 2. Cut & wipe SFX triggers (skipped for seamless venn-bg ambient loop)
    const cuts = m === 'venn-bg'
      ? []
      : m === 'full'
      ? [0.0, 1.1, 2.2, 12.8, 14.05, 15.35, 16.6, 17.65, 18.7]
      : [0.0, 1.1, 2.2, 5.6, 6.65, 7.75, 8.8];
    cuts.forEach((ct, idx) => {
      if (ct >= dur) return;
      const so = offCtx.createOscillator();
      const sg = offCtx.createGain();
      so.connect(sg);
      sg.connect(offCtx.destination);
      if (idx >= 3) {
        so.type = 'triangle';
        so.frequency.setValueAtTime(190, ct);
        so.frequency.exponentialRampToValueAtTime(52, ct + 0.09);
        sg.gain.setValueAtTime(0.22, ct);
        sg.gain.exponentialRampToValueAtTime(0.001, ct + 0.11);
        so.start(ct);
        so.stop(ct + 0.12);
      } else {
        so.type = 'sine';
        so.frequency.setValueAtTime(320, ct);
        so.frequency.exponentialRampToValueAtTime(640, ct + 0.16);
        sg.gain.setValueAtTime(0.11, ct);
        sg.gain.exponentialRampToValueAtTime(0.001, ct + 0.18);
        so.start(ct);
        so.stop(ct + 0.19);
      }
    });

    const rendered = await offCtx.startRendering();
    // Encode stereo Float32 AudioBuffer -> 16-bit PCM WAV
    const numCh = rendered.numberOfChannels;
    const len = rendered.length;
    const wavBuf = new ArrayBuffer(44 + len * numCh * 2);
    const view = new DataView(wavBuf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + len * numCh * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, len * numCh * 2, true);
    const ch0 = rendered.getChannelData(0);
    const ch1 = rendered.getChannelData(1);
    let pos = 44;
    for (let i = 0; i < len; i++) {
      const s0 = Math.max(-1, Math.min(1, ch0[i]));
      const s1 = Math.max(-1, Math.min(1, ch1[i]));
      view.setInt16(pos, s0 < 0 ? s0 * 0x8000 : s0 * 0x7FFF, true);
      view.setInt16(pos + 2, s1 < 0 ? s1 * 0x8000 : s1 * 0x7FFF, true);
      pos += 4;
    }
    const bytes = new Uint8Array(wavBuf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(bin);
  }, { dur: duration, m: mode });

  return Buffer.from(base64Wav, 'base64');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const speed = Math.max(0.1, Number(opts.speed) || 1);
  const speedSuffix = speed !== 1 ? `-${speed}x` : '';
  const outName = opts.out || `rahma-${opts.mode}-${opts.ratio.replace(':', 'x')}${speedSuffix}.${opts.format}`;
  const outPath = path.isAbsolute(outName) ? outName : path.join(outDir, outName);

  const ffmpegBin = findFfmpeg();
  const { server, url: indexUrl } = await startLocalServer(__dirname);
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ headless: true }));

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await page.goto(indexUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    // Pause live loop so deterministic rendering has zero interference
    await page.locator('#btnPlayPause').click();
    await page.locator(`.mode-btn[data-mode="${opts.mode}"]`).click();
    await page.locator(`.ratio-btn[data-ratio="${opts.ratio}"]`).click();
    await page.locator(`.format-btn[data-format="${opts.format}"]`).click();

    const duration = await page.evaluate(() => window.__rahmaStudio.getDuration());
    const dims = await page.evaluate(() => window.__rahmaStudio.getDimensions());

    if (ffmpegBin) {
      const fps = Number(opts.fps) || 30;
      const effectiveDuration = duration / speed;
      const totalFrames = Math.ceil(effectiveDuration * fps);
      let tempWavPath = null;

      if (opts.audio === 'on') {
        console.log('Synthesizing synced BGM + SFX audio track...');
        const wavBuf = await renderOfflineAudioWav(page, effectiveDuration, opts.mode);
        tempWavPath = path.join(outDir, `_tmp_audio_${Date.now()}.wav`);
        fs.writeFileSync(tempWavPath, wavBuf);
      }

      console.log(`Rendering ${totalFrames} deterministic frames (${effectiveDuration}s @ ${fps}fps, ${speed}x, ${dims.width}x${dims.height}) -> ${outPath}`);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'png',
        '-r', String(fps),
        '-i', '-'
      ];

      if (tempWavPath) {
        ffArgs.push('-i', tempWavPath, '-c:a', 'aac', '-b:a', '192k', '-shortest');
      }

      if (opts.format === 'mp4') {
        ffArgs.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart');
      } else {
        ffArgs.push('-c:v', 'libvpx-vp9', '-b:v', '4M');
      }
      ffArgs.push(outPath);

      const ff = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', (d) => { ffErr += d.toString(); });

      for (let f = 0; f <= totalFrames; f++) {
        const t = Math.min(duration - 0.001, (f / fps) * speed);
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
      await new Promise((res, rej) => ff.on('close', (code) => {
        if (tempWavPath && fs.existsSync(tempWavPath)) fs.unlinkSync(tempWavPath);
        if (code === 0) res();
        else rej(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-500)}`));
      }));

      const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
      console.log(`\nDone! Saved ${sizeMb} MB to ${outPath}`);
      return;
    }

    throw new Error('ffmpeg not found. Run: npm install -D ffmpeg-static');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
