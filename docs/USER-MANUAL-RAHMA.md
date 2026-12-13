# Buku Panduan Pengguna (User Manual Book) — RAHMA

**Aplikasi**: **RAHMA** (*Real-time Analytical Hub for Management & Accountability*)  
**Organisasi**: PT Global Service Indonesia (GSI)  
**Lingkungan**: Produksi (*Production Mode* — Fase 1: `DS`, `PS`, `MS`)  
**Cakupan**: Halaman Depan, Login Korporat, Executive Dashboard, Input KPI & Gerbang Mitigasi PICA, Smart Excel (`.xlsx`), CPMD Hub, Pengaturan Akun & OTP, Mode Malam, serta Cetak PDF A4 Landscape.

---

## Daftar Isi

1. [Mengenal Halaman Depan RAHMA](#1-mengenal-halaman-depan-rahma)
2. [Cara Masuk (Login) & Akun Demo](#2-cara-masuk-login--akun-demo)
3. [Executive Performance Dashboard & Cetak Laporan PDF A4](#3-executive-performance-dashboard--cetak-laporan-pdf-a4)
4. [Panduan Division Leader: Input Realisasi, Smart Excel, & Mitigasi PICA](#4-panduan-division-leader-input-realisasi-smart-excel--mitigasi-pica)
5. [Panduan CPMD Admin: CPMD Hub, Kamus KPI, Validasi Bobot, & Backup](#5-panduan-cpmd-admin-cpmd-hub-kamus-kpi-validasi-bobot--backup)
6. [Pengaturan Akun, Keamanan OTP 6-Digit, & Mode Malam](#6-pengaturan-akun-keamanan-otp-6-digit--mode-malam)
7. [Pemecahan Masalah Cepat (Troubleshooting)](#7-pemecahan-masalah-cepat-troubleshooting)

---

## 1. Mengenal Halaman Depan RAHMA

Buka browser dan akses alamat server produksi RAHMA yang disediakan tim IT/CPMD (misalnya `https://rahma.gsi.co.id` atau `http://<alamat-server>:3456`). Halaman depan dirancang untuk menjelaskan manfaat utama RAHMA secara ringkas dan menyediakan simulator interaktif sebelum Anda masuk ke aplikasi.

![Halaman Depan RAHMA](./screenshots/01-homepage-hero.png)

### Menu & Aksi di Halaman Depan
- **Platform** (dropdown): Ringkasan fitur pemantauan kinerja, gerbang mitigasi `< 85%`, dan tata kelola tim.
- **Alur Kerja**: Penjelasan 3 langkah dari pengaturan target, pengisian capaian bulanan, hingga rapat Direksi.
- **FAQ**: Daftar pertanyaan yang sering diajukan beserta jawabannya.
- **Mode Malam / Mode Terang**: Tombol di kanan atas untuk menyesuaikan kenyamanan tampilan di siang atau malam hari.
- **Coba Demo / Masuk Aplikasi**: Mengarahkan Anda ke halaman login aplikasi (`/login.html` atau `/app`).

### Simulator Interaktif pada Bagian Platform
Pada bagian **Platform**, Anda dapat mencoba langsung tiga simulasi interaktif tanpa harus login terlebih dahulu:
1. **Grafik Kinerja & Akumulasi Otomatis**: Klik tombol **Bulan Ini / YTD** atau pilih divisi untuk melihat reaksi jarum speedometer.
2. **Pengingat Solusi Saat Target Turun**: Geser penggeser nilai **Realisasi** ke bawah `85%` untuk melihat bagaimana gerbang wajib isi solusi aktif otomatis.
3. **Hak Akses Aman & Simpan Offline**: Ubah peran (**CPMD / Leader / BOD**) atau status **Online / Offline** untuk melihat perbedaan hak akses.

![Simulator Fitur Platform RAHMA](./screenshots/02-homepage-platform.png)

---

## 2. Cara Masuk (Login) & Ketentuan Akses Produksi

Saat mengakses `/app` untuk pertama kali (atau melalui tombol **Masuk Aplikasi**), Anda akan diarahkan ke halaman Login (`/login.html`).

![Halaman Login RAHMA](./screenshots/03-login-page.png)

### Tata Cara Login Produksi
1. **Login Resmi Menggunakan Akun Korporat**:
   - Masukkan **Email Korporat** (`@gsi.co.id`) dan **Kata Sandi** yang telah didaftarkan oleh **CPMD Admin**.
   - Klik tombol **Masuk ke Workspace**.
2. **Pembatasan Lingkungan Produksi**:
   - Pada mode produksi (`NODE_ENV=production`), fitur **Pendaftaran Mandiri** (`RAHMA_ALLOW_PUBLIC_SIGNUP=false`) dan tombol **Masuk Cepat Akun Demo** (`RAHMA_HIDE_DEMO_LOGIN=true`) dinonaktifkan demi keamanan data perusahaan.
   - Jika Anda belum memiliki akun atau lupa kata sandi awal, hubungi **CPMD Admin** untuk pembuatan/reset akun. Segera ubah kata sandi awal Anda setelah login pertama melalui menu **Pengaturan Akun → Keamanan & OTP**.

> **Catatan Keamanan**: Jika Anda login menggunakan akun **Division Leader**, sistem secara otomatis mengisolasi akses sehingga Anda tidak dapat melihat atau mengubah data input milik divisi lain. Akun **Executive BOD** memiliki akses *Read-Only* ke seluruh dashboard dan laporan PDF Direksi.

---

## 3. Executive Performance Dashboard & Cetak Laporan PDF A4

Setelah berhasil login, Anda akan langsung masuk ke tab **Executive Dashboard**. Pada **Fase 1**, dashboard menampilkan 3 divisi aktif: **DS (Digital Solution)**, **PS (Process Solution)**, dan **MS (Manpower Solution)**.

![Executive Performance Dashboard Mode Terang](./screenshots/04-dashboard-executive-light.png)

### 3.1 Komponen Utama Dashboard
1. **Bilah Kontrol Atas (*Topbar*)**:
   - **Periode Bulan**: Pilih bulan evaluasi (`Januari` s/d `Desember`).
   - **Bulan Ini | YTD**: Beralih antara capaian bulan berjalan (*Monthly*) atau akumulasi sepanjang tahun (*Year-to-Date*).
   - **Fokus Merah**: Klik untuk menyaring dan menyorot hanya indikator berstatus Merah (`< 85%`) yang membutuhkan mitigasi segera.
   - **PDF Eksekutif**: Mencetak laporan dashboard dalam format **A4 Landscape** siap rapat Direksi.
   - **Mode Malam**: Beralih antara Mode Terang dan Mode Malam (*Night-Comfort Dark Mode*).
   - **Panduan**: Membuka panduan interaktif langkah demi langkah sesuai peran Anda.
2. **Speedometer Skor Korporat**:
   - Menampilkan skor rata-rata terbobot perusahaan dengan zona warna: **Merah (`< 85%`)**, **Kuning (`85% – 99.9%`)**, dan **Hijau (`≥ 100% – 120%`)**.
3. **Distribusi Traffic Light & Kartu Mini Divisi**:
   - Menampilkan jumlah indikator **On Track (Hijau)**, **Warning (Oranye)**, dan **Critical (Merah)** beserta ringkasan performa setiap divisi (`DS`, `MS`, `PS`). Klik tombol **Detail** pada kartu divisi untuk membuka rincian KPI divisi tersebut.

![Executive Performance Dashboard Mode Malam](./screenshots/05-dashboard-executive-dark.png)

### 3.2 Membuka Laci Rincian KPI (*Detail Drawer*)
1. Gulir ke bagian **Heatmap 12 Bulan** atau daftar indikator di bagian bawah dashboard.
2. Klik salah satu baris KPI atau tombol **Lihat Rincian**.
3. Panel laci rincian akan terbuka menampilkan:
   - Ringkasan capaian bulan berjalan, skor terbobot, dan akumulasi **YTD**.
   - **Grafik Tren 12 Bulan** beserta tabel Target, Actual, Capaian (`%`), dan Skor Terbobot Jan–Des.
   - **Dokumen Mitigasi PICA** (jika KPI berstatus Merah) beserta label warna KPI.

![Laci Rincian KPI 12 Bulan](./screenshots/06-kpi-detail-drawer.png)

### 3.3 Tata Cara Cetak Laporan PDF (Format A4 Landscape)
1. Pastikan Anda telah memilih **Periode Bulan** dan mode **Bulan Ini / YTD** yang diinginkan.
2. Klik tombol biru **PDF Eksekutif** di bilah atas (atau tombol **Cetak PICA (A4)** di bagian tabel Monitoring PICA, atau **Cetak Laporan Divisi** di dalam modal detail divisi).
3. Pada dialog cetak browser:
   - Pastikan *Layout* = **Landscape** dan *Paper Size* = **A4**.
   - Aktifkan opsi **Background graphics** agar warna status hijau/kuning/merah tercetak jelas.
4. Setiap bagian besar laporan (Speedometer, Grafik Perbandingan, Heatmap, & Monitoring PICA) akan otomatis berpindah halaman secara utuh tanpa terpotong.

---

## 4. Panduan Division Leader: Input Realisasi, Smart Excel, & Mitigasi PICA

Klik menu **Input KPI & Mitigasi** pada sidebar kiri untuk membuka formulir pengisian bulanan.

![Halaman Input KPI & Mitigasi](./screenshots/07-input-kpi-mitigation.png)

### 4.1 Input Langsung di Aplikasi (*Inline Spreadsheet*)
1. Pilih filter departemen di kanan atas (khusus `CPMD_ADMIN`; `DIV_LEADER` otomatis terkunci pada divisinya sendiri).
2. Ketik angka realisasi pada kolom **Actual**. Gunakan tombol `Tab` atau `Enter` untuk berpindah baris dengan cepat.
3. Sistem menghitung **Capaian (%)**, **Skor Terbobot**, dan status warna (**GREEN / YELLOW / RED**) secara otomatis.
4. Klik **Simpan Draft** jika angka masih sementara, atau **Simpan Data** untuk mengunci sebagai laporan final.

### 4.2 Gerbang Logika Mitigasi Wajib (`< 85%`)
Jika angka **Actual** menghasilkan capaian di bawah **`85%`** (zona **MERAH**):
1. Panel **Gerbang Logika Mitigasi Wajib Isi** akan terbuka otomatis di bawah baris KPI tersebut.
2. Anda **tidak dapat menekan Simpan Data (Final)** sebelum melengkapi 3 kolom wajib + detail tiket:
   - **Quick-Tag Akar Masalah** *(opsional, klik untuk menyisipkan tag cepat ke kolom 1)*.
   - **1. Problem Identification**: Jelaskan akar masalah penyebab capaian turun.
   - **2. Corrective Action**: Tuliskan langkah perbaikan konkret beserta target waktunya.
   - **3. Need Support**: Tuliskan dukungan yang diperlukan (BOD / Divisi lain / PIC langsung).
   - **Kode PICA, PIC Tindak Lanjut, Due Date, & Status Tiket** (`Open` / `In Progress` / `Closed`).
3. Setelah lengkap, klik **Simpan Data**. Tiket otomatis masuk ke tabel **Laporan Monitoring Progres PICA**.

### 4.3 Tata Cara Import massal via Smart Excel (`.XLSX`)
1. Klik **Template .XLSX** pada banner atas tab *Input KPI & Mitigasi* untuk mengunduh file template yang sudah berisi daftar KPI departemen Anda.
2. Isi kolom **Actual** (dan kolom mitigasi jika capaian `< 85%`) di Microsoft Excel tanpa mengubah kode KPI.
3. Kembali ke RAHMA, klik **Import Excel (.XLSX)**, pilih file Anda:
   - Sistem menjalankan **Dry-Run Validation** terlebih dahulu untuk memeriksa format angka, polaritas, dan kelengkapan mitigasi `< 85%`.
   - Jika seluruh baris valid, klik **Terapkan / Commit Import** untuk menyimpan seluruh baris ke PostgreSQL.

---

## 5. Panduan CPMD Admin: CPMD Hub, Kamus KPI, Validasi Bobot, & Backup

Klik menu **CPMD Hub & Kamus KPI** di sidebar kiri (khusus peran `CPMD_ADMIN`).

![CPMD Hub & Kamus KPI](./screenshots/08-cpmd-hub.png)

### 5.1 Memantau Kepatuhan Lapor & Pengingat 1-Klik
1. Bagian **CPMD Submission Tracker** menampilkan status setiap divisi (`SUBMITTED FINAL` atau `MASIH DRAFT`) beserta kelengkapan jumlah KPI.
2. Klik **1-Click Salin Pengingat (WhatsApp/Email)** untuk menyalin pesan pengingat otomatis yang sudah mencantumkan daftar divisi yang belum final, lalu tempelkan ke grup WhatsApp atau email.

### 5.2 Mengelola Departemen, Kamus KPI, & Validasi Bobot 100%
- **Tambah / Ubah Departemen**: Klik **+ Tambah Departemen** atau **Ubah** pada baris departemen di tabel *Daftar Departemen Terdaftar*.
- **Tambah / Ubah KPI**: Di bagian Kamus KPI, klik **+ Tambah KPI** untuk menentukan kode, judul, polaritas (`MAXIMIZE` / `MINIMIZE`), bobot (`%`), metode YTD (`SUM` / `AVG` / `LAST_VALUE`), target dasar, batas skor (`120%`), dan label warna.
- **Penjaga Bobot 100%**: Pastikan total bobot seluruh KPI aktif di setiap departemen bernilai tepat **100%**. Jika kurang atau lebih, indikator peringatan bobot akan tampil di header departemen.

### 5.3 Katalog Atribut & Label Warna
Klik menu **Atribut & Label Warna** di sidebar untuk melihat daftar label strategis (`Strategic Key Priority`, `Core Routine SLA`, `HSE & Zero Accident`, dll.) beserta jumlah KPI yang menggunakannya.

![Katalog Atribut & Label Warna](./screenshots/09-attributes-labels.png)

### 5.4 Backup & Restore Data Mandiri (`.JSON`)
Di bagian paling bawah sidebar kiri terdapat dua tombol pencadangan data:
- **Backup Data Mandiri (`.JSON`)**: Mengunduh salinan penuh database KPI, departemen, atribut, dan record bulanan dalam satu file `.json`.
- **Restore Backup (`.JSON`)**: Mengunggah file backup `.json` untuk memulihkan kondisi data (khusus `CPMD_ADMIN`).

---

## 6. Pengaturan Akun, Keamanan OTP 6-Digit, & Mode Malam

Klik **kartu profil Anda** (nama & jabatan di kiri atas sidebar) untuk membuka modal **Pengaturan Akun & Ruang Kerja**.

![Modal Pengaturan Akun & Keamanan OTP](./screenshots/10-account-settings-otp.png)

### 6.1 Mengubah Email atau Kata Sandi (Verifikasi OTP)
1. Buka tab **Keamanan & OTP** di dalam modal Pengaturan Akun.
2. Isi kolom **Email Baru** + **Kata Sandi Saat Ini** (atau **Kata Sandi Lama** + **Kata Sandi Baru**).
3. Klik tombol **Kirim OTP ke Email Baru** / **Kirim OTP ke Email Akun**.
4. Masukkan **6-digit kode OTP** ke kotak `000000`, lalu klik **Verifikasi & Ubah Email** atau **Verifikasi & Ubah Sandi**.
   > *Demi keamanan, mengubah kata sandi akan otomatis mencabut sesi login lama.*

### 6.2 Mengatur Tema & Preferensi
- **Tampilan & Kaca**: Pilih antara **Mode Terang** dan **Mode Malam (Dark Mode)**.
- **Preferensi & Data**: Atur mode tampilan default saat membuka dashboard (**Bulan Ini** vs **YTD**), konfirmasi pindah halaman saat ada input belum disimpan, serta sinkronisasi antrean offline jika koneksi sempat terputus.

---

## 7. Pemecahan Masalah Cepat (Troubleshooting)

| Kendala | Penyebab Umum | Solusi |
|---|---|---|
| Tombol **Simpan Data** gagal (`HTTP 422`) | Capaian KPI berada di bawah `85%`, tetapi 3 kolom mitigasi PICA masih kosong atau terlalu singkat | Lengkapi **Problem Identification**, **Corrective Action**, **Need Support**, serta **PIC** & **Due Date**, lalu klik **Simpan Data** kembali (atau pilih **Simpan Draft** sementara). |
| Muncul pesan **Akses Ditolak (403)** | Akun `DIV_LEADER` mencoba mengubah KPI milik divisi lain, atau akun `EXECUTIVE` mencoba mengubah data | Gunakan akun divisi terkait atau login sebagai `CPMD_ADMIN`. |
| Hanya 3 divisi (`DS`, `PS`, `MS`) yang tampil | Sistem berjalan pada konfigurasi **Fase 1** (`RAHMA_ROLLOUT_PHASE=1`) | Perilaku ini sesuai rancangan Fase 1. Untuk membuka seluruh divisi, ubah `RAHMA_ROLLOUT_PHASE` di `.env` ke fase selanjutnya dan restart server. |
| Tombol **Masuk Cepat Demo** / **Daftar Akun** tidak tampil | Aplikasi berjalan pada konfigurasi **Produksi** (`RAHMA_HIDE_DEMO_LOGIN=true`, `RAHMA_ALLOW_PUBLIC_SIGNUP=false`) | Login menggunakan Email Korporat dan Kata Sandi resmi Anda. Hubungi **CPMD Admin** jika membutuhkan akun baru. |
| Hasil cetak PDF terpotong atau warna hilang | Pengaturan dialog cetak browser belum menggunakan A4 Landscape / Background Graphics | Pilih **Paper size: A4**, **Layout: Landscape**, dan centang **Background graphics** pada jendela Print browser. |
