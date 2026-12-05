export type PlaygroundLanguage = 'python' | 'sql';

export interface PlaygroundPreset {
  id: string;
  language: PlaygroundLanguage;
  title: string;
  description: string;
  code: string;
  stdin?: string;
  setupSql?: string;
}

export const PYTHON_STARTER =
  '# Tulis kode Python di sini, atau pilih contoh di panel kiri.\nprint("Halo, CodeHollow!")\n';

export const SQL_STARTER =
  '-- Tulis query SQL di sini, atau pilih contoh di panel kiri.\n-- Tabel tersedia: mahasiswa (nama, jurusan, nilai_akhir, status)\nSELECT nama, jurusan, nilai_akhir\nFROM mahasiswa;\n';

export const SQL_PLAYGROUND_SETUP = `
CREATE TABLE mahasiswa (
  mahasiswa_id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL,
  jurusan TEXT NOT NULL,
  nilai_akhir INTEGER NOT NULL,
  status TEXT NOT NULL
);
INSERT INTO mahasiswa VALUES
  (1, 'Alya', 'Informatika', 88, 'lulus'),
  (2, 'Bima', 'Statistika', 72, 'lulus'),
  (3, 'Citra', 'Informatika', 64, 'remedial'),
  (4, 'Deni', 'Sains Data', 91, 'lulus'),
  (5, 'Eka', 'Statistika', 57, 'remedial');
`.trim();

export const PLAYGROUND_PRESETS: PlaygroundPreset[] = [
  {
    id: 'py-print',
    language: 'python',
    title: 'print',
    description: 'Menampilkan teks dan hasil perhitungan ke Terminal.',
    code: 'print("Halo, CodeHollow!")\nprint("Rata-rata:", (88 + 72) / 2)\n',
  },
  {
    id: 'py-variabel',
    language: 'python',
    title: 'variabel',
    description: 'Menyimpan data mahasiswa ke variabel lalu menampilkannya.',
    code: 'nama = "Alya"\njurusan = "Informatika"\nnilai = 88\nprint(f"{nama} ({jurusan}): {nilai}")\n',
  },
  {
    id: 'py-input',
    language: 'python',
    title: 'input',
    description: 'Membaca masukan dari kotak stdin lalu memproses angkanya.',
    code: 'nama = input()\nnilai = int(input())\nprint(f"Halo, {nama}! Nilaimu: {nilai}")\n',
    stdin: 'Rani\n85',
  },
  {
    id: 'py-if',
    language: 'python',
    title: 'if',
    description: 'Menentukan status kelulusan dengan if/elif/else.',
    code: 'nilai = 76\nif nilai >= 85:\n    status = "sangat baik"\nelif nilai >= 70:\n    status = "lulus"\nelse:\n    status = "remedial"\nprint(status)\n',
  },
  {
    id: 'py-loop',
    language: 'python',
    title: 'loop',
    description: 'Menjumlahkan daftar transaksi dengan perulangan for.',
    code: 'transaksi = [75000, 170000, 50000]\ntotal = 0\nfor nominal in transaksi:\n    total += nominal\nprint("Total:", total)\n',
  },
  {
    id: 'py-timeout',
    language: 'python',
    title: 'timeout',
    description: 'Menguji penghentian loop tanpa henti oleh batas waktu 10 detik atau Stop.',
    code: 'while True:\n    pass\n',
  },
  {
    id: 'sql-select',
    language: 'sql',
    title: 'SELECT tabel contoh',
    description: 'Menampilkan seluruh data mahasiswa dari tabel bawaan.',
    code: 'SELECT mahasiswa_id, nama, jurusan, nilai_akhir, status\nFROM mahasiswa;\n',
    setupSql: SQL_PLAYGROUND_SETUP,
  },
  {
    id: 'sql-filter',
    language: 'sql',
    title: 'WHERE & ORDER BY',
    description: 'Menyaring mahasiswa yang lulus dan mengurutkan nilai tertinggi.',
    code: "SELECT nama, jurusan, nilai_akhir\nFROM mahasiswa\nWHERE status = 'lulus'\nORDER BY nilai_akhir DESC;\n",
    setupSql: SQL_PLAYGROUND_SETUP,
  },
  {
    id: 'sql-groupby',
    language: 'sql',
    title: 'GROUP BY agregasi',
    description: 'Menghitung jumlah dan rata-rata nilai per jurusan.',
    code: 'SELECT jurusan, COUNT(*) AS jumlah, ROUND(AVG(nilai_akhir), 1) AS rata_rata\nFROM mahasiswa\nGROUP BY jurusan\nORDER BY rata_rata DESC;\n',
    setupSql: SQL_PLAYGROUND_SETUP,
  },
];
