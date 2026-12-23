# Backlog Fitur & Riwayat Perubahan RAHMA (Sejak 2 Desember 2026)

Dokumen ini merangkum seluruh fitur baru, penyempurnaan produk, pembaruan dokumentasi, optimasi produksi, serta perangkat *marketing video* yang ditambahkan pada repositori `rahma-kpi` sejak **2 Desember 2026** hingga **22 Desember 2026** (berdasarkan riwayat commit Git dan status workspace terkini).

---

## 1. Ringkasan Timeline per Tanggal

| Tanggal | Fokus Utama | Area Terdampak |
|---|---|---|
| **2 Des 2026** | Penyempurnaan UI, *Light/Night-Comfort Dark Mode*, & *Phased Rollout* | `public/app.js`, `public/home.html`, `public/index.html`, `public/login.html`, `public/styles.css` |
| **3 Des 2026** | Re-sorting 24 KPI & 4 Perspektif, *Target Lock & Revisi Darurat*, *BOD Support Hub*, Visualisasi Komposisi Speedometer & Heatmap Divisi, serta Pembaruan *User Manual PDF* | `src/db.js`, `src/strategic-2026-seed.js`, `app/api/kpis/[id]/target-lock/route.js`, `app/api/records/save/route.js`, `public/*`, `tests/engine.test.js`, `README.md`, `docs-manual/*` |
| **4 Des 2026** | Pembuatan **RAHMA Brand & Marketing Video Studio** (`16:9` & `9:16`), 4 Mode Persona, Micro-UI Animasi, Web Audio BGM & SFX, Interface *Recording/Processing* `.MP4`/`.WebM`, & *CLI Deterministic Renderer* (`ffmpeg-static`) | `marketing-video/index.html`, `marketing-video/render.mjs`, `marketing-video/assets/*`, `marketing-video/out/*`, `package.json` |
| **5–6 Des 2026** | Penyelarasan Landing Page 5 warna & wordmark vektor, Refinement UI Workspace per Role (**Role Context Strip**, topbar 1 baris, standardisasi *roundedness*), Cetak **A4 Landscape** universal anti-terpotong, **Dynamic Venn Background (36s / 0.5x 72s)** & rantai 4 warna Video Marketing, serta **Input Kode PICA**, **Kartu KPI (Plan/Actual/Ach/Bobot + PICA Report)**, & **Laporan Monitoring Progres PICA** berbasis kartu | `public/home.html`, `public/index.html`, `public/app.js`, `public/styles.css`, `src/db.js`, `app/api/records/save/route.js`, `marketing-video/*`, `docs-manual/*`, `README.md` |
| **9–16 Des 2026** | Restrukturisasi departemen (`HCGA`, `MKT`, `SCS`, `DS`, `PS`, `MS`), **GSI Fleet Bridge** (`specs/002-gsi-fleet-bridge`, `/api/v1/bridge/kpi-sync`, SSO Handoff, Evidence Drawer, Fleet Annex PDF), migrasi **Neon PostgreSQL** + **Vercel Blob** avatar privat, skrip sinkronisasi `scripts/sync-local-to-neon.js`, serta optimasi latensi **Vercel `sin1`** (`4.167 ms` → `156–169 ms`), *Instant-Paint SWR*, dan proyeksi perpindahan bulan instan | `src/db.js`, `src/lib/auth.js`, `src/lib/bridge.js`, `src/lib/rollout-config.js`, `app/api/*`, `vercel.json`, `scripts/sync-local-to-neon.js`, `public/*`, `tests/engine.test.js` |
| **17–21 Des 2026** | Standardisasi warna utama **Biru RAHMA (`#007BC8`)**, **Light Glassmorphism** + *bevel* & *padding* tombol seragam, diksi **KBBI** (formal/semi-formal) & status bebas redundansi (`On Track`, `Warning`, `Critical`), perbaikan sticky `.topbar` + mode *icon-only* saat sidebar dikecilkan, implementasi **Audit Nielsen's 10 Usability Heuristics** (*Skeleton Loader*, toast `Coba Lagi`/`Urungkan`, pintasan `Shift + F` & modal daftar pintasan `Shift + ?`), pengisian data MS lengkap, serta regenerasi **Blueprint PDF**, **User-Manual PDF**, dan **rahma-ppt.pdf/.pptx** dengan tangkapan layar terbaru | `public/styles.css`, `public/index.html`, `public/app.js`, `public/home.html`, `public/login.html`, `public/signup.html`, `docs/*`, `docs-manual/*` |
| **22 Des 2026** | Optimasi *waterfall* (`preload`, `prefetch`, *early inline fetch* `window.__rahmaEarlyDashPromise`), minifikasi aset build-time (`app.min.js` `228.1 KB`, `styles.min.css` `120.5 KB`) + `Cache-Control` `max-age=3600`, penghapusan 47 berkas `demo.html`/2 direktori `_demo`/`Commissioner-VariableFont.ttf`, favicon `rahma-favicon.svg` (0 error 404), `authUserCache` + `invalidateAuthUserCache()`, *focus trap* modal + proteksi draf/`Coba Lagi`, serta uji E2E Playwright (`tests/e2e.test.js`) | `scripts/minify-assets.mjs`, `next.config.mjs`, `package.json`, `public/*.html`, `public/app.min.js`, `public/styles.min.css`, `public/images/rahma-favicon.svg`, `src/lib/auth.js`, `app/api/auth/profile/route.js`, `app/api/admin/users/route.js`, `tests/e2e.test.js` |

