# Rencana Konten V1

Dokumen ini menjadi blueprint Tahap B. Belum ada bab yang ditulis di `src/content` dan belum ada CSV yang dibuat.

## Prinsip urutan

- Python bergerak dari output sederhana menuju pemrograman modular dan file I/O. Pelajar tanpa dasar dapat mengikuti bab 1–12 berurutan.
- SQL bergerak dari membaca data menuju perubahan skema, relasi, analisis lanjutan, lalu inspeksi performa.
- Setiap bab memiliki 1–4 latihan. ID latihan bersifat tetap setelah dipublikasikan.
- Semua contoh memakai data kecil bernuansa data science agar konsep tetap konkret.
- Materi ditulis sendiri dalam Bahasa Indonesia; istilah teknis seperti `list`, `loop`, `JOIN`, dan `index` tetap dalam English.

## Dataset bersama

Usulan lokasi: `public/datasets/`. File belum dibuat pada tahap ini. Semua dataset sengaja kecil agar mudah dipahami dan cepat dimuat di browser.

### `nilai_mahasiswa.csv`

Kolom: `mahasiswa_id` (integer), `nama` (text), `jurusan` (text), `semester` (integer), `nilai_akhir` (integer), `status` (text).

| mahasiswa_id | nama | jurusan | semester | nilai_akhir | status |
|---:|---|---|---:|---:|---|
| 1 | Alya | Informatika | 2 | 88 | lulus |
| 2 | Bima | Statistika | 2 | 72 | lulus |
| 3 | Citra | Informatika | 4 | 64 | remedial |
| 4 | Deni | Sains Data | 1 | 91 | lulus |
| 5 | Eka | Statistika | 4 | 57 | remedial |

Pemakaian utama: variabel, kondisi kelulusan, agregasi nilai, filter SQL, dan contoh validasi data.

### `harga_saham.csv`

Kolom: `tanggal` (date), `ticker` (text), `harga_buka` (numeric), `harga_tutup` (numeric), `volume` (integer).

| tanggal | ticker | harga_buka | harga_tutup | volume |
|---|---|---:|---:|---:|
| 2025-01-02 | DATA | 102.50 | 105.00 | 1200 |
| 2025-01-03 | DATA | 105.00 | 103.50 | 980 |
| 2025-01-06 | DATA | 103.50 | 108.25 | 1500 |
| 2025-01-07 | DATA | 108.25 | 107.00 | 1100 |
| 2025-01-08 | DATA | 107.00 | 109.75 | 1730 |

Pemakaian utama: operasi numerik, perbandingan naik-turun, `list`, `loop`, urutan SQL, dan agregasi volume.

### `penjualan.csv`

Kolom: `transaksi_id` (integer), `tanggal` (date), `produk` (text), `kategori` (text), `jumlah` (integer), `harga_satuan` (integer), `kota` (text).

| transaksi_id | tanggal | produk | kategori | jumlah | harga_satuan | kota |
|---:|---|---|---|---:|---:|---|
| 1 | 2025-02-01 | Notebook | Alat tulis | 3 | 25000 | Bandung |
| 2 | 2025-02-01 | Mouse | Elektronik | 2 | 85000 | Jakarta |
| 3 | 2025-02-02 | Pulpen | Alat tulis | 10 | 5000 | Bandung |
| 4 | 2025-02-03 | Keyboard | Elektronik | 1 | 175000 | Surabaya |
| 5 | 2025-02-03 | Notebook | Alat tulis | 4 | 25000 | Jakarta |

Pemakaian utama: total transaksi, perulangan, fungsi, dictionary, `GROUP BY`, `JOIN`, dan CTE.

### `pelanggan.csv`

Kolom: `pelanggan_id` (integer), `nama` (text), `kota` (text), `bergabung` (date), `segmen` (text).

