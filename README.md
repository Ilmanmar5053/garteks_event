# Portal Anniversary ke-20 Serikat Buruh Garteks Yasunaga

Portal informasi resmi berbasis web untuk pelaksanaan acara gathering **Anniversary ke-20 Serikat Buruh Garteks Yasunaga**. Dirancang ringan, responsif di HP, gratis di-host di **Vercel**, dan mendukung database cloud gratis **Supabase**.

## Fitur Utama
1. **Hero & Hitung Mundur Acara** (`Countdown Timer` menuju hari-H).
2. **Dashboard Venue & Denah Zona** (Google Maps, titik kumpul bus, dresscode, pembagian Zona A–D).
3. **Susunan Acara (Rundown)** dengan indikator status *Sedang Berlangsung (LIVE)*.
4. **Katalog Doorprize & Papan Pemenang Live**.
5. **Susunan Panitia & Kontak Person (PIC)** lengkap dengan tombol langsung **Chat WhatsApp**.
6. **Peraturan & Ketentuan Peserta**.
7. **Portal Angket Keikutsertaan (RSVP)** + **QR Tiket & Nomor Undian Otomatis** + fitur **Cek Tiket**.
8. **Pasca-Acara** (Album dokumentasi & survei evaluasi kepuasan anggota).
9. **Panel Panitia (`/admin`)**: Rekap peserta, verifikasi Check-In Hari-H, undian doorprize acak, dan **Export CSV/Excel** (PIN default: `202620`).

---

## Cara Hosting Gratis di Vercel + Database Gratis Supabase

### 1. Siapkan Database Gratis di Supabase
1. Daftar/login gratis di [supabase.com](https://supabase.com) dan buat **New Project**.
2. Buka menu **SQL Editor**, salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.

### 2. Deploy Gratis ke Vercel
1. Push folder proyek ini ke **GitHub**.
2. Buka [vercel.com](https://vercel.com), klik **Add New → Project**, lalu pilih repository GitHub Anda.
3. Di bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL` = *(Project URL dari Supabase)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(anon key dari Supabase)*
   - `NEXT_PUBLIC_ADMIN_PIN` = *(PIN rahasia panitia, misal `202620`)*
4. Klik **Deploy**. Selesai!

> **Catatan:** Sebelum Supabase dihubungkan, aplikasi otomatis berjalan dalam **Mode Demo Lokal** menggunakan penyimpanan browser (`localStorage`) sehingga tetap bisa langsung dicoba.
