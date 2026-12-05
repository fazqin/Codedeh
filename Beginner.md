# Dokumentasi Kursus Python Beginner & Peta Rancangan Next Level

Dokumen ini merangkum seluruh materi kursus **Python (Level Beginner)** yang berada di `src/content/courses/python/` sebagai acuan resmi untuk merancang kurikulum **Next Level** (Python Intermediate maupun jalur *Python untuk Data*).

---

## 1. Ringkasan Profil Kursus Beginner

- **Direktori konten:** `src/content/courses/python/`
- **Identifier course:** `python`
- **Jumlah bab:** 12 bab (`01-hello-world.mdx` sampai `12-modul-file-io.mdx`)
- **Total latihan interaktif:** 41 latihan (`py-01-01` s.d. `py-12-04`)
- **Tipe pengecekan latihan yang dipakai:**
  - `stdout` (pencocokan output layar standar, termasuk multi-kasus `stdin` di Bab 5 dan Bab 6)
  - `variable` (pencocokan nilai variabel akhir)
  - `custom` (ekspresi validasi Python khusus untuk mengecek tipe data, struktur, pemanggilan fungsi, atau keberadaan file)
- **Pendekatan pedagogis:**
  - Disajikan dalam Bahasa Indonesia dengan istilah teknis tetap dalam bahasa Inggris (`list`, `loop`, `dictionary`, `tuple`, `set`, `exception`, `f-string`, `snake_case`, dll.).
  - Setiap bab menyertakan contoh bernuansa olah data dan *data science* ringan (nilai mahasiswa, stok & transaksi penjualan, harga saham harian, kota pelanggan).
  - Setiap bab ditutup dengan bagian **Kesalahan umum** untuk mengantisipasi *bug* khas pemula.
- **Lingkungan eksekusi & batasan platform (Pyodide / Browser):**
  - Kode berjalan di runtime **Pyodide** di browser.
  - Pada Bab 5, masukan `input()` disimulasikan melalui kotak *Masukan simulasi latihan* per baris; teks prompt di dalam `input("...")` tidak ditampilkan di CodeHollow.
  - Pada Bab 8, `while` *infinite loop* dibatasi batas waktu eksekusi **10 detik**.
  - Pada Bab 12, operasi file I/O (`open(...)`) tersimpan di memori browser yang bersifat sementara (*ephemeral*)—bersih tiap kali kode dijalankan dan hilang saat halaman dimuat ulang.

---

## 2. Peta Kurikulum Per Bab (Bab 1–12)

### Tabel Ringkasan

| Bab | File | Slug | Judul | Latihan (ID & Tipe Cek) |
|---:|---|---|---|---|
| 1 | `01-hello-world.mdx` | `hello-world` | Hello World dan `print()` | `py-01-01` (`stdout`), `py-01-02` (`stdout`), `py-01-03` (`custom`) — **3** |
| 2 | `02-variabel.mdx` | `variabel` | Variabel | `py-02-01` (`stdout`), `py-02-02` (`stdout`), `py-02-03` (`custom`) — **3** |
| 3 | `03-tipe-data-string.mdx` | `tipe-data-string` | Tipe data dan string | `py-03-01` (`custom`), `py-03-02` (`custom`), `py-03-03` (`custom`) — **3** |
| 4 | `04-operator.mdx` | `operator` | Operator | `py-04-01` (`custom`), `py-04-02` (`custom`), `py-04-03` (`custom`), `py-04-04` (`custom`) — **4** |
| 5 | `05-input-pengguna.mdx` | `input-pengguna` | Input pengguna | `py-05-01` (`stdout` 3 kasus), `py-05-02` (`stdout` 3 kasus), `py-05-03` (`stdout` 4 kasus), `py-05-04` (`stdout` 3 kasus) — **4** |
| 6 | `06-kondisional.mdx` | `kondisional` | Kondisional (`if/elif/else`) | `py-06-01` (`custom`), `py-06-02` (`custom`), `py-06-03` (`stdout` 4 kasus), `py-06-04` (`stdout` 5 kasus) — **4** |
| 7 | `07-list.mdx` | `list` | List | `py-07-01` (`variable`), `py-07-02` (`stdout`), `py-07-03` (`custom`) — **3** |
| 8 | `08-loop.mdx` | `loop` | Loop (`for`, `while`) | `py-08-01` (`stdout`), `py-08-02` (`variable`), `py-08-03` (`custom`), `py-08-04` (`stdout`) — **4** |
| 9 | `09-dictionary-tuple-set.mdx` | `dictionary-tuple-set` | Dictionary, tuple, set | `py-09-01` (`variable`), `py-09-02` (`stdout`), `py-09-03` (`custom`) — **3** |
| 10 | `10-fungsi.mdx` | `fungsi` | Fungsi | `py-10-01` (`custom`), `py-10-02` (`stdout`), `py-10-03` (`custom`) — **3** |
| 11 | `11-penanganan-error.mdx` | `penanganan-error` | Penanganan error (`try/except`) | `py-11-01` (`stdout`), `py-11-02` (`variable`), `py-11-03` (`custom`) — **3** |
| 12 | `12-modul-file-io.mdx` | `modul-file-io` | Modul dan file I/O | `py-12-01` (`variable`), `py-12-02` (`stdout`), `py-12-03` (`custom`), `py-12-04` (`stdout`) — **4** |