| pelanggan_id | nama | kota | bergabung | segmen |
|---:|---|---|---|---|
| 1 | Alya | Bandung | 2024-01-10 | mahasiswa |
| 2 | Bima | Jakarta | 2024-02-14 | umum |
| 3 | Citra | Bandung | 2024-03-02 | mahasiswa |
| 4 | Deni | Surabaya | 2024-04-18 | bisnis |
| 5 | Eka | Jakarta | 2024-05-21 | umum |

Pemakaian utama: input pencarian pelanggan, dictionary lookup, dan relasi pelanggan–penjualan untuk latihan `JOIN`.

## Rencana bab Python Fondasi

| No. | Slug | Judul | Tujuan belajar | Latihan (ID — jenis check) | Dataset atau tema contoh | Prasyarat |
|---:|---|---|---|---|---|---|
| 1 | `hello-world` | Hello World dan `print()` | Pelajar dapat menjalankan program Python pertama dan menampilkan teks dengan `print()`. Pelajar mengenali keluaran program sebagai cara memeriksa hasil. | `py-01-01` — stdout; `py-01-02` — stdout; `py-01-03` — custom | Sapaan pelajar dan nilai minimum kelulusan | Tidak ada |
| 2 | `variabel` | Variabel | Pelajar dapat menyimpan data dalam variabel dan memperbarui nilainya. Pelajar memakai nama variabel yang jelas untuk menyatakan konteks data. | `py-02-01` — variable; `py-02-02` — stdout; `py-02-03` — custom | Nama mahasiswa, jurusan, dan nilai dari `nilai_mahasiswa.csv` | Bab 1 |
| 3 | `tipe-data-string` | Tipe data dan string | Pelajar dapat membedakan `int`, `float`, `str`, dan `bool`, serta menggabungkan dan memformat string. Pelajar dapat memeriksa tipe dengan `type()`. | `py-03-01` — variable; `py-03-02` — stdout; `py-03-03` — custom | Ticker saham, harga penutupan, dan label status | Bab 2 |
| 4 | `operator` | Operator | Pelajar dapat memakai operator aritmetika, perbandingan, dan logika untuk menghitung serta membandingkan data. Pelajar memahami prioritas operasi melalui tanda kurung. | `py-04-01` — variable; `py-04-02` — stdout; `py-04-03` — custom | Nilai akhir, perubahan harga saham, dan total harga penjualan | Bab 3 |
| 5 | `input-pengguna` | Input pengguna | Pelajar dapat membaca `input()`, mengubah input teks menjadi angka, dan menghasilkan respons berdasarkan masukan. Pelajar memahami bahwa `input()` selalu menghasilkan string sebelum dikonversi. | `py-05-01` — stdout; `py-05-02` — variable; `py-05-03` — custom | Input nilai mahasiswa dan jumlah barang belanja | Bab 4 |
| 6 | `kondisional` | Kondisional (`if/elif/else`) | Pelajar dapat memilih jalur program berdasarkan kondisi tunggal dan majemuk. Pelajar menerjemahkan aturan bisnis sederhana menjadi kondisi yang teruji. | `py-06-01` — stdout; `py-06-02` — variable; `py-06-03` — custom | Status lulus/remedial dan klasifikasi perubahan harga saham | Bab 5 |
| 7 | `list` | List | Pelajar dapat menyimpan kumpulan nilai dalam `list`, mengakses indeks, mengubah elemen, dan menghitung panjangnya. Pelajar memahami indeks mulai dari nol. | `py-07-01` — variable; `py-07-02` — stdout; `py-07-03` — custom | Daftar nilai mahasiswa dan harga penutupan saham | Bab 6 |
| 8 | `loop` | Loop (`for`, `while`) | Pelajar dapat mengulang pekerjaan atas kumpulan data dengan `for` dan mengulang selama kondisi terpenuhi dengan `while`. Pelajar menggunakan akumulator untuk total dan ringkasan sederhana. | `py-08-01` — stdout; `py-08-02` — variable; `py-08-03` — custom; `py-08-04` — stdout | Total penjualan, filter nilai lulus, dan pembacaan harga saham | Bab 7 |
| 9 | `dictionary-tuple-set` | Dictionary, tuple, set | Pelajar dapat memilih `dictionary` untuk pasangan kunci-nilai, `tuple` untuk data tetap, dan `set` untuk nilai unik. Pelajar mengakses data dan menghindari duplikasi dengan struktur yang sesuai. | `py-09-01` — variable; `py-09-02` — stdout; `py-09-03` — custom | Profil mahasiswa, koordinat ringkasan transaksi, dan kota unik pelanggan | Bab 8 |
| 10 | `fungsi` | Fungsi | Pelajar dapat memecah program menjadi fungsi dengan parameter dan `return`. Pelajar memahami perbedaan nilai yang dikembalikan dan nilai yang hanya dicetak. | `py-10-01` — variable; `py-10-02` — stdout; `py-10-03` — custom | Fungsi hitung total transaksi dan fungsi kategori nilai | Bab 9 |
| 11 | `penanganan-error` | Penanganan error (`try/except`) | Pelajar dapat menangani input tidak valid tanpa menghentikan seluruh program. Pelajar membedakan error yang layak ditangani dari hasil yang valid. | `py-11-01` — stdout; `py-11-02` — variable; `py-11-03` — custom | Konversi nilai, pembagian statistik, dan harga dengan data kosong | Bab 10 |
| 12 | `modul-file-io` | Modul dan file I/O | Pelajar dapat memakai modul standard library dan membaca/menulis file teks sederhana. Pelajar menggabungkan fungsi, error handling, dan data tabular kecil menjadi alur akhir. | `py-12-01` — variable; `py-12-02` — stdout; `py-12-03` — custom; `py-12-04` — stdout | Membaca ringkasan `penjualan.csv` atau teks laporan nilai; pada runner browser gunakan fixture teks yang disediakan latihan | Bab 11 |