---

## 2. Backlog Fitur & Perubahan Aplikasi Inti (2–3 Desember 2026)

### A. Katalog KPI & Urutan Perspektif (`4809dbc`, `914beea`, `e699ab1`, `e24da34`)
- **4 Perspektif Prioritas Utama:** Menetapkan urutan baku `1. Finance`, `2. Customer`, `3. Internal Process`, dan `4. Learning & Growth` sebagai penentu warna aksen dan pengurutan default **24 KPI** sesuai tabel **2026 Strategic Direction Achievement**.
- **Pengujian Terkait:** Pembaruan assertion pengurutan pada `tests/engine.test.js`.

### B. Target Lock Tahunan & Revisi Target Darurat s/d Desember (`6701ccd`)
- **Endpoint Baru:** `app/api/kpis/[id]/target-lock/route.js` untuk mengunci/membuka kunci nilai Target tahun berjalan (`LOCK`/`UNLOCK`) agar tidak berubah saat input *Actual* bulanan.
- **Revisi Darurat (s/d Des):** Penyesuaian logika simpan pada `app/api/records/save/route.js` dan antarmuka di `public/app.js` agar target baru dapat diterapkan mulai bulan berjalan hingga Desember sekaligus menghitung ulang capaian bulan terkait.

### C. Gerbang Mitigasi `< 85%`, Need Support Multi-Target & BOD Support Hub (`6701ccd`, `527d9b9`, `3ef76b1`)
- **Need Support Terarah:** Mendukung *quick-target* ke **BOD / Direksi**, **Departemen / Divisi**, maupun **PIC Langsung** pada panel tiket mitigasi.
- **BOD / Support Hub:** Penyatuan tab bagi `EXECUTIVE` dan `CPMD_ADMIN` untuk meninjau seluruh eskalasi beserta tiket *carry-over*.

### D. Visualisasi Eksekutif & Kenyamanan UI (`81e6952`, `75c1635`, `c693fe0`, `6e76d5b`)
- **Komposisi Speedometer & Gauge Bar:** Menampilkan komposisi proporsional KPI Hijau → Kuning → Merah dengan jarum skor `0%–120%`.
- **Heatmap per Divisi Jan–Des:** Dukungan tampilan ringkasan semua divisi maupun heatmap skor KPI per divisi sepanjang 12 bulan.
- **Modal Departemen & Tagging Toggle:** Tata letak kartu mendatar kiri-ke-kanan dilengkapi tombol **Hide/Show Tagging**.
- **Reset Tutorial Cepat:** Dukungan parameter `/app?reset=1` untuk mengulang *First-Time Interactive Quick Tutorial* per peran.

### E. Dokumentasi & User Manual (`6043daa`, `8eecb3b`, `ef20b80`)
- Pembaruan `README.md` (termasuk penambahan banner `public/images/rahma-banner.png`).
- Regenerasi seluruh tangkapan layar aplikasi (`docs-manual/screenshots/01` s/d `10`) dan kompilasi ulang `docs-manual/User-Manual.pdf` melalui `docs-manual/generate-pdf.js`.

