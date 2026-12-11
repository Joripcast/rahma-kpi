# RAHMA — Platform Governance KPI & Mitigasi Risiko Korporasi

![Welcome to Rahma](public/images/rahma-banner.png)

**RAHMA** (*Real-time Analytical Hub for Management & Accountability*) adalah sistem manajemen dan pemantauan *Key Performance Indicator* (KPI) korporasi berbasis **Next.js 16 (App Router)** dan **PostgreSQL 18** yang dirancang mandiri (*standalone*) dengan fokus pada **akurasi skoring otomatis**, **gerbang mitigasi risiko wajib**, **tata kelola akses berbasis peran (RBAC)** yang ketat, **keamanan *defense-in-depth***, serta **kenyamanan visual (*Light & Night-Comfort Dark Mode*)**.

1. **Katalog KPI Company (`*CLA GSI 2026`), Departemen, & Campuran:** Mendukung penuh 4 Perspektif prioritas utama (**1. `Finance`**, **2. `Customer`**, **3. `Internal Process`**, **4. `Learning & Growth`**), *Strategic Initiatives*, penandaan eksplisit (`★ Company`, `★ Campuran (Co & Dept)`, `Departemen`, dan `*CLA GSI 2026`), skor agregat **Company / CLA (`*`)**, serta **Tab Scope Interaktif** di Executive Dashboard (`Semua KPI`, `★ KPI Company (+Campuran)`, `KPI Departemen (+Campuran)`, `★ Khusus Campuran`, dan `*CLA GSI 2026`) sehingga indikator bertipe **Campuran** otomatis masuk ke tampilan Company maupun Departemen. Ke-4 atribut perspektif tersebut selalu menjadi urutan pertama, menentukan warna aksen masing-masing KPI, serta mengurutkan 24 KPI secara default sesuai urutan tabel **2026 Strategic Direction Achievement**.
2. **Mesin Kalkulasi Polaritas & YTD Terstandarisasi:** Mendukung indikator bertipe **Maximize** maupun **Minimize**, batas atas skor otomatis (**Cap Score 120%**), perubahan *Month-over-Month* (**MoM Delta**), serta agregasi **Year-to-Date (YTD)** dengan mode `SUM`, `AVG`, dan `LAST_VALUE`.
3. **Gerbang Logika Mitigasi Wajib (`< 85%`), Kode PICA & Laporan Monitoring PICA:** Indikator dengan capaian di bawah ambang merah otomatis membuka panel PICA dengan **Quick-Tag Chips** (dipisahkan garis pembatas dari input PICA), kolom **0. Kode PICA** (`pica_code`), **Problem Identification**, **Corrective Action**, **Need Support** (**BOD / Direksi**, **Departemen / Divisi**, **PIC Langsung**), **PIC Tindak Lanjut**, dan **Due Date** (*hard validation* HTTP `422` saat simpan final). Daftar **PICA yang Belum Selesai** menampilkan seluruh tiket yang belum `Closed` termasuk bulan berjalan, dan terhubung ke **Laporan Monitoring Progres PICA** berbasis kartu (*card grid*) di Dashboard.
4. **Target Lock Tahunan & Revisi Target Darurat s/d Desember:** Pada menu **Input KPI & Mitigasi**, nilai Target dapat dikunci untuk tahun berjalan (`LOCK`/`UNLOCK` via `/api/kpis/[id]/target-lock`) agar tidak berubah saat input *Actual* bulanan. Jika diperlukan penyesuaian darurat, buka kunci target lalu gunakan tombol **Revisi Darurat (s/d Des)** untuk menerapkan target baru mulai bulan berjalan hingga Desember sekaligus menghitung ulang capaian pada bulan terkait.
5. **BOD / Support Hub (`EXECUTIVE` & `CPMD_ADMIN`):** Tab khusus bagi Direksi & Manajemen untuk meninjau seluruh eskalasi **Need Support (BOD / Divisi / PIC)** dari semua departemen (termasuk tiket *carry-over*) dalam satu layar terpusat.
6. **Smart Excel Import (`.xlsx`) dengan Dry-Run Validation:** Fitur *Download Template* (`.xlsx` 2-sheet murni Node.js tanpa library eksternal) dan *Upload Excel* yang menjalankan validasi *dry-run* (cek tipe data numerik, kesesuaian polaritas, isolasi RBAC, dan gerbang `< 85%`) sebelum commit transaksional (`BEGIN`/`COMMIT`) ke PostgreSQL.
7. **Backend Next.js 16 + PostgreSQL 18 Bebas Experimental Warning:** Berjalan di atas Next.js App Router (`next start`) dan `pg.Pool` (database `rahma_kpi`), mudah dijalankan bersamaan dengan server/aplikasi lain pada port berbeda (`-p`), serta dilengkapi *Offline Auto-Backup* dan ekspor snapshot `.json`.
8. **RBAC Sungguhan, Isolasi Departemen & Hardening Produksi:** Autentikasi sesi berbasis cookie `HttpOnly` bertanda tangan `HMAC-SHA256` dengan flag `Secure` otomatis di HTTPS, revokasi sesi instan (`jti` & `pwdSig`), hashing kata sandi `scryptSync`, *sliding-window rate limiter*, proteksi CSRF `Origin`, serta penonaktifan *self-signup*, *quick-login demo*, dan `devOtpPreview` otomatis saat `NODE_ENV=production`.
9. **Visualisasi Eksekutif, Kartu KPI Terurut, Role Context Strip & Cetak A4 Universal Anti-Terpotong:** Dilengkapi *Speedometer Semicircle Arc* dan *Gauge Bar Horizontal*, **Role Context Strip** (`#roleContextStrip`) dengan pintasan 1-klik sesuai peran, topbar 1 baris ringkas (**PDF Eksekutif**, **Panduan**), *12-Month Performance Heatmap Matrix*, kartu KPI eksekutif yang menampilkan **Plan $\rightarrow$ Actual $\rightarrow$ Ach $\rightarrow$ Bobot** secara berurutan beserta tautan langsung ke **PICA Report**, **Laporan Monitoring Progres PICA** berbasis kartu + tombol **Cetak PICA (A4)**, serta format cetak **A4 Landscape** terstandar untuk seluruh laporan dengan pemisahan halaman per bagian (`break-before: page` & `break-inside: avoid`).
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

