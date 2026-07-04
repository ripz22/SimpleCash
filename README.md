# SimpleCash — Aplikasi Simulasi Pembayaran Tagihan & Isi Pulsa

Aplikasi web frontend (client-side only, tanpa backend) untuk mensimulasikan pembayaran tagihan rutin (Listrik/PLN, PDAM, Internet, Seminar), Biaya Kuliah/SPP, dan Isi Pulsa & Paket Data. Dibuat dengan **HTML5, CSS3, dan Vanilla JavaScript (ES6+)**.

> Fokus pengerjaan: **Mobile** (sesuai ketentuan NIM Genap). Tampilan desktop tetap dirapikan dengan sidebar navigasi, namun seluruh interaksi utama dirancang mobile-first (bottom navigation, bottom sheet modal, kartu saldo ala e-wallet).

## Cara Menjalankan

1. Ekstrak folder ZIP ini.
2. Buka file `index.html` langsung di browser (Chrome/Edge/Firefox disarankan), **atau**
3. Jalankan local server sederhana agar seluruh fitur (termasuk font & ikon dari CDN) bekerja optimal:
   ```bash
   npx serve .
   # atau
   python -m http.server 8080
   ```
4. Aplikasi membutuhkan koneksi internet untuk memuat Font Awesome, Google Fonts, dan library QRCode.js dari CDN. Tanpa internet, aplikasi tetap berjalan penuh namun ikon dan QR code tidak akan tampil.

Tidak ada proses build/instalasi — murni HTML/CSS/JS statis.

## Struktur Folder

```
simplecash/
├── index.html          # Struktur SPA (semua section/view)
├── css/
│   └── style.css       # Design system, layout mobile-first, dark mode, print style
├── js/
│   ├── data.js          # Data dummy (tagihan, SPP, provider)
│   ├── utils.js          # Fungsi bantu (format rupiah, localStorage, toast, generator VA/QR)
│   └── app.js            # Routing, render dinamis, validasi, alur pembayaran
└── README.md
```

## Daftar Fitur yang Diimplementasikan

### Navigasi & Struktur
- [x] SPA 5 section utama: Beranda, Bayar Tagihan, Biaya Kuliah/SPP, Isi Pulsa, Riwayat Transaksi
- [x] Section tambahan: Profil (fake) dan Bantuan/FAQ
- [x] Bottom navigation di mobile, sidebar navigation di desktop (≥900px)
- [x] Dark/Light mode toggle (tersimpan di localStorage)

### Bayar Tagihan Umum (PLN, PDAM, Internet, Seminar)
- [x] Form input No. Pelanggan dengan validasi regex per kategori (numerik 8-12 digit / alfanumerik untuk seminar)
- [x] Loading state simulasi (`setTimeout` ±1.1 detik) saat "Cek Tagihan"
- [x] Hasil cek tagihan: nama, info/alamat, periode, tagihan pokok, denda, total, jatuh tempo
- [x] Deteksi nomor tidak ditemukan (edge case)
- [x] Deteksi tagihan yang **sudah lunas** → tombol bayar disembunyikan (edge case)
- [x] 3 metode pembayaran wajib: **Virtual Account** (generate nomor VA + pilihan 4 bank), **QRIS** (QR code nyata via qrcode.js + countdown 5 menit), **Bayar di Teller/Kasir** (kode pembayaran + daftar lokasi)

### Biaya Kuliah / SPP
- [x] Input NIM dengan validasi format (8-12 digit)
- [x] Deteksi NIM tidak terdaftar (edge case)
- [x] Daftar cicilan per semester (6-8 item) dengan checkbox multi-select
- [x] Total otomatis terhitung dari cicilan yang dipilih + tombol "Pilih Semua"
- [x] Item yang sudah lunas otomatis terkunci (checkbox disabled)
- [x] Fitur tambahan "Input No Tagihan" (Kode Tagihan) untuk melihat detail satu tagihan spesifik

