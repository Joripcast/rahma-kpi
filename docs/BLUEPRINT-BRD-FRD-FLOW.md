# Blueprint Sistem RAHMA — BRD, FRD, & System Flow

**Sistem**: **RAHMA** (*Real-time Analytical Hub for Management & Accountability*)  
**Organisasi**: PT Global Service Indonesia (GSI) — Corporate Planning & Management Development (CPMD)  
**Versi Dokumen**: 1.0 (Desember 2026)  
**Arsitektur Utama**: Next.js 16 App Router, PostgreSQL 18 (`rahma_kpi`, `pg.Pool`), Autentikasi Cookie `HMAC-SHA256`, Smart Excel (`.xlsx`), & Cetak Eksekutif A4 Landscape.

---

## 1. Business Requirements Document (BRD)

### 1.1 Latar Belakang & Masalah Bisnis
Sebelum RAHMA, pemantauan Key Performance Indicator (KPI) di lingkungan PT GSI dilakukan menggunakan file spreadsheet terpisah di masing-masing divisi dan dikompilasi secara manual ke dalam slide presentasi menjelang rapat direksi. Pola kerja tersebut menimbulkan empat masalah utama:
1. **Ketidakkonsistenan Rumus & Bobot**: Perubahan rumus di Excel berisiko merusak perhitungan skor atau menghasilkan total bobot divisi $\neq 100\%$.
2. **Keterlambatan & Penagihan Manual**: Tim CPMD harus menagih laporan bulanan ke tiap divisi secara manual melalui pesan teks/email tanpa visibilitas status pengumpulan terpusat.
3. **Indikator Kritis Tanpa Rencana Perbaikan**: KPI yang turun di bawah ambang batas (`< 85%`) sering kali hanya dilaporkan sebagai angka merah tanpa disertai analisis akar masalah (*Problem Identification*), rencana perbaikan (*Corrective Action*), atau permintaan dukungan Direksi (*Need Support*).
4. **Risiko Keamanan & Akses Lintas Divisi**: File bersama rentan terhadap perubahan tidak sengaja oleh divisi lain atau kebocoran data kinerja antar departemen.

### 1.2 Tujuan Bisnis
- **Single Source of Truth**: Menyatukan kamus KPI, input realisasi bulanan, monitoring PICA (*Problem Identification & Corrective Action*), dan pelaporan Direksi dalam satu sistem berbasis PostgreSQL 18.
- **Akuntabilitas Berbasis Aturan (*Logic Gate*)**: Memaksa setiap indikator berstatus Merah (`< 85%`) memiliki rencana mitigasi lengkap sebelum dapat disimpan final.
- **Kepatuhan Tata Kelola & Audit**: Menjaga total bobot setiap departemen tepat `100%`, mengunci periode pelaporan final, serta mencatat seluruh perubahan penting pada `audit_logs`.
- **Implementasi Bertahap (*Phased Rollout*)**: Mendukung peluncuran bertahap melalui variabel `RAHMA_ROLLOUT_PHASE` (`1` s/d `4`) agar adopsi organisasi berlangsung mulus.

### 1.3 Pemangku Kepentingan & Matriks Peran (RBAC)

| Peran (`role`) | Pemangku Kepentingan | Hak Akses Utama | Batasan Keamanan |
|---|---|---|---|
| **CPMD Admin** (`CPMD_ADMIN`) | Tim Corporate Planning & Management Development | Mengelola kamus KPI, departemen, atribut label warna, input seluruh divisi, manajemen user & audit log, kunci periode/target, export/import backup | Wajib autentikasi cookie `HMAC-SHA256`; perubahan email/sandi dilindungi OTP 6-digit |
| **Division Leader** (`DIV_LEADER`) | Kepala Divisi / Head of Department | Mengisi realisasi bulanan (`Tab`/`Enter` atau Excel `.xlsx`), mengisi gerbang mitigasi PICA `< 85%`, melihat dashboard & mencetak laporan divisinya | Terisolasi ketat pada departemennya sendiri (akses tulis lintas divisi ditolak `HTTP 403`) |
| **Executive / BOD** (`EXECUTIVE`) | Direksi & Manajemen Puncak | Memantau Skor Korporat, *Traffic Light*, *Heatmap 12 Bulan*, *Mode Fokus Merah*, *BOD Support Hub* (Fase 3+), serta cetak PDF A4 Landscape | **Read-Only** murni (seluruh aksi ubah data diblokir `HTTP 403`) |

### 1.4 Strategi Peluncuran Bertahap (*Phased Rollout*)

