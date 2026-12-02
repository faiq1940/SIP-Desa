# ndi backend e wen?? 🫪

# SIP-Desa · Sistem Pelayanan Administrasi Surat Desa

Aplikasi frontend React untuk **SIP-Desa (Desa Sukamaju)** yang dibuat sesuai rancangan di `sistem pelayanan desa.figcraft`, dilengkapi **Halaman Login Menu** di awal sebelum masuk dan lapisan layanan API yang siap disambungkan ke backend **Laravel (Sanctum)**.

## Fitur Utama

1. **Halaman Login & Registrasi Awal (`src/pages/LoginPage.jsx`)**
   - Menu pemilihan peran (`Warga`, `Petugas Desa`, `Kepala Desa`) sebelum masuk ke portal masing-masing.
   - Autentikasi dengan NIK / Email + Kata Sandi, tab Pendaftaran Akun Warga, serta tombol pratinjau demo cepat.
2. **Portal Masyarakat (`WargaPortal`)**
   - Beranda katalog layanan surat (Domisili, SKTM, Pengantar KTP/KK, SKU) dengan pencarian langsung.
   - Formulir Pengajuan Digital dengan data penduduk otomatis, unggah berkas drag/klik (`PDF/JPG <= 2 MB`), pelacakan status 4 tahap, unggah ulang berkas revisi, serta unduh surat siap cetak.
3. **Dashboard Petugas Desa (`PetugasDashboard`)**
   - Antrean Verifikasi Berkas + panel geser *Periksa Berkas* (`Kembalikan Berkas` dengan catatan wajib, atau `Verifikasi & Buat Draf Surat`).
   - Kelola Layanan & Syarat (tambah/hapus/ubah tag Wajib–Opsional).
   - Arsip Surat Selesai + unduh ulang dokumen.
4. **Dashboard Kepala Desa (`KepalaDesaDashboard`)**
   - Panel Pengesahan Surat dengan pratinjau surat resmi berkop Desa Sukamaju dan konfirmasi E-Sign digital.
   - Grafik Laporan Pelayanan Otomatis (Oktober vs November) dan ekspor laporan.

## Menjalankan Frontend

```bash
npm install
npm run dev
```

### Kredensial Demo (Mode Lokal)

- **Warga**: `warga@desa.id` / `password123`
- **Petugas Desa**: `petugas@desa.id` / `password123`
- **Kepala Desa**: `kades@desa.id` / `password123`

## Integrasi Backend Laravel

Salin `.env.example` menjadi `.env`, lalu sesuaikan:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_API=false
```

Lapisan `src/services/apiClient.js`, `src/services/authService.js`, dan `src/services/desaService.js` sudah menyiapkan dukungan Laravel Sanctum (`/sanctum/csrf-cookie` dan Bearer Token) untuk endpoint berikut:

- `POST /api/login` & `POST /api/register` & `POST /api/logout`
- `GET /api/layanan` & `PUT /api/layanan/{id}/syarat`
- `GET /api/pengajuan` & `POST /api/pengajuan` (`multipart/form-data`)
- `POST /api/pengajuan/{id}/revisi` (`multipart/form-data`)
- `POST /api/pengajuan/{id}/kembalikan`
- `POST /api/pengajuan/{id}/verifikasi`
- `POST /api/pengajuan/{id}/sahkan`
- `GET /api/laporan`