### Isi Pulsa & Paket Data
- [x] Grid 6 provider (Telkomsel, XL, Indosat, Tri, Smartfren, Axis)
- [x] Validasi nomor HP (10-13 digit, awalan 08) — edge case nomor tidak valid ditangani
- [x] Deteksi otomatis kecocokan prefix nomor dengan provider yang dipilih (peringatan, bukan blokir)
- [x] Pilihan nominal pulsa cepat + nominal custom, dan tab Paket Data
- [x] Preview & pembayaran menggunakan alur metode yang sama seperti tagihan umum

### Riwayat Transaksi
- [x] Tabel/daftar riwayat dari localStorage, terbaru di atas
- [x] Filter sederhana per kategori
- [x] Detail transaksi dapat dibuka kembali (tampilkan ulang struk)
- [x] Hapus riwayat dengan konfirmasi (edge case: clear history)

### UX Pendukung
- [x] Toast notification (sukses/error/info)
- [x] Loading state & skeleton spinner pada aksi cek tagihan & proses bayar
- [x] Modal/bottom-sheet untuk metode pembayaran & bukti pembayaran
- [x] Bukti pembayaran bergaya struk kasir (dashed edge, font monospace) + tombol **Cetak** (`window.print()` dengan CSS `@media print`)
- [x] Validasi form realtime (hilangkan error saat mengetik ulang)
- [x] Accessibility dasar: semantic HTML, `aria-live` pada toast, `aria-modal`/`role="dialog"` pada modal, focus-visible outline, label eksplisit pada setiap input

### Edge Case yang Ditangani
1. Input NIM yang tidak terdaftar → pesan error di bawah field.
2. Membayar tagihan yang sudah lunas → tombol bayar disembunyikan, status "Lunas" ditampilkan.
3. Input nomor HP tidak valid → validasi regex + pesan error realtime.
4. Klik bayar tanpa memilih metode → secara struktural tidak mungkin terjadi karena tombol "Bayar Sekarang" hanya muncul setelah metode (VA/QRIS/Teller) dipilih secara eksplisit.
5. Clear history transaksi → konfirmasi `window.confirm()` sebelum menghapus.

## Data Simulasi (Contoh untuk Testing)

| Kategori | Nomor Contoh |
|---|---|
| PLN | `123456789012`, `234567891234`, `345678912345`, `456789123456`, `567891234567` |
| PDAM | `11223344`, `22334455`, `33445566` |
| Internet | `88001122`, `88002233`, `88003344` |
| Seminar | `SEM2026001`, `SEM2026002`, `WEBINAR099` |
| NIM (SPP) | `202210045`, `202315078`, `202198123` |
| Kode Tagihan | `986248962486438`, `986248962486439`, `112233445566778` |

Nomor HP untuk isi pulsa bisa bebas selama berformat `08xxxxxxxxxx` (10-13 digit). Saldo awal simulasi: **Rp2.500.000** (tersimpan & berkurang otomatis di localStorage).

## Teknologi

- HTML5 + CSS3 (Custom Properties, Flexbox, Grid, Media Queries)
- Vanilla JavaScript ES6+ (tanpa framework)
- Font Awesome 6 (CDN)
- Google Fonts: Poppins, Inter, IBM Plex Mono (CDN)
- qrcode.js (CDN) untuk render QRIS
- Web Storage API (`localStorage`) untuk saldo, riwayat transaksi, dan status lunas

## Catatan

- Seluruh transaksi bersifat **simulasi**, tidak ada uang sungguhan maupun koneksi backend/API.
- Data tagihan & SPP di-hardcode pada `js/data.js`.
- Reset total aplikasi: buka DevTools → Application → Local Storage → hapus key berawalan `simplecash_`.

## Screenshot

_Tambahkan screenshot tampilan Desktop & Mobile Anda di sini setelah menjalankan aplikasi (misalnya via Chrome DevTools → Responsive Mode)._

## Video Demo

_Tambahkan link video YouTube (maks. 5 menit) di sini._
