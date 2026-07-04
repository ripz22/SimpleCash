/* ==========================================================================
   SIMPLECASH — data.js
   Semua data di bawah ini adalah data SIMULASI (dummy) untuk keperluan tugas.
   Tidak ada koneksi ke API/database sungguhan.
   ========================================================================== */

const BANK_LIST = [
  { code: 'BCA', name: 'Bank Central Asia' },
  { code: 'BNI', name: 'Bank Negara Indonesia' },
  { code: 'MANDIRI', name: 'Bank Mandiri' },
  { code: 'BRI', name: 'Bank Rakyat Indonesia' },
];

const TELLER_LOCATIONS = [
  { name: 'Alfamart - Jl. Sudirman No. 12', city: 'Jakarta Pusat', hours: '24 Jam' },
  { name: 'Indomaret - Jl. Diponegoro No. 45', city: 'Bandung', hours: '06.00 - 23.00' },
  { name: 'Kantor Pos - Jl. Ahmad Yani No. 8', city: 'Surabaya', hours: '08.00 - 16.00' },
];

/* -------------------------------------------------------------------------
   Tagihan: PLN, PDAM, Internet, Seminar
   ------------------------------------------------------------------------- */
const billData = {
  pln: {
    221011450662: { name: 'Yayat Supriatna', info: 'Jl. Melati No. 5, Jakarta Selatan', period: 'Juni 2026', amount: 235000, penalty: 10000, dueDate: '2026-07-20' },
  },
  pdam: {
    221011450662: { name: 'Yayat Supriatna', info: 'PDAM Tirta Jakarta • Jl. Cempaka No. 4', period: 'Juni 2026', amount: 85000, penalty: 0, dueDate: '2026-07-18' },
  },
  internet: {
    221011450662: { name: 'Yayat Supriatna', info: 'IndiHome • Paket 30 Mbps', period: 'Juni 2026', amount: 365000, penalty: 0, dueDate: '2026-07-25' },
  },
  seminar: {
    SEM2026001: { name: 'Seminar Nasional Teknologi Digital', info: 'Peserta Reguler • Aula Utama Kampus', period: '20 Juli 2026', amount: 150000, penalty: 0, dueDate: '2026-07-15' },
  },
};

const billCategoryMeta = {
  pln: { title: 'Listrik (PLN)', icon: 'fa-bolt', placeholder: 'Contoh: 221011450662', hint: '12 digit ID Pelanggan / No. Meter', pattern: /^\d{8,12}$/ },
  pdam: { title: 'PDAM (Air)', icon: 'fa-droplet', placeholder: 'Contoh: 221011450662', hint: '8-12 digit Nomor Pelanggan', pattern: /^\d{8,12}$/ },
  internet: { title: 'Internet', icon: 'fa-wifi', placeholder: 'Contoh: 221011450662', hint: '8-12 digit Nomor Pelanggan', pattern: /^\d{8,12}$/ },
  seminar: { title: 'Seminar / Event', icon: 'fa-users', placeholder: 'Contoh: SEM2026001', hint: 'Kode registrasi alfanumerik', pattern: /^[A-Za-z0-9]{6,15}$/ },
};

/* -------------------------------------------------------------------------
   Biaya Kuliah / SPP
   ------------------------------------------------------------------------- */
const sppData = {
  221011450662: {
    name: 'Yayat Supriatna',
    prodi: 'Teknik Informatika',
    semester: 'Genap 2025/2026',
    items: [
      { id: 1, desc: 'SPP Semester Genap 2025/2026 - Cicilan ke-1', amount: 1500000, status: 'paid' },
      { id: 2, desc: 'SPP Semester Genap 2025/2026 - Cicilan ke-2', amount: 1500000, status: 'paid' },
      { id: 3, desc: 'SPP Semester Genap 2025/2026 - Cicilan ke-3', amount: 1500000, status: 'unpaid' },
      { id: 4, desc: 'SPP Semester Genap 2025/2026 - Cicilan ke-4', amount: 1500000, status: 'unpaid' },
      { id: 5, desc: 'Biaya Praktikum Lab', amount: 350000, status: 'unpaid' },
      { id: 6, desc: 'Biaya UTS', amount: 250000, status: 'paid' },
      { id: 7, desc: 'Biaya UAS', amount: 250000, status: 'unpaid' },
      { id: 8, desc: 'Biaya SKS Tambahan (3 SKS)', amount: 450000, status: 'unpaid' },
    ],
  },
};

/* Lookup detail berdasarkan Kode/No. Tagihan spesifik (fitur "Input No Tagihan") */
const kodeTagihanData = {
  986248962486438: { desc: 'Tagihan UTS', semester: '20252', status: 'unpaid', amount: 250000 },
  986248962486439: { desc: 'Tagihan UAS', semester: '20252', status: 'paid', amount: 250000 },
  112233445566778: { desc: 'Tagihan SPP Cicilan ke-3', semester: '20252', status: 'unpaid', amount: 1500000 },
};

/* -------------------------------------------------------------------------
   Provider Pulsa & Paket Data
   ------------------------------------------------------------------------- */
const providerList = [
  { code: 'telkomsel', name: 'Telkomsel', color: '#e4002b', prefixes: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'] },
  { code: 'xl', name: 'XL Axiata', color: '#1a1a8c', prefixes: ['0817', '0818', '0819', '0859', '0877', '0878'] },
  { code: 'indosat', name: 'Indosat Ooredoo', color: '#ffcb05', prefixes: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'] },
  { code: 'tri', name: 'Tri (3)', color: '#8e2683', prefixes: ['0895', '0896', '0897', '0898', '0899'] },
  { code: 'smartfren', name: 'Smartfren', color: '#e6007e', prefixes: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'] },
  { code: 'axis', name: 'Axis', color: '#5c2d91', prefixes: ['0831', '0832', '0833', '0838'] },
];

const pulsaNominal = [10000, 25000, 50000, 100000, 200000];

const paketDataList = [
  { name: 'Paket Hemat 3GB / 30 Hari', price: 25000 },
  { name: 'Paket Combo 10GB + Telp / 30 Hari', price: 55000 },
  { name: 'Paket Super 25GB / 30 Hari', price: 90000 },
  { name: 'Paket Unlimited Malam 30 Hari', price: 65000 },
];

function detectProvider(phone) {
  const prefix = phone.substring(0, 4);
  return providerList.find((p) => p.prefixes.includes(prefix)) || null;
}
