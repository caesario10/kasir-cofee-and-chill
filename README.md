<div align="center">

  <img src="public/logo-utama.jpg" alt="Cofee & Chill Logo" width="220" style="border-radius: 16px;" />

  # Cofee & Chill — POS System

  **Aplikasi Point of Sale (POS) & Manajemen Kafe Modern**  
  *Efisien untuk kasir, informatif untuk admin, dengan desain coffeehouse yang estetik.*

  <p>
    <img src="https://img.shields.io/badge/React-2B1B14?style=for-the-badge&logo=react&logoColor=FAF8F5" alt="React" />
    <img src="https://img.shields.io/badge/Vite-2B1B14?style=for-the-badge&logo=vite&logoColor=FAF8F5" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-2B1B14?style=for-the-badge&logo=tailwindcss&logoColor=FAF8F5" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-2B1B14?style=for-the-badge&logo=supabase&logoColor=FAF8F5" alt="Supabase" />
    <img src="https://img.shields.io/badge/Vercel-2B1B14?style=for-the-badge&logo=vercel&logoColor=FAF8F5" alt="Vercel" />
  </p>

  <p>
    <a href="#-fitur-unggulan">Fitur</a> •
    <a href="#-identitas-visual">Branding</a> •
    <a href="#-instalasi-lokal">Instalasi</a> •
    <a href="#-struktur-aset">Aset</a>
  </p>

</div>

---

## ☕ Tentang Project

**Cofee & Chill POS** adalah aplikasi kasir berbasis web yang dirancang untuk mempermudah operasional harian kedai kopi. Mulai dari antarmuka login *split-screen* yang elegan, alur transaksi yang cepat dengan berbagai metode bayar, hingga dashboard statistik khusus admin—semuanya dibungkus dengan animasi dan *micro-interaction* yang halus.

---

## ✨ Fitur Unggulan

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🛒 Kasir & Transaksi (<code>/pos</code>)</h3>
      <ul>
        <li><b>Multi-Metode Bayar:</b> Tunai (hitung kembalian otomatis), QRIS (pop-up kode QR & konfirmasi), serta Transfer.</li>
        <li><b>Tipe Pesanan:</b> Toggle <i>Dine-in</i> & <i>Takeaway</i> lengkap dengan Nama Pelanggan dan No. Meja.</li>
        <li><b>Diskon & Pajak:</b> Potongan harga (<code>%</code> / <code>Rp</code>) dan toggle pajak <b>PB1 10%</b> terhitung otomatis.</li>
        <li><b>Hold Order:</b> Simpan pesanan sementara agar antrean tetap lancar, lalu <i>resume</i> kapan saja.</li>
        <li><b>Cetak Struk Termal:</b> Dukungan cetak ukuran 58mm/80mm (<code>@media print</code>) dengan logo monokrom.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📊 Dashboard & Admin</h3>
      <ul>
        <li><b>Statistik Penjualan:</b> Ringkasan omzet (harian, mingguan, bulanan), jumlah transaksi, & <b>Top 5 Menu Terlaris</b>.</li>
        <li><b>Low Stock Alert:</b> Badge peringatan otomatis saat stok produk sudah <code><= 5</code>.</li>
        <li><b>Rekonsiliasi Kas:</b> Tutup shift dengan perbandingan tunai sistem vs uang fisik di laci.</li>
        <li><b>Ekspor Laporan:</b> Unduh riwayat transaksi ke format Excel untuk pembukuan.</li>
        <li><b>RBAC Aman:</b> Pemisahan hak akses <b>Admin</b> & <b>Kasir</b> via Supabase Auth.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🎨 Identitas Visual

Desain antarmuka menggunakan palet warna khas *coffeehouse* yang hangat dan kontras nyaman di mata:

| Peran Warna | Kode Hex | Penggunaan |
| :--- | :--- | :--- |
| **Espresso Dark** | `#2B1B14` | Panel branding login, tombol utama, sidebar & aksen |
| **Cream Warm** | `#FAF8F5` | Latar belakang utama halaman & panel form |
| **Monochrome Black** | `#000000` | Logo & tipografi khusus struk cetak termal |

---

## 📁 Struktur Aset (`public/`)

| File | Kegunaan |
| :--- | :--- |
| `logo-utama.jpg` | Logo utama untuk panel kiri halaman Login |
| `logo-monogram.jpg` | Ikon monogram untuk Sidebar, Navbar, & Favicon |
| `logo-struk.jpg` | Logo hitam-putih tajam untuk struk digital & cetak |

---

## 🚀 Instalasi Lokal

```bash
# 1. Clone repository
git clone [https://github.com/caesario10/kasir-cofee-and-chill.git](https://github.com/caesario10/kasir-cofee-and-chill.git)
cd kasir-cofee-and-chill

# 2. Install dependencies
npm install

# 3. Jalankan development server
npm run dev
