/**
 * RAHMA PowerPoint (.pptx) Presentation Generator (Zero External Dependencies)
 * PT Global Service Indonesia (GSI) — Production Edition (Fase 1: DS, PS, MS)
 *
 * Menjalankan:
 *   node docs-manual/generate-pptx.js
 * Output:
 *   docs-manual/RAHMA-Presentasi-Production.pptx
 */

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const DOCS_DIR = __dirname;
const SCREENSHOTS_DIR = path.join(DOCS_DIR, '..', 'docs', 'screenshots');
const OUTPUT_PPTX = path.join(DOCS_DIR, 'RAHMA-Presentasi-Production.pptx');

// EMU constants (16:9 widescreen: 13.333 in x 7.5 in)
const SLIDE_W = 12192000;
const SLIDE_H = 6858000;
const INCH = 914400;

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ============================================================================
// Minimal Pure-Node ZIP Builder (CRC32 + DeflateRaw)
// ============================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const rawBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const compressed = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8
    localHeader.writeUInt16LE(8, 8);      // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

// ============================================================================
// PresentationML Helpers
// ============================================================================
let nextShapeId = 2;
function shapeId() { return nextShapeId++; }

function rectShape({ x, y, w, h, fill, lineColor, lineW = 12700, radius = 0, textRuns = [], valign = 't', padL = 120000, padR = 120000, padT = 90000, padB = 90000 }) {
  const id = shapeId();
  const prst = radius > 0 ? 'roundRect' : 'rect';
  const avLst = radius > 0 ? `<a:avLst><a:gd name="adj" fmla="val ${radius}"/></a:avLst>` : '<a:avLst/>';
  const fillXml = fill ? `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>` : '<a:noFill/>';
  const lineXml = lineColor
    ? `<a:ln w="${lineW}"><a:solidFill><a:srgbClr val="${lineColor}"/></a:solidFill></a:ln>`
    : '<a:ln><a:noFill/></a:ln>';

  const paragraphsXml = textRuns.length
    ? textRuns.map((p) => {
        const align = p.align || 'l';
        const linePct = p.linePct || 132000;
        const spAfter = p.spaceAfter !== undefined ? `<a:spcAft><a:spcPts val="${p.spaceAfter * 100}"/></a:spcAft>` : '';
        const runs = (p.runs || [{ text: p.text || '', size: p.size || 16, bold: p.bold, color: p.color || '0F172A', isTitle: p.isTitle, mono: p.mono }]).map((r) => {
          const typeface = r.mono ? 'IBM Plex Mono' : (r.isTitle ? 'Bricolage Grotesque' : 'Figtree');
          return `
          <a:r>
            <a:rPr lang="id-ID" sz="${Math.round((r.size || 16) * 100)}" b="${r.bold ? '1' : '0'}" i="${r.italic ? '1' : '0'}" dirty="0">
              <a:solidFill><a:srgbClr val="${r.color || '0F172A'}"/></a:solidFill>
              <a:latin typeface="${typeface}"/>
            </a:rPr>
            <a:t>${esc(r.text)}</a:t>
          </a:r>`;
        }).join('');
        return `<a:p><a:pPr algn="${align}"><a:lnSpc><a:spcPct val="${linePct}"/></a:lnSpc>${spAfter}</a:pPr>${runs}</a:p>`;
      }).join('')
    : '<a:p><a:endParaRPr lang="id-ID"/></a:p>';

  return `
  <p:sp>
    <p:nvSpPr>
      <p:cNvPr id="${id}" name="Shape ${id}"/>
      <p:cNvSpPr/>
      <p:nvPr/>
    </p:nvSpPr>
    <p:spPr>
      <a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(w)}" cy="${Math.round(h)}"/></a:xfrm>
      <a:prstGeom prst="${prst}">${avLst}</a:prstGeom>
      ${fillXml}
      ${lineXml}
    </p:spPr>
    <p:txBody>
      <a:bodyPr wrap="square" anchor="${valign}" lIns="${padL}" rIns="${padR}" tIns="${padT}" bIns="${padB}"/>
      <a:lstStyle/>
      ${paragraphsXml}
    </p:txBody>
  </p:sp>`;
}

function picShape({ rId, x, y, w, h, name = 'Screenshot' }) {
  const id = shapeId();
  return `
  <p:pic>
    <p:nvPicPr>
      <p:cNvPr id="${id}" name="${esc(name)}"/>
      <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
      <p:nvPr/>
    </p:nvPicPr>
    <p:blipFill>
      <a:blip r:embed="${rId}"/>
      <a:stretch><a:fillRect/></a:stretch>
    </p:blipFill>
    <p:spPr>
      <a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(w)}" cy="${Math.round(h)}"/></a:xfrm>
      <a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 4500"/></a:avLst></a:prstGeom>
      <a:ln w="19050"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln>
    </p:spPr>
  </p:pic>`;
}