| Komponen | Lokasi | Fungsi Utama |
|---|---|---|
| **Konfigurasi Next.js & Security Headers** | [next.config.mjs](next.config.mjs) | Rewrites rute halaman (`/`, `/app`, `/login`, `/signup`), HTTP Security Headers/CSP, `poweredByHeader: false`, & konfigurasi `pg` |
| **API Route Handlers (App Router)** | [app/api/](app/api/) | Seluruh endpoint REST `/api/auth/*`, `/api/bootstrap`, `/api/dashboard`, `/api/kpis/*`, `/api/departments/*`, `/api/attributes/*`, `/api/records/*`, `/api/excel/*`, `/api/export/backup` |
| **Auth, RBAC & Session Singleton** | [src/lib/auth.js](src/lib/auth.js), [src/lib/api-utils.js](src/lib/api-utils.js) | Cookie `HMAC-SHA256`, revokasi `jti`/`pwdSig`, rate limiter, CSRF `Origin` guard, OTP 6-digit, & helper JSON |
| **Layer Database & Seed 2026** | [src/db.js](src/db.js), [src/strategic-2026-seed.js](src/strategic-2026-seed.js) | Koneksi `pg.Pool` PostgreSQL 18 (`rahma_kpi`), migrasi kolom otomatis, 24 KPI Strategic Direction 2026 (`*CLA GSI 2026`), & agregasi dashboard |
| **Mesin Kalkulasi & Smart Excel** | [src/engine.js](src/engine.js), [src/xlsx.js](src/xlsx.js), [src/excel-import.js](src/excel-import.js) | Kalkulasi polaritas/YTD, validasi gerbang mitigasi + tiket, generator & parser `.xlsx` murni Node.js, & Dry-Run Validation |
| **Frontend Workspace & Halaman** | [public/home.html](public/home.html), [public/index.html](public/index.html), [public/app.js](public/app.js), [public/styles.css](public/styles.css), [public/login.html](public/login.html), [public/signup.html](public/signup.html) | Landing Page, Portal Login/Sign Up, Executive Dashboard, BOD Support Hub, Input KPI + Carry-Over + Smart Excel, CPMD Hub, & Studio Atribut HEX |
| **Server HTTP Legacy (Cadangan)** | [server.js](server.js) | Server Node.js standalone versi awal (`npm run start:legacy`) |
| **Buku Panduan Pengguna** | [docs/USER_MANUAL.md](docs/USER_MANUAL.md), [docs-manual/User-Manual.pdf](docs-manual/User-Manual.pdf), [docs-manual/manual.html](docs-manual/manual.html), [docs-manual/generate-pdf.js](docs-manual/generate-pdf.js) | Panduan pengguna Markdown & Buku Panduan Pengguna resmi berbahasa Indonesia (A4 PDF) |
| **GSI Fleet Bridge** | [src/lib/bridge.js](src/lib/bridge.js), [specs/002-gsi-fleet-bridge/spec.md](specs/002-gsi-fleet-bridge/spec.md) | Integrasi `HMAC-SHA256` dengan PRESTON & DERBY, endpoint `/api/v1/bridge/kpi-sync`, serta SSO Handoff & App Switcher |
| **Marketing Video Studio & CLI** | [marketing-video/index.html](marketing-video/index.html), [marketing-video/render.mjs](marketing-video/render.mjs), [marketing-video/assets/](marketing-video/assets/) | Studio animasi brand 5 warna (`16:9` & `9:16`), mode **Dynamic Venn Background (36s)**, BGM/SFX, & ekspor MP4/WebM deterministik (`--speed`) |
| **Pengujian Engine & Stress Test** | [tests/engine.test.js](tests/engine.test.js) | Unit test polaritas, gerbang mitigasi & tiket, `.xlsx` round-trip + dry-run, integrasi PostgreSQL, & uji stres 10.000 agregasi YTD |