---

### Rincian Materi & Batasan Tiap Bab

#### Bab 1 — Hello World dan `print()` (`01-hello-world.mdx`)
- **Konsep & sintaks yang diajarkan:** `print()`, string dengan tanda kutip, komentar satu baris `#`, pengenalan awal assignment/reassignment variabel, serta pengenalan awal `f-string`.
- **Contoh/konteks data:** Sapaan pelajar, nama mahasiswa (`Alya`), dan nilai kelulusan.
- **Belum diajarkan:** Parameter `sep`/`end` pada `print()`, multi-line string (`"""..."""`), karakter escape (`\n`, `\t`).

#### Bab 2 — Variabel (`02-variabel.mdx`)
- **Konsep & sintaks yang diajarkan:** Assignment (`=`), pembaruan nilai variabel (*reassignment*), menyalin dan menukar nilai dua variabel memakai variabel bantuan sementara (pola 3 langkah), konvensi penamaan `snake_case`, aturan penamaan variabel (tanpa spasi, tidak diawali angka), dan sifat *case-sensitive* Python.
- **Contoh/konteks data:** Data mahasiswa (`nama`, `jurusan`, `nilai`, `status`), pencatatan stok awal dan stok akhir (`produk`, `stok`), serta penukaran nilai `uts` dan `uas`.
- **Belum diajarkan:** Multiple assignment / tuple unpacking (`a, b = b, a`), konstanta konvensi huruf kapital.

#### Bab 3 — Tipe data dan string (`03-tipe-data-string.mdx`)
- **Konsep & sintaks yang diajarkan:** Empat tipe data dasar (`int`, `float`, `str`, `bool` dengan `True`/`False`), pengecekan tipe memakai `type()`, konversi string angka ke numerik dengan `int(...)` dan `float(...)`, serta penyusunan teks campuran beberapa tipe dengan `f-string`.
- **Contoh/konteks data:** Data saham (`ticker`, `harga`, `volume`, `is_aktif`, `is_naik`) dan pembersihan input formulir (`skor_teks`, `bonus_teks`).
- **Belum diajarkan:** Operasi string (concatenation `+`, repetisi `*`), indexing & slicing string (`s[0]`, `s[1:4]`), method string (`.strip()`, `.split()`, `.lower()`, `.upper()`, `.replace()`, `.find()`), konversi ke `str()`/`bool()`, ataupun format presisi angka di f-string (`:.2f`).

