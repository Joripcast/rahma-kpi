# RAHMA — Platform Governance KPI & Mitigasi Risiko Korporasi



![Welcome to Rahma](public/images/rahma-banner.png)

**RAHMA** (*Real-time Analytical Hub for Management & Accountability*) adalah sistem manajemen dan pemantauan *Key Performance Indicator* (KPI) korporasi berbasis **Next.js 16 (App Router)** dan **PostgreSQL 18 / Neon** yang berjalan di produksi pada **`https://rahma-kpi.vercel.app`** dengan fokus pada **akurasi skoring otomatis**, **gerbang mitigasi risiko wajib**, **tata kelola akses berbasis peran (RBAC)** yang ketat, **keamanan *defense-in-depth***, serta **kenyamanan visual (*Light Glassmorphism & Night-Comfort Dark Mode*)**.

1. **Katalog KPI Company (`*CLA GSI 2026`), Departemen, & Campuran:** Mendukung penuh 4 Perspektif prioritas utama (**1. `Finance`**, **2. `Customer`**, **3. `Internal Process`**, **4. `Learning & Growth`**), *Strategic Initiatives*, penandaan eksplisit (`★ Company`, `★ Campuran (Co & Dept)`, `Departemen`, dan `*CLA GSI 2026`), skor agregat **Company / CLA (`*`)**, serta **Tab Scope Interaktif** di Dasbor Eksekutif (`Semua KPI`, `★ KPI Company (+Campuran)`, `KPI Departemen (+Campuran)`, `★ Khusus Campuran`, dan `*CLA GSI 2026`). Pada **Fase 1**, dasbor menyoroti 3 divisi inti (**`DS`**, **`PS`**, **`MS`**), dengan status terstandar bebas redundansi: **`On Track`** ($\ge 100\%$), **`Warning`** ($85\%\text{–}99{,}9\%$), **`Critical`** ($< 85\%$), dan **`Belum terisi`**.
2. **Mesin Kalkulasi Polaritas & YTD Terstandarisasi:** Mendukung indikator bertipe **Maximize** maupun **Minimize**, batas atas skor otomatis (**Cap Score 120%**), perubahan *Month-over-Month* (**MoM Delta**), serta agregasi **Year-to-Date (YTD)** dengan mode `SUM`, `AVG`, dan `LAST_VALUE`.
3. **Gerbang Logika Mitigasi Wajib (`< 85%`), Kode PICA & Laporan Monitoring PICA:** Indikator dengan capaian di bawah ambang merah otomatis membuka panel PICA dengan **Quick-Tag Chips** (dipisahkan garis pembatas dari input PICA), kolom **0. Kode PICA** (`pica_code`), **Problem Identification**, **Corrective Action**, **Need Support** (**BOD / Direksi**, **Departemen / Divisi**, **PIC Langsung**), **PIC Tindak Lanjut**, dan **Due Date** (*hard validation* HTTP `422` saat simpan final). Daftar **PICA yang Belum Selesai** menampilkan seluruh tiket yang belum `Closed` termasuk bulan berjalan, dan terhubung ke **Laporan Monitoring Progres PICA** berbasis kartu (*card grid*) di Dashboard.
4. **Target Lock Tahunan & Revisi Target Darurat s/d Desember:** Pada menu **Input KPI & Mitigasi**, nilai Target dapat dikunci untuk tahun berjalan (`LOCK`/`UNLOCK` via `/api/kpis/[id]/target-lock`) agar tidak berubah saat input *Actual* bulanan. Jika diperlukan penyesuaian darurat, buka kunci target lalu gunakan tombol **Revisi Darurat (s/d Des)** untuk menerapkan target baru mulai bulan berjalan hingga Desember sekaligus menghitung ulang capaian pada bulan terkait.
5. **BOD / Support Hub (`EXECUTIVE` & `CPMD_ADMIN`):** Tab khusus bagi Direksi & Manajemen untuk meninjau seluruh eskalasi **Need Support (BOD / Divisi / PIC)** dari semua departemen (termasuk tiket *carry-over*) dalam satu layar terpusat.
6. **Smart Excel Import (`.xlsx`) dengan Dry-Run Validation:** Fitur *Download Template* (`.xlsx` 2-sheet murni Node.js tanpa library eksternal) dan *Upload Excel* yang menjalankan validasi *dry-run* (cek tipe data numerik, kesesuaian polaritas, isolasi RBAC, dan gerbang `< 85%`) sebelum commit transaksional (`BEGIN`/`COMMIT`) ke PostgreSQL.
7. **Backend Next.js 16 + Neon PostgreSQL (`sin1`) & Vercel Blob:** Berjalan di atas Next.js App Router dan `pg.Pool` (lokal `rahma_kpi` maupun **Neon PostgreSQL** `ap-southeast-1` yang sejajar dengan region Vercel `sin1`), dilengkapi konsolidasi `?includeBootstrap=1`, *Instant-Paint SWR*, proyeksi perpindahan bulan instan (`periodDashboardCache`), penyimpanan avatar privat via `@vercel/blob` (`/api/avatar/upload` & `/api/avatar/view`), serta pencadangan luring otomatis dan ekspor `.json`.
8. **RBAC Sungguhan, Isolasi Departemen & Hardening Produksi:** Autentikasi sesi berbasis cookie `HttpOnly` bertanda tangan `HMAC-SHA256` dengan flag `Secure` otomatis di HTTPS, revokasi sesi instan (`jti` & `pwdSig`), hashing kata sandi `scryptSync`, *sliding-window rate limiter*, proteksi CSRF `Origin`, serta penonaktifan *self-signup*, *quick-login demo*, dan `devOtpPreview` otomatis saat `NODE_ENV=production`.
9. **Visualisasi Eksekutif, Light Glassmorphism Biru, Pintasan & Cetak A4 Universal:** Menggunakan palet utama **Biru RAHMA (`#007BC8`)** dengan **Light Glassmorphism** dan *bevel* seragam, *Speedometer Semicircle Arc*, **Role Context Strip**, navbar atas adaptif (*icon-only* saat sidebar dikecilkan dengan lencana angka ringkas), *Skeleton Loader*, tombol aksi toast **`Coba Lagi`** & **`Urungkan`**, modal **Daftar Pintasan** (`Shift + ?`, `Shift + F` untuk cari KPI, `Esc`), kartu KPI **Plan $\rightarrow$ Actual $\rightarrow$ Ach $\rightarrow$ Bobot**, **Laporan Monitoring Progres PICA**, serta format cetak **A4 Landscape** seragam untuk seluruh laporan.
10. **Phased Rollout, Panduan Cepat & Marketing Video Studio:** Dikendalikan melalui `RAHMA_ROLLOUT_PHASE` (`1`, `2`, atau `3`), dilengkapi **Panduan Cepat** (*First-Time Interactive Quick Tutorial*) per peran (`/app?reset=1`), Landing Page dengan latar diagram Venn 5 warna *frosted-glass*, serta **RAHMA Brand & Marketing Video Studio** (`marketing-video/index.html` & `marketing-video/render.mjs`) yang mendukung mode `Full (29.8s)`, `User`, `CPMD`, `BOD`, serta **Dynamic Venn Background (36s)** (12 siklus berantai kombinasi 4 warna dengan *geometric color-inversion wipe* dan ekspor deterministik `--speed=0.5` untuk wallpaper laptop).

