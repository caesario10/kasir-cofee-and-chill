# 03 — Information Architecture & UI Direction: POS cofee&chill

## 1. Peta Navigasi & Layar

```text
/login
  ├── (Peran: Kasir) ──▶ /pos (Layar Kasir - Default)
  │                      └── /history (Riwayat & Laporan Hari Ini)
  │
  └── (Peran: Admin) ──▶ /pos (Layar Kasir - Default)
                         ├── /history (Riwayat & Laporan Hari Ini)
                         └── /products (Kelola Produk & Stok)
```

- **Navigasi Utama:**
  - Desktop/Tablet: Sidebar ringkas atau top bar dengan 2 menu untuk Kasir (`Kasir`, `Riwayat Hari Ini`) dan 3 menu untuk Admin (`Kasir`, `Riwayat Hari Ini`, `Produk & Stok`), plus tombol `Keluar` dan info peran aktif.
  - HP (`< 768px`): Top bar ringkas + tab navigasi bawah/atas yang mudah dijangkau ibu jari.

## 2. Rincian Layar

### A. `/login` — Masuk Akun
- Form sederhana: Email, Password, tombol `Masuk`, dan area pesan error yang jelas saat kredensial salah.

### B. `/pos` — Layar Kasir (Default setelah login)
- **Panel Kiri / Utama (Katalog Menu):**
  - Kotak pencarian nama menu + filter tab kategori (`Semua`, `Coffee`, `Dessert`, `Lainnya`).
  - Grid kartu menu: Nama produk, harga `Rp`, sisa stok, dan badge **Stok Habis** (kartu non-interaktif bila stok `0`).
  - **Dialog/Sheet Opsi Coffee:** Muncul *hanya* saat memilih item kategori `Coffee` — pilih Suhu (`Hot` / `Cold`) dan Gula (`Normal Sugar` / `Less Sugar` / `No Sugar`), lalu tombol `Tambah ke Keranjang`. Item `Dessert` / `Lainnya` langsung masuk keranjang.
- **Panel Kanan / Drawer Bawah di HP (Keranjang & Bayar):**
  - Daftar item di keranjang (menampilkan nama, tag opsi bila `Coffee`, kontrol `- / + / hapus`, dan subtotal `Rp`).
  - Total belanja (`Rp`), input **Uang Diterima** + tombol cepat (`Uang Pas`, `50.000`, `100.000`), tampilan **Kembalian (`Rp`)** atau indikator kurang bayar, dan tombol `Bayar & Simpan`.
  - Ringkasan sukses singkat setelah transaksi tersimpan (total, bayar, kembalian) + tombol `Transaksi Baru`.

### C. `/history` — Riwayat & Laporan Hari Ini (WIB)
- **2 Kartu Ringkasan Hari Ini:** Total Omzet Tunai (`Rp`) dan Jumlah Transaksi (tanggal hari ini `Asia/Jakarta`).
- **Daftar Transaksi Hari Ini:** Waktu (WIB), kasir, total `Rp`, uang bayar, kembalian; klik baris untuk membuka detail item beserta opsi *Hot/Cold* & *Sugar*.

### D. `/products` — Kelola Produk & Stok (Khusus Admin)
- Tombol `+ Tambah Produk` dan filter status (`Aktif` / `Nonaktif`).
- Daftar/tabel produk: Nama, Kategori, Harga (`Rp`), Stok (tombol cepat `- / +` atau edit angka stok langsung), Status (`Aktif` / `Nonaktif`), dan aksi `Edit` / `Nonaktifkan` (atau `Aktifkan Kembali`).

## 3. Gaya Desain: UI Kit / 2 Warna
- **Pendekatan:** Bersih, kontras tinggi, fokus keterbacaan kasir saat jam sibuk, mengacu pada pola komponen **UI Kit / 2 warna** (rujukan UI Kit di folder proyek dapat digunakan saat implementasi visual).
- **Palet 2 Warna Utama + Netral:**
  - **Warna Primer (Aksi utama, status aktif):** 1 warna aksen tegas (misalnya hitam/slate gelap atau hijau/cokelat kopi gelap yang kontras).
  - **Warna Sekunder / Permukaan:** Latar terang netral (`putih / abu-abu sangat muda`) dengan border tipis dan warna semantik seperlunya saja untuk status *Stok Habis* / error.
- **Responsif Semua Perangkat:** Target sentuh tombol minimal `44px` di HP/tablet, layout 2 kolom (katalog + keranjang) di desktop/tablet, dan 1 kolom + bar keranjang lengket (*sticky bottom bar*) di layar HP.