#### Bab 4 — Operator (`04-operator.mdx`)
- **Konsep & sintaks yang diajarkan:**
  - Operator aritmetika: `+`, `-`, `*`, `/` (bagi desimal), `//` (bagi bulat), `%` (sisa bagi), `**` (pangkat), serta prioritas operasi menggunakan tanda kurung `()`.
  - Operator perbandingan: `==`, `!=`, `>`, `<`, `>=`, `<=`.
  - Operator logika: `and`, `or`, `not`, serta perbandingan berantai (*chained comparison*) seperti `70 <= nilai <= 100`.
  - Pengenalan ekspresi kondisi satu baris (*ternary operator*): `"naik" if tutup > buka else "turun"`.
- **Contoh/konteks data:** Subtotal & diskon belanja, rata-rata nilai ujian, persentase kenaikan harga saham & sinyal volume, serta pengemasan dus barang (`//` dan `%`).
- **Belum diajarkan:** Compound assignment lengkap (`-=`, `*=`, `/=` — baru `+=` muncul nanti di Bab 8), operator keanggotaan (`in`, `not in`), operator identitas (`is`, `is not` hanya ada di kode pengecek internal, belum diajarkan di materi), serta operator bitwise.

#### Bab 5 — Input pengguna (`05-input-pengguna.mdx`)
- **Konsep & sintaks yang diajarkan:** Membaca masukan baris per baris menggunakan `input()`, fakta bahwa `input()` selalu mengembalikan `str`, serta kombinasi `int(input())` dan `float(input())`.
- **Contoh/konteks data:** Input kota pengiriman, kalkulator total harga belanja, cek status lulus/remedial mahasiswa, dan rata-rata nilai tugas & ujian.
- **Belum diajarkan:** Pemecahan banyak nilai dalam satu baris input (`input().split()`), validasi input aman sebelum konversi (baru dibahas di Bab 11).