---

## 3. Backlog Fitur Marketing Video Studio & CLI Renderer (4 Desember 2026)

### A. Brand Motion Video & Static SVG Banner (`c7da8f0`, `1d345bd`, `7121f23`, `62775f4`, `66ce306`, `082cb64`, `a471c2b`)
- **Aset Resmi & Palet 5 Warna:** Menggunakan path vektor `shape-arch.svg`, `shape-r.svg`, dan `rahma-wordmark.png` dengan palet `#145b7f`, `#0a82bf`, `#38bdf8`, `#bae7ff`, `#ffca05` (minimal 4–5 warna tampil di tiap frame).
- **True Venn Intersection Transitions:** Transisi antar-scene menggunakan *pixel-level `source-in` Venn intersection* dengan arah masuk, rotasi, dan urutan warna acak yang tidak menutupi teks.
- **Tipografi Kinetik & Slogan:**
  - **Bricolage Grotesque** (variable weight `200..800`) untuk efek gelombang ketebalan, slogan bertumpuk (`GASPOL DATAMU!`, `DATAMU 120 KM/JAM`, `TINGGAL INPUT!`), dan *hard-cut* (`KAPAN LAGI?`, `SATU KLIK BERES!`, `BUAT MEREKA BANGGA!`).
  - **Figtree** untuk judul, badge, dan lockup akhir `Welcome to RAHMA` + CTA.
  - Pola latar *tone-on-tone* berdenyut (`drawMutedPulsePattern`) khusus mendampingi bagian *variable font*.
  - Helper `fillTextFit` agar teks kartu tidak pernah melampaui batas lebar kartu.

### B. Konten Terintegrasi README, Micro-UI, Multi-Mode & Rasio (`21e87c6`, `a471c2b`)
- **9 Scene Lengkap (`Full 29.8s`):** `0. Hook` → `1. Venn Intro` → `2. Wordmark` → `3. CPMD / User / BOD` → `4. Gaspol Datamu!` → `5. Hard-Cut Slogans` → `6. Features & Wave` → `7. Micro-UI Impact` → `8. Welcome + CTA`.
- **3 Versi Persona Mikro (`12s`):** Mode khusus `User / Divisi`, `CPMD`, dan `BOD / Direksi`.
- **3 Widget Micro-UI Live:** `drawMiniDryRun` (`.xlsx` validasi), `drawMiniHeatmap` (12 bulan), dan `drawMiniSpeedometer` (`0%–120%`).
- **Rasio `16:9` ↔ `9:16 Reels`:** Kanvas responsif `1920×1080` dan `1080×1920`.

### C. Audio BGM/SFX, Recording UI, & CLI Renderer (`ff170e9`, `4031ad4`, workspace terkini)
- **Web Audio BGM & SFX:** BGM *built-in* `124 BPM` dengan progresi **Fmaj9 → Cmaj7/E → G6 → Am9** (*warm synth pad* + *kick* + *hi-hat* + *bass* + *arpeggio*), SFX *cut/whoosh*, serta opsi `+ Custom BGM`.
- **Interface Recording & Processing (`#exportPanel`):** Menampilkan status `● REC`, progres waktu & persentase, tombol **Batalkan**, animasi *Processing*, ukuran file, dan tombol **Download Ulang** untuk format `.MP4` maupun `.WebM`.
- **CLI Deterministic Renderer (`marketing-video/render.mjs` + `ffmpeg-static`):**
  - Menjalankan server HTTP lokal sementara agar kanvas tidak terkena *taint* CORS `file://`.
  - Merender seluruh frame secara deterministik (`0` s/d `totalFrames` pada `30fps`), menyintesis track audio `OfflineAudioContext` ke `.wav`, dan melakukan muxing `ffmpeg` (`libx264` + `aac`) ke `marketing-video/out/*.mp4`.

---

## 4. Pembaruan UI, Cetak A4 Universal & Dynamic Venn Background (5–6 Desember 2026)

