<p align="center">
  <img src="public/logo.png" alt="Logo eCupFish" width="120" />
</p>

# eCupFish — Dashboard Pembudidaya

Dashboard web untuk **pembudidaya / pemilik toko ikan cupang** pada ekosistem **eCupFish**, yang terhubung langsung ke **Backend REST API (Express.js + Prisma MySQL)** serta tersinkronisasi secara real-time dengan **aplikasi mobile Flutter pembeli**.

Melalui dashboard ini, pembudidaya dapat mengelola stok ikan (termasuk pemindaian AI khusus ikan cupang), menjalankan sesi lelang live, memproses pesanan dan pengiriman, memantau pembayaran Midtrans & pencairan escrow, menanggapi klaim garansi DOA, berkomunikasi langsung lewat chat, serta memantau laporan keuangan dan aktivitas login.

---

## Tim

| Nama | NIM | Peran |
|------|-----|-------|
| M PASHA AL FALAQI | 253140701111028 | Frontend Dev, Slicing & Integrasi |
| James Martyno Susanto | 253140701111041 | |
| Muktabar zaki pramana | 253140701111016 | |

---

## Fitur Utama

- **Autentikasi & Keamanan Sesi:** Login & register email, lupa kata sandi via OTP email sungguhan, JWT + auto-refresh token, proteksi route (`AuthGuard` khusus role `ADMIN`), serta **Aktivitas Login** (*security audit log* untuk memantau login berhasil, gagal, dan logout pembeli/admin).
- **Dashboard Ringkasan:** Pendapatan bersih (sinkron pembayaran masuk), total stok tersedia, lelang aktif, pengiriman aktif, grafik penjualan 7 hari, pesanan perlu tindakan, dan daftar stok terendah.
- **Manajemen Stok & AI Betta Scanner:**
  - Pencarian, filter grade/kategori/status, tambah/edit/hapus ikan, serta atur ketersediaan & riwayat stok.
  - Upload hingga 6 file foto/video per ikan.
  - **Deteksi Otomatis Foto Ikan (Gemini AI):** menganalisis foto ikan cupang untuk mengisi jenis, pola warna, grade (`A`/`B`/`C`), dan deskripsi kesehatan secara otomatis — sekaligus menolak foto non-cupang (misalnya ikan konsumsi/lele atau objek lain).
- **Lelang Real-Time:** Buat sesi lelang dari stok ikan, pantau penawaran secara live (Socket.IO & Pusher), perpanjang atau tutup sesi manual/otomatis hingga pembentukan order pemenang.
- **Pesanan & Pengiriman:** Kelola status pesanan (*Menunggu Bayar → Dibayar → Dikemas → Dikirim → Selesai*), pilih kurir terstandar (`JNE YES`, `TIKI ONS`, `J&T Express`, `Kurir Instant / Sameday`) beserta nomor resi, cetak **Invoice** dan **Label Pengiriman** (otomatis menarik alamat asal toko dari Pengaturan).
- **Klaim Garansi Pembeli (DOA):** Tinjau video unboxing dari pembeli, setujui (*refund penuh/sebagian* atau *ganti ikan*) maupun tolak dengan alasan wajib.
- **Chat Real-Time:** Percakapan dua arah dengan pembeli (tersimpan permanen di MySQL, mendukung balasan cepat, penghapusan pesan per bubble yang tersinkron real-time, serta indikator jam operasional toko).
- **Keuangan & Pembayaran Masuk:** Pantau transaksi **Midtrans Snap** (Lunas, Menunggu Pembayaran, Gagal/Kedaluwarsa), kelola rekening bank utama (tambah/ubah/hapus/jadikan utama), pantau saldo escrow, dan ekspor **Laporan Keuangan** (CSV / cetak PDF) berdasarkan omzet penjualan nyata.
- **Notifikasi & Pengaturan Toko:** Lonceng notifikasi dengan penghitung belum dibaca dan filter preferensi (*Pesanan Baru*, *Klaim Pembeli*, *Stok Menipis/Habis*), profil pemilik/toko, jam operasional, alamat asal pengiriman, dan ubah kata sandi.

---

## Teknologi dan Library