#### Bab 6 — Kondisional (`if/elif/else`) (`06-kondisional.mdx`)
- **Konsep & sintaks yang diajarkan:** Struktur blok `if:`, `elif:`, `else:`, aturan indentasi (4 spasi), urutan evaluasi kondisi dari atas ke bawah (batas terbesar ke terkecil atau validasi rentang tidak valid lebih dulu), serta kondisi majemuk dengan `and` dan `or`.
- **Contoh/konteks data:** Pengecekan stok gudang menipis, klasifikasi predikat nilai (`A`/`B`/`C`), diskon belanja bertingkat, serta validasi rentang nilai + syarat kehadiran (`0–100`, minimal hadir `75%`).
- **Belum diajarkan:** Nested `if` mendalam, nilai *truthy*/*falsy* (list kosong, string kosong, `None`), serta `match/case`.

#### Bab 7 — List (`07-list.mdx`)
- **Konsep & sintaks yang diajarkan:** Pembuatan `list` dengan `[...]`, pengindeksan mulai dari nol (`list[0]`), pengubahan elemen berdasarkan indeks (`nilai[2] = 70`), fungsi `len()`, dan method `.append()` (menambah elemen secara *in-place*).
- **Contoh/konteks data:** Daftar nilai mahasiswa (`[88, 72, 64]`) dan daftar harga penutupan saham (`[105.0, 103.5, 108.25]`).
- **Belum diajarkan:** Negative indexing (`nilai[-1]`), list slicing (`nilai[1:3]`), method list lain (`.insert()`, `.pop()`, `.remove()`, `.sort()`, `.reverse()`, `.index()`, `.count()`), pengecekan keanggotaan `x in daftar`, penggabungan list (`+` / `.extend()`), serta *list comprehension*.

#### Bab 8 — Loop (`for`, `while`) (`08-loop.mdx`)
- **Konsep & sintaks yang diajarkan:** Iterasi langsung atas elemen list (`for item in daftar:`), pola variabel akumulator (`total = 0` dengan operator `+=`), penggabungan `for` + `if` untuk menyaring/menghitung data yang memenuhi syarat, dan perulangan berbasis kondisi (`while kondisi:`) dengan pembaruan penghitung agar tidak terjadi *infinite loop*.
- **Contoh/konteks data:** Penjumlahan omzet transaksi, menghitung jumlah nilai lulus (`>= 70`), dan mencetak daftar harga saham baris per baris.
- **Belum diajarkan:** `range()`, `enumerate()`, `zip()`, kontrol loop (`break`, `continue`), nested loop (loop bersarang untuk matriks/tabel 2D), loop pada string, serta `while True` dengan kondisi keluar.

#### Bab 9 — Dictionary, tuple, set (`09-dictionary-tuple-set.mdx`)
- **Konsep & sintaks yang diajarkan:**
  - `dictionary` (`dict`): struktur pasangan `key: value` dengan `{...}` dan akses elemen lewat kunci (`profil["nama"]`).
  - `tuple`: struktur bertanda kurung `(...)` untuk data tetap (*immutable*) seperti pasangan koordinat.
  - `set`: konversi list dengan `set(...)` untuk membuang duplikasi.
  - Utilitas pendukung yang dipakai bersama koleksi: `sorted(...)` dan `", ".join(daftar)`.
- **Contoh/konteks data:** Profil mahasiswa (`nama`, `jurusan`), pasangan koordinat `(6.9, 107.6)`, serta penyaringan kota/jurusan unik terurut alfabet.
- **Belum diajarkan:** Menambah/mengubah/menghapus key pada `dict`, `.get()`, `.keys()`, `.values()`, `.items()`, iterasi `for k, v in d.items()`, *nested dictionary* atau *list of dictionaries*, tuple unpacking, literal set `{1, 2}` & `.add()`/`.remove()`, serta operasi himpunan (irisan `&`, gabungan `|`, selisih `-`).

#### Bab 10 — Fungsi (`10-fungsi.mdx`)
- **Konsep & sintaks yang diajarkan:** Definisi fungsi dengan `def nama(param1, param2):`, kata kunci `pass` sebagai placeholder sementara, pemanggilan fungsi dengan `()`, pengembalian nilai dengan `return`, serta perbedaan mendasar antara `print()` (tampil di layar, menghasilkan `None`) dan `return` (mengirim nilai balik untuk disimpan/diolah lagi), termasuk *early return* di dalam `if`.
- **Contoh/konteks data:** Fungsi `total_harga` / `hitung_omzet(jumlah, harga)` dan fungsi klasifikasi `kategori_nilai` / `label_nilai(nilai)`.
- **Belum diajarkan:** Default parameter (`def f(x=10):`), keyword arguments saat memanggil fungsi, *scope* variabel lokal vs global, multiple return values, `*args` & `**kwargs`, docstring & type hints, fungsi `lambda`, serta fungsi agregasi bawaan seperti `sum()`, `min()`, `max()`, `round()`.

#### Bab 11 — Penanganan error (`try/except`) (`11-penanganan-error.mdx`)
- **Konsep & sintaks yang diajarkan:** Konsep *exception*, blok `try:` dan `except NamaError:` yang spesifik (khususnya `ValueError` dari `int()` gagal dan `ZeroDivisionError` dari pembagian nol), serta alasan menghindari `except:` kosong agar bug lain tidak tersembunyi.
- **Contoh/konteks data:** Konversi teks tidak valid (`"abc"`), penanganan pembagian nol pada perhitungan rata-rata, dan penanda keberhasilan parsing (`aman = True`).
- **Belum diajarkan:** Menangkap beberapa jenis exception sekaligus, binding objek error (`except ValueError as e:`), blok `else:` dan `finally:`, `raise` untuk melempar error secara sengaja, serta exception koleksi/file seperti `IndexError`, `KeyError`, `TypeError`, dan `FileNotFoundError` (hanya disebut sebagai contoh kesalahan di teks).

#### Bab 12 — Modul dan file I/O (`12-modul-file-io.mdx`)
- **Konsep & sintaks yang diajarkan:**
  - Mengimpor modul standard library dengan `import math` (`math.sqrt()`, `math.ceil()`) dan `from io import StringIO`.
  - Membuka file teks dengan *context manager* `with open(nama_file, mode) as f:`.
  - Mode `"w"` + `f.write(...)` dan mode `"r"` + `f.read()`.
  - Memecah teks multi-baris menjadi `list` baris menggunakan `.splitlines()` lalu menghitung jumlah baris dengan `len()`.
- **Contoh/konteks data:** Pembulatan numerik, penulisan & pembacaan file teks berformat CSV sederhana (`"Alya,88\nBima,72"`), serta pembacaan string sebagai stream dengan `StringIO`.
- **Belum diajarkan:** Mode `"a"` (append), membaca file per baris (`for line in f:` atau `.readlines()`), mem-parsing isi CSV menjadi kolom-kolom terstruktur (mis. `.split(",")` atau modul `csv`), format `json`, modul lain (`statistics`, `random`, `datetime`, `collections`, `os`/`pathlib`), membuat modul/file `.py` sendiri, serta *package* eksternal (`numpy`, `pandas`, `matplotlib`).

---

## 3. Kompetensi Lulusan Beginner & Celah Menuju Level Berikutnya

### Apa yang Sudah Dikuasai Setelah Bab 12
Lulusan kursus Python Beginner ini sudah mampu:
1. Menulis skrip Python prosedural yang rapi (`snake_case`, indentasi benar, komentar `#`).
2. Mengelola variabel, membedakan tipe data dasar (`int`, `float`, `str`, `bool`), dan melakukan casting sederhana.
3. Melakukan perhitungan aritmetika, perbandingan, ekspresi logika (`and`/`or`/`not`), serta percabangan `if/elif/else`.
4. Membaca input teks/angka sederhana dan memformat output dengan `f-string`.
5. Menyimpan data ke struktur dasar (`list`, `dict`, `tuple`, `set`), mengiterasi `list` dengan `for`/`while`, serta melakukan agregasi dan filter manual dengan akumulator.
6. Membungkus logika berulang menjadi fungsi dengan `def` dan `return`.
7. Mencegah crash dasar dengan `try/except` (`ValueError`, `ZeroDivisionError`).
8. Mengimpor modul standar (`math`, `io.StringIO`) serta membaca/menulis file teks polos dengan `with open(...)`.

### Celah (Gap) yang Masih Ada Sebelum Masuk Data Science / Aplikasi Nyata
Jika siswa langsung melompat dari Bab 12 ke materi *Data Science* (`Pandas`/`NumPy`) atau proyek Python menengah tanpa jembatan, akan ada beberapa lompatan konsep yang cukup tajam:
1. **Manipulasi string & parsing data mentah:** Belum bisa membersihkan spasi berlebih (`.strip()`), memecah kolom CSV/teks (`.split(",")`), atau menormalisasi huruf (`.lower()`).
2. **Slicing & komposisi list/koleksi:** Pandas sangat bergantung pada konsep *indexing*, *slicing* (`[a:b]`), dan *boolean filtering*—di Beginner siswa baru mengenal indeks tunggal `list[0]`.
3. **Operasi dictionary & struktur data bersarang:** Baru bisa membuat dan membaca `dict` datar (`profil["nama"]`). Belum bisa melakukan iterasi `.items()`, pakai `.get()` untuk data yang mungkin hilang, atau mengolah `list of dicts` (format paling umum untuk baris data / JSON / `csv.DictReader`).
4. **Fungsi bawaan agregasi & `lambda`:** Masih menghitung total/jumlah secara manual dengan loop akumulator; belum mengenal `sum()`, `min()`, `max()`, `round()`, default argument, maupun `lambda` (yang sering dipakai di `sorted(..., key=...)` dan `df.apply(...)`).
5. **Standard library pengolahan data terstruktur:** Belum mengenal modul `csv`, `json`, `datetime`, dan `statistics`, padahal 4 dataset bersama di `public/datasets/` (`nilai_mahasiswa.csv`, `harga_saham.csv`, `penjualan.csv`, `pelanggan.csv`) baru dimanfaatkan sebagai angka/teks contoh yang ditulis manual di kode.
6. **Konsep Class / Object & Method:** Siswa sudah *memakai* method seperti `.append()`, `.splitlines()`, `.read()`, dan `.join()`, tetapi belum memahami bagaimana objek, atribut, dan method bekerja (`class` dan `self`)—padahal di NumPy/Pandas hampir semua hal adalah objek (`DataFrame`, `Series`, `Axes`) dengan method chaining dan atribut (`.shape`, `.dtypes`).

---

## 4. Rekomendasi Rancangan Next Level

Mengingat fokus CodeHollow (sesuai `Brief.md` dan `PRD.md`) adalah mengantar pelajar pemula hingga siap menuju jalur **Python untuk Data (NumPy, Pandas, Matplotlib, Statistika Deskriptif)**, rancangan **Next Level** sangat disarankan dibagi menjadi **2 tahap berurutan** (atau 1 track Intermediate Python sebelum track Data Science):

### Tahap 1 — Python Intermediate (Pemrosesan Data & Pemrograman Terstruktur)
*Target: Menutup celah sintaks Python murni dari Bab 1–12 sambil mulai mengolah keempat dataset CSV bersama secara nyata.*

| Urutan Usulan | Judul / Topik Bab | Materi Inti | Prasyarat dari Beginner |
|---:|---|---|---|
| 1 | **String & Pembersihan Teks** | Indexing & slicing string (`[start:stop]`), `.strip()`, `.lower()`/`.upper()`, `.replace()`, `.split()`, `.startswith()`/`.endswith()`, format angka f-string (`:.2f`, pemisah ribuan) | Bab 3, Bab 7 |
| 2 | **List Lanjutan & List Comprehension** | Negative indexing (`[-1]`), slicing list, `.pop()`, `.remove()`, `.sort()` vs `sorted()`, operator `in`, `range()`, `enumerate()`, `zip()`, `break`/`continue`, dan *list comprehension* | Bab 7, Bab 8 |
| 3 | **Dictionary Lanjutan & Data Bersarang** | Mengubah/menambah/menghapus key, `.get()`, `.keys()`, `.values()`, `.items()`, iterasi dictionary, *nested data* (`list of dicts` dan `dict of lists`), tuple unpacking (`k, v = ...`), operasi himpunan `set` (`&`, `|`, `-`) | Bab 8, Bab 9 |
| 4 | **Fungsi Lanjutan & Helper Bawaan** | Default parameter, keyword arguments, multiple return values, scope lokal vs global, fungsi bawaan (`sum()`, `min()`, `max()`, `round()`, `abs()`), `lambda`, serta `sorted(..., key=lambda ...)` | Bab 9, Bab 10 |
| 5 | **Validasi Data & Error Handling Lanjutan** | Menangani `KeyError`, `IndexError`, `FileNotFoundError`, `TypeError`; multi-`except`, `except ... as e`, blok `else`/`finally`, serta `raise ValueError(...)` untuk validasi baris data | Bab 10, Bab 11 |
| 6 | **Mengolah CSV, JSON, & Tanggal (Standard Library)** | Membaca/menulis data terstruktur dengan `csv.DictReader`/`csv.writer`, `json.loads()`/`json.dumps()`, `statistics` (`mean`, `median`, `stdev`), `collections.Counter`, dan `datetime.strptime()` untuk kolom tanggal | Bab 9, Bab 11, Bab 12 |
| 7 | **Dasar OOP (Class & Object)** | Konsep `class` dan *instance*, `__init__`, `self`, atribut vs method, contoh sederhana seperti `class Transaksi` atau `class Mahasiswa` (sebagai jembatan mental sebelum memahami objek `DataFrame` / `Series`) | Bab 9, Bab 10 |

> **Ide proyek mini penutup Tahap 1:** Membuat program pembaca & perangkum laporan dari `penjualan.csv` atau `nilai_mahasiswa.csv` murni dengan standard library (`csv` + `list of dicts` + fungsi + `try/except`), sehingga siswa merasakan langsung "mengapa kita butuh Pandas" sebelum masuk Tahap 2.

---

### Tahap 2 — Python untuk Data / Data Science Track (Sesuai Roadmap V2)
*Target: Memanfaatkan fondasi Intermediate untuk analisis data tabular, komputasi numerik, statistika deskriptif, dan visualisasi.*

| Urutan Usulan | Judul / Topik Bab | Materi Inti | Keterkaitan dengan Dataset Bersama |
|---:|---|---|---|
| 1 | **Array & Komputasi Numerik dengan NumPy** | `np.array`, `shape`/`dtype`, operasi vektor (*vectorization*), *boolean masking*, fungsi statistik cepat (`np.mean`, `np.median`, `np.std`, `np.min`, `np.max`) | Simulasi deret `harga_tutup` & `volume` dari `harga_saham.csv` |
| 2 | **Pengenalan Pandas (`Series` & `DataFrame`)** | Membaca CSV (`pd.read_csv`), inspeksi awal (`head()`, `info()`, `describe()`, `shape`, `columns`), memilih kolom dan baris (`loc`, `iloc`) | Keempat dataset CSV (`nilai_mahasiswa.csv`, `penjualan.csv`, dll.) |
| 3 | **Filter, Sorting, & Kolom Turunan** | Boolean filtering majemuk (`&`, `|`), `.isin()`, `.sort_values()`, membuat kolom baru (`total = jumlah * harga_satuan`, selisih `harga_tutup - harga_buka`) | `penjualan.csv` & `harga_saham.csv` |
| 4 | **Data Cleaning & Tipe Data** | Mendeteksi & menangani nilai kosong (`isna()`, `fillna()`, `dropna()`), duplikat (`duplicated()`, `drop_duplicates()`), konversi tipe (`astype`, `pd.to_datetime`), normalisasi string kolom `.str.strip().str.lower()` | Data kotor turunan dari `pelanggan.csv` / `nilai_mahasiswa.csv` |
| 5 | **Agregasi (`groupby`) & Penggabungan (`merge`)** | `groupby().agg()`, pivot/ringkasan per kategori/kota/jurusan, serta `pd.merge()` untuk menggabungkan dua tabel (mengaitkan konsep `GROUP BY` & `JOIN` dari kursus SQL) | Rata-rata per jurusan (`nilai_mahasiswa.csv`), omzet per kota (`penjualan.csv` + `pelanggan.csv`) |
| 6 | **Statistika Deskriptif & Visualisasi (`Matplotlib`)** | Distribusi, kuartil/persentil, korelasi dasar; membuat line chart tren harga, bar chart perbandingan kategori, dan histogram distribusi nilai | Line chart `harga_saham.csv`, bar chart `penjualan.csv`, histogram `nilai_mahasiswa.csv` |

---

## 5. Catatan Teknis Merancang Latihan Next Level di CodeHollow

1. **Integrasi dataset di browser (Pyodide):**
   - Pada Bab 12 Beginner, file masih dibuat di dalam script (`with open(..., "w")`) atau lewat `StringIO`.
   - Untuk level Intermediate (`csv`) dan Data Science (`pandas`), siapkan mekanisme pemuatan 4 file di `public/datasets/` (`harga_saham.csv`, `nilai_mahasiswa.csv`, `pelanggan.csv`, `penjualan.csv`) ke virtual filesystem Pyodide (atau sediakan helper/fixture string CSV) agar siswa bisa langsung mengeksekusi `open("penjualan.csv")` atau `pd.read_csv("penjualan.csv")`.
2. **Dukungan library di Pyodide:**
   - Modul untuk **Tahap 1 (Intermediate)** seperti `csv`, `json`, `datetime`, `statistics`, dan `collections` semuanya bawaan Python standard library sehingga langsung jalan di Pyodide tanpa instalasi tambahan.
   - Modul untuk **Tahap 2 (Data Science)** seperti `numpy`, `pandas`, dan `matplotlib` perlu dipastikan dimuat oleh Pyodide (`loadPackage`) dan disesuaikan mekanisme output grafiknya jika ingin menampilkan plot `matplotlib` di UI browser.
3. **Desain evaluasi (`check`):**
   - Pertahankan pola `custom` check untuk menguji fungsi, struktur `dict`/`list` bersarang, `class`, maupun properti hasil `DataFrame` (mis. `df.shape`, nama kolom, nilai hasil agregasi), karena jauh lebih tahan terhadap variasi gaya penulisan siswa dibandingkan hanya mencocokkan `stdout`.