---

## Arsitektur Keamanan & Hardening (*Defense-in-Depth*)

RAHMA menerapkan perlindungan keamanan berlapis di sisi server ([src/lib/auth.js](src/lib/auth.js), [next.config.mjs](next.config.mjs), dan [app/api/](app/api/)) maupun klien ([public/app.js](public/app.js)):

1. **Kunci Sesi Kriptografis 256-Bit & Revokasi Sesi (`jti` + `pwdSig`):**
   - Kunci penandatanganan `HMAC-SHA256` menggunakan variabel lingkungan `RAHMA_SESSION_SECRET` (atau dibangkitkan otomatis ke `data/.session_secret` yang diabaikan oleh Git di [.gitignore](.gitignore)).
   - Setiap token memiliki *unique token ID* (`jti`) yang langsung masuk daftar blokir server saat `POST /api/auth/logout`, serta *password fingerprint* (`pwdSig`) yang otomatis menggugurkan seluruh sesi lama saat kata sandi pengguna diganti.
   - Atribut `; Secure` otomatis ditambahkan ke cookie saat request melalui HTTPS (`x-forwarded-proto: https` atau `RAHMA_COOKIE_SECURE=true`).
2. **Mode Produksi Aman (`NODE_ENV=production`):**
   - Menonaktifkan pendaftaran publik `POST /api/auth/signup` (`403`) kecuali `RAHMA_ALLOW_PUBLIC_SIGNUP=true`.
   - Menyembunyikan panel *quick-login* akun demo dan tautan *Sign Up* di `/login` melalui `GET /api/auth/config`, serta menyembunyikan `devOtpPreview` dari respons OTP.
