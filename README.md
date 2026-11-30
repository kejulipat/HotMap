# HotMap (SIPKARHUTLA)

**HotMap** (**Sistem Informasi Pemetaan dan Penanganan Kebakaran Hutan dan Lahan**) adalah aplikasi Web GIS operasional untuk pelaporan kejadian, pemetaan lokasi, verifikasi laporan, penugasan petugas lapangan, pemantauan penanganan, serta pengelolaan informasi/berita karhutla berbasis peran (*role-based access control*).

Aplikasi web utama Next.js berada di direktori [`hotspot-khartula/`](./hotspot-khartula), sementara skema migrasi dan *seed* database PostgreSQL berada di [`supabase/`](./supabase).

---

## Live Deployment & Repository

- **Live Demo (Vercel):** [HotMap | Pemantauan Kebakaran Hutan & Lahan](https://petahotpsotindonesia.vercel.app/)
- **Repository:** [github.com/kejulipat/HotMap](https://github.com/kejulipat/HotMap)

## Status Proyek

- **Versi Aplikasi:** `0.1.0`
- **Status:** **Final Release (Siap Demo & Evaluasi)** — seluruh alur inti portal publik, peta GIS interaktif, pelaporan kejadian, verifikasi & penugasan admin, tindak lanjut petugas, manajemen berita & wilayah, serta pengamanan RLS Supabase telah terintegrasi.

---

## Teknologi yang Digunakan

| Teknologi | Versi | Kegunaan |
| --- | --- | --- |
| Next.js (App Router) | `16.4.6` | Framework full-stack (SSR, Server Actions, Routing, API Route) |
| React & React DOM | `19.3.0` | Antarmuka pengguna (JSX) |
| Tailwind CSS | `^4` (`@tailwindcss/postcss` `^4.3.5`) | Styling responsif |
| Leaflet & MarkerCluster | `^1.9.4` / `^1.5.3` | Peta GIS interaktif, clustering marker, *coordinate picker* |
| TinyMCE (`@tinymce/tinymce-react`) | `^8.11.0` / `^6.3.1` | Editor *rich text* pengelolaan berita |
| `sanitize-html` | `^2.18.2` | Sanitasi HTML konten berita sebelum render/simpan |
| Supabase JS & SSR | `^2.119.0` / `^0.12.7` | PostgreSQL, Supabase Auth, Storage, & sesi SSR |
| ESLint (`eslint-config-next`) | `^9` / `16.4.6` | Linting kode JavaScript/Next.js |

---

## Fitur Utama

### 1. Portal Publik & Edukasi (`/`, `/peta`, `/berita`)
- **Beranda Pemantauan (`/`):** Ringkasan kondisi karhutla, sorotan wilayah, peta pantauan cepat, serta berita terbaru.
- **Peta Sebaran Kejadian (`/peta`):** Peta GIS interaktif laporan masyarakat berkoordinat valid (bukan deteksi hotspot satelit eksternal) dengan filter wilayah, status, prioritas, dan pencarian lokasi.
- **Berita & Informasi (`/berita`, `/berita/[id]`):** Daftar dan detail artikel karhutla dengan pencarian, filter kategori, serta sanitasi HTML.

### 2. Peta GIS Interaktif (`Leaflet`)
- Marker dibedakan berdasarkan status laporan (`menunggu_verifikasi`, `terverifikasi`, `ditangani`, `selesai`, `ditolak`) serta indikator prioritas.
- Clustering marker otomatis (dapat diaktifkan/nonaktifkan) dan 3 pilihan basemap (OpenStreetMap, Citra Satelit Esri, OpenTopoMap).
- Sinkronisasi dua arah antara marker peta dan daftar laporan, plus *modal pop-out* detail laporan.
- *Coordinate picker* untuk pelaporan dengan dukungan deteksi lokasi GPS browser maupun *fallback* perkiraan lokasi berbasis IP.

### 3. Alur Operasional Berbasis Role (RBAC)
- **Pelapor (`/pelapor`):**
  - Pengiriman laporan kejadian karhutla (`/pelapor/laporan/buat`) dengan validasi koordinat wilayah Indonesia (`/api/wilayah-indonesia`), pemilihan wilayah bertingkat, dan unggah foto bukti ke bucket privat `laporan-bukti`.
  - Pemantauan daftar, detail, progres penanganan, riwayat status laporan pribadi, serta pengaturan profil.
- **Petugas (`/petugas`):**
  - Dashboard tugas aktif, peta operasional (`/petugas/peta`), serta daftar dan detail laporan yang ditugaskan (`/petugas/laporan/[id]`).
  - Pembaruan progres penanganan lapangan, catatan tindakan, dan unggah foto bukti penanganan.
- **Admin (`/admin`):**
  - Dashboard operasional terpadu (ringkasan status, distribusi per wilayah, statistik penugasan, dan log aktivitas).
  - Peta operasional admin (`/admin/peta`), verifikasi/penolakan laporan, penentuan tingkat keparahan, dan penugasan petugas (`/admin/laporan/[id]`).
  - Manajemen master wilayah (`/admin/wilayah`), manajemen role & wilayah pengguna (`/admin/pengguna`), manajemen berita dengan TinyMCE (`/admin/berita`), serta halaman pengaturan/diagnostik (`/admin/pengaturan`).

### 4. Keamanan & Autentikasi
- Autentikasi berbasis Supabase Auth (`/login`, `/register`, `/dashboard`) dengan sesi SSR (`@supabase/ssr`) dan perlindungan rute per role di server.
- Kebijakan *Row Level Security* (RLS) PostgreSQL, RPC alur kerja atomik, dan pembatasan akses bucket privat `laporan-bukti`.
- Dukungan opsional **Fast Login Demo** yang dikontrol penuh dari variabel environment server-only (`ENABLE_FAST_LOGIN` dan `DEMO_*`).

---

## Struktur Proyek & Daftar Route

```text
HotMap/
├── README.md                  # Dokumentasi utama proyek
├── AGENTS.md                  # Aturan dan panduan pengembangan proyek
├── supabase/
│   ├── README.md              # Dokumentasi skema database & migration
│   ├── migrations/            # SQL migration (tabel, RLS, storage, RPC)
│   └── seed/                  # Skrip seed akun demo, wilayah, & data contoh
└── hotspot-khartula/          # Aplikasi utama Next.js 16 (App Router)
    ├── public/                # Aset statis & aset TinyMCE
    ├── scripts/               # Skrip copy TinyMCE & provisioning akun demo
    ├── tests/                 # Unit test Node (`node --test`)
    └── src/
        ├── app/               # App Router pages & API route
        ├── components/        # Komponen UI, GIS/Leaflet, layout, form, dashboard
        └── lib/               # Utilitas auth, Supabase client/server, GIS, storage, actions
```

| Kelompok | Route |
| --- | --- |
| Publik & Auth | `/`, `/peta`, `/berita`, `/berita/[id]`, `/login`, `/register`, `/dashboard`, `/test-db` |
| Pelapor | `/pelapor`, `/pelapor/laporan`, `/pelapor/laporan/buat`, `/pelapor/laporan/[id]`, `/pelapor/profil` |
| Petugas | `/petugas`, `/petugas/peta`, `/petugas/laporan`, `/petugas/laporan/[id]`, `/petugas/profil` |
| Admin | `/admin`, `/admin/peta`, `/admin/laporan`, `/admin/laporan/[id]`, `/admin/wilayah`, `/admin/pengguna`, `/admin/berita`, `/admin/pengaturan` |
| API | `/api/wilayah-indonesia` |

---

## Menjalankan Secara Lokal

### 1. Instalasi Dependensi & Konfigurasi Environment

```bash
cd hotspot-khartula
npm install
cp .env.example .env.local
```

Lengkapi variabel wajib pada `hotspot-khartula/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

> **Catatan:**
> - Untuk skrip migrasi/akses database langsung, isi `DATABASE_URL`.
> - Untuk mengaktifkan tombol **Fast Login** akun demo pada halaman `/login`, atur `ENABLE_FAST_LOGIN=true` beserta pasangan `DEMO_ADMIN_*`, `DEMO_PETUGAS_*`, dan `DEMO_PELAPOR_*` (server-only, tanpa prefix `NEXT_PUBLIC_`). Atur `ENABLE_FAST_LOGIN=false` untuk menonaktifkan.

### 2. Database & Migration Supabase

Terapkan file migrasi di `supabase/migrations/` secara berurutan ke project Supabase Anda, serta jalankan seed di `supabase/seed/` jika membutuhkan data wilayah Indonesia dan akun demo. Detail lengkap tersedia di [`supabase/README.md`](./supabase/README.md).

### 3. Menjalankan Server Pengembangan

```bash
npm run dev
```

Buka `http://localhost:3000` di browser.

### 4. Pengujian, Linting, & Build Produksi

```bash
npm test
npm run lint
npm run build
npm run start
```