function buildSlideXml({ bgColor = 'FFFFFF', shapesXml }) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgPr>
        <a:solidFill><a:srgbClr val="${bgColor}"/></a:solidFill>
        <a:effectLst/>
      </p:bgPr>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapesXml}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

// ============================================================================
// Slide Deck Content (10 Slides — Production Edition)
// ============================================================================
const SLIDE_DEFS = [
  {
    type: 'cover',
    bg: '145B7F',
    badge: 'SIAP PRODUKSI • FASE 1 (DS, PS, MS)',
    title: 'RAHMA — Pusat Kendali Kinerja Real-Time PT Global Service Indonesia',
    subtitle: 'Pantau target KPI, tindak lanjuti kendala di bawah target secara otomatis, dan siapkan laporan rapat Direksi dalam satu klik.',
    stats: [
      { val: '3 Divisi', lbl: 'Cakupan Fase 1: DS, PS, dan MS' },
      { val: '< 85%', lbl: 'Gerbang Wajib Solusi (PICA) Otomatis' },
      { val: '1 Klik', lbl: 'Cetak Laporan Direksi PDF A4 Landscape' }
    ]
  },
  {
    type: 'cards',
    bg: 'F1F7FB',
    badge: '01 • LATAR BELAKANG',
    title: 'Mengapa Cara Lama Memperlambat Keputusan?',
    cards: [
      { num: 'MASALAH 01', h: 'File Excel Terpisah & Rawan Salah Hitung', p: 'Setiap divisi mengisi lembar kerja masing-masing sehingga tim CPMD harus menggabungkan angka dan mengecek rumus bobot secara manual.' },
      { num: 'MASALAH 02', h: 'Kendala Tidak Langsung Tercatat Solusinya', p: 'Indikator yang turun di bawah target sering kali baru diketahui penyebab dan rencana perbaikannya saat rapat evaluasi sudah berlangsung.' },
      { num: 'MASALAH 03', h: 'Rekap Slide Direksi Memakan Waktu', p: 'Menyusun laporan bulanan dan akumulasi tahunan (YTD) ke dalam presentasi rapat Direksi membutuhkan waktu berhari-hari.' }
    ]
  },
  {
    type: 'cards-dark',
    bg: '0F2D40',
    badge: '02 • SOLUSI TERPADU',
    title: 'Tiga Pilar Tata Kelola Kinerja RAHMA',
    cards: [
      { num: 'PILAR 01', h: 'Hitung Skor & YTD Otomatis', p: 'Divisi cukup mengisi angka realisasi bulanan. Sistem menghitung polaritas (Maximize/Minimize), batas skor 120%, dan akumulasi YTD seketika.' },
      { num: 'PILAR 02', h: 'Gerbang Solusi Wajib (< 85%)', p: 'Saat capaian masuk zona Merah, tombol Simpan Final terkunci otomatis hingga akar masalah, tindakan korektif, dan dukungan Direksi diisi.' },
      { num: 'PILAR 03', h: 'Siap Rapat Direksi Dalam 1 Klik', p: 'Speedometer, Heatmap 12 Bulan, dan Monitoring PICA langsung siap dicetak dalam format PDF A4 Landscape tanpa potong halaman.' }
    ]
  },
  {
    type: 'split',
    bg: 'FFFFFF',
    badge: '03 • HALAMAN DEPAN',
    title: 'Mudah Dipahami & Dapat Dicoba Sebelum Login',
    bullets: [
      'Menjelaskan manfaat RAHMA dengan bahasa non-teknis bagi seluruh jajaran tim.',
      'Tersedia 3 Simulator Interaktif: Grafik Bulan Ini/YTD, Pengingat Solusi < 85%, dan Pembagian Hak Akses.',
      'Mendukung Mode Terang dan Mode Malam sejak halaman utama.'
    ],
    screenshot: '01-homepage-hero.png',
    imageLeft: false
  },
  {
    type: 'split',
    bg: 'F1F7FB',
    badge: '04 • EXECUTIVE DASHBOARD',
    title: 'Pantau Kesehatan Perusahaan Sekilas Pandang',
    bullets: [
      'Speedometer Skor Korporat dengan zona warna Hijau, Kuning, dan Merah.',
      'Kartu Mini Divisi (DS, PS, MS) menampilkan capaian, status bobot, dan tombol Detail.',
      'Tombol Fokus Merah menyorot hanya KPI kritis saat rapat Direksi berlangsung.'
    ],
    screenshot: '04-dashboard-executive-light.png',
    imageLeft: true
  },
  {
    type: 'split',
    bg: 'FFFFFF',
    badge: '05 • ANALITIK & CETAK A4',
    title: 'Laci Rincian 12 Bulan & PDF Eksekutif',
    bullets: [
      'Klik baris KPI mana saja di Heatmap untuk membuka Tren 12 Bulan dan delta bulan lalu (MoM).',
      'Dokumen mitigasi PICA langsung terlihat di dalam laci rincian KPI.',
      'Cetak laporan PDF A4 Landscape dengan pemisahan halaman otomatis per bagian.'
    ],
    screenshot: '06-kpi-detail-drawer.png',
    imageLeft: false
  },
  {
    type: 'split-dark',
    bg: '0F2D40',
    badge: '06 • ALUR DIVISION LEADER',
    title: 'Input Cepat, Smart Excel, & Gerbang PICA < 85%',
    bullets: [
      'Inline Spreadsheet & impor massal Smart Excel (.xlsx) dengan Dry-Run Validation.',
      'Capaian < 85% membuka gerbang wajib isi: Problem Identification, Corrective Action, & Need Support.',
      'Tiket PICA yang belum selesai otomatis dipantau lintas bulan hingga berstatus Closed.'
    ],
    screenshot: '07-input-kpi-mitigation.png',
    imageLeft: true
  },
  {
    type: 'split',
    bg: 'F1F7FB',
    badge: '07 • KENDALI CPMD ADMIN',
    title: 'Submission Tracker, Kamus KPI, & Penjaga Bobot 100%',
    bullets: [
      'Pantau kepatuhan lapor tiap divisi dan kirim Pengingat 1-Klik WhatsApp/Email.',
      'Kelola Departemen, Kamus KPI, serta validasi otomatis total bobot wajib tepat 100%.',
      'Backup & Restore Mandiri (.JSON) langsung dari panel aplikasi.'
    ],
    screenshot: '08-cpmd-hub.png',
    imageLeft: false
  },
  {
    type: 'cards',
    bg: 'FFFFFF',
    badge: '08 • KEAMANAN PRODUKSI',
    title: 'Siap Dijalankan di Lingkungan Produksi Korporat',
    cards: [
      { num: 'RBAC 3 PERAN', h: 'Isolasi Data Ketat', p: 'DIV_LEADER hanya mengisi divisinya sendiri, EXECUTIVE bersifat Read-Only, dan CPMD_ADMIN mengelola tata kelola.' },
      { num: 'PRODUCTION HARDENING', h: 'Demo & Signup Terkunci', p: 'Dengan RAHMA_HIDE_DEMO_LOGIN=true dan RAHMA_ALLOW_PUBLIC_SIGNUP=false, hanya akun korporat resmi yang bisa masuk.' },
      { num: 'OTP 6-DIGIT & PG 18', h: 'Keamanan Akun & Data', p: 'Perubahan email/sandi diverifikasi kode OTP 6-digit dan mencabut sesi lama, ditopang PostgreSQL 18.' }
    ]
  },
  {
    type: 'cards-dark',
    bg: '145B7F',
    badge: '09 • PETA JALAN IMPLEMENTASI',
    title: 'Rilis Bertahap RAHMA di PT Global Service Indonesia',
    cards: [
      { num: 'FASE 1 • AKTIF', h: 'Fondasi & 3 Divisi Inti', p: 'Peluncuran untuk divisi DS, PS, dan MS dengan dashboard eksekutif, gerbang PICA < 85%, Smart Excel, dan cetak PDF A4.' },
      { num: 'FASE 2 • BERIKUTNYA', h: 'Ekspansi Divisi & Analitik', p: 'Perluasan ke seluruh departemen, pelacakan carry-over lanjutan, dan pengawasan lintas divisi.' },
      { num: 'FASE 3 & 4 • EKOSISTEM', h: 'Full Governance & Integrasi', p: 'BOD Support Hub penuh serta jembatan data otomatis antar-aplikasi GSI Fleet (PRESTON & DERBY).' }
    ]
  }
];

