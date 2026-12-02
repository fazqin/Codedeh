# Laporan Audit Konten Pembelajaran — Codingdeh!

## 1. Ringkasan Eksekutif

- **Vonis Python Fondasi (12 bab, 38 latihan):** **Perlu perbaikan sebelum dipakai** — ditemukan **6 Blocker** (validasi tidak memeriksa tipe/variabel lengkap, kontradiksi instruksi, dan ketiadaan panel/informasi `stdin` pada latihan `input()`), serta materi bab 8–11 tanpa contoh kode.
- **Vonis SQL / PostgreSQL (10 bab, 32 latihan):** **Perlu perbaikan sebelum dipakai** — ditemukan **8 Blocker** (instruksi ambigu menolak query valid, data uji gagal membedakan `AND`/`OR` dan `UPDATE` tanpa `WHERE`, `CREATE TABLE` tidak cek tipe/urutan, dan `EXPLAIN` murni ditolak), serta bab 2–10 tanpa contoh kode.
- **Total temuan unik:** **32 temuan** (**14 Blocker**, **12 Major**, **5 Minor**, **1 Nit**).
- **3 Risiko Terbesar:**
  1. **Materi terlalu dangkal untuk belajar mandiri:** 13 dari 22 bab tidak memiliki contoh kode sama sekali (18–44 kata/bab), sehingga pemula tanpa pengajar dipaksa menebak dari hint atau gagal 3× untuk melihat solusi.
  2. **Ketidakcocokan instruksi vs validator (`Dimensi C & D`):** 15 dari 70 latihan menolak jawaban alternatif yang sah menurut instruksi, dan 7 latihan meloloskan jawaban yang salah (termasuk tidak mengonversi `input()` ke `int`, memakai `OR` alih-alih `AND`, dan `UPDATE` tanpa `WHERE`).
  3. **Celah pengalaman runtime (`Dimensi E & I`):** halaman latihan (`Exercise.tsx`) tidak punya panel/tampilan `stdin` untuk `input()`, serta merender 44 instruksi dan 65 hint dengan backtick Markdown mentah.

## 2. Tabel per Bab

> Catatan hitungan temuan per bab: temuan lintas bab (`A-15`, `A-16`, `A-17`, `A-24`, `A-30`, `A-32`) ikut dihitung pada setiap bab yang terdampak agar kesiapan tiap bab terlihat utuh, sedangkan total temuan unik di Ringkasan Eksekutif tetap 32.

| Kursus | Bab | Judul | Kata Materi | Konsep Baru | Latihan | Est. Waktu (mnt) | Kesiapan (1–5) | Blocker | Major | Minor | Nit |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Python | 1 | Hello World dan `print()` | 41 | 3 | 3 | 12 | 2 | 1 | 4 | 0 | 1 |
| Python | 2 | Variabel | 28 | 2 | 3 | 10 | 2 | 1 | 4 | 0 | 0 |
| Python | 3 | Tipe data dan string | 31 | 5 | 3 | 12 | 2 | 1 | 4 | 0 | 0 |
| Python | 4 | Operator | 29 | 4 | 3 | 12 | 2 | 0 | 5 | 0 | 0 |
| Python | 5 | Input pengguna | 25 | 2 | 3 | 15 | 1 | 2 | 5 | 0 | 0 |
| Python | 6 | Kondisional (`if/elif/else`) | 31 | 3 | 3 | 15 | 2 | 0 | 5 | 0 | 1 |
| Python | 7 | List | 29 | 4 | 3 | 12 | 3 | 0 | 4 | 0 | 0 |
| Python | 8 | Loop (`for`, `while`) | 21 | 3 | 4 | 20 | 2 | 0 | 4 | 0 | 1 |
| Python | 9 | Dictionary, tuple, set | 18 | 4 | 3 | 18 | 2 | 0 | 4 | 0 | 0 |
| Python | 10 | Fungsi | 18 | 3 | 3 | 18 | 2 | 0 | 5 | 0 | 1 |
| Python | 11 | Penanganan error (`try/except`) | 23 | 3 | 3 | 15 | 1 | 1 | 5 | 0 | 1 |
| Python | 12 | Modul dan file I/O | 37 | 4 | 4 | 20 | 2 | 0 | 5 | 0 | 0 |
| SQL | 1 | `SELECT` dasar | 44 | 4 | 3 | 12 | 2 | 1 | 3 | 1 | 0 |
| SQL | 2 | `WHERE` dan operator | 20 | 4 | 3 | 15 | 2 | 1 | 2 | 1 | 0 |
| SQL | 3 | `ORDER BY` dan `LIMIT` | 20 | 3 | 3 | 10 | 3 | 0 | 1 | 1 | 0 |
| SQL | 4 | Agregasi | 19 | 5 | 4 | 20 | 3 | 0 | 1 | 3 | 1 |
| SQL | 5 | `INSERT`, `UPDATE`, `DELETE` | 22 | 3 | 3 | 15 | 1 | 1 | 2 | 2 | 1 |
| SQL | 6 | `CREATE TABLE` dan tipe data | 28 | 4 | 3 | 18 | 1 | 2 | 2 | 1 | 0 |
| SQL | 7 | Constraint, primary key, foreign key | 24 | 4 | 3 | 18 | 1 | 1 | 3 | 0 | 1 |
| SQL | 8 | `JOIN` | 21 | 3 | 4 | 20 | 3 | 0 | 1 | 2 | 0 |
| SQL | 9 | Subquery dan CTE | 24 | 2 | 3 | 18 | 3 | 0 | 1 | 1 | 0 |
| SQL | 10 | Index dan `EXPLAIN` | 29 | 2 | 3 | 18 | 1 | 2 | 2 | 1 | 0 |

## 3. Daftar Temuan