### A. Landing Page & Identitas Vektor (`public/home.html`, `public/styles.css`, `public/images/rahma-logo.svg`)
- **Grafis Diagram Venn 5 Warna *Frosted Glass*:** Menyelaraskan latar landing page dengan palet video marketing (`#145b7f`, `#0a82bf`, `#38bdf8`, `#bae7ff`, `#ffca05`) lengkap dengan warna aksen irisan Venn, transisi kombinasi warna per batas *scroll*, serta penyesuaian kontras teks otomatis.
- **Wordmark Vektor Resmi:** Mengaplikasikan logo vektor `rahma-logo.svg` secara konsisten di halaman landing dan workspace (dengan adaptasi warna otomatis untuk *Light* & *Night-Comfort Dark Mode*).

### B. Refinement Workspace per Role, Roundedness & Cetak A4 Anti-Terpotong (`public/index.html`, `public/app.js`, `public/styles.css`)
- **Role Context Strip (`#roleContextStrip`):** Strip ringkasan kontekstual 1 baris di atas dashboard dengan pintasan aksi cepat sesuai peran (`CPMD_ADMIN`: **Buka CPMD Tracker** & **Input / Import**; `DIV_LEADER`: skor & jumlah merah divisi sendiri + **Input & Mitigasi Divisi**; `EXECUTIVE`: ringkasan korporasi + **Tinjau Fokus Merah** & **Cetak PDF Eksekutif**).
- **Topbar 1 Baris & Sidebar Rapi:** Merapikan kontrol topbar (`PDF Eksekutif`, `Panduan`) agar sejajar dalam 1 baris pada `1440×900`, memperbaiki pembungkusan teks `BOD Support Hub` di sidebar, serta menghapus duplikasi metrik pada kartu mini divisi.
- **Standardisasi Roundedness:** Menyelaraskan seluruh komponen ke token `--radius-board` (`20px`), `--radius-ui` (`15px`), dan `999px` untuk *progress track* / *pill* tanpa sudut lancip.
- **Format Cetak A4 Landscape Universal & Pemisahan Halaman:**
  - Mengubah container utama cetak menjadi `display: block` sehingga aturan `break-before: page` (pemisahan per bagian besar / `.card` / `.detail-section-card`) dan `break-inside: avoid` (anti-terpotong pada kartu KPI, bar divisi, eskalasi, dan baris tabel) berjalan akurat di Chromium Print/PDF.
  - Berlaku universal untuk **Dashboard Eksekutif** (`PDF Eksekutif`), **Laporan Divisi** (`body.printing-dept-modal`, otomatis aktif juga lewat `Ctrl+P`), dan **seluruh tab aktif** (CPMD Hub, Input KPI, BOD Support Hub, Atribut HEX).

### C. Mode Dynamic Venn Background & Video Marketing 4 Warna (`marketing-video/index.html`, `marketing-video/render.mjs`)
- **Dynamic Venn Background (`36s @ 30fps`, `16:9` & `9:16`):**
  - 12 siklus berantai (*Eulerian circuit*) yang menempuh seluruh 12 kombinasi terurut `(base → intersect)` dari 4 warna inti (`#145b7f`, `#0a82bf`, `#bae7ff`, `#ffca05`) tanpa *hard cut*.
  - *Seeded PRNG* (`mulberry32`) per siklus untuk titik asal terpisah (`32%–52%` diagonal kanvas), rotasi acak (`0–360°`), dan ekspansi penuh *edge-to-edge* (`cubic-bezier(0.25, 1, 0.5, 1)`).
  - *Multi-pass* `source-in` / `destination-out` *geometric color-inversion wipe* pada `rahma-wordmark.png` di tengah layar (tanpa `mix-blend-mode: difference`).
- **Dukungan Kecepatan Kustom (`--speed=0.5`) & Video Marketing:**
  - Menambahkan argumen `--speed` di `marketing-video/render.mjs` dan mengekspor wallpaper laptop `0.5x` (`72s @ 30fps`, `1920×1080`, `rahma-venn-bg-16x9-0.5x.mp4`).
  - Menerapkan siklus kombinasi 4 warna yang merata dan berantai ke seluruh 8 scene (`s1–s8`) Video Marketing (`rahma-full-16x9.mp4`).