---

## Peta Rute & Halaman Aplikasi

| Rute URL | Berkas | Keterangan |
|---|---|---|
| `http://localhost:3456/` (atau `/home`) | `public/home.html` | **Landing Page Utama**: Hero, kapabilitas produk, alur kerja 4 langkah, & navigasi masuk |
| `http://localhost:3456/login` | `public/login.html` | **Halaman Login RBAC**: Masuk dengan akun korporasi (*quick-login* demo otomatis tersembunyi di produksi) |
| `http://localhost:3456/signup` | `public/signup.html` | **Halaman Registrasi**: Pendaftaran akun baru (otomatis dinonaktifkan di produksi kecuali diizinkan) |
| `http://localhost:3456/app` (atau `/dashboard`) | `public/index.html` | **Workspace Utama**: Executive Dashboard, BOD Support Hub, Input KPI & Excel, CPMD Hub, & Atribut HEX |

---

## Peran & Hak Akses (RBAC)

| Peran (`role`) | Hak Akses Utama | Pembatasan Server |
|---|---|---|
| `CPMD_ADMIN` | Akses penuh: Kamus KPI (`Company`/`Dept`/`Campuran` & `*CLA`), Master Departemen, Studio Atribut HEX, BOD Support Hub, Input Realisasi & Import Excel seluruh departemen, Kunci Periode, & Backup `.JSON` | Tidak ada (Administrator penuh) |
| `DIV_LEADER` | Melihat Executive Dashboard serta mengisi Target, Actual, Import Excel, & Tiket Mitigasi (termasuk *carry-over*) | Terbatas hanya pada `department_id` miliknya (`403` jika mencoba menyimpan departemen lain atau rute admin) |
| `EXECUTIVE` | Melihat Executive Dashboard, **BOD Support Hub**, Fokus Merah, Heatmap 12 bulan, rincian KPI/Divisi, & ekspor PDF | *Read-only* total (`403` untuk seluruh endpoint tulis & input) |

### Akun Demo Bawaan *(Hanya untuk Development / UAT)*
Seluruh akun demo bawaan menggunakan kata sandi default **`rahma2026`** (**wajib diganti** sebelum mengisi data riil perusahaan):
- **CPMD Admin:** `nadia.cpmd@gsi.co.id`
- **Division Leader (OPS):** `budi.ops@gsi.co.id`
- **Division Leader (COM):** `ratna.com@gsi.co.id`
- **Division Leader (FIN):** `hendra.fin@gsi.co.id`
- **Division Leader (HCGA):** `siti.hc@gsi.co.id`
- **Division Leader (ITDT):** `arif.it@gsi.co.id`
- **Executive / BOD:** `darmawan.bod@gsi.co.id`

### Tata Cara Login, Signup & STAFFORD SSO (Phase 4)
1. **Login via STAFFORD SSO (Direkomendasikan saat `RAHMA_ROLLOUT_PHASE=4`):**
   - Buka `http://localhost:3456/login` lalu klik tombol **"Masuk dengan STAFFORD (GSI Single Sign-On)"** (beraksen Royal Indigo `#4338CA`).
   - Browser diarahkan ke `STAFFORD` (`http://localhost:3002/api/sso/authorize?client_id=RAHMA&redirect_uri=...`), lalu kembali ke `/api/auth/sso-callback` dengan token sekali pakai berumur 60 detik untuk menerbitkan sesi `HttpOnly` RAHMA secara otomatis.
2. **Login Lokal (`/login`):**
   - Masukkan email korporasi dan kata sandi; RAHMA mendukung verifikasi hash ganda (`scryptSync` maupun `bcryptjs`) sehingga satu kata sandi STAFFORD/PRESTON/DERBY dapat langsung digunakan.
3. **Signup / Pendaftaran Akun Baru (`/signup` & Identity Sync):**
   - Pada lingkungan *development* (atau saat `RAHMA_ALLOW_PUBLIC_SIGNUP=true`), pengguna dapat mendaftar melalui `/signup`. Pada mode produksi/ekosistem terpusat, pendaftaran akun baru dilakukan melalui **STAFFORD Role Directory** (`:3002/directory`) yang otomatis menyinkronkan akun ke RAHMA melalui `POST /api/v1/bridge/identity-sync`.