| Fase | Kode Env | Divisi Aktif | Fitur yang Terbuka |
|---|---|---|---|
| **Fase 1 (Soft Launch)** | `RAHMA_ROLLOUT_PHASE=1` | **3 Divisi Inti**: `DS` (Digital Solution), `PS` (Process Solution), `MS` (Manpower Solution) | Executive Dashboard, Input KPI & Gerbang Mitigasi `< 85%`, Smart Excel (`.xlsx`), Monitoring PICA, CPMD Hub & Validasi Bobot 100%, Backup/Restore JSON, Mode Terang & Malam, Cetak PDF A4 |
| **Fase 2** | `RAHMA_ROLLOUT_PHASE=2` | Seluruh 7+ Divisi (`DS`, `FAT`, `HCGA`, `MKT`, `MS`, `PS`, `SCS`) | Multi-divisi penuh, *Action Tracker Carry-Over* lintas bulan, Kustomisasi Label Warna penuh, Latar Atmosfer |
| **Fase 3** | `RAHMA_ROLLOUT_PHASE=3` | Seluruh Divisi | **BOD Support Hub**, Kunci Periode Pelaporan & Target KPI, Audit Log & Manajemen User penuh |
| **Fase 4 (GSI Fleet Bridge)** | `RAHMA_ROLLOUT_PHASE=4` | Seluruh Divisi + Integrasi Ekosistem | Ingest otomatis `POST /api/v1/bridge/kpi-sync` dari PRESTON & DERBY, SSO Handoff 60 detik, App Switcher topbar, *Evidence Drill-Down Drawer*, *Talent & Knowledge Continuity Hub*, & Lampiran Fleet PDF A4 |

---

## 2. Functional Requirements Document (FRD)

| ID | Modul | Kebutuhan Fungsional | Kriteria Penerimaan / Aturan Bisnis |
|---|---|---|---|
| **FR-01** | Autentikasi & RBAC | Login email/password dengan cookie sesi `HttpOnly` bertanda tangan `HMAC-SHA256` (`jti` & `pwdSig`) dan *CSRF Origin Guard* | Password diverifikasi dengan `scrypt` + `timingSafeEqual`; `logout` mencabut `jti`; ganti sandi menginvalidasi sesi lama via `pwdSig` |
| **FR-02** | Keamanan Akun OTP | Ubah email korporat dan kata sandi menggunakan kode OTP 6-digit | Kode OTP berlaku sementara dan divalidasi dengan `crypto.timingSafeEqual`; wajib memasukkan kata sandi saat ini |
| **FR-03** | Mesin Skoring Polaritas | Hitung capaian KPI otomatis untuk polaritas `MAXIMIZE` dan `MINIMIZE` dengan batas atas `cap_score` (default `120%`) | `MAXIMIZE`: `(actual / target) * 100`; `MINIMIZE`: `(2 - actual / target) * 100` (dibatasi `0..cap_score`); skor terbobot = `(achievement / 100) * weight` |
| **FR-04** | Agregasi YTD | Hitung capaian *Year-to-Date* berdasarkan metode `SUM`, `AVG`, atau `LAST_VALUE` hingga bulan terpilih | Hanya periode yang telah memiliki `actual_value` yang dihitung dalam agregasi YTD |
| **FR-05** | Gerbang Mitigasi PICA (`< 85%`) | Blokir penyimpanan final (`HTTP 422`) jika capaian `< 85%` dan salah satu dari 3 kolom mitigasi (`Problem Identification`, `Corrective Action`, `Need Support`) belum diisi memadai | Simpan sebagai *Draft* (`is_draft = 1`) tetap diperbolehkan agar progres tidak hilang; kode PICA otomatis terbentuk |
| **FR-06** | Monitoring PICA & Carry-Over | Tabel pemantauan progres tiket mitigasi (`OPEN`, `IN_PROGRESS`, `CLOSED`) termasuk tiket *carry-over* bulan sebelumnya yang belum `CLOSED` | Mendukung filter status, filter departemen, pencarian teks, ekspor `.xlsx`, dan cetak PDF A4 khusus PICA |
| **FR-07** | Executive Dashboard | Speedometer skor korporat, kartu distribusi *Traffic Light* (`GREEN >= 100%`, `YELLOW 85–99.9%`, `RED < 85%`), kartu mini divisi, grafik perbandingan, *Heatmap 12 Bulan*, & *Mode Fokus Merah* | Klik indikator membuka *Detail Drawer* berisi grafik tren 12 bulan, delta *Month-over-Month*, & rincian mitigasi |
| **FR-08** | Smart Excel (`.xlsx`) | Unduh template `.xlsx` per departemen, unggah untuk *Dry-Run Validation* (cek tipe angka, polaritas, dan gerbang `< 85%`), lalu *Commit* massal ke database | Baris dengan capaian `< 85%` tanpa mitigasi ditolak pada tahap *Dry-Run* sebelum *Commit* |
| **FR-09** | CPMD Hub & Validasi Bobot | Pelacak kepatuhan laporan divisi (`Submission Tracker`), tombol salin pengingat 1-klik (WA/Email), kamus KPI, dan validator total bobot `100%` | Peringatan muncul otomatis jika jumlah bobot KPI aktif dalam satu departemen $\neq 100\%$ |
| **FR-10** | Backup, Restore & Audit | Ekspor snapshot penuh `.json`, unggah *Restore Backup* `.json`, serta catat setiap aksi krusial ke tabel `audit_logs` | Hanya `CPMD_ADMIN` yang dapat mengelola user, melakukan restore backup, dan melihat log audit |
| **FR-11** | Cetak Laporan A4 Landscape | Cetak laporan eksekutif, laporan per divisi, dan laporan PICA dalam format **A4 Landscape** | Menggunakan aturan `@media print` agar setiap kartu/bagian berpindah halaman secara utuh tanpa terpotong |
| **FR-12** | GSI Fleet Bridge *(Fase 4)* | Endpoint `POST /api/v1/bridge/kpi-sync` dengan verifikasi `HMAC-SHA256`, idempotensi `processed_bridge_events`, SSO Handoff 60 detik, App Switcher, Continuity Hub, & Lampiran Fleet PDF | Terkunci (`HTTP 403`) selama `RAHMA_ROLLOUT_PHASE < 4` |

