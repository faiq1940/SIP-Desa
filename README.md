


# SIP-Desa · Sistem Pelayanan Administrasi Surat Desa
link= https://sip-desa.vercel.app/

Aplikasi frontend React untuk **SIP-Desa (Desa Sukamaju)** yang dibuat sesuai rancangan di `sistem pelayanan desa.figcraft`, backend **Laravel (Sanctum)**.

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
## DATA BASES ##
POSTGREE SQL

### Kredensial Demo (Mode Lokal)

- **Warga**: `warga@desa.id` / `password123`
- **Petugas Desa**: `petugas@desa.id` / `password123`
- **Kepala Desa**: `kades@desa.id` / `password123`

## Integrasi Backend Laravel
ada di https://github.com/yare07-dotcom/SIP-Desa_Backend