| Library | Versi | Fungsi |
|---------|-------|--------|
| [Next.js](https://nextjs.org/) (App Router) | ^14.2 | Framework React, routing, server & client rendering |
| [React](https://react.dev/) & React DOM | ^18.3 | Library UI (Hooks, Context, State Management) |
| [TypeScript](https://www.typescriptlang.org/) | ^5.4 | Pengecekan tipe statis |
| [Tailwind CSS](https://tailwindcss.com/) | ^3.4 | Styling utility class & design token |
| [Framer Motion](https://www.framer.com/motion/) | ^11.18 | Animasi halaman, modal, tab, dan toast |
| [socket.io-client](https://socket.io/) | ^4.8 | Komunikasi real-time pesanan, lelang, dan chat |
| [pusher-js](https://pusher.com/) | ^8.6 | Channel real-time chat dan event lelang |
| [lucide-react](https://lucide.dev/) | ^0.383 | Ikon antarmuka |
| [clsx](https://github.com/lukeed/clsx) | ^2.1 | Penggabungan class CSS kondisional |
| Plus Jakarta Sans (`next/font/google`) | — | Tipografi utama |

---

## Cara Menjalankan

### Prasyarat

- **Node.js 18.17 atau lebih baru** (`node -v`) dan **npm**.
- **Backend eCupFish** (`eCupfish-BE-exspres.js`) sudah berjalan di `http://localhost:3000` beserta database MySQL aktif.

### Langkah-langkah

```bash
# 1. Clone repositori
git clone https://github.com/MPashaAlFalaqi/eCupfishFe-dashboard.git
cd eCupfishFe-dashboard

# 2. Pasang dependensi
npm install

# 3. (Opsional untuk hosting/custom API) Buat file .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3000

# 4. Jalankan server pengembangan (port 3001)
npm run dev
```

Buka <http://localhost:3001> di browser. Pengunjung otomatis diarahkan ke `/login`, sedangkan seluruh rute dashboard dilindungi oleh `AuthGuard` untuk role `ADMIN`.

### Perintah yang Tersedia

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Menjalankan server pengembangan di port `3001` |
| `npm run build` | Membuat build produksi di folder `.next` |
| `npm run start` | Menjalankan hasil build produksi |
| `npx tsc --noEmit` | Mengecek tipe TypeScript tanpa menghasilkan file build |

---

## Struktur Proyek

```text
.
├── public/                              # Logo & ikon aplikasi (logo.png, logo-icon.png)
├── src/
│   ├── app/
│   │   ├── (auth)/                      # Halaman autentikasi (login, register, lupa-sandi)
│   │   ├── (dashboard)/                 # Halaman admin ber-sidebar & dilindungi AuthGuard
│   │   │   ├── dashboard/               # Ringkasan & grafik penjualan
│   │   │   ├── stok/                    # Manajemen stok & AI scanner foto ikan
│   │   │   ├── lelang/                  # Buat & monitor sesi lelang real-time
│   │   │   ├── pesanan/                 # Pengelolaan pesanan pembeli
│   │   │   ├── pengiriman/              # Tracking & resi pengiriman
│   │   │   ├── chat/                    # Chat real-time penjual–pembeli
│   │   │   ├── klaim/                   # Peninjauan klaim garansi DOA
│   │   │   ├── laporan/                 # Laporan keuangan & ekspor CSV/PDF
│   │   │   ├── pembayaran/              # Monitoring Midtrans & rekening escrow
│   │   │   ├── aktivitas-login/         # Log aktivitas login keamanan
│   │   │   ├── notifikasi/              # Pusat notifikasi
│   │   │   └── pengaturan/              # Pengaturan profil, alamat, notifikasi, keamanan
│   │   ├── invoice/                     # Halaman cetak invoice pesanan
│   │   ├── label/                       # Halaman cetak label pengiriman
│   │   ├── globals.css                  # Gaya global Tailwind
│   │   └── not-found.tsx                # Halaman 404
│   ├── components/                      # Komponen UI bersama (AuthGuard, Sidebar, Navbar, Modal, Toast, ...)
│   └── lib/                             # Helper API Fetch + JWT refresh, Socket/Pusher, format, tipe
├── tailwind.config.ts                   # Konfigurasi tema & warna
└── package.json
```

---

## Daftar Halaman

| Rute | Halaman |
|------|---------|
| `/login`, `/register`, `/lupa-sandi` | Autentikasi akun admin/pembudidaya |
| `/dashboard` | Ringkasan dashboard |
| `/stok`, `/stok/baru`, `/stok/[id]/edit` | Manajemen stok, tambah & edit ikan + AI scanner |
| `/lelang`, `/lelang/sesi`, `/lelang/sesi/[id]` | Tambah sesi, daftar sesi, dan monitor lelang live |
| `/pesanan` | Semua pesanan |
| `/pengiriman` | Pengiriman & nomor resi |
| `/chat` | Chat dengan pembeli |
| `/klaim`, `/klaim/[id]` | Klaim garansi DOA dan detailnya |
| `/laporan` | Laporan keuangan & penjualan |
| `/pembayaran` | Pembayaran masuk Midtrans & rekening bank |
| `/aktivitas-login` | Riwayat & logging aktivitas login |
| `/notifikasi` | Pusat notifikasi |
| `/pengaturan` | Pengaturan toko, alamat asal, notifikasi, keamanan |
| `/invoice/[id]`, `/label/[id]` | Invoice & label pengiriman siap cetak |

---

## Catatan Deploy & Hosting

Saat men-deploy dashboard ke platform seperti **Vercel** atau VPS, tambahkan environment variable berikut agar terhubung ke backend produksi:

```env
NEXT_PUBLIC_API_URL=https://api.domainanda.com
```

---

## Lisensi

Proyek ini dibuat untuk keperluan tugas perkuliahan dan pengembangan ekosistem **eCupFish**.