| ID | File & Baris | Latihan | Dimensi | Keparahan | Masalah | Bukti | Saran Perbaikan Konkret |
|---|---|---|---|---|---|---|---|
| A-01 | `src/content/courses/python/01-hello-world.mdx:18-26` | `py-01-02` | C, D | **Blocker** | Instruksi meminta nama panggilan pelajar sendiri, namun check mengunci nama harus `"Rani"`. | `instruction: Simpan nama panggilanmu ke variabel nama, lalu cetak sapaan.` vs `expected: "Halo, Rani!"`. Uji alt2 (`nama = "Budi"`) ditolak: `actual="Halo, Budi!"`. | Ubah instruksi menjadi `"Simpan 'Rani' ke variabel nama, lalu cetak 'Halo, Rani!'."` atau ubah check ke `custom` yang menerima `nama` non-kosong dan `stdout == f"Halo, {nama}!"`. |
| A-02 | `src/content/courses/python/02-variabel.mdx:8-15` | `py-02-01` | D | **Blocker** | Check hanya memeriksa variabel `nilai`, tidak pernah memeriksa variabel `nama`. | `check: { type: variable, name: nilai, expected: 88 }`. Uji wrong (`nama = ""\nnilai = 88`) menghasilkan `"Jawaban benar."`. | Ganti check menjadi `type: custom` dengan `code: 'nama == "Alya" and nilai == 88'` (dengan pesan tuple jika salah satu belum tepat). |
| A-03 | `src/content/courses/python/03-tipe-data-string.mdx:8-16` | `py-03-01` | D, E | **Blocker** | Instruksi meminta tipe `float`, tetapi check `variable` menerima `int` (`105`) dan `str` (`"105.0"`). | `instruction: Simpan harga penutupan 105.0 sebagai float di variabel harga.` vs `validator.ts:20,35-40`. Uji wrong (`harga = 105`) lulus sebagai `"Jawaban benar."`. | Ubah check menjadi `type: custom` dengan `code: 'isinstance(harga, float) and harga == 105.0'`. |
| A-04 | `src/content/courses/python/05-input-pengguna.mdx:8,20,31` (`src/components/Exercise.tsx:108-135,198-218`) | `py-05-01`, `py-05-02`, `py-05-03` | C, E | **Blocker** | Instruksi memakai istilah teknis `"stdin"` tanpa penjelasan, dan UI latihan `Exercise.tsx` tidak menampilkan nilai `stdin` maupun menyediakan panel input `stdin` (hanya ada di `Playground.tsx:47-48`). Pemanggilan `input()` kedua langsung memicu error `"Input habis. Tambahkan baris di panel stdin."` yang merujuk panel yang tidak ada. | `05-input-pengguna.mdx:8` (`Baca nama dari stdin...`); `Exercise.tsx` tidak merender `exercise.stdin` ataupun textarea stdin. | Tampilkan nilai `stdin` aktif (dan/atau sediakan panel stdin) di komponen latihan, jelaskan mekanisme simulasi input di materi bab 5, dan ganti kata `"stdin"` di instruksi. |
| A-05 | `src/content/courses/python/05-input-pengguna.mdx:20-29` | `py-05-02` | D | **Blocker** | Tujuan utama latihan adalah konversi string ke `int`, namun check `variable` meloloskan `jumlah = input()` yang masih bertipe `str` (`"4"`). | `check: { type: variable, name: jumlah, expected: 4 }`. Uji wrong (`jumlah = input()`) lulus sebagai `"Jawaban benar."` karena `numericValue("4") === 4`. | Ubah check menjadi `type: custom` dengan `code: 'isinstance(jumlah, int) and not isinstance(jumlah, bool) and jumlah == 4'`. |
| A-06 | `src/content/courses/python/11-penanganan-error.mdx:24-39` | `py-11-02` | C, D | **Blocker** | Instruksi tidak menyebut teks persis `"tidak bisa dibagi nol"` yang diwajibkan oleh check. | `instruction: Tangani pembagian dengan nol dan simpan pesan error di pesan.` dan hint `Tangkap ZeroDivisionError.` vs `expected: "tidak bisa dibagi nol"`. Uji alt2 (`pesan = str(e)`) ditolak: `actual="'division by zero'"`. | Sebutkan string persis yang wajib disimpan pada instruksi: `"simpan teks 'tidak bisa dibagi nol' ke variabel pesan"`. |
| A-07 | `src/content/courses/sql/01-select-dasar.mdx:34-90` | `sql-01-02`, `sql-01-03` | C, D | **Blocker** | Instruksi tidak menyebutkan kolom yang harus dipilih, tetapi check mengunci `[nama, total_belanja]` sehingga `SELECT *` ditolak. | `sql-01-02`: `Cari pelanggan dengan total belanja minimal 100000.` Uji alt1 (`SELECT * FROM pelanggan ...`) ditolak di kedua latihan. | Tulis kolom yang diharapkan secara eksplisit di instruksi: `"Tampilkan nama dan total_belanja pelanggan..."`. |
| A-08 | `src/content/courses/sql/02-where-operator.mdx:29-45` | `sql-02-02` | D | **Blocker** | Data fixture `saham` tidak memuat baris yang memenuhi hanya satu syarat, sehingga `OR` menghasilkan hasil sama persis dengan `AND` dan lulus. | `setupSql` baris 33: `(105.00, 1200)`, `(103.50, 980)`, `(108.25, 1500)`. Uji wrong (`WHERE volume > 1000 OR harga_tutup > 104`) menghasilkan `"Jawaban benar."`. | Tambahkan baris pengecoh di `setupSql`, mis. `('DATA', 102.00, 1300)` dan `('DATA', 106.00, 800)`. |
| A-09 | `src/content/courses/sql/05-perubahan-data.mdx:27-41` | `sql-05-02` | C, D | **Blocker** | Instruksi hanya meminta mengubah status Citra tanpa meminta `SELECT` maupun membatasi baris; menampilkan semua mahasiswa ditolak, sedangkan `UPDATE` tanpa `WHERE` justru lulus karena Alya sudah `'lulus'` dan tidak ada baris `'remedial'` lain. | Uji alt2 (`SELECT nama, status FROM mahasiswa;`) ditolak; uji wrong (`UPDATE mahasiswa SET status = 'lulus'; SELECT ... WHERE nama = 'Citra';`) diterima. | Tambah baris `('Deni', 'remedial')` di `setupSql`, perbarui instruksi agar meminta menampilkan semua baris terurut, dan periksa seluruh tabel. |
| A-10 | `src/content/courses/sql/06-create-table-tipe-data.mdx:8-25` | `sql-06-01` | D | **Blocker** | Check tidak menyertakan `ordered: true` walau starter memakai `ORDER BY ordinal_position`, dan tidak memeriksa `data_type`. Urutan kolom salah maupun tipe data salah ikut lulus. | Baris 14–20 tanpa `ordered: true` dan hanya `SELECT column_name`. Uji wrong (`ticker TEXT, harga NUMERIC, tanggal DATE`) diterima sebagai `"Jawaban benar."`. | Ubah query starter/check untuk memilih `column_name, data_type` dan tambahkan `ordered: true` pada `check`. |
| A-11 | `src/content/courses/sql/06-create-table-tipe-data.mdx:27-45` | `sql-06-02` | C, D | **Blocker** | Instruksi tidak menyebut produk/jumlah yang harus dimasukkan (`Notebook`, `3`) maupun perintah `SELECT`; transaksi valid lain ditolak. | Baris 27 (`Buat tabel transaksi dan masukkan satu transaksi.`) vs `expectedRows: [[Notebook, 3]]`. Uji alt2 (`Pulpen`, `5`) ditolak. | Sebutkan data persis (`id=1`, `produk='Notebook'`, `jumlah=3`) dan minta menampilkan kolom `produk` dan `jumlah` di instruksi. |
| A-12 | `src/content/courses/sql/07-constraint-relasi.mdx:8-64` | `sql-07-01`, `sql-07-02`, `sql-07-03` | C, D | **Blocker** | Ketiga latihan mengunci nilai `INSERT` spesifik (`(1, 'Alya')`, `(1, 88)`, `(10, 1)`) yang tidak disebutkan di instruksi (`sql-07-01` bahkan tidak meminta `INSERT`; `sql-07-03` tidak menyebut `id = 10` di instruksi maupun hint). | Uji alt2 pada `sql-07-01` (`(1, 'Bima')`), `sql-07-02` (`(2, 75)`), dan `sql-07-03` (`(1, 1)`) seluruhnya ditolak. | Nyatakan data `INSERT` dan kolom `SELECT` secara eksplisit pada setiap instruksi, atau sediakan `INSERT` uji di starter. |
| A-13 | `src/content/courses/sql/10-index-explain.mdx:8-21` | `sql-10-01` | C, D | **Blocker** | Instruksi tidak menentukan nama index `idx_penjualan_kota`, namun check menolak nama index valid lainnya. | `expectedRows: [[idx_penjualan_kota]]`. Uji alt2 (`CREATE INDEX kota_idx ON penjualan (kota);`) ditolak. | Wajibkan nama `idx_penjualan_kota` secara eksplisit di instruksi, atau validasi definisi kolom index pada `pg_indexes.indexdef` (atau `indexname` tidak dikunci bebas). |
| A-14 | `src/content/courses/sql/10-index-explain.mdx:39-53` | `sql-10-03` | C, D, E | **Blocker** | Check memeriksa `SELECT 1 AS berhasil;` yang tidak ada di instruksi. Menjalankan `EXPLAIN` murni sesuai instruksi/starter ditolak, sedangkan menghapus `EXPLAIN` dan hanya menjalankan `SELECT 1 AS berhasil;` diloloskan. | Uji alt2 (`EXPLAIN SELECT ...`) ditolak (`actual.columns=["QUERY PLAN"]`); uji wrong (`SELECT 1 AS berhasil;`) diterima (`"Jawaban benar."`). | Hapus trik `SELECT 1 AS berhasil`; jelaskan keluaran `EXPLAIN` di PGlite (termasuk `Seq Scan` pada tabel kecil) dan validasi hasil `EXPLAIN` atau jadikan demonstrasi terpandu. |
| A-15 | Seluruh 22 file di `src/content/courses/**` | — | B, J | **Major** | Penjelasan materi terlalu ringkas (18–44 kata/bab) dan 13 bab tidak memiliki contoh kode sama sekali (Python bab 8–11; SQL bab 2–10). Pelajar pemula tanpa pengajar tidak mendapat sintaks dasar sebelum latihan. | Pengukuran `chapter-stats.ts`: rata-rata 27,2 kata/bab (Python) dan 24,1 kata/bab (SQL); `hasCodeBlock: false` pada 13 bab. | Lengkapi setiap bab dengan penjelasan konsep, sintaks baku, 1–2 contoh kode bernuansa data + contoh keluaran, dan catatan jebakan pemula (target ±150–300 kata/bab). |
| A-16 | 12 latihan `custom` di `src/content/courses/python/*.mdx` | `py-01-03` s.d. `py-12-03` (latihan ke-3 tiap bab) | C, D | **Major** | Seluruh check `custom` hanya mengembalikan boolean tanpa pesan tuple `(False, "pesan")`, padahal `python-runtime.ts:19-30` mendukungnya. Saat gagal, pelajar hanya melihat `Diharapkan: true` vs `Aktual: false`. | Semua 12 check `custom` berbentuk ekspresi tunggal; `validator.ts:148-150` selalu mengembalikan `"Pemeriksaan kustom belum lulus."` dengan `expected: true`. | Ubah check `custom` menjadi ekspresi tuple `(kondisi, "pesan spesifik tentang apa yang kurang")` atau gunakan `variable`/`stdout` jika hanya cek nilai tunggal. |
| A-17 | 44 `instruction` & 65 `hints` di `src/content/courses/**` | 36 Python + 8 SQL (`instruction`), 65 total (`hints`) | I | **Major** | Frontmatter `instruction` dan `hints` memakai backtick Markdown mentah (`` ` ``), padahal `src/components/Exercise.tsx:200,210` merendernya sebagai teks polos JSX (`<p>{exercise.instruction}</p>`, `<li>{hint}</li>`). | `chapter-stats.ts`: 44 latihan punya backtick di `instruction`, 65 di `hints` (mis. `py-01-01`: `"Cetak teks persis: `Halo, Codingdeh!`."`). | Hilangkan backtick mentah dari teks frontmatter (ganti dengan tanda kutip tunggal/biasa) atau dukung rendering inline code di `Exercise.tsx`. |
| A-18 | `src/content/courses/python/01-hello-world.mdx:18-36`, `02-variabel.mdx:51-55` | `py-01-02`, `py-01-03` | B | **Major** | Variabel (`py-01-02`, `py-01-03`), `f-string` (`py-01-02` hint & Bab 2), dan operator perbandingan `>=` (`py-01-03`) dipakai sebelum babnya masing-masing (Bab 2, Bab 3, Bab 4). | `01-hello-world.mdx:25` (`memakai f-string`), `:32` (`nilai >= 80`); `02-variabel.mdx:54` (`print(f"{nama}: {nilai}")`). | Batasi Bab 1 pada `print()` dan string sederhana, lalu kenalkan `f-string` sebelum dipakai di latihan Bab 2. |
| A-19 | `src/content/courses/python/04-operator.mdx:24-60` | `py-04-02`, `py-04-03` | B, J | **Major** | Solusi `py-04-02` memakai ternary expression `"naik" if tutup > buka else "turun"` (materi kondisional Bab 6 yang belum diajarkan). Materi Bab 4 juga tidak mencantumkan operator aritmetika (`+ - * / // % **`), perbandingan, logika (`and or not`), maupun prioritas `()`. | `04-operator.mdx:37` (`"naik" if tutup > buka else "turun"`); `:53-60` hanya 2 baris contoh tanpa daftar operator atau `()`. | Ganti `py-04-02` agar mencetak hasil perbandingan boolean (`tutup > buka`) atau selisih angka, dan lengkapi daftar operator + contoh tanda kurung di Bab 4. |
| A-20 | `src/content/courses/python/05-input-pengguna.mdx:8-18` | `py-05-01` | D, E | **Major** | Menulis prompt di `input("Masukkan nama: ")` (pola umum pemula dan dicontohkan di `Playground.tsx:5`) ikut tercetak ke `stdout` di Pyodide sehingga jawaban ditolak. | Uji alt2 (`nama = input("Masukkan nama: ")`) ditolak: `actual="Masukkan nama: Halo, Rani"` vs `expected="Halo, Rani"`. | Jelaskan secara eksplisit di Bab 5 agar memanggil `input()` tanpa argumen teks, dan jelaskan alasannya pada runner browser. |
| A-21 | `src/content/courses/python/06-kondisional.mdx:24-38,59-68` | `py-06-02` | A, F, H, B | **Major** | `py-06-02` memakai label janggal `"tinggi"` (seharusnya `"naik"` agar berpasangan dengan `"turun"` dan konsisten dengan `py-04-02`), data uji `105.0 -> 103.5` membuat cabang positif tidak pernah teruji, dan materi tidak menyertakan contoh `elif` meski judul bab menyebut `if/elif/else`. | `06-kondisional.mdx:24,38` (`arah = "tinggi" if tutup > buka else "turun"`); `:63-68` hanya contoh `if/else`. | Ubah `"tinggi"` menjadi `"naik"`, tambah contoh `if/elif/else` di materi, dan uji cabang positif juga. |
| A-22 | `src/content/courses/python/03-tipe-data-string.mdx`, `07-list.mdx`, `09-dictionary-tuple-set.mdx`, `10-fungsi.mdx` | `py-07-02`, `py-09-02`, `py-10-01`..`03` | B, J | **Major** | Fungsi/kata kunci dipakai di latihan atau hilang dari materi: `type()` tidak ada di Bab 3 (`content-plan.md:79`); `len()` & ubah elemen list absen di materi Bab 7 (`py-07-02`); `set()`, `sorted()`, `", ".join(...)` dipakai di `py-09-02` tanpa diajarkan (dan pemisah `", "` tak disebut di instruksi); `pass` dipakai di starter Bab 10 tanpa penjelasan. | `07-list.mdx:28,45-52`; `09-dictionary-tuple-set.mdx:21-30,42-44`; `10-fungsi.mdx:11,28,43`. | Tambahkan penjelasan & contoh untuk `type()`, indexing/ubah elemen/`len()`, `{}`/`()`/`set()`/`sorted()`/`.join()`, serta `def`/`return`/`pass` di bab terkait; perjelas format output di `py-09-02`. |
| A-23 | `src/content/courses/python/12-modul-file-io.mdx:22-69` | `py-12-02`, `py-12-03`, `py-12-04` | A, B, E, J | **Major** | Bab hanya memakai `StringIO` ("file virtual") tanpa mengajarkan `open()` / `with open(...)` standar Python, berisiko menyesatkan pemula (padahal Pyodide mendukung `open()` pada MEMFS). Selain itu, `splitlines()` di `py-12-04` belum diajarkan dan `py-12-04` tidak memakai modul maupun file I/O. | `12-modul-file-io.mdx:64` (`latihan memakai StringIO`); `:50-59` (`laporan.splitlines()`). | Ajarkan `with open(...)` terlebih dahulu dan posisikan `StringIO` sebagai simulasi stream memori (atau gunakan file MEMFS di Pyodide), serta jelaskan `import` dan `splitlines()`. |
| A-24 | `src/content/courses/python/` (`py-04-01`, `04-02`, `04-03`, `05-03`, `06-03`, `08-03`, `10-01`, `11-01`, `11-03`, `12-03`) | 10 latihan Python | D | **Major** | Check hanya memeriksa nilai variabel/output akhir tanpa memverifikasi logika atau fungsi (`py-10-03` hanya menguji input `91`, tidak menguji `< 85` atau batas `85`), sehingga jawaban *hardcode* langsung lulus. | Contoh: `10-fungsi.mdx:46-47` (`code: kategori == "tinggi"`); `08-loop.mdx:48` (`hitung == 3`). | Pada `py-10-01` dan `py-10-03`, panggil fungsi dengan beberapa input uji di dalam `custom`; perketat check untuk latihan logika kunci agar kasus batas ikut diuji. |
| A-25 | `src/content/courses/sql/01-select-dasar.mdx:34-90` | `sql-01-02`, `sql-01-03` | B | **Major** | Bab 1 (`SELECT dasar`) sudah menguji `WHERE` (`sql-01-02`) dan `ORDER BY ... DESC` (`sql-01-03`) sebelum Bab 2 (`WHERE`) dan Bab 3 (`ORDER BY`), padahal contoh kode Bab 1 hanya `SELECT nama, kota FROM pelanggan;`. | `01-select-dasar.mdx:58-60,87-89` vs contoh kode `:96-99`. | Jaga latihan Bab 1 pada `SELECT` kolom, `SELECT *`, dan alias `AS` (sesuai `content-plan.md:94`); serahkan `WHERE` dan `ORDER BY` ke Bab 2 dan 3. |
| A-26 | `src/content/courses/sql/02-where-operator.mdx` & `07-constraint-relasi.mdx` | — | J | **Major** | Topik wajib di `docs/content-plan.md` hilang total: `IS NULL` tidak ada di Bab 2 (`content-plan.md:95`), sedangkan `UNIQUE` dan contoh/uji penolakan data invalid oleh constraint tidak ada di Bab 7 (`content-plan.md:100`). | Tidak ada `IS NULL` di `02-where-operator.mdx` dan tidak ada `UNIQUE` di `07-constraint-relasi.mdx`. | Tambahkan materi, contoh, dan latihan `IS NULL` di Bab 2 serta `UNIQUE` + demonstrasi error constraint di Bab 7. |
| A-27 | `src/content/courses/sql/04-agregasi.mdx:26-40,61-73` | `sql-04-02`, `sql-04-04` | C, D | **Minor** | Instruksi `sql-04-02` dan `sql-04-04` tidak menyebut nama alias kolom (`omzet` / `hari`) yang dikunci oleh check; starter `sql-04-04` juga berisi filter jebakan `WHERE harga_tutup > 200` tanpa keterangan bahwa filter harus dihapus. | Uji alt2 (`AS total_omzet` pada `sql-04-02`, `AS jumlah_hari` pada `sql-04-04`) ditolak; baris 62: `WHERE harga_tutup > 200`. | Sebutkan nama alias kolom di instruksi dan bersihkan jebakan `WHERE` pada starter `sql-04-04` (atau nyatakan eksplisit di instruksi). |
| A-28 | `src/content/courses/sql/05-perubahan-data.mdx:8-25` | `sql-05-01` | C, D, E | **Minor** | Materi Bab 5 tidak menjelaskan bahwa runner SQL (`sql-runtime.ts:57-62`) hanya menampilkan hasil query terakhir yang mengembalikan baris (`lastRows`), sehingga `INSERT`/`UPDATE`/`DELETE` tanpa `SELECT` tampak kosong. `INSERT ... RETURNING` juga ditolak di `sql-05-01` karena hanya mengembalikan 1 baris baru. | Uji alt2 (`INSERT ... RETURNING id, nama, kota;`) ditolak: `actual.data=[[2,"Citra","Bandung"]]` vs `expected.data` 2 baris. | Tambahkan catatan singkat di materi Bab 5 agar selalu menutup latihan DML dengan `SELECT` sesuai permintaan instruksi. |
| A-29 | `src/content/courses/sql/06-create-table-tipe-data.mdx:47-55` | `sql-06-03` | C | **Minor** | Instruksi `"Buat tabel nilai dengan nilai integer dan tampilkan kolomnya."` ambigu (`"tampilkan kolomnya"` bisa ditafsirkan sebagai `information_schema.columns` seperti `sql-06-01`), dan nama kolom `mahasiswa`/`skor` tidak disebut di instruksi. | `06-create-table-tipe-data.mdx:47-55`: `expectedColumns: [mahasiswa, skor]`, `expectedRows: []`. | Ubah instruksi menjadi: `"Buat tabel nilai (kolom mahasiswa TEXT dan skor INTEGER), lalu jalankan SELECT mahasiswa, skor FROM nilai;."` |
| A-30 | `public/datasets/*.csv` vs `src/content/courses/sql/*.mdx` | — | H | **Minor** | Dataset CSV bersama di `public/datasets/` tidak pernah dirujuk di materi/latihan, dan skema tabel inline tidak konsisten antar-bab (`nilai_akhir` di `nilai_mahasiswa.csv` & Bab 2 menjadi `nilai` di Bab 4 & 9; `harga_satuan` di `penjualan.csv` & Bab 4 menjadi `harga` di Bab 9; ID Citra `3` di `pelanggan.csv`/Bab 1 menjadi `2` di Bab 5). | `public/datasets/nilai_mahasiswa.csv:1`, `penjualan.csv:1`, `pelanggan.csv:1` vs `sql/04-agregasi.mdx:11`, `05-perubahan-data.mdx:14`, `09-subquery-cte.mdx:11,32`. | Seragamkan nama kolom dan data antar-bab (`nilai_akhir`, `harga_satuan`, ID konsisten) dengan `public/datasets/*.csv`. |
| A-31 | `src/content/courses/sql/04-agregasi.mdx:22`, `08-join.mdx:64-67`, `10-index-explain.mdx:39-53` | `sql-04-01`, `sql-08-03`, `sql-10-03` | E | **Minor** | Perilaku PGlite/PostgreSQL tidak dijelaskan: `AVG(INTEGER)` tampil dengan banyak desimal di UI tabel (mis. `76.0000000000000000`), `EXPLAIN` pada tabel kecil menghasilkan `Seq Scan` dengan `cost=10000000000.00..10000000025.88`, dan Bab 8 tidak menjelaskan beda `COUNT(*)` vs `COUNT(kolom)` pada `LEFT JOIN`. | Output PGlite pada `sql-10-03`: `Seq Scan on penjualan (cost=10000000000.00..10000000025.88 rows=6 width=36)`. | Tambahkan catatan singkat mengenai perilaku `AVG()`, `COUNT(kolom)` pada `LEFT JOIN`, dan alasan `Seq Scan` di tabel kecil pada PGlite. |
| A-32 | `python/01`, `06`, `08`, `10`, `11` & `sql/04`, `05`, `07` | — | H, I, F | **Nit** | Judul frontmatter (`title`) berbeda tipis dengan heading H1 di isi MDX pada beberapa bab (mis. `Kondisional (if/elif/else)` vs `# Kondisional`, `Constraint, primary key, foreign key` vs `# Constraint dan relasi`), serta variasi penulisan kata kunci (`integer` vs `INTEGER`). | `python/06-kondisional.mdx:5,59`; `11-penanganan-error.mdx:5,60`; `sql/07-constraint-relasi.mdx:5,67`. | Samakan judul frontmatter dan heading H1 di seluruh 22 file MDX serta seragamkan kapitalisasi tipe data. |

## 4. 10 Prioritas Perbaikan Teratas

1. **Perluas materi seluruh 22 bab (`A-15`, `A-18`, `A-19`, `A-22`, `A-26`):** Tambahkan penjelasan sintaks, contoh kode + output di 13 bab yang masih kosong contoh kode, serta perbaiki urutan konsep Bab 1 & 4 Python dan Bab 1 SQL.
2. **Perbaiki latihan input Bab 5 Python (`A-04`, `A-05`, `A-20`):** Tampilkan/sediakan `stdin` di halaman latihan, ganti check `py-05-02` agar mewajibkan tipe `int` (bukan string `"4"`), dan beri panduan pemanggilan `input()` tanpa prompt teks.
3. **Perbaiki skema & validasi `sql-10-03` dan `sql-10-01` (`A-13`, `A-14`):** Hapus trik `SELECT 1 AS berhasil;` yang meloloskan jawaban tanpa `EXPLAIN`, dan perjelas nama index atau cara validasi di `sql-10-01`.
4. **Perbaiki validasi `sql-05-02` dan `sql-02-02` (`A-08`, `A-09`):** Tambah baris pengecoh di `setupSql` agar query tanpa `WHERE` pada `UPDATE` dan operator `OR` alih-alih `AND` tidak lagi lolos.
5. **Perketat check `sql-06-01` (`A-10`) dan perjelas instruksi `sql-06-02`, `sql-07-01..03` (`A-11`, `A-12`):** Tambahkan `ordered: true` dan cek `data_type` di `sql-06-01`, serta nyatakan nilai `INSERT` dan kolom `SELECT` secara eksplisit di instruksi.
6. **Perbaiki validasi tipe/variabel `py-02-01` dan `py-03-01` (`A-02`, `A-03`):** Pastikan `nama == "Alya"` ikut dicek di `py-02-01` dan `isinstance(harga, float)` dicek di `py-03-01`.
7. **Selesaikan ambiguitas instruksi `py-01-02`, `py-11-02`, `sql-01-02`, `sql-01-03` (`A-01`, `A-06`, `A-07`):** Samakan tuntutan instruksi dengan kriteria check (nama `"Rani"`, teks `"tidak bisa dibagi nol"`, dan kolom `[nama, total_belanja]`).
8. **Tambahkan pesan umpan balik pada 12 check `custom` Python (`A-16`) dan uji multi-kasus fungsi (`A-24`):** Ganti boolean polos menjadi tuple `(kondisi, "pesan")` serta uji `kategori_nilai` pada nilai `< 85` dan `85`.
9. **Bersihkan backtick mentah di `instruction` dan `hints` (`A-17`):** Hilangkan markup mentah agar teks instruksi dan petunjuk tampil rapi di `Exercise.tsx`.
10. **Perbaiki Bab 12 File I/O (`A-23`), label `py-06-02` (`A-21`), dan konsistensi dataset (`A-30`):** Ajarkan `with open()` selain `StringIO`, ganti `"tinggi"` menjadi `"naik"`, dan selaraskan nama kolom dengan `public/datasets/*.csv`.

## 5. Hasil Uji Jawaban Alternatif

Seluruh **70 latihan** diuji secara otomatis menggunakan skrip [test-alt-answers.ts](file:///C:/EXPERIMENT/Codedeh!/docs/audit/tools/test-alt-answers.ts) yang memanggil `executePython`, `executeSql`, dan `validate()` yang sama dengan `scripts/verify-content.ts`.

- **Ringkasan hasil uji:**
  - `alt 1` ditolak (false negative): **2 latihan** (`sql-01-02`, `sql-01-03`)
  - `alt 2` ditolak (false negative): **13 latihan** (`py-01-02`, `py-05-01`, `py-11-02`, `sql-04-02`, `sql-04-04`, `sql-05-01`, `sql-05-02`, `sql-06-02`, `sql-07-01`, `sql-07-02`, `sql-07-03`, `sql-10-01`, `sql-10-03`)
  - `jawaban salah` diterima (false positive): **7 latihan** (`py-02-01`, `py-03-01`, `py-05-02`, `sql-02-02`, `sql-05-02`, `sql-06-01`, `sql-10-03`)

### Daftar Latihan yang Menolak Jawaban Benar (15 Latihan)

| ID Latihan | Varian Ditolak | Penyebab Penolakan |
|---|---|---|
| `py-01-02` | Alt 2 (`nama = "Budi"`) | Instruksi menyebut `"nama panggilanmu"`, tetapi check mengunci `"Halo, Rani!"`. |
| `py-05-01` | Alt 2 (`input("Masukkan nama: ")`) | Prompt di `input()` tercetak ke `stdout` di Pyodide (`"Masukkan nama: Halo, Rani"`). |
| `py-11-02` | Alt 2 (`pesan = str(e)`) | Check mengunci string `"tidak bisa dibagi nol"` yang tidak disebut di instruksi/hint. |
| `sql-01-02` | Alt 1 (`SELECT * ...`) | Instruksi tidak menyebut kolom, tetapi check memaksa `[nama, total_belanja]`. |
| `sql-01-03` | Alt 1 (`SELECT * ...`) | Instruksi tidak menyebut kolom, tetapi check memaksa `[nama, total_belanja]`. |
| `sql-04-02` | Alt 2 (`AS total_omzet`) | Instruksi tidak menyebut nama alias kolom `omzet`. |
| `sql-04-04` | Alt 2 (`AS jumlah_hari`) | Instruksi tidak menyebut nama alias kolom `hari`. |
| `sql-05-01` | Alt 2 (`INSERT ... RETURNING`) | `RETURNING` hanya mengembalikan 1 baris baru, check mengharapkan 2 baris dari `SELECT`. |
| `sql-05-02` | Alt 2 (`SELECT nama, status FROM mahasiswa;`) | Instruksi tidak membatasi hanya baris Citra, namun check hanya mengharapkan 1 baris Citra. |
| `sql-06-02` | Alt 2 (`INSERT ... ('Pulpen', 5)`) | Instruksi tidak menyebut data `'Notebook', 3` yang dikunci di check. |
| `sql-07-01` | Alt 2 (`INSERT ... (1, 'Bima')`) | Instruksi tidak menyebut `INSERT` maupun `(1, 'Alya')`. |
| `sql-07-02` | Alt 2 (`INSERT ... (2, 75)`) | Instruksi tidak menyebut `(1, 88)`. |
| `sql-07-03` | Alt 2 (`INSERT ... (1, 1)`) | Instruksi dan hint tidak menyebut `id = 10`. |
| `sql-10-01` | Alt 2 (`CREATE INDEX kota_idx ...`) | Instruksi tidak menyebut nama index wajib `idx_penjualan_kota`. |
| `sql-10-03` | Alt 2 (`EXPLAIN SELECT ...` saja) | Check mengharapkan `SELECT 1 AS berhasil;` yang hanya disebut di hint. |

### Tabel Lengkap per Latihan (70 Latihan)

| ID | Check | Alt 1 (Ringkas) | Hasil Alt 1 | Alt 2 (Ringkas) | Hasil Alt 2 | Jawaban Salah (Ringkas) | Hasil Salah |
|---|---|---|---|---|---|---|---|
| `py-01-01` | `stdout` | Kutip tunggal `'Halo, Codingdeh!'` | Diterima | Gabung string `"Halo," + " " + ...` | Diterima | Kurang tanda koma `"Halo Codingdeh!"` | Ditolak |
| `py-01-02` | `stdout` | Konkatenasi `"Halo, " + nama + "!"` | Diterima | Nama panggilan `"Budi"` sesuai instruksi | **Ditolak** | Kurang tanda seru `"!"` | Ditolak |
| `py-01-03` | `custom` | `nilai = 95` | Diterima | `nilai = 80.5` | Diterima | `nilai = 79` | Ditolak |
| `py-02-01` | `variable` | Kutip tunggal `nama = 'Alya'` | Diterima | Urutan assignment dibalik | Diterima | `nama = ""` (lupa isi `nama`) | **Diterima** |
| `py-02-02` | `stdout` | Konkatenasi + `str(nilai)` | Diterima | `print(f"{jurusan}:", nilai)` | Diterima | Tanpa spasi setelah titik dua | Ditolak |
| `py-02-03` | `custom` | Kutip tunggal `'lulus'` | Diterima | `"LULUS".lower()` | Diterima | Kapital `"Lulus"` | Ditolak |
| `py-03-01` | `variable` | `harga = float(105)` | Diterima | `harga = 105.00` | Diterima | `harga = 105` (tipe `int`) | **Diterima** |
| `py-03-02` | `stdout` | Konkatenasi + `str(harga)` | Diterima | Argumen terpisah di `print()` | Diterima | Kata `"pada"` hilang | Ditolak |
| `py-03-03` | `custom` | `is_lulus = bool(1)` | Diterima | `is_lulus = 10 > 5` | Diterima | `is_lulus = 1` (integer) | Ditolak |
| `py-04-01` | `variable` | `total = harga * jumlah` | Diterima | `total = jumlah * harga * 1` | Diterima | `total = jumlah + harga` | Ditolak |
| `py-04-02` | `stdout` | Blok `if/else` | Diterima | Ternary `buka < tutup` | Diterima | Logika terbalik (cetak `"turun"`) | Ditolak |
| `py-04-03` | `custom` | `nilai >= 70 and nilai <= 100` | Diterima | Pakai tanda kurung | Diterima | `nilai > 100 and nilai >= 70` | Ditolak |
| `py-05-01` | `stdout` | `"Halo, " + nama` | Diterima | `input("Masukkan nama: ")` | **Ditolak** | Tanpa koma `"Halo {nama}"` | Ditolak |
| `py-05-02` | `variable` | Variabel sementara lalu `int()` | Diterima | `int(input().strip())` | Diterima | `jumlah = input()` (masih `str`) | **Diterima** |
| `py-05-03` | `custom` | `not (nilai < 70)` | Diterima | `float(input())` lalu `>= 70` | Diterima | `nilai > 80` (batas salah) | Ditolak |
| `py-06-01` | `stdout` | Ternary satu baris | Diterima | Kondisi `< 70` dulu | Diterima | Cabang `lulus`/`remedial` tertukar | Ditolak |
| `py-06-02` | `variable` | Blok `if/else` | Diterima | Hitung `perubahan = tutup - buka` | Diterima | Kondisi salah (`tutup < buka`) | Ditolak |
| `py-06-03` | `custom` | Struktur `if/elif/else` turun | Diterima | Struktur `if/elif/else` naik | Diterima | Urutan `>= 70` sebelum `>= 85` | Ditolak |
| `py-07-01` | `variable` | Indeks negatif `nilai[-3]` | Diterima | Unpacking `pertama, *_ = nilai` | Diterima | `pertama = nilai[1]` (72) | Ditolak |
| `py-07-02` | `stdout` | Simpan `len()` di variabel | Diterima | `print(f"{len(harga)}")` | Diterima | `print(harga[-1])` | Ditolak |
| `py-07-03` | `custom` | `nilai += [91]` | Diterima | `nilai.insert(len(nilai), 91)` | Diterima | `nilai.append("91")` (string) | Ditolak |
| `py-08-01` | `stdout` | `print(sum(transaksi))` | Diterima | Loop `for i in range(len(...))` | Diterima | `total = nilai` (menimpa) | Ditolak |
| `py-08-02` | `variable` | `sum(1 for x in nilai if x >= 70)` | Diterima | `len([x for x in nilai if x >= 70])` | Diterima | Batas `angka > 75` | Ditolak |
| `py-08-03` | `custom` | `while hitung != 3` | Diterima | `while True` + `break` | Diterima | `while hitung <= 3` (jadi 4) | Ditolak |
| `py-08-04` | `stdout` | Loop indeks `range(len(harga))` | Diterima | `"\n".join(str(x) for x in harga)` | Diterima | `print(harga)` (satu baris list) | Ditolak |
| `py-09-01` | `variable` | `dict(nama="Alya", ...)` | Diterima | Assignment per kunci | Diterima | `jurusan` salah (`"Statistika"`) | Ditolak |
| `py-09-02` | `stdout` | Format `f"{unik[0]}, {unik[1]}"` | Diterima | `sorted(list(set(kota)))` | Diterima | `sorted(kota)` tanpa `set` | Ditolak |
| `py-09-03` | `custom` | `tuple([6.9, 107.6])` | Diterima | Tuple packing `6.9, 107.6` | Diterima | List `[6.9, 107.6]` | Ditolak |
| `py-10-01` | `variable` | Variabel lokal sebelum `return` | Diterima | `lambda jumlah, harga: ...` | Diterima | `print(...)` tanpa `return` | Ditolak |
| `py-10-02` | `stdout` | `"Halo, " + nama` | Diterima | `print("Halo,", nama)` | Diterima | `return` tanpa `print` | Ditolak |
| `py-10-03` | `custom` | Ternary `else "rendah"` | Diterima | `if/else` eksplisit | Diterima | Batas salah `nilai > 95` | Ditolak |
| `py-11-01` | `stdout` | `except Exception:` | Diterima | `except (ValueError, TypeError):` | Diterima | `except ZeroDivisionError:` | Ditolak |
| `py-11-02` | `variable` | `hasil = 10 / 0` di `try` | Diterima | `except ZeroDivisionError as e: str(e)` | **Ditolak** | `10 / 2` (tidak error) | Ditolak |
| `py-11-03` | `custom` | `try/except/else` | Diterima | `except Exception:` | Diterima | `teks = "abc"` | Ditolak |
| `py-12-01` | `variable` | `from math import ceil` | Diterima | `import math as m` | Diterima | `math.floor(2.1)` | Ditolak |
| `py-12-02` | `stdout` | `with StringIO(...) as file:` | Diterima | Simpan ke variabel lalu `print` | Diterima | `print(file)` tanpa `.read()` | Ditolak |
| `py-12-03` | `custom` | `with StringIO(...) as f:` | Diterima | `buffer.getvalue()` | Diterima | `"Alya, 88"` (ada spasi) | Ditolak |
| `py-12-04` | `stdout` | `laporan.split("\n")` | Diterima | `StringIO(laporan).readlines()` | Diterima | `len(laporan)` (hitung huruf) | Ditolak |
| `sql-01-01` | `query` | Tambah `ORDER BY id` | Diterima | Alias tabel `p.nama, p.kota` | Diterima | Urutan kolom dibalik `kota, nama` | Ditolak |
| `sql-01-02` | `query` | `SELECT * FROM pelanggan ...` | **Ditolak** | `total_belanja > 99999` | Diterima | `total_belanja < 100000` | Ditolak |
| `sql-01-03` | `query` | `SELECT * FROM pelanggan ...` | **Ditolak** | `ORDER BY 2 DESC` | Diterima | `ORDER BY total_belanja ASC` | Ditolak |
| `sql-02-01` | `query` | `NOT (nilai_akhir < 70)` | Diterima | `BETWEEN 70 AND 100` | Diterima | `nilai_akhir > 72` | Ditolak |
| `sql-02-02` | `query` | Urutan kondisi dibalik | Diterima | Literal `104.00` | Diterima | Pakai `OR` bukan `AND` | **Diterima** |
| `sql-02-03` | `query` | `kota = 'Bandung' OR kota = 'Jakarta'` | Diterima | `kota != 'Surabaya'` | Diterima | Pakai `AND` bukan `OR` | Ditolak |
| `sql-03-01` | `query` | `FETCH FIRST 2 ROWS ONLY` | Diterima | `ORDER BY 1 DESC LIMIT 2` | Diterima | `ORDER BY harga_tutup ASC` | Ditolak |
| `sql-03-02` | `query` | Tie-breaker `, transaksi_id ASC` | Diterima | `ORDER BY 2 DESC` | Diterima | `ORDER BY tanggal ASC` | Ditolak |
| `sql-03-03` | `query` | `FETCH FIRST 1 ROW ONLY` | Diterima | Subquery `MAX(jumlah)` | Diterima | `ORDER BY jumlah ASC LIMIT 1` | Ditolak |
| `sql-04-01` | `query` | `ROUND(AVG(nilai), 1)` | Diterima | `COUNT(nama)` + `GROUP BY 1` | Diterima | `SUM(nilai)` bukan `AVG` | Ditolak |
| `sql-04-02` | `query` | `SUM(harga_satuan * jumlah)` | Diterima | Alias `AS total_omzet` | **Ditolak** | `SUM(jumlah)` tanpa harga | Ditolak |
| `sql-04-03` | `query` | `HAVING COUNT(*) > 1` | Diterima | `COUNT(produk)` | Diterima | `HAVING COUNT(*) > 2` | Ditolak |
| `sql-04-04` | `query` | `COUNT(tanggal) AS hari` | Diterima | Alias `AS jumlah_hari` | **Ditolak** | Masih ada `WHERE harga_tutup > 200` | Ditolak |
| `sql-05-01` | `query` | `INSERT` tanpa daftar kolom + `SELECT *` | Diterima | `INSERT ... RETURNING id, nama, kota` | **Ditolak** | Kota `'Jakarta'` | Ditolak |
| `sql-05-02` | `query` | `UPDATE ... RETURNING nama, status` | Diterima | `SELECT nama, status FROM mahasiswa;` | **Ditolak** | `UPDATE` tanpa `WHERE` | **Diterima** |
| `sql-05-03` | `query` | Tambah `ORDER BY id` | Diterima | `WHERE produk = 'Pulpen'` | Diterima | `WHERE id != 3` | Ditolak |
| `sql-06-01` | `query` | `VARCHAR(10)` dan `NUMERIC(10, 2)` | Diterima | `DECIMAL` alih-alih `NUMERIC` | Diterima | Urutan kolom tertukar (`harga` dulu) | **Diterima** |
| `sql-06-02` | `query` | `INSERT ... RETURNING produk, jumlah` | Diterima | Data valid lain `('Pulpen', 5)` | **Ditolak** | Tanpa `SELECT`/`RETURNING` | Ditolak |
| `sql-06-03` | `query` | `SELECT * FROM nilai;` | Diterima | Tipe `INT` alih-alih `INTEGER` | Diterima | Tanpa `SELECT` | Ditolak |
| `sql-07-01` | `query` | `INSERT` dengan daftar kolom | Diterima | Data valid lain `(1, 'Bima')` | **Ditolak** | Starter langsung tanpa `INSERT` | Ditolak |
| `sql-07-02` | `query` | `CHECK (skor >= 0 AND skor <= 100)` | Diterima | Nilai valid lain `(2, 75)` | **Ditolak** | `skor = 105` (melanggar CHECK) | Ditolak |
| `sql-07-03` | `query` | `FOREIGN KEY (...) REFERENCES` | Diterima | ID pesanan lain `(1, 1)` | **Ditolak** | `pelanggan_id = 99` (melanggar FK) | Ditolak |
| `sql-08-01` | `query` | `INNER JOIN` + alias tabel | Diterima | Urutan tabel di `FROM`/`JOIN` dibalik | Diterima | `pelanggan.id = pesanan.id` | Ditolak |
| `sql-08-02` | `query` | `LEFT OUTER JOIN` + alias | Diterima | `RIGHT JOIN` ekuivalen | Diterima | `JOIN` (inner) tanpa `LEFT` | Ditolak |
| `sql-08-03` | `query` | `GROUP BY p.id, p.nama` + alias | Diterima | `COUNT(pesanan.pelanggan_id)` | Diterima | `JOIN` (inner) buang Bima | Ditolak |
| `sql-08-04` | `query` | `INNER JOIN` + alias tabel | Diterima | Urutan `jurusan JOIN mahasiswa` | Diterima | `mahasiswa.nama = jurusan.kode` | Ditolak |
| `sql-09-01` | `query` | Subquery `SUM(nilai) * 1.0 / COUNT(*)` | Diterima | Pakai CTE `WITH rata AS (...)` | Diterima | `nilai < (SELECT AVG(nilai) ...)` | Ditolak |
| `sql-09-02` | `query` | `HAVING` di dalam CTE | Diterima | `SELECT * FROM omzet_kota` | Diterima | Batas `omzet > 150000` | Ditolak |
| `sql-09-03` | `query` | Subquery + `ORDER BY jumlah DESC` | Diterima | Pakai CTE `WITH avg_j AS (...)` | Diterima | `jumlah < (SELECT AVG(jumlah) ...)` | Ditolak |
| `sql-10-01` | `query` | `CREATE INDEX IF NOT EXISTS` | Diterima | Nama index `kota_idx` | **Ditolak** | Index pada kolom `produk` | Ditolak |
| `sql-10-02` | `query` | `COUNT(ticker)` | Diterima | Nama index lain `saham_ticker_idx` | Diterima | Lupa `WHERE ticker = 'DATA'` | Ditolak |
| `sql-10-03` | `query` | `EXPLAIN ANALYZE` + `SELECT 1 AS berhasil` | Diterima | Hanya `EXPLAIN` sesuai instruksi | **Ditolak** | Hapus `EXPLAIN`, sisa `SELECT 1 AS berhasil` | **Diterima** |

## 6. Yang Tidak Dapat Dinilai dan Alasannya

1. **Rendering visual dan interaksi UI di browser nyata:** Pengujian berjalan lewat Node (`tsx` + Pyodide & PGlite di Node, serta membaca `src/components/Exercise.tsx` dan `src/pages/[course]/[slug].astro`). Tampilan aktual komponen CodeMirror, tabel hasil PGlite, mode gelap/terang, keterbacaan di layar kecil, dan latensi pemuatan awal WebAssembly di browser tidak dijalankan langsung.
2. **Pemeriksaan plagiarisme *exact-match* secara menyeluruh:** Hanya 5 kutipan representatif yang diuji melalui tool `search_web` (yang mengembalikan ringkasan jawaban AI, bukan cuplikan indeks halaman mentah). Tidak terlihat indikasi penyalinan dari 5 kutipan tersebut, namun kesamaan dengan kursus tertutup/berbayar (mis. konten berbayar Codedex) tidak dapat diperiksa.
3. **Alur autentikasi, penyimpanan progres, dan RLS Supabase:** Di luar cakupan audit konten serta dilarang mengakses `.env` dan layanan eksternal terkait akun.
