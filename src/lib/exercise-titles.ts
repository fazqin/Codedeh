const EXERCISE_TITLES: Record<string, string> = {
  // Python
  'py-01-01': 'Sapaan Selamat Datang dengan f-string',
  'py-01-02': 'Laporan Nilai Awal & Akhir',
  'py-01-03': 'Ringkasan Data Peserta & Batas Lulus',
  'py-02-01': 'Perbarui Nilai Mahasiswa',
  'py-02-02': 'Catat Perubahan Stok Produk',
  'py-02-03': 'Tukar Variabel & Format Laporan',
  'py-03-01': 'Tipe Data str, float, dan bool',
  'py-03-02': 'Konversi Data Teks & Format Laporan',
  'py-03-03': 'Pembersihan Data Skor & Bonus',
  'py-03-04': 'Konversi Angka ke String dengan str()',
  'py-04-01': 'Subtotal & Total Bayar Belanja',
  'py-04-02': 'Rata-rata Nilai & Status Kelulusan',
  'py-04-03': 'Analisis Harga Saham Turun (abs & round)',
  'py-04-04': 'Hitung Dus Penuh & Sisa Barang',
  'py-05-01': 'Baca & Cetak Kota Tujuan',
  'py-05-02': 'Hitung Total Belanja dari Input',
  'py-05-03': 'Cek Status Kelulusan dari Input',
  'py-05-04': 'Rata-rata Nilai Desimal dari Input',
  'py-06-01': 'Cek Kategori Stok Menipis',
  'py-06-02': 'Predikat Nilai Bertingkat',
  'py-06-03': 'Hitung Potongan Belanja Bertingkat',
  'py-06-04': 'Validasi Nilai & Syarat Kehadiran',
  'py-07-01': 'Mengakses Elemen Pertama List',
  'py-07-02': 'Menghitung Panjang List',
  'py-07-03': 'Menambah Data ke List',
  'py-07-04': 'Ringkasan Nilai & Cek Keanggotaan List',
  'py-08-01': 'Menjumlahkan Isi List dengan Loop',
  'py-08-02': 'Menghitung Nilai Lulus',
  'py-08-03': 'Perulangan while',
  'py-08-04': 'Mencetak Tiap Elemen List',
  'py-09-01': 'Membuat Dictionary Profil',
  'py-09-02': 'Nilai Unik Terurut dengan Set',
  'py-09-03': 'Menyimpan Koordinat Tuple',
  'py-09-04': 'Mutasi Dictionary & Ekstrak Keys/Values/Items',
  'py-10-01': 'Fungsi Hitung Total Harga',
  'py-10-02': 'Memanggil Fungsi Sapaan',
  'py-10-03': 'Fungsi Kategori Nilai',
  'py-11-01': 'Menangani Input Tidak Valid',
  'py-11-02': 'Menangani Pembagian Nol',
  'py-11-03': 'Validasi Konversi Integer Aman',
  'py-12-01': 'Pembulatan dengan Modul math',
  'py-12-02': 'Membaca Isi File Teks',
  'py-12-03': 'Menulis & Membaca Ulang File',
  'py-12-04': 'Menghitung Baris String Laporan',

  // SQL
  'sql-01-01': 'Memilih Kolom Tertentu',
  'sql-01-02': 'Filter Belanja Minimal',
  'sql-01-03': 'Urutkan Total Belanja',
  'sql-02-01': 'Filter Nilai Minimal',
  'sql-02-02': 'Filter Ganda dengan AND',
  'sql-02-03': 'Filter Pilihan dengan OR',
  'sql-03-01': 'Dua Harga Penutupan Tertinggi',
  'sql-03-02': 'Urutkan Transaksi Terbaru',
  'sql-03-03': 'Produk Paling Banyak Terjual',
  'sql-04-01': 'Jumlah & Rata-rata per Jurusan',
  'sql-04-02': 'Total Omzet Penjualan',
  'sql-04-03': 'Filter Grup dengan HAVING',
  'sql-04-04': 'Hitung Jumlah Baris dengan COUNT',
  'sql-05-01': 'Tambah Data dengan INSERT',
  'sql-05-02': 'Ubah Data dengan UPDATE',
  'sql-05-03': 'Hapus Data dengan DELETE',
  'sql-06-01': 'Membuat Tabel Saham',
  'sql-06-02': 'Buat Tabel & Isi Data',
  'sql-06-03': 'Tabel Nilai Mahasiswa',
  'sql-07-01': 'Tabel dengan Primary Key',
  'sql-07-02': 'Validasi Skor dengan CHECK',
  'sql-07-03': 'Relasi Tabel Foreign Key',
  'sql-08-01': 'Gabung Pesanan & Pelanggan',
  'sql-08-02': 'Semua Pelanggan dengan LEFT JOIN',
  'sql-08-03': 'Hitung Pesanan per Pelanggan',
  'sql-08-04': 'Gabung Mahasiswa & Jurusan',
  'sql-09-01': 'Nilai di Atas Rata-rata',
  'sql-09-02': 'Omzet Kota dengan CTE',
  'sql-09-03': 'Subquery Produk di Atas Rata-rata',
  'sql-10-01': 'Membuat Index Kolom Kota',
  'sql-10-02': 'Index Ticker & Hitung Data',
  'sql-10-03': 'Cek Rencana Query dengan EXPLAIN',
};

/** Return a concise 1-line display title for an exercise in syllabus lists. */
export function getExerciseTitle(exerciseId: string, fallbackInstruction?: string): string {
  const mapped = EXERCISE_TITLES[exerciseId];
  if (mapped) return mapped;
  if (!fallbackInstruction) return exerciseId;
  const firstLine = fallbackInstruction
    .trim()
    .split(/\r?\n/)[0]
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .trim();
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine;
}