function generatePptx() {
  const entries = [];
  const mediaFiles = [];
  const slideRels = [];

  SLIDE_DEFS.forEach((def, idx) => {
    const isDark = def.type === 'cover' || def.type === 'cards-dark' || def.type === 'split-dark';
    const titleColor = isDark ? 'FFFFFF' : '0F172A';
    const bodyColor = isDark ? 'E2E8F0' : '334155';
    const badgeFill = isDark ? 'FFCA05' : 'BAE7FF';
    const badgeText = '0F172A';

    let shapes = '';
    const rels = [];

    // Top badge (Squircle 10px proportional)
    shapes += rectShape({
      x: 0.65 * INCH, y: 0.55 * INCH, w: 4.4 * INCH, h: 0.42 * INCH,
      fill: badgeFill, radius: 18000, valign: 'ctr',
      textRuns: [{ runs: [{ text: def.badge, size: 10.5, bold: true, color: badgeText, mono: true }] }]
    });

    // Footer brand strip
    shapes += rectShape({
      x: 0.65 * INCH, y: SLIDE_H - 0.5 * INCH, w: 12.0 * INCH, h: 0.32 * INCH,
      valign: 'ctr',
      textRuns: [{
        runs: [
          { text: `RAHMA — PT Global Service Indonesia (GSI)   |   Slide ${idx + 1} / ${SLIDE_DEFS.length}`, size: 10, color: isDark ? 'BAE7FF' : '64748B' }
        ]
      }]
    });

    if (def.type === 'cover') {
      shapes += rectShape({
        x: 0.65 * INCH, y: 1.25 * INCH, w: 11.8 * INCH, h: 1.95 * INCH,
        padL: 0, padR: 0, padT: 0, padB: 0,
        textRuns: [{ text: def.title, size: 29, bold: true, color: 'FFFFFF', isTitle: true, linePct: 128000 }]
      });
      shapes += rectShape({
        x: 0.65 * INCH, y: 3.35 * INCH, w: 10.8 * INCH, h: 1.05 * INCH,
        padL: 0, padR: 0, padT: 0, padB: 0,
        textRuns: [{ text: def.subtitle, size: 16.5, color: 'BAE7FF', linePct: 138000 }]
      });
      def.stats.forEach((st, i) => {
        const sx = (0.65 + i * 4.05) * INCH;
        shapes += rectShape({
          x: sx, y: 4.72 * INCH, w: 3.8 * INCH, h: 1.5 * INCH,
          fill: '0F4663', lineColor: '0A82BF', radius: 9000, valign: 'ctr',
          padL: 220000, padR: 220000, padT: 160000, padB: 160000,
          textRuns: [
            { text: st.val, size: 26, bold: true, color: 'FFCA05', isTitle: true, spaceAfter: 6, linePct: 112000 },
            { text: st.lbl, size: 13, color: 'FFFFFF', linePct: 132000 }
          ]
        });
      });
    } else if (def.type === 'cards' || def.type === 'cards-dark') {
      shapes += rectShape({
        x: 0.65 * INCH, y: 1.12 * INCH, w: 12.0 * INCH, h: 0.95 * INCH,
        padL: 0, padR: 0, padT: 0, padB: 0,
        textRuns: [{ text: def.title, size: 26, bold: true, color: titleColor, isTitle: true, linePct: 125000 }]
      });
      def.cards.forEach((c, i) => {
        const cx = (0.65 + i * 4.08) * INCH;
        shapes += rectShape({
          x: cx, y: 2.28 * INCH, w: 3.85 * INCH, h: 4.15 * INCH,
          fill: isDark ? '184661' : 'FFFFFF',
          lineColor: isDark ? '0A82BF' : 'CBD5E1',
          radius: 5800, valign: 't',
          padL: 220000, padR: 220000, padT: 200000, padB: 180000,
          textRuns: [
            { runs: [{ text: c.num, size: 10, bold: true, color: isDark ? 'FFCA05' : '0A82BF', mono: true }], spaceAfter: 10 },
            { text: c.h, size: 17.5, bold: true, color: titleColor, spaceAfter: 10, linePct: 124000 },
            { text: c.p, size: 13.5, color: bodyColor, linePct: 136000 }
          ]
        });
      });
    } else if (def.type === 'split' || def.type === 'split-dark') {
      const textX = def.imageLeft ? 7.25 * INCH : 0.65 * INCH;
      const imgX = def.imageLeft ? 0.65 * INCH : 5.75 * INCH;
      const textW = def.imageLeft ? 5.4 * INCH : 4.85 * INCH;
      const imgW = def.imageLeft ? 6.25 * INCH : 6.9 * INCH;

      shapes += rectShape({
        x: textX, y: 1.15 * INCH, w: textW, h: 1.25 * INCH,
        padL: 0, padR: 40000, padT: 0, padB: 0,
        textRuns: [{ text: def.title, size: 22.5, bold: true, color: titleColor, isTitle: true, linePct: 125000 }]
      });

      const bulletRuns = def.bullets.map((b, bi) => ({
        text: `${bi + 1}.  ${b}`,
        size: 14,
        color: bodyColor,
        spaceAfter: 14,
        linePct: 138000
      }));

      shapes += rectShape({
        x: textX, y: 2.52 * INCH, w: textW, h: 3.95 * INCH,
        padL: 0, padR: 60000, padT: 40000, padB: 0,
        textRuns: bulletRuns
      });

      const imgPath = path.join(SCREENSHOTS_DIR, def.screenshot);
      if (fs.existsSync(imgPath)) {
        const mediaName = `image_${idx + 1}.png`;
        mediaFiles.push({ name: `ppt/media/${mediaName}`, data: fs.readFileSync(imgPath) });
        rels.push({ id: 'rId2', type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', target: `../media/${mediaName}` });
        shapes += picShape({ rId: 'rId2', x: imgX, y: 1.25 * INCH, w: imgW, h: 4.65 * INCH, name: def.screenshot });
      } else {
        shapes += rectShape({
          x: imgX, y: 1.25 * INCH, w: imgW, h: 4.65 * INCH,
          fill: 'E2E8F0', lineColor: '94A3B8', radius: 10000, valign: 'ctr',
          textRuns: [{ text: `Screenshot belum ditemukan:\n${def.screenshot}\nJalankan: node docs-manual/generate-pdf.js`, size: 14, color: '475569', align: 'ctr' }]
        });
      }
    }

    entries.push({
      name: `ppt/slides/slide${idx + 1}.xml`,
      data: buildSlideXml({ bgColor: def.bg, shapesXml: shapes })
    });
    slideRels.push({ idx: idx + 1, rels });
  });

  // Slide rels
  slideRels.forEach(({ idx, rels }) => {
    const relItems = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
      ...rels.map((r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${r.target}"/>`)
    ].join('');
    entries.push({
      name: `ppt/slides/_rels/slide${idx}.xml.rels`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relItems}</Relationships>`
    });
  });

  // Media files
  mediaFiles.forEach((m) => entries.push(m));

  // Content Types
  const slideOverrides = SLIDE_DEFS.map((_, i) =>
    `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
  ).join('');

  entries.push({
    name: '[Content_Types].xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`
  });

  entries.push({
    name: '_rels/.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  });

  const sldIdLst = SLIDE_DEFS.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('');
  const presRels = SLIDE_DEFS.map((_, i) =>
    `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
  ).join('');

  entries.push({
    name: 'ppt/presentation.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="${SLIDE_W}" cy="${SLIDE_H}" type="screen16x9"/>
  <p:notesSz cx="${SLIDE_H}" cy="${SLIDE_W}"/>
</p:presentation>`
  });

  entries.push({
    name: 'ppt/_rels/presentation.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels}
</Relationships>`
  });

  entries.push({
    name: 'ppt/slideMasters/slideMaster1.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  });

  entries.push({
    name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  });

  entries.push({
    name: 'ppt/slideLayouts/slideLayout1.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  });

  entries.push({
    name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  });

  entries.push({
    name: 'ppt/theme/theme1.xml',
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="RAHMA Theme">
  <a:themeElements>
    <a:clrScheme name="RAHMA">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1>
      <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="145B7F"/></a:dk2>
      <a:lt2><a:srgbClr val="BAE7FF"/></a:lt2>
      <a:accent1><a:srgbClr val="0A82BF"/></a:accent1>
      <a:accent2><a:srgbClr val="FFCA05"/></a:accent2>
      <a:accent3><a:srgbClr val="145B7F"/></a:accent3>
      <a:accent4><a:srgbClr val="BAE7FF"/></a:accent4>
      <a:accent5><a:srgbClr val="16A34A"/></a:accent5>
      <a:accent6><a:srgbClr val="DC2626"/></a:accent6>
      <a:hlink><a:srgbClr val="0A82BF"/></a:hlink>
      <a:folHlink><a:srgbClr val="145B7F"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="RAHMA">
      <a:majorFont><a:latin typeface="Bricolage Grotesque"/></a:majorFont>
      <a:minorFont><a:latin typeface="Figtree"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="RAHMA">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`
  });

  const zipBuffer = buildZip(entries);
  fs.writeFileSync(OUTPUT_PPTX, zipBuffer);
  console.log(`✅ Presentasi PowerPoint berhasil dibuat: ${OUTPUT_PPTX} (${(zipBuffer.length / 1024).toFixed(1)} KB)`);
}

generatePptx();