3. **Sliding-Window Rate Limiter & Proteksi OTP 6-Digit:**
   - `/api/auth/login` (maks. 10 gagal / 15 menit), `/api/auth/signup` (maks. 10 / 15 menit), `/api/auth/otp/request` (maks. 5 / 10 menit), mengembalikan HTTP `429` + `Retry-After`.
   - Verifikasi OTP menggunakan `crypto.timingSafeEqual` dan hangus setelah 5 kali salah tebak.
4. **HTTP Security Headers, CSP & CSRF Guard:**
   - Diterapkan via `next.config.mjs` (`poweredByHeader: false`, `Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) dan validasi header `Origin` vs `Host` pada seluruh mutasi API.
5. **Validasi Ketat, Transaksi Atomik & Sanitasi XSS:**
   - Parameterized PostgreSQL queries (`$1`, `$2`, ...), proteksi `409 Conflict` saat menghapus atribut yang masih digunakan KPI aktif, transaksi `BEGIN`/`COMMIT`/`ROLLBACK` pada impor Excel, serta `escapeHtml()` di frontend.

---

## Arsitektur & Struktur Proyek

| Komponen                                        | Lokasi                                                                                                                                                                                                                                                                  | Fungsi Utama                                                                                                                                                                                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Konfigurasi Next.js, Vercel & Rollout** | [next.config.mjs](next.config.mjs), [vercel.json](vercel.json), [src/lib/rollout-config.js](src/lib/rollout-config.js)                                                                                                                                                     | Rewrites rute, region eksekusi `sin1` sejajar Neon, HTTP Security Headers/CSP, & konfigurasi fase rollout                                                                                                                             |
| **API Route Handlers (App Router)**       | [app/api/](app/api/)                                                                                                                                                                                                                                                     | Seluruh endpoint REST `/api/auth/*`, `/api/dashboard`, `/api/kpis/*`, `/api/departments/*`, `/api/attributes/*`, `/api/records/*`, `/api/excel/*`, `/api/avatar/*`, `/api/v1/bridge/kpi-sync`, `/api/export/backup` |
| **Auth, RBAC & Session Singleton**        | [src/lib/auth.js](src/lib/auth.js), [src/lib/bridge.js](src/lib/bridge.js), [src/lib/api-utils.js](src/lib/api-utils.js)                                                                                                                                                   | Cookie `HMAC-SHA256`, revokasi `jti`/`pwdSig`, rate limiter, CSRF `Origin` guard, verifikasi GSI Fleet Bridge, & helper JSON                                                                                                    |
| **Layer Database & Sinkronisasi Neon**    | [src/db.js](src/db.js), [src/strategic-2026-seed.js](src/strategic-2026-seed.js), [scripts/sync-local-to-neon.js](scripts/sync-local-to-neon.js)                                                                                                                           | Koneksi `pg.Pool` (lokal & Neon), kueri paralel dasbor, seed 2026, & skrip sinkronisasi atomik lokal → Neon                                                                                                                          |
| **Mesin Kalkulasi & Smart Excel**         | [src/engine.js](src/engine.js), [src/xlsx.js](src/xlsx.js), [src/excel-import.js](src/excel-import.js)                                                                                                                                                                     | Kalkulasi polaritas/YTD, validasi gerbang mitigasi + tiket, generator & parser `.xlsx` murni Node.js, & Uji Validasi                                                                                                                  |
| **Frontend Workspace & Halaman**          | [public/home.html](public/home.html), [public/index.html](public/index.html), [public/app.js](public/app.js), [public/styles.css](public/styles.css), [public/login.html](public/login.html), [public/signup.html](public/signup.html)                                        | Beranda, Masuk/Daftar Akun, Dasbor Eksekutif, Dukungan Direksi, Input Capaian KPI, Kelola KPI & Divisi, & Label Warna                                                                                                                   |
| **Server HTTP Legacy (Cadangan)**         | [server.js](server.js)                                                                                                                                                                                                                                                   | Server Node.js standalone versi awal (`npm run start:legacy`)                                                                                                                                                                         |
| **Blueprint (BRD, FRD, & System Flow)**   | [docs/BLUEPRINT-BRD-FRD-FLOW.md](docs/BLUEPRINT-BRD-FRD-FLOW.md), [docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf](docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf)                                                                                                            | Dokumen kebutuhan bisnis (BRD), fungsional (FRD), strategi rollout Fase 1–4, serta diagram alur & skema database                                                                                                                       |
| **User Manual Book & Presentasi**         | [docs/USER-MANUAL-RAHMA.md](docs/USER-MANUAL-RAHMA.md), [docs-manual/User-Manual.pdf](docs-manual/User-Manual.pdf), [docs-manual/rahma-ppt.pdf](docs-manual/rahma-ppt.pdf), [docs-manual/rahma-ppt.pptx](docs-manual/rahma-ppt.pptx), [docs/screenshots/](docs/screenshots/) | Panduan pengguna lengkap, dek presentasi 14 slide (PDF & PPTX), skrip `docs-manual/build-docs.ps1`, & 10 tangkapan layar terbaru                                                                                                      |
| **Marketing Video Studio & CLI**          | [marketing-video/index.html](marketing-video/index.html), [marketing-video/render.mjs](marketing-video/render.mjs), [marketing-video/assets/](marketing-video/assets/)                                                                                                     | Studio animasi brand 5 warna (`16:9` & `9:16`), mode **Dynamic Venn Background (36s)**, BGM/SFX, & ekspor MP4/WebM deterministik (`--speed`)                                                                                |
| **Pengujian Engine & Stress Test**        | [tests/engine.test.js](tests/engine.test.js)                                                                                                                                                                                                                             | Unit test polaritas, gerbang mitigasi & tiket, `.xlsx` round-trip + dry-run, integrasi PostgreSQL, & uji stres 10.000 agregasi YTD                                                                                                    |

---

## Peta Rute & Halaman Aplikasi

| Rute URL (Produksi / Lokal)                                         | Berkas                 | Keterangan                                                                                                             |
| ------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `https://rahma-kpi.vercel.app/` (atau `http://localhost:3456/`) | `public/home.html`   | **Halaman Beranda**: Manfaat produk, alur kerja 3 langkah, & simulator interaktif                                |
| `https://rahma-kpi.vercel.app/login`                              | `public/login.html`  | **Halaman Masuk**: Autentikasi akun perusahaan (*quick-login* demo otomatis tersembunyi di produksi)           |
| `https://rahma-kpi.vercel.app/signup`                             | `public/signup.html` | **Halaman Daftar Akun**: Pendaftaran akun baru (otomatis dinonaktifkan di produksi kecuali diizinkan)            |
| `https://rahma-kpi.vercel.app/app` (atau `/dashboard`)          | `public/index.html`  | **Ruang Kerja Utama**: Dasbor Eksekutif, Dukungan Direksi, Input Capaian KPI, Kelola KPI & Divisi, & Label Warna |

---

## Peran & Hak Akses (RBAC)

| Peran (`role`) | Hak Akses Utama                                                                                                                                                                                                     | Pembatasan Server                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `CPMD_ADMIN`   | Akses penuh: Kamus KPI (`Company`/`Dept`/`Campuran` & `*CLA`), Master Departemen, Studio Atribut HEX, BOD Support Hub, Input Realisasi & Import Excel seluruh departemen, Kunci Periode, & Backup `.JSON` | Tidak ada (Administrator penuh)                                                                                 |
| `DIV_LEADER`   | Melihat Executive Dashboard serta mengisi Target, Actual, Import Excel, & Tiket Mitigasi (termasuk *carry-over*)                                                                                                  | Terbatas hanya pada `department_id` miliknya (`403` jika mencoba menyimpan departemen lain atau rute admin) |
| `EXECUTIVE`    | Melihat Executive Dashboard, **BOD Support Hub**, Fokus Merah, Heatmap 12 bulan, rincian KPI/Divisi, & ekspor PDF                                                                                             | *Read-only* total (`403` untuk seluruh endpoint tulis & input)                                              |

### Akun Demo Bawaan *(Hanya untuk Development / UAT)*

Seluruh akun demo bawaan menggunakan kata sandi default **`rahma2026`** (**wajib diganti** sebelum mengisi data riil perusahaan):

- **CPMD Admin:** `nadia.cpmd@gsi.co.id`
- **Division Leader (OPS):** `budi.ops@gsi.co.id`
- **Division Leader (COM):** `ratna.com@gsi.co.id`
- **Division Leader (FIN):** `hendra.fin@gsi.co.id`
- **Division Leader (HCGA):** `siti.hc@gsi.co.id`
- **Division Leader (ITDT):** `arif.it@gsi.co.id`
- **Executive / BOD:** `darmawan.bod@gsi.co.id`

---

## Persyaratan & Cara Menjalankan

### 1. Prasyarat Sistem

- **Node.js** `>= 22.5.0`
- **PostgreSQL** (disarankan PostgreSQL 16–18) berjalan di `127.0.0.1:5432` dengan database `rahma_kpi`.
- Salin [.env.example](.env.example) menjadi `.env` lalu sesuaikan variabel lingkungan berikut:

| Variabel Lingkungan                                                | Nilai Default                                                      | Keterangan                                                                                                                                                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                       | `production`                                                     | Setel `production` saat rilis (menonaktifkan `devOtpPreview`, *self-signup*, & *quick-login* demo); gunakan `development` saat ngoding                                                  |
| `PORT`                                                           | `3456`                                                           | Port default Next.js                                                                                                                                                                              |
| `RAHMA_SESSION_SECRET`                                           | *(Otomatis di `data/.session_secret`)*                         | Kunci kriptografis minimal 32–64 karakter untuk tanda tangan sesi `HMAC-SHA256`                                                                                                                |
| `RAHMA_ALLOW_PUBLIC_SIGNUP`                                      | `false`                                                          | Setel `true` hanya jika pendaftaran publik ingin dibuka di produksi                                                                                                                             |
| `RAHMA_HIDE_DEMO_LOGIN`                                          | `true`                                                           | Menyembunyikan panel *quick-login* akun demo di halaman `/login`                                                                                                                              |
| `RAHMA_COOKIE_SECURE`                                            | `false`                                                          | Setel `true` jika aplikasi diakses lewat HTTPS                                                                                                                                                  |
| `RAHMA_ROLLOUT_PHASE`                                            | `1`                                                              | Fase rollout UI (`1` = Core Telemetry, Smart Excel, Light/Dark Mode & warna atribut sederhana; `2` = Atmosfer, Studio HEX & Carry-Over; `3` = BOD Support Hub, Kunci Periode & Backup JSON) |
| `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | `127.0.0.1`, `5432`, `postgres`, *(kosong)*, `rahma_kpi` | Konfigurasi koneksi PostgreSQL                                                                                                                                                                    |

### 2. Instalasi, Build & Menjalankan Server

```bash
# 1. Instal dependensi
npm install

# 2. Minifikasi aset (app.min.js & styles.min.css) dan build aplikasi produksi Next.js
npm run build

# 3. Jalankan pengujian unit, integrasi PostgreSQL & stress test (8 suite)
npm test

# 4. Jalankan uji E2E Playwright (terhadap server lokal atau RAHMA_E2E_URL)
npm run test:e2e

# 5. Jalankan server produksi RAHMA (port 3456)
npm start

# Opsional: Jalankan di port lain agar berdampingan dengan server lain
npx next start -p 3457

# Mode pengembangan (hot-reload)
npm run dev
```

### 3. Memperbarui Dokumentasi, PDF & PPTX (`build-docs.ps1`)

Jika terdapat pembaruan antarmuka dan Anda ingin mengambil ulang seluruh 10 tangkapan layar resolusi tinggi sekaligus merender ulang `User-Manual.pdf`, `RAHMA-Blueprint-BRD-FRD-Flow.pdf`, `rahma-ppt.pdf`, dan `rahma-ppt.pptx`:

```powershell
# Ambil tangkapan layar dari produksi (atau kosongkan RAHMA_URL untuk http://localhost:3456)
$env:RAHMA_URL = "https://rahma-kpi.vercel.app"
.\docs-manual\build-docs.ps1
```

Tangkapan layar terbaru tersimpan di `docs/screenshots/` dan seluruh berkas siap distribusi tersimpan di `docs-manual/`.
