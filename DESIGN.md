# RAHMA Design Guideline — Light Glassmorphism & Bento KPI Telemetry

**RAHMA** (*Real-time Analytical Hub for Management & Accountability*) memadukan struktur *Bento Dashboard* modern yang lapang dan terstruktur dengan **Light Glassmorphism** yang ringan, namun tetap **distinct** sebagai platform KPI Governance milik **PT Global Service Indonesia (GSI)**.

---

## 1. Identitas Warna (*Distinct Cerulean System*)
- **Primary Brand Accent:** Cerulean `#007BC8` (`--primary-hover: #0065A8`, wordmark `#008DD5`) — membedakan RAHMA secara tegas dari **PRESTON** (`#0A7B83` Petrol Teal), **DERBY** (`#D9810D` Signal Amber-Gold), dan **STAFFORD** (`#4338CA` Royal Indigo).
- **Status Semantik:**
  - *On-Track / Success:* `#16A34A` (pill `#DCFCE7` / teks `#065F46`)
  - *Warning / Watchlist:* `#F68400` (pill `#FEF3C7` / teks `#92400E`)
  - *Red Gate / PICA Required (`< 85%`):* `#DC2626` (pill `#FEE2E2` / teks `#991B1B`)
- **4 Perspektif KPI Utama:** Urutan wajib **Finance → Customer → Internal Process → Learning & Growth** dengan aksen warna masing-masing yang dapat dikustomisasi melalui Studio Atribut HEX (validasi kontras WCAG otomatis).

## 2. Prinsip Light Glassmorphism (Ringan & Terbaca)
- **Light Mode Surface:**
  - Kanvas latar: `#F4F7FB` dengan gradien atmosferik Cerulean-Pastel halus.
  - Permukaan kartu (`.card`): `rgba(255, 255, 255, 0.74–0.86)` dengan `backdrop-filter: blur(14px) saturate(145%)`, *hairline border* `rgba(226, 232, 240, 0.88)`, dan elevasi lembut `0 4px 20px rgba(15, 23, 42, 0.045)` (tanpa *bevel* tebal yang membebani GPU atau menggelapkan konten).
- **Night-Comfort Dark Mode (`[data-theme="dark"]`):**
  - Kanvas slate gelap (`#0B1120`) dengan kartu kaca `rgba(15, 23, 42, 0.78)` dan kontras teks nyaman tanpa putih/hitam murni ekstrem.

## 3. Tipografi & Hierarki Bento
- **Font Utama:** `Figtree` (heading & antarmuka) + `IBM Plex Mono` (angka KPI, persentase, kode divisi, port, dan *timestamp*).
- **Layout Shell:**
  - Sidebar kiri lengket (`288px`) dengan tombol navigasi aktif berbentuk pil Cerulean (`border-radius: 14px`), kartu profil pengguna dengan avatar tersinkron dari STAFFORD, dan *GSI Fleet App Switcher* (`Alt+Shift+G`).
  - Topbar satu baris ringkas dengan kontrol periode, *Red Focus*, *Theme Toggle*, dan ekspor PDF.
  - Kartu ringkasan 4-kolom, panel grafik 12-bulan/heatmap, dan kartu KPI terurut (**Plan → Actual → Ach → Bobot**).

## 4. Standar Cetak (`@media print`)
- Seluruh elemen kaca otomatis rata putih bersih pada mode cetak **A4 Landscape** (`break-before: page`, `break-inside: avoid`) serta **Mode Polosan** hemat tinta, dan *GSI Fleet App Switcher* disembunyikan otomatis.
