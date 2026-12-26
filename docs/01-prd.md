# 01 — Product Requirements Document (PRD): POS cofee&chill

## 1. Ringkasan Produk
- **Nama Proyek:** POS `cofee&chill` (1 toko fiktif yang menjual kopi, dessert, dan menu lainnya).
- **Tujuan MVP:** Memungkinkan **Kasir** mencatat transaksi tunai dengan cepat dari perangkat apa saja dan memotong stok otomatis, sementara **Admin** mengelola menu, stok, dan memantau penjualan harian dalam **Rupiah (`Rp`)** dan zona waktu **WIB (`Asia/Jakarta`)**.

## 2. Pemisahan Fakta vs Asumsi

### Dilaporkan (Kebutuhan Pemilik)
- Toko menjual kopi, dessert, dan menu pendamping.
- Peran pengguna: **Admin** dan **Kasir**; Admin berwenang menambah/mengurangi stok.
- Alur pilih menu: pilih item menu terlebih dahulu; khusus kategori **Coffee** tersedia opsi **Hot / Cold** dan **Normal Sugar / Less Sugar / No Sugar**. Kategori **Dessert** tidak menampilkan opsi tersebut.
- Stok dihitung **per produk utama**; jika stok `0`, tampil keterangan **Stok Habis** dan item tidak dapat dipesan.
- Perangkat: responsif untuk **semua perangkat elektronik** (HP, tablet, laptop/desktop).
- Mata uang & waktu: **Rupiah (`Rp`)** dan **WIB (`Asia/Jakarta`)**.
- Validasi: diuji langsung oleh pemilik untuk peran Admin dan Kasir.

### Asumsi (Default Paling Sederhana)
- Login menggunakan **email & password** melalui Supabase Auth; peran disimpan pada profil pengguna (`admin` | `kasir`).
- **Kasir** mengakses Layar Kasir dan Riwayat & Laporan Hari Ini; **Admin** mengakses keduanya ditambah Kelola Produk & Stok.
- Harga menu sudah harga bersih/final (tanpa pajak atau biaya layanan di MVP).
- Pembayaran tunai memakai input nominal manual + tombol cepat (*Uang Pas*, `Rp 50.000`, `Rp 100.000`) dan kembalian dihitung otomatis.
- Transaksi yang sudah tersimpan bersifat **final** di MVP (edit/hapus hanya di keranjang sebelum bayar).
- Kategori MVP: `Coffee`, `Dessert`, dan `Lainnya`. Produk tidak dihapus permanen, melainkan **dinonaktifkan** (`is_active = false`).

## 3. Ruang Lingkup MVP
1. **Autentikasi & Peran:** Login email/password, proteksi halaman dan data sesuai peran (`admin` vs `kasir`).
2. **Produk & Stok (Admin):** Tambah/edit produk (nama, kategori, harga rupiah bulat, stok awal), tambah/kurangi stok, nonaktifkan/aktifkan produk.
3. **Layar Kasir & Keranjang:** Pencarian menu, filter kategori, penanda sisa stok / *Stok Habis*, pemilihan opsi *Hot/Cold* & *Sugar* khusus `Coffee`, serta ubah qty/hapus item di keranjang.
4. **Bayar Tunai & Simpan Transaksi:** Validasi uang diterima `>= total`, hitung kembalian otomatis, simpan transaksi + salinan nama & harga item, dan potong stok secara atomik.
5. **Riwayat & Laporan Hari Ini (WIB):** Ringkasan total omzet tunai hari ini, jumlah transaksi, dan daftar transaksi hari ini beserta detail item, opsi varian, bayar, dan kembalian.

## 4. Kriteria Terima Utama (Acceptance Criteria)
- Kasir tidak dapat mengakses menu/endpoint Kelola Produk & Stok Admin.
- Memilih menu `Coffee` memunculkan opsi `Hot/Cold` dan `Normal/Less/No Sugar`; memilih `Dessert` langsung masuk keranjang tanpa opsi tersebut.
- Produk berstatus nonaktif tidak tampil di Layar Kasir, dan produk berstok `0` tampil *Stok Habis* serta tidak dapat dimasukkan ke keranjang.
- Setelah bayar tunai berhasil, stok berkurang sesuai total qty produk utama (termasuk gabungan varian berbeda pada produk yang sama) dan transaksi langsung muncul di Riwayat Hari Ini (WIB).
- Mengubah harga atau menonaktifkan produk setelah transaksi tidak mengubah nama maupun harga pada riwayat transaksi lama.

## 5. Menyusul (Di Luar MVP)
- Diskon dan promo
- Scan barcode
- Cetak struk fisik
- Mode offline
- Pembayaran online (QRIS / transfer otomatis)
- Void / retur transaksi pasca-bayar & laporan multi-hari/bulanan