### D. Input Kode PICA, Kartu Monitoring PICA & Pembaruan Kartu KPI (`src/db.js`, `app/api/records/save/route.js`, `public/index.html`, `public/app.js`, `public/styles.css`)
- **Input Kode PICA (`pica_code`):** Menambahkan kolom `pica_code` di `kpi_monthly_records`, persistensi pada `/api/records/save`, serta input **`0. Kode PICA`** pada panel mitigasi.
- **Tata Letak Form PICA Rapat & Garis Pemisah:** Menambahkan garis pemisah antara **Quick-Tag Akar Masalah** dan form input PICA, merapatkan jarak label ke kotak kolom agar sejajar sempurna, serta memindahkan chip target **Need Support** ke bawah textarea.
- **Kartu KPI Terurut + Tautan PICA:** Memperbarui `.kpi-standard-card` agar menampilkan **Plan → Actual → Ach → Bobot** secara berurutan beserta tombol **`PICA Report`** untuk melompat dan menyorot item PICA terkait.
- **Laporan Monitoring Progres PICA Berbasis Kartu & Bulan Berjalan:** Menambahkan `#picaMonitoringSection` dalam format grid 2 kolom kartu *frosted-glass* (`.pica-cards-grid` & `.pica-item-card`) lengkap dengan filter status, ringkasan jumlah, tombol **Cetak PICA (A4)**, serta mengganti label menjadi **PICA yang Belum Selesai** yang mencakup bulan-bulan sebelumnya maupun **bulan berjalan** yang belum `Closed`.

---

## 5. Integrasi GSI Fleet, Hosting Vercel + Neon, Optimasi Kecepatan & Audit Nielsen (9–22 Desember 2026)

### A. Restrukturisasi Departemen & Data Fase 1 (`src/db.js`)
- Penggabungan `HC` + `GA` menjadi `HCGA`, `COM` menjadi `MKT`, penghapusan `OPS`, serta penambahan `SCS`, `PS`, dan `MS`.
- Cakupan **Fase 1** (`RAHMA_ROLLOUT_PHASE=1`) difokuskan pada 3 divisi inti (`DS`, `PS`, `MS`), termasuk pelengkapan data dummy 12 bulan untuk `KPI-MS-01` dan `KPI-OPS-03` di database lokal maupun Neon.

### B. GSI Fleet Bridge & Ekosistem Fase 4 (`specs/002-gsi-fleet-bridge/`, `src/lib/bridge.js`, `app/api/v1/bridge/kpi-sync/route.js`)
- Endpoint `POST /api/v1/bridge/kpi-sync` dengan verifikasi tanda tangan `HMAC-SHA256` (`crypto.timingSafeEqual`) serta idempotensi `processed_bridge_events`.
- Alur SSO lintas aplikasi (`/api/auth/sso-handoff` & `/api/auth/sso-consume`), *GSI Fleet App Switcher*, *Evidence Drill-Down Drawer*, *pre-filled* PICA, *Talent & Knowledge Continuity* di BOD Support Hub, serta opsi lampiran Fleet otomatis pada cetak PDF A4.

### C. Hosting Produksi Vercel + Neon PostgreSQL + Vercel Blob (`https://rahma-kpi.vercel.app`)
- **Avatar Privat Terautentikasi:** `POST /api/avatar/upload` dan `GET /api/avatar/view` menggunakan `@vercel/blob` (`access: 'private'`).
- **Sinkronisasi Database Lokal ↔ Neon:** Menambahkan `scripts/sync-local-to-neon.js` untuk menyelaraskan seluruh tabel dari PostgreSQL lokal ke Neon secara atomik sambil mempertahankan `avatar_url` yang sudah diunggah.
- **Optimasi Latensi (`4.167 ms` → `156–169 ms`):** Menyelaraskan region eksekusi Vercel ke Singapura (`"regions": ["sin1"]` di `vercel.json`) sejajar dengan Neon `ap-southeast-1`, memperbaiki *fast-check* `initDatabase()`, memparalelkan seluruh kueri `getDashboardSummary()` + konsolidasi `?includeBootstrap=1`, serta menambahkan *Instant-Paint SWR* (`localStorage`) dan proyeksi perpindahan bulan instan (`periodDashboardCache` + `projectDashboardForPeriod()` + `AbortController`).