---

## 3. Alur Sistem & Diagram Arsitektur (Flow)

### 3.1 Alur Tata Kelola KPI Bulanan (End-to-End)

```mermaid
flowchart TD
    A["CPMD Admin: Susun Kamus KPI & Bobot 100%"] --> B["Division Leader: Pilih Mode Input"]
    B --> C1["Input Langsung di Aplikasi (Tab / Enter)"]
    B --> C2["Unduh Template .XLSX & Upload Dry-Run"]
    C1 --> D["Engine Kalkulasi: Hitung Capaian (MAX/MIN, Cap 120%)"]
    C2 --> D
    D --> E{"Capaian < 85%?"}
    E -- "Ya (Zona Merah)" --> F["Gerbang Mitigasi Wajib Aktif"]
    F --> G{"3 Kolom PICA + PIC/Due Terisi?"}
    G -- "Belum" --> H["Tolak Simpan Final (HTTP 422) / Simpan Draft"]
    G -- "Sudah" --> I["Simpan ke PostgreSQL + Buat Tiket PICA OPEN"]
    E -- "Tidak (Kuning / Hijau)" --> I
    I --> J["CPMD Admin: Cek Submission Tracker & Salin Pengingat 1-Klik"]
    J --> K["Direksi / CPMD: Pantau Dashboard, Heatmap, & Cetak PDF A4"]
```

### 3.2 Alur Keamanan Sesi, RBAC, & Verifikasi OTP

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant FE as Browser (/login & /app)
    participant API as Next.js Route Handler
    participant DB as PostgreSQL (rahma_kpi)

    U->>FE: Masukkan Email & Kata Sandi
    FE->>API: POST /api/auth/login
    API->>DB: Cek user & verifikasi hash scrypt (timingSafeEqual)
    DB-->>API: Data user + role + department_id
    API-->>FE: Set-Cookie rahma_session (HMAC-SHA256 + jti + pwdSig, HttpOnly)
    FE->>API: Request API (/api/dashboard, /api/records/save)
    API->>API: Cek CSRF Origin + Verifikasi HMAC + Cek Role & Isolasi Divisi
    API-->>FE: 200 OK (atau 403 jika akses lintas divisi / Executive write)
```

### 3.3 Skema Entitas Database (`rahma_kpi`)

```mermaid
erDiagram
    departments ||--o{ users : "memiliki"
    departments ||--o{ kpi_dictionary : "memiliki"
    kpi_dictionary ||--o{ kpi_monthly_records : "dicatat per bulan"
    kpi_dictionary ||--o{ kpi_attribute_assignments : "diberi label"
    kpi_attributes ||--o{ kpi_attribute_assignments : "ditugaskan ke"

    departments {
        text id PK
        text code UK
        text name
        text leader_name
        integer is_active
    }
    users {
        text id PK
        text department_id FK
        text name
        text email UK
        text role
        text password_hash
    }
    kpi_dictionary {
        text id PK
        text department_id FK
        text code
        text title
        text polarity
        double weight
        text ytd_method
        double baseline_target
        double cap_score
    }
    kpi_monthly_records {
        text id PK
        text kpi_id FK
        integer period_year
        integer period_month
        double target_value
        double actual_value
        double achievement_pct
        text status_color
        text pica_code
        text action_status
    }
    audit_logs {
        text id PK
        text actor_id
        text action
        text entity_type
        text summary
        text created_at
    }
```
