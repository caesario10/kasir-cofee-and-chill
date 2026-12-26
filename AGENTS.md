# AGENTS.md — Aturan Kerja Agent Proyek POS cofee&chill

Dokumen ini menjadi pegangan wajib bagi AI coding agent selama merancang, membangun, dan memverifikasi aplikasi POS **cofee&chill**.

## 1. Stack & Lingkungan
- **Frontend:** React + Vite (**JavaScript**, jangan ubah ke TypeScript tanpa persetujuan pemilik).
- **Backend & Auth:** **Supabase** (Auth, PostgreSQL, RLS, RPC).
- **Repositori & Hosting:** **GitHub** (private) dan **Vercel** (deploy dari root tanpa spasi).

## 2. Aturan Bisnis yang Tidak Boleh Dilanggar
- **Uang Rupiah Bulat:** Simpan seluruh harga, total, bayar, dan kembalian sebagai **integer Rupiah bulat** (tanpa desimal). Format tampilan sebagai `Rp 25.000`.
- **Produk Dinonaktifkan, Bukan Dihapus:** Gunakan `is_active = false` untuk mengarsipkan produk. Jangan menyediakan hapus permanen (`DELETE`) untuk produk yang pernah/bisa masuk transaksi.
- **Snapshot Transaksi:** Item transaksi (`transaction_items`) wajib menyimpan **salinan** `product_name` dan `unit_price` saat transaksi dibuat.
- **Opsi Menu:** Opsi `Hot / Cold` dan `Normal Sugar / Less Sugar / No Sugar` **hanya** untuk kategori `Coffee`, tidak untuk `Dessert` atau lainnya.
- **Stok per Produk:** Stok dihitung per produk utama (bukan per varian *Hot/Cold/Sugar*). Item stok `0` tidak boleh masuk keranjang.
- **Waktu Lokal:** Seluruh perhitungan "Hari Ini" pada riwayat & laporan memakai zona waktu **WIB (`Asia/Jakarta`)**.

## 3. Keamanan & Batasan Implementasi
- **RLS Wajib Aktif:** Jangan pernah menonaktifkan RLS di Supabase atau menaruh `service_role` key di kode frontend/Git.
- **Validasi Server-Side:** Perhitungan total, kecukupan uang bayar, validitas harga, dan pengurangan stok wajib divalidasi di fungsi RPC/database (jangan hanya di frontend).
- **Cakupan MVP:** Jangan menambahkan fitur di daftar **Menyusul** (`docs/01-prd.md`) seperti diskon, barcode, cetak struk, offline, atau pembayaran online sebelum diminta pemilik.
- **Gaya Desain:** Ikuti arahan **UI Kit / 2 warna** dan jaga tampilan tetap responsif untuk HP, tablet, dan desktop.

## 4. Alur Kerja & Verifikasi
- Kerjakan bertahap (small slices) sesuai rencana di `docs/01-prd.md` dan `docs/02-system-design.md`.
- Jangan mengklaim fitur, build, atau deploy berhasil sebelum benar-benar dijalankan dan diverifikasi (termasuk uji peran `Admin` vs `Kasir`, stok habis, dan RLS).
- Jangan mengubah keputusan produk di `docs/` secara sepihak; konfirmasi ke pemilik bila ada kebutuhan baru yang bertentangan.
