# Panduan Pengguna — RAHMA

**RAHMA** (*Real-time Analytical Hub for Management & Accountability*) adalah platform tata kelola *Key Performance Indicator* (KPI) korporasi dan mitigasi risiko (**PICA**) milik **PT Global Service Indonesia (GSI — CPMD)**.

> Buku panduan versi PDF beserta tangkapan layar resolusi tinggi tersedia di [docs-manual/User-Manual.pdf](../docs-manual/User-Manual.pdf) (dapat dibuat ulang dengan `node docs-manual/generate-pdf.js` saat server lokal aktif).

---

## 1. Peran & Hak Akses (RBAC)

Setelah masuk melalui `/login`, pengguna diarahkan ke workspace `/app` dengan hak akses sesuai perannya:

| Peran (`role`) | Wewenang Utama | Batasan |
|----------------|----------------|---------|
| `CPMD_ADMIN` | Kamus KPI, Master Departemen, Studio Atribut HEX, BOD Support Hub, Input Realisasi & Import Excel seluruh departemen, Kunci Periode, Backup `.JSON` | Akses penuh |
| `DIV_LEADER` | Melihat Executive Dashboard serta mengisi Target, Actual, Import Excel, dan Tiket Mitigasi PICA | Terbatas pada `department_id` miliknya (`403` untuk departemen lain) |
| `EXECUTIVE` | Melihat Executive Dashboard, BOD Support Hub, Fokus Merah, Heatmap 12 bulan, & ekspor PDF | *Read-only* total (`403` untuk seluruh endpoint tulis) |

Daftar akun demo development/UAT tersedia di [README.md](../README.md#akun-demo-bawaan-hanya-untuk-development--uat).

---

## 2. Alur Kerja Utama

1. **Executive Dashboard (`/app`)**:
   - Gunakan tab scope (`Semua KPI`, `★ KPI Company (+Campuran)`, `KPI Departemen (+Campuran)`, `★ Khusus Campuran`, `*CLA GSI 2026`) untuk memantau skor agregat, Speedometer `0%–120%`, Heatmap 12 bulan, dan kartu KPI (**Plan → Actual → Ach → Bobot**).
   - Klik **PDF Eksekutif** atau **Cetak PICA (A4)** untuk mencetak laporan A4 Landscape anti-terpotong.
2. **Input KPI, Target Lock & Gerbang PICA (`< 85%`)**:
   - Masukkan nilai *Plan* dan *Actual* bulanan. Nilai *Target* dapat dikunci (`LOCK`/`UNLOCK`) untuk tahun berjalan, atau disesuaikan dengan **Revisi Darurat (s/d Des)**.
   - Jika capaian berada di bawah `85%`, panel mitigasi wajib terbuka: isi **Kode PICA**, **Problem Identification**, **Corrective Action**, **Need Support** (`BOD / Direksi`, `Departemen / Divisi`, `PIC Langsung`), **PIC Tindak Lanjut**, dan **Due Date**.
3. **Smart Excel Import (`.xlsx`)**:
   - Unduh template `.xlsx` 2-sheet, isi realisasi bulanan, lalu unggah untuk menjalankan validasi *dry-run* sebelum disimpan secara transaksional ke PostgreSQL.
4. **BOD Support Hub & GSI Fleet App Switcher**:
   - `EXECUTIVE` dan `CPMD_ADMIN` dapat memantau eskalasi *Need Support* lintas departemen termasuk tiket *carry-over*.
   - Gunakan **GSI Fleet App Switcher** untuk berpindah ke **PRESTON** atau **DERBY** melalui SSO Handoff tanpa login ulang.