## Rencana bab SQL / PostgreSQL

| No. | Slug | Judul | Tujuan belajar | Latihan (ID — jenis check) | Dataset atau tema contoh | Prasyarat |
|---:|---|---|---|---|---|---|
| 1 | `select-dasar` | `SELECT` dasar | Pelajar dapat memilih kolom dan baris dari satu tabel. Pelajar memahami hubungan `SELECT` dan `FROM` melalui data pelanggan serta penjualan. | `sql-01-01` — query; `sql-01-02` — query; `sql-01-03` — query | `pelanggan.csv` dan tabel pelanggan; contoh nilai belanja | Tidak ada |
| 2 | `where-operator` | `WHERE` dan operator | Pelajar dapat menyaring data dengan operator perbandingan, `AND`, `OR`, `IN`, dan `IS NULL`. Pelajar menulis kondisi yang eksplisit dan dapat diuji. | `sql-02-01` — query; `sql-02-02` — query; `sql-02-03` — query | `nilai_mahasiswa.csv` dan `harga_saham.csv` | Bab 1 |
| 3 | `order-by-limit` | `ORDER BY` dan `LIMIT` | Pelajar dapat mengurutkan hasil naik atau turun dan membatasi jumlah baris. Pelajar menggunakan pengurutan untuk menemukan nilai tertinggi atau transaksi terbaru. | `sql-03-01` — query; `sql-03-02` — query; `sql-03-03` — query | Harga penutupan saham dan penjualan terbesar | Bab 2 |
| 4 | `agregasi` | Agregasi: `COUNT`, `SUM`, `AVG`, `GROUP BY`, `HAVING` | Pelajar dapat meringkas banyak baris dengan fungsi agregasi. Pelajar mengelompokkan hasil dan menyaring grup dengan `HAVING`. | `sql-04-01` — query; `sql-04-02` — query; `sql-04-03` — query; `sql-04-04` — query | Rata-rata nilai per jurusan dan omzet per kota/kategori | Bab 3 |
| 5 | `perubahan-data` | `INSERT`, `UPDATE`, `DELETE` | Pelajar dapat menambah, memperbarui, dan menghapus baris secara terarah. Pelajar memahami pentingnya `WHERE` pada operasi yang mengubah data. | `sql-05-01` — query; `sql-05-02` — query; `sql-05-03` — query | Data pelanggan dan koreksi status mahasiswa | Bab 4 |
| 6 | `create-table-tipe-data` | `CREATE TABLE` dan tipe data | Pelajar dapat membuat tabel dengan tipe data PostgreSQL yang sesuai. Pelajar memilih tipe untuk teks, bilangan, tanggal, dan nilai uang sederhana. | `sql-06-01` — query; `sql-06-02` — query; `sql-06-03` — query | Tabel transaksi dan tabel harga saham | Bab 5 |
| 7 | `constraint-relasi` | Constraint, primary key, foreign key | Pelajar dapat melindungi kualitas data dengan `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `CHECK`, dan `FOREIGN KEY`. Pelajar melihat bagaimana constraint menolak data yang tidak valid. | `sql-07-01` — query; `sql-07-02` — query; `sql-07-03` — query | Relasi pelanggan–pesanan dan validasi nilai mahasiswa | Bab 6 |
| 8 | `join` | `JOIN` | Pelajar dapat menggabungkan tabel berdasarkan kunci yang berhubungan. Pelajar membedakan `INNER JOIN` dan `LEFT JOIN` saat mencari transaksi dan pelanggan yang belum bertransaksi. | `sql-08-01` — query; `sql-08-02` — query; `sql-08-03` — query; `sql-08-04` — query | `pelanggan.csv` dengan transaksi penjualan dan ringkasan jurusan | Bab 7 |
| 9 | `subquery-cte` | Subquery dan CTE | Pelajar dapat memakai subquery untuk membandingkan baris dengan hasil agregasi. Pelajar memakai CTE agar analisis bertahap lebih mudah dibaca dan diuji. | `sql-09-01` — query; `sql-09-02` — query; `sql-09-03` — query | Mahasiswa di atas rata-rata dan omzet harian | Bab 4 dan Bab 8 |
| 10 | `index-explain` | Index dan `EXPLAIN` | Pelajar dapat membuat index pada kolom yang sering dipakai untuk pencarian dan membaca rencana query dasar dengan `EXPLAIN`. Pelajar memahami bahwa index membantu pola akses tertentu, bukan semua query. | `sql-10-01` — query; `sql-10-02` — query; `sql-10-03` — query | Filter transaksi berdasarkan tanggal/kota dan pencarian ticker saham | Bab 2, Bab 3, dan Bab 8 |

## Aturan implementasi Tahap B

- Satu bab menjadi satu file MDX dengan frontmatter yang mengikuti schema yang sudah ada.
- `exercise.id` memakai ID di tabel ini tanpa perubahan, misalnya `py-06-01` atau `sql-08-02`.
- `datasets` hanya menyebut nama file relatif di `public/datasets` setelah CSV dibuat.
- String frontmatter yang berisi `:` harus diapit tanda kutip.
- Kode multi-baris pada `starter`, `solution`, `setupSql`, atau `check.code` memakai YAML block scalar (`|`), bukan string satu baris dengan escape newline.
- Setiap latihan memiliki `instruction`, `starter`, `check`, dan `solution`; `setupSql` hanya untuk latihan SQL.
- `query` memeriksa `expectedColumns` dan `expectedRows`; gunakan `ordered: true` hanya saat urutan memang bagian dari tujuan latihan.
- Sebelum commit materi, jalankan `npm run verify-content` untuk seluruh solusi dan periksa lint/typecheck yang tersedia.

## Batas Tahap A

Tahap ini hanya menghasilkan dokumen rencana. Tidak membuat `public/datasets/*.csv`, tidak membuat file di `src/content`, dan tidak mengubah kode aplikasi.