4. **Perpindahan Aplikasi & Global Logout:**
   - Gunakan ikon grid 9-titik (**GSI Fleet App Switcher**, pintasan `Alt+Shift+G`) di header untuk berpindah ke **PRESTON**, **DERBY**, atau **STAFFORD** tanpa login ulang, atau pilih **Keluar Global** (`POST /api/auth/logout?global=1`) untuk mencabut sesi di seluruh aplikasi.

---

## Persyaratan & Cara Menjalankan

### 1. Prasyarat Sistem
- **Node.js** `>= 22.5.0`
- **PostgreSQL** (disarankan PostgreSQL 16–18) berjalan di `127.0.0.1:5432` dengan database `rahma_kpi`.
- Salin [.env.example](.env.example) menjadi `.env` lalu sesuaikan variabel lingkungan berikut:

| Variabel Lingkungan | Nilai Default | Keterangan |
|---|---|---|
| `NODE_ENV` | `production` | Setel `production` saat rilis (menonaktifkan `devOtpPreview`, *self-signup*, & *quick-login* demo); gunakan `development` saat ngoding |
| `PORT` | `3456` | Port default Next.js |
| `RAHMA_SESSION_SECRET` | *(Otomatis di `data/.session_secret`)* | Kunci kriptografis minimal 32–64 karakter untuk tanda tangan sesi `HMAC-SHA256` |
| `RAHMA_ALLOW_PUBLIC_SIGNUP` | `false` | Setel `true` hanya jika pendaftaran publik ingin dibuka di produksi |
| `RAHMA_HIDE_DEMO_LOGIN` | `true` | Menyembunyikan panel *quick-login* akun demo di halaman `/login` |
| `RAHMA_COOKIE_SECURE` | `false` | Setel `true` jika aplikasi diakses lewat HTTPS |
| `RAHMA_ROLLOUT_PHASE` | `1` | Fase rollout UI (`1` = Core Telemetry, Smart Excel, Light/Dark Mode & warna atribut sederhana; `2` = Atmosfer, Studio HEX & Carry-Over; `3` = BOD Support Hub, Kunci Periode & Backup JSON; `4` = STAFFORD SSO, Dual-Hash, Canonical RBAC & GSI Fleet App Switcher) |
| `STAFFORD_BASE_URL` | `http://localhost:3002` | URL dasar Central IdP **STAFFORD** untuk SSO & Fleet Manifest (Phase 4) |
| `GSI_BRIDGE_SECRET` | *(sesuai `.env`)* | Rahasia bersama `HMAC-SHA256` untuk SSO & sinkronisasi identitas antar-aplikasi |
| `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | `127.0.0.1`, `5432`, `postgres`, *(kosong)*, `rahma_kpi` | Konfigurasi koneksi PostgreSQL |

### 2. Instalasi, Build & Menjalankan Server
```bash
# 1. Instal dependensi
npm install

# 2. Build aplikasi produksi Next.js
npm run build

# 3. Jalankan pengujian unit, integrasi PostgreSQL & stress test
npm test

# 4. Jalankan server produksi RAHMA (port 3456)
npm start

# Opsional: Jalankan di port lain agar berdampingan dengan server lain
npx next start -p 3457

# Mode pengembangan (hot-reload)
npm run dev
```

### 3. Memperbarui Buku Panduan Pengguna (`User-Manual.pdf`)
Jika terdapat pembaruan antarmuka dan Anda ingin mengambil ulang seluruh screenshot resolusi tinggi sekaligus memperbarui PDF buku panduan pengguna:

```bash
# Pastikan server RAHMA sedang berjalan (mode development agar quick-login demo aktif), lalu jalankan:
node docs-manual/generate-pdf.js
```
Berkas hasil ekspor akan tersimpan otomatis di `docs-manual/User-Manual.pdf` beserta tangkapan layar terbaru di `docs-manual/screenshots/`.

---

## Dokumentasi Terkait

- **Backlog & Riwayat Perubahan:** [BACKLOG.md](BACKLOG.md)
- **Panduan Pengguna (Markdown):** [docs/USER_MANUAL.md](docs/USER_MANUAL.md)
- **Panduan Pengguna (PDF Manual):** [docs-manual/User-Manual.pdf](docs-manual/User-Manual.pdf) *(generate ulang via `node docs-manual/generate-pdf.js`)*
- **PRD RAHMA KPI:** [PRD-RAHMA-KPI.md](PRD-RAHMA-KPI.md)
- **Spesifikasi GSI Fleet Bridge (`002`):** [specs/002-gsi-fleet-bridge/spec.md](specs/002-gsi-fleet-bridge/spec.md)