### D. Standardisasi UI Biru + Light Glassmorphism, KBBI & Audit Nielsen Heuristics
- **Identitas Visual & Layout:** Menetapkan warna utama **Biru RAHMA (`#007BC8`)**, **Light Glassmorphism** + *bevel* seragam, tinggi & *padding* tombol standar (`44px`/`40px`/`36px`), bilah atas `top: 16px` dengan *top-gutter shield*, offset `.unsaved-batch-bar` dinamis via `ResizeObserver`, serta mode *icon-only* di bilah atas saat sidebar dikecilkan (lencana sidebar tetap tampil sebagai angka ringkas).
- **Diksi KBBI & Status Bebas Redundansi:** Menyelaraskan diksi formal (dasbor/formulir) dan semi-formal (beranda) sesuai KBBI, serta menyeragamkan label status menjadi `On Track`, `Warning`, `Critical`, dan `Belum terisi`.
- **Peningkatan Nielsen's 10 Usability Heuristics:** Menambahkan *Skeleton Loader* awal, tombol aksi toast **`Coba Lagi`** (error) dan **`Urungkan`** (*Undo* input KPI), pintasan bebas bentrok peramban **`Shift + F`** (fokus pencarian KPI) dan **`Shift + ?`** (modal daftar pintasan `#btnShortcutsModal`), serta *tooltip* penjelas `YTD`.
- **Dokumentasi Terpadu:** Memperbarui `docs/BLUEPRINT-BRD-FRD-FLOW.md`, `docs/USER-MANUAL-RAHMA.md`, `docs-manual/User-Manual.pdf`, `docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf`, `docs-manual/rahma-ppt.pdf`, dan `docs-manual/rahma-ppt.pptx` melalui `docs-manual/build-docs.ps1` dengan 10 tangkapan layar terbaru dari `https://rahma-kpi.vercel.app`.

### E. Optimasi Waterfall, Minifikasi Aset, Keandalan Auth & Uji E2E Playwright (22 Desember 2026)
- **Memutus Waterfall & Prefetch:** Menambahkan `<link rel="preload">` untuk `styles.min.css` dan `app.min.js`, memindahkan `<script defer>` ke `<head>`, menyisipkan *early inline fetch* (`window.__rahmaEarlyDashPromise`) di `public/index.html` agar `/api/dashboard` berjalan paralel saat HTML diparsing, serta menambahkan `<link rel="prefetch">` untuk `/app` dan `app.min.js` di `public/login.html`.
- **Minifikasi Aset Build-Time & Pembersihan Demo:** Menambahkan `scripts/minify-assets.mjs` (menggunakan `next/dist/compiled/terser`) yang menghasilkan `public/app.min.js` (`228.1 KB` dari `315.3 KB`) dan `public/styles.min.css` (`120.5 KB` dari `157.8 KB`), memperpanjang `Cache-Control` aset ke `max-age=3600, stale-while-revalidate=604800` di `next.config.mjs` (hasil live Vercel HIT `31–48 ms`), menghapus 47 berkas `demo.html`, 2 direktori `_demo`, dan font `Commissioner-VariableFont.ttf` yang tak terpakai, serta menambahkan `<link rel="icon" href="/images/rahma-favicon.svg">` untuk menghilangkan error 404 `/favicon.ico`.
- **Keandalan Auth Cache & Aksesibilitas UI:** Menambahkan `authUserCache` per-Lambda (`TTL 15 detik`) beserta `invalidateAuthUserCache()` di `src/lib/auth.js` (dipanggil saat logout, pembaruan profil, reset password, dan ubah peran), *focus trap* (`Tab`/`Shift+Tab`) + pemulihan fokus pada modal di `public/app.js`, serta proteksi draf dan tombol **`Coba Lagi`** saat simpan KPI gagal karena jaringan/server `>= 500`.
- **Uji E2E Playwright (`tests/e2e.test.js`):** Menambahkan `npm run test:e2e` menggunakan `playwright-core` untuk memverifikasi alur Login → `/app` dengan aset `.min`, pintasan `Shift + F` & `Shift + ?`, *focus trap* modal, ganti periode, dan **0 console error / 0 page error / 0 404** (lulus lokal maupun live `https://rahma-kpi.vercel.app`).
