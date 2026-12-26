# 02 — System Design: POS cofee&chill

## 1. Stack Teknologi & Hosting
- **Frontend:** React + Vite (**JavaScript**, tanpa TypeScript).
- **Backend / Database / Auth:** **Supabase** (Supabase Auth + PostgreSQL + Row Level Security + RPC function).
- **Source Control & Deploy:** **GitHub** (repo private) terhubung ke **Vercel** (preview & production).

## 2. Aturan Inti Data
- **Uang Rupiah Bulat:** Semua nilai harga, subtotal, total, uang diterima, dan kembalian disimpan sebagai `integer` (satuan Rupiah penuh, tanpa desimal).
- **Produk Dinonaktifkan, Bukan Dihapus:** Tabel `products` memakai kolom `is_active` (`boolean`, default `true`). Produk yang tidak lagi dijual di-set `is_active = false` agar integritas riwayat terjaga.
- **Snapshot Transaksi:** Tabel `transaction_items` menyimpan **salinan** `product_name` dan `unit_price` pada saat transaksi terjadi, sehingga perubahan harga/nama produk di masa depan tidak mengubah catatan transaksi lama.
- **Zona Waktu WIB:** Filter "Hari Ini" dihitung berdasarkan tanggal lokal `Asia/Jakarta` (`UTC+7`).

## 3. Skema Database Ringkas (PostgreSQL / Supabase)

| Tabel | Kolom Utama | Catatan |
| --- | --- | --- |
| `profiles` | `id` (PK, ref `auth.users`), `full_name`, `role` (`'admin'` \| `'kasir'`), `created_at` | Menentukan hak akses di RLS dan UI. |
| `products` | `id` (PK), `name`, `category` (`'coffee'` \| `'dessert'` \| `'other'`), `price` (`integer >= 0`), `stock` (`integer >= 0`), `is_active` (`boolean`), `updated_at` | Stok per produk utama; hanya `admin` yang boleh insert/update. |
| `transactions` | `id` (PK), `cashier_id` (ref `profiles.id`), `total_amount` (`integer > 0`), `cash_received` (`integer`), `change_amount` (`integer >= 0`), `created_at` (`timestamptz`) | Bersifat final (append-only di MVP). |
| `transaction_items` | `id` (PK), `transaction_id` (ref `transactions.id`), `product_id` (ref `products.id`), `product_name` (`text`), `unit_price` (`integer`), `quantity` (`integer > 0`), `temperature` (`text` nullable), `sugar_level` (`text` nullable), `subtotal` (`integer`) | Menyimpan salinan nama & harga + opsi khusus `coffee`. |

## 4. Alur Transaksi Atomik (RPC `create_pos_transaction`)
Untuk mencegah stok minus atau selisih data saat 2 kasir memproses produk yang sama bersamaan:
1. Frontend memanggil fungsi RPC PostgreSQL `create_pos_transaction(cash_received, items[])` dengan sesi user yang terautentikasi.
2. Di dalam satu transaksi database (`BEGIN ... COMMIT`):
   - Validasi setiap `product_id`: `is_active = true` dan total `quantity` per `product_id` (akumulasi dari semua varian *Hot/Cold/Sugar* produk tersebut) `<= stock` yang dikunci (`FOR UPDATE`).
   - Ambil `name` dan `price` terbaru dari `products` untuk disimpan ke `transaction_items` dan hitung `total_amount` di server (tidak mempercayai total dari client).
   - Validasi `cash_received >= total_amount`, hitung `change_amount = cash_received - total_amount`.
   - Kurangi `products.stock`, lalu simpan `transactions` dan `transaction_items`.
3. Jika ada langkah gagal, seluruh transaksi di-rollback; stok dan riwayat tetap bersih.

## 5. Keamanan & Penanganan Kasus Gagal
- **RLS (Row Level Security):**
  - `products`: `SELECT` untuk user login (`admin` & `kasir`); `INSERT`/`UPDATE` hanya untuk `admin`. `DELETE` dinonaktifkan di MVP.
  - `transactions` & `transaction_items`: `SELECT` dan `INSERT` melalui RPC oleh user login (`admin` & `kasir`); `UPDATE`/`DELETE` ditolak.
- **Kasus Gagal Utama:**
  - *Stok tidak cukup saat bayar:* RPC mengembalikan error yang jelas; keranjang di UI tidak dihapus agar kasir bisa menyesuaikan qty.
  - *Uang tunai kurang / keranjang kosong:* Ditolak di UI dan di RPC server.
  - *Kasir akses halaman Admin:* Diblokir oleh route guard di React dan kebijakan RLS di Supabase.
  - *Gagal jaringan saat simpan:* Tampilkan pesan gagal dan tombol coba lagi; keranjang tetap aman.
