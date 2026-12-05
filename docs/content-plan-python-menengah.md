# Rencana Konten Tahap A: Python Menengah (`python-menengah`)

> **Batas Tahap A:** Dokumen ini hanya berisi rencana kurikulum, keputusan pemilik, audit celah & tambalan Beginner, rancangan latihan, audit dataset, kebutuhan platform berbasis data, batasan Pyodide, serta risiko/pertanyaan tersisa. **Belum ada file MDX bab, skrip aplikasi, skema Zod, atau file CSV yang dibuat atau diubah.** Menunggu persetujuan pemilik sebelum masuk ke Tahap B.

---

## 0. Keputusan Pemilik yang Sudah Final

Keputusan berikut mengikat rancangan kurikulum dan kebutuhan platform Python Menengah:

1. **Bab 11 (Regex) Bersifat Opsional & Non-Syarat:** Bab 11 (`regex-pembersihan-data`) ditandai opsional dan **tidak boleh menjadi prasyarat** untuk Bab 12 (*Proyek Akhir*) maupun bab lain. Seluruh solusi resmi Bab 12 wajib dapat diselesaikan murni dengan method string (Bab 1) dan `try/except` (Bab 7).
2. **Tanpa Penguncian Bab maupun Kursus:** Tidak ada gembok/penguncian bab atau kursus. Kartu kursus di Beranda cukup menampilkan catatan **"Prasyarat"** yang bersifat informatif.
3. **Dataset Diperbesar & Dikotori Secara Deterministik:** Seluruh file di `public/datasets/*.csv` diperbesar menjadi **15 sampai 30 baris per file** dengan **cacat yang tetap dan disengaja** (*spasi tepi, huruf besar-kecil acak, angka berformat seperti `"Rp 150.000"`, baris kosong, nilai hilang, format tanggal berbeda, dan baris duplikat*), dan **semuanya deterministik** (disimpan statis di CSV, bukan dibuat acak saat runtime).
4. **Latihan SQL V1 Tidak Diubah:** Seluruh 10 bab SQL V1 (`src/content/courses/sql/*.mdx`) tetap memakai `setupSql` inline masing-masing dan tidak diubah.
5. **Dataset Juga Tersedia di `/playground`:** Mekanisme pre-load salinan baca-saja dataset CSV per eksekusi juga diaktifkan pada halaman `/playground` (mode Python).
6. **Tampilan Beranda & Navbar Minimal:**
   - **Beranda** menampilkan daftar kartu kursus secara berurutan (dibaca dinamis dari metadata kursus berbasis data) lengkap dengan catatan **"Prasyarat"**.
   - **Navbar** disederhanakan agar hanya menampilkan **Beranda**, **Playground**, dan **Keluar** (serta menghapus/tidak menyertakan tautan seperti `"Community"` dan `"Pricing"`).

---

## 1. Daftar Bab Kurikulum Python Menengah (12 Bab)

Prinsip umum:
- Identifier course: `python-menengah`
- Jumlah bab: 12 bab (Bab 11 ditandai **opsional**)
- Bahasa materi: Bahasa Indonesia; istilah teknis (`slice`, `unpacking`, `comprehension`, `scope`, `lambda`, `dataclass`, `regex`, `pipeline`, dll.) tetap dalam bahasa Inggris.
- Setiap bab maksimal memuat **3–4 konsep baru** agar kurva belajar terjaga dan bebas duplikasi setelah konsep dasar tertentu ditambal di Beginner (lihat Bagian 3).

| Bab | Slug | Judul | Tujuan Belajar | Konsep Baru (maks 4) | Prasyarat |
|---:|---|---|---|---|---|
| 1 | `manipulasi-string-teks` | Manipulasi string dan pembersihan teks | Pelajar dapat memotong bagian string memakai slicing, membersihkan spasi/kapitalisasi kotor dengan method string, memecah teks terstruktur menjadi list, dan memformat angka rapi di `f-string`. | 1. Indexing negatif & slicing string (`[start:stop:step]`)<br>2. Method pembersihan teks (`.strip()`, `.lower()`, `.upper()`, `.title()`, `.replace()`)<br>3. Pemecahan & pengecekan teks (`.split()`, `.startswith()`, `.endswith()`)<br>4. Format specifier `f-string` (`:.2f`, `,`) | Beginner Bab 1 (`f-string`), Bab 3 (`str`, `str()`, `int()`, `float()`), Bab 7 (indeks `0`) |
| 2 | `list-lanjutan-unpacking` | List lanjutan dan tuple unpacking | Pelajar dapat mengambil irisan list, memodifikasi list dengan method penghapusan/pengurutan, dan membongkar koleksi memakai *tuple unpacking*. | 1. Negative indexing (`[-1]`) & slicing list (`[a:b]`)<br>2. Method mutasi list (`.pop()`, `.remove()`, `.insert()`, `.extend()`)<br>3. Pengurutan `.sort()` (*in-place*) vs `sorted()` (*return* list baru) + `reverse=True`<br>4. *Tuple unpacking* (termasuk pertukaran `a, b = b, a` & `*rest`) | Beginner Bab 2 (variabel), Bab 7 (`list`, `len()`, `.append()`, `in`/`not in`), Bab 9 (`tuple`, `sorted()`), Menengah Bab 1 |
| 3 | `kontrol-loop-pola-iterasi` | Kontrol loop dan pola iterasi | Pelajar dapat membangun urutan angka dengan `range()`, mengontrol alur loop memakai `break`/`continue`, dan melintasi indeks maupun dua koleksi sejajar dengan `enumerate()` dan `zip()`. | 1. `range(start, stop, step)`<br>2. Kontrol alur `break` dan `continue`<br>3. `enumerate()` (indeks + nilai) dan `zip()` (iterasi paralel)<br>4. Loop bersarang (*nested loop*) sederhana untuk tabel 2D | Beginner Bab 6 (`if/elif/else`), Bab 8 (`for`, `while`, akumulator), Menengah Bab 2 (*unpacking*) |
| 4 | `comprehension` | Comprehension | Pelajar dapat meringkas pola transformasi dan penyaringan koleksi ke dalam *list comprehension*, *dict comprehension*, dan *set comprehension* yang ringkas. | 1. *List comprehension* dasar (`[expr for x in iterable]`)<br>2. *List comprehension* dengan filter (`if` di belakang) & kondisi nilai (`if/else` di depan)<br>3. *Dict comprehension* (`{k: v for ...}`)<br>4. *Set comprehension* (`{expr for ...}`) | Beginner Bab 4 (*ternary* `"a" if cond else "b"`), Bab 8 (`for`), Bab 9 (`dict`, `set`), Menengah Bab 2–3 |
| 5 | `dictionary-lanjutan-bersarang` | Dictionary lanjutan dan data bersarang | Pelajar dapat mengakses dan menghapus key dictionary secara aman memakai `.get()` dan `.pop()`, memahami nilai kosong `None`, serta mengolah struktur tabular `list of dicts` dan `dict of lists`. | 1. Akses & mutasi aman `dict` (`.get(k, default)`, `.setdefault()`, `del` / `.pop()`)<br>2. Nilai `None`, `is None` / `is not None`, & *truthiness* (`if not data:`)<br>3. Data bersarang (`list of dicts` & `dict of lists`) | Beginner Bab 9 (`dict`, mutasi `d[k] = v`, `.keys()`, `.values()`, `.items()`), Menengah Bab 2–4 |
| 6 | `fungsi-lanjutan-lambda` | Fungsi lanjutan, scope, lambda, type hints, dan docstring | Pelajar dapat menulis fungsi fleksibel dengan *default/keyword arguments*, memahami ruang lingkup variabel (*scope*), memakai `lambda` untuk pengurutan kustom, serta menulis *type hints* dan *docstring*. | 1. *Default parameter*, *keyword arguments*, & multiple return values<br>2. *Scope* lokal vs global (aturan pembacaan & menghindari mutasi global)<br>3. Fungsi `lambda` (termasuk `key=` pada `sorted()`/`min()`/`max()`) + `any()`/`all()`<br>4. *Type hints* (`def f(x: int) -> str:`) & *docstring* (`"""..."""`) | Beginner Bab 7 (`sum`, `min`, `max`), Bab 4 (`round`, `abs`), Bab 10 (`def`, `return`), Menengah Bab 2–5 |
| 7 | `error-lanjutan-validasi` | Error lanjutan dan validasi data | Pelajar dapat menangkap beberapa jenis *exception* spesifik sekaligus, memanfaatkan blok `else`/`finally`, memeriksa tipe aman dengan `isinstance()`, dan melempar error memakai `raise` saat memvalidasi baris data. | 1. Multi-`except` (`KeyError`, `IndexError`, `TypeError`, `FileNotFoundError`) & `except Error as e:`<br>2. Blok `else` dan `finally` pada `try/except`<br>3. Melempar error secara eksplisit dengan `raise ValueError(...)`<br>4. Validasi tipe aman dengan `isinstance()` (*defensive validation*) | Beginner Bab 11 (`try/except ValueError`, `ZeroDivisionError`), Menengah Bab 5–6 |
| 8 | `csv-json-dataset` | CSV dan JSON dengan dataset terpasang | Pelajar dapat membaca dataset CSV terpasang (termasuk melewati baris kosong/kotor) memakai modul `csv`, mengolah barisnya, serta mengekspor ringkasan ke format JSON memakai modul `json`. | 1. Membaca & menulis CSV dengan `csv.reader`, `csv.DictReader`, & `csv.writer` (`newline=""`, `encoding="utf-8"`)<br>2. Parsing & serialisasi JSON (`json.load`/`json.loads`, `json.dump`/`json.dumps`, `indent`, `ensure_ascii`)<br>3. Mode file `"a"` (append) & iterasi objek file baris per baris (`for baris in f:`)<br>4. Pemetaan struktur CSV (`list of dicts`) <-> JSON | Beginner Bab 12 (`with open`, `"r"`/`"w"`, `StringIO`), Menengah Bab 5–7 |
| 9 | `stdlib-untuk-data` | Standard library untuk data | Pelajar dapat menormalisasi format tanggal campuran dari dataset memakai `datetime`, menghitung ringkasan statistik dengan `statistics`, serta menghitung frekuensi dan pengelompokan cepat memakai `Counter` dan `defaultdict`. | 1. `datetime.date` / `datetime.datetime.strptime()` & `.strftime()` (serta `timedelta`)<br>2. Modul `statistics` (`mean()`, `median()`, `stdev()`, `pstdev()`)<br>3. `collections.Counter` (`.most_common()`)<br>4. `collections.defaultdict` untuk pengelompokan (*grouping*) | Beginner Bab 12 (`import`), Menengah Bab 5, 6, 8 |
| 10 | `dasar-oop-dataclass` | Dasar OOP (`class`, `__init__`, `__repr__`, `@dataclass`) | Pelajar dapat memodelkan entitas data (seperti transaksi atau mahasiswa) sebagai objek memakai `class` dan `@dataclass`, mendefinisikan atribut serta method, dan mencetak representasinya dengan rapi. | 1. Konsep `class` & *instance*, konstruktor `__init__`, dan parameter `self`<br>2. Method objek & enkapsulasi logika per baris data<br>3. Method spesial `__repr__` untuk tampilan objek yang jelas<br>4. `@dataclass` dari modul `dataclasses` (+ default field / method di dataclass) | Menengah Bab 6 (fungsi, type hints), Bab 7 (validasi `raise`), Bab 9 |
| 11 *(Opsional)* | `regex-pembersihan-data` | Regex untuk pembersihan data *(Opsional — bukan syarat Bab 12)* | Pelajar dapat mengenali pola teks kotor (harga berimbuhan mata uang, spasi ganda, format ID/kode) menggunakan modul `re` untuk ekstraksi dan normalisasi data. | 1. Pola dasar `re` (`\d`, `\w`, `\s`, `+`, `*`, `?`, `[]`, grup `()`) & raw string `r"..."`<br>2. `re.search()` & `re.match()` (mengakses `.group()` dan menangani `None`)<br>3. `re.findall()` untuk mengekstrak angka/kode<br>4. `re.sub()` untuk menormalisasi teks kotor | Menengah Bab 1 (string methods), Bab 5 (`None` & `is None`), Bab 7 |
| 12 | `proyek-akhir-pipeline-penjualan` | Proyek akhir: pipeline penjualan | Pelajar dapat merangkai seluruh keterampilan Python Menengah (tanpa regex wajib) menjadi *pipeline* ETL mini: membaca dataset penjualan kotor memakai `csv.DictReader`, membersihkan & memvalidasi dengan method string + `try/except`, mengagregasi per kota, dan menyimpan hasilnya ke file JSON. | *Bab sintesis (0–1 pola baru):*<br>1. Arsitektur mini *pipeline* Extract -> Clean/Validate -> Aggregate -> Load (JSON)<br>2. Memisahkan fungsi helper (`bersihkan_baris`, `agregasi_per_kota`, `simpan_laporan`) + pencatatan baris kotor/duplikat yang dilewati | Menengah Bab 1–10 *(tidak mensyaratkan Bab 11)* |

---

## 2. Cek Celah (*Gap Check*) terhadap Isi Python Beginner yang Sebenarnya

Audit berikut didasarkan langsung pada pembacaan seluruh 12 file MDX di `src/content/courses/python/01-hello-world.mdx` s.d. `12-modul-file-io.mdx`.

### Matriks Celah Per Bab Menengah

| Bab Menengah | Sudah Ada di Beginner *(jangan diduplikasi)* | Celah di Beginner yang Diputuskan Ditambal di Beginner *(lihat Bagian 3)* | Konsep yang Tetap Diajarkan Penuh di Bab Menengah ini |
|---|---|---|---|
| **Bab 1: Manipulasi string** | - Kutip `'...'` / `"..."`, `#` komentar (Bab 1)<br>- `str`, `type()`, `int()`, `float()`, `f-string` dasar `{var}` (Bab 3)<br>- `.splitlines()` (Bab 12), `", ".join()` (Bab 9) | - **`str()`** -> ditambal di Beginner Bab 3 (`03-tipe-data-string.mdx`) | - Indexing negatif & slicing string (`[start:stop:step]`)<br>- `.strip()`, `.lower()`, `.upper()`, `.title()`, `.replace()`, `.split()`, `.startswith()`, `.endswith()`<br>- Format specifier `f-string` (`:.2f`, `:,`) |
| **Bab 2: List lanjutan & unpacking** | - List literal `[...]`, indeks `0`, mutasi `list[i] = x`, `len()`, `.append()` (Bab 7)<br>- Tuple literal `(a, b)` & `sorted(set(...))` sepintas (Bab 9) | - **`in` / `not in`** -> ditambal di Beginner Bab 7 (`07-list.mdx`) | - Indexing negatif & slicing list (`[:]`)<br>- `.pop()`, `.remove()`, `.insert()`, `.extend()`, `.sort()` vs `sorted(..., reverse=True)`<br>- **Tuple unpacking** (`a, b = b, a`, `awal, *_, akhir = ...`) |
| **Bab 3: Kontrol loop & iterasi** | - `for item in daftar:`, akumulator `+=`, `for` + `if`, `while` dengan counter (Bab 8) | — | - `range()`, `break`, `continue`, `enumerate()`, `zip()`, *nested loop* |
| **Bab 4: Comprehension** | - Ternary `"a" if cond else "b"` (Bab 4)<br>- Loop `for` + `.append()` / `if` (Bab 7–8)<br>- Literal `list`, `dict`, `set` (Bab 7, 9) | - `in` / `not in` (dari tambalan Bab 7 Beginner) | - *List*, *dict*, dan *set comprehension* (filter `if` di kanan vs kondisi `if/else` di kiri) |
| **Bab 5: Dictionary lanjutan & bersarang** | - Literal `{"kunci": "nilai"}` & baca `profil["nama"]` (Bab 9) | - **Mutasi dict `d[k] = v` & `.items()`** (bersama `.keys()`, `.values()`) -> ditambal di Beginner Bab 9 (`09-dictionary-tuple-set.mdx`) | - `.get(k, default)`, `.setdefault()`, `del`, `.pop()`<br>- **`None`**, `is None` / `is not None`, & *truthiness* (`if not data:`)<br>- `list of dicts` dan `dict of lists` |
| **Bab 6: Fungsi lanjutan, scope, lambda** | - `def`, parameter posisi, `pass`, `return`, `print()` vs `return`, multi-`return` (Bab 10) | - **`round()`, `abs()`** -> ditambal di Beginner Bab 4 (`04-operator.mdx`)<br>- **`sum()`, `min()`, `max()`** -> ditambal di Beginner Bab 7 (`07-list.mdx`) | - Default parameter, keyword arguments, multiple return values<br>- *Scope* lokal vs global<br>- `lambda`, `key=` pada `sorted()`/`min()`/`max()`, `any()`, `all()`<br>- *Type hints* & *docstring* |
| **Bab 7: Error lanjutan & validasi data** | - `try:` / `except ValueError:` dan `except ZeroDivisionError:` (Bab 11) | — | - Multi-`except` (`KeyError`, `IndexError`, `TypeError`, `FileNotFoundError`), `except Error as e:`<br>- Blok `else:` dan `finally:`, `raise ValueError(...)`<br>- **`isinstance()`** (hanya ada di `check.code` tersembunyi Beginner, resmi diajarkan di sini) |
| **Bab 8: CSV & JSON dengan dataset terpasang** | - `with open(..., "r"/"w")`, `f.write()`, `f.read()`, `.splitlines()`, `import`, `StringIO` (Bab 12) | — | - Modul `csv` (`reader`, `DictReader`, `writer`, `newline=""`, `encoding="utf-8"`)<br>- Modul `json` (`load`/`loads`, `dump`/`dumps`, `indent`, `ensure_ascii`)<br>- **Mode file `"a"` dan iterasi baris (`for baris in f:`)** |
| **Bab 9: Standard library untuk data** | - `import math` (`sqrt`, `ceil`) (Bab 12) | — | - `datetime` (`strptime`, `strftime`, `timedelta`), `statistics` (`mean`, `median`, `stdev`), `collections.Counter`, `collections.defaultdict` |
| **Bab 10: Dasar OOP & `@dataclass`** | - Pemanggilan method pada objek bawaan (`.append()`, `.join()`, `.read()`) | — | - `class`, `__init__`, `self`, atribut & method, `__repr__`, `@dataclass` |
| **Bab 11 *(Opsional)*: Regex** | - Pembersihan teks dasar (Menengah Bab 1) | — | - Modul `re` (`search`, `match`, `findall`, `sub`), raw string `r"..."`, `None` handling |
| **Bab 12: Proyek akhir pipeline penjualan** | - Gabungan Menengah Bab 1–10 | — | - Orkestrasi ETL mini (`csv.DictReader`, pembersihan string + tanggal, `try/except`, dedup/skip log, agregasi per kota, ekspor JSON) |

---

## 3. Tambalan Konsep Beginner

Berdasarkan audit isi `src/content/courses/python/*.mdx` dan keputusan pemilik, celah konsep dasar berikut dipetakan agar **ditambal langsung di materi Python Beginner** (pada tahap implementasi terpisah setelah disetujui) dan **tidak diulang sebagai konsep baru di Menengah**:

### A. Konsep yang Dipetakan untuk Ditambal ke Bab Beginner

| Konsep Tambalan | Target File Bab Beginner | Alasan Pedagogis & Penempatan | Dampak ke Latihan Beginner / Audit |
|---|---|---|---|
| **`str()`** | `03-tipe-data-string.mdx` (Bab 3: Tipe data dan string) | Bab 3 sudah mengajarkan `int()` dan `float()`, serta `audit-alt-answers.ts` sudah menguji `str()` pada alternatif solusi Bab 1–5 (`py-01-02`, `py-02-02`, `py-05-02`). Menambahkan `str()` melengkapi segitiga konversi primitif. | Tambahan 1 paragraf + contoh singkat di materi; 3 latihan Bab 3 tetap utuh. |
| **`round()`, `abs()`** | `04-operator.mdx` (Bab 4: Operator) | Bab 4 membahas operasi numerik dan pembagian desimal `/` (mis. `rata_rata = (n1 + n2 + n3) / 3` yang sering menghasilkan pecahan panjang) serta selisih harga saham. `round(angka, n)` dan `abs(selisih)` pas sebagai fungsi bantu numerik. | Tambahan sub-paragraf & contoh di Bab 4; dapat dimanfaatkan langsung di `f-string` atau tetap menjaga `check` Bab 4 yang sudah ada. |
| **`in` / `not in` dan `sum()`, `min()`, `max()`** | `07-list.mdx` (Bab 7: List) | Bab 7 sudah mengajarkan `len(nilai)` pada list. Menambahkan pengecekan keanggotaan `88 in nilai` (`in` / `not in`, juga berlaku pada `str`) serta fungsi ringkasan bawaan `sum()`, `min()`, `max()` memberi siswa alat dasar membaca list sebelum masuk loop Bab 8. *(Catatan: pada Bab 8 Loop, tetap tegaskan kapan loop manual `for` dibutuhkan—mis. menghitung bersyarat atau akumulasi objek).* | Tambahan contoh di materi Bab 7; latihan `py-08-01` & `py-08-02` tetap aman (malah `audit-alt-answers.ts` `py-08-01` `alt1` sudah memakai `sum(transaksi)`!). |
| **Mutasi dictionary (`d[k] = v`) dan `.items()` (beserta `.keys()`, `.values()`)** | `09-dictionary-tuple-set.mdx` (Bab 9: Dictionary, tuple, set) | Bab 9 Beginner saat ini hanya mengajarkan membuat literal `{k: v}` dan membaca `profil["nama"]`. Menambah/memperbarui key (`profil["nilai"] = 90`) serta mengenal `.keys()`, `.values()`, dan `.items()` (yang bahkan sudah dipakai di cuplikan highlight `CourseDetail` pada `[course]/index.astro` baris 48!) menutup celah paling krusial sebelum Menengah Bab 5. | Tambahan 1 bagian penjelasan + contoh di materi Bab 9; latihan `py-09-01` (`alt2` di `audit-alt-answers.ts` sudah memakai `profil["nama"] = "Alya"`!) tetap valid. |

### B. Konsep yang Sengaja TETAP Diajarkan di Python Menengah (Tidak Dipindah ke Beginner)

1. **`None` dan operator identitas (`is None`, `is not None`)**: tetap di **Bab 5 Menengah**, diajarkan berpasangan dengan `dict.get()` dan validasi field opsional/hilang.
2. **`isinstance()`**: tetap di **Bab 7 Menengah**, karena Beginner belum membahas hierarki tipe/validasi defensif multi-tipe (`int`/`float` vs `bool`).
3. **Tuple unpacking (`a, b = b, a`, `k, v = ...`, `*rest`)**: tetap di **Bab 2 Menengah** (dan langsung dipakai di `enumerate`/`zip` Bab 3 serta `.items()` Bab 5 Menengah), agar Bab 2 Beginner tetap fokus pada logika dasar penukaran variabel memakai variabel bantuan sementara.
4. **Mode file `"a"` dan iterasi baris file (`for baris in f:`)**: tetap di **Bab 8 Menengah**, berpasangan dengan modul `csv` (`newline=""`, `encoding="utf-8"`) dan dataset terpasang 15–30 baris.

---

## 4. Rencana Latihan Per Bab (`py-m-{bab}-{nomor}`)

### Standar Kualitas Latihan (Mengikuti Pola Baru Bab 2 & Bab 5 Beginner)
- **ID:** `py-m-01-01` s.d. `py-m-12-03` (tetap setelah dipublikasikan).
- **Jumlah per bab:** 3 atau 4 latihan (`exercises.min(1).max(4)` sesuai `src/content/schema.ts`).
- **Gradien perancah (*fading scaffolding*):**
  1. **`terpandu`** (Latihan 1 tiap bab): menyertakan blok `**Contoh serupa:**` (domain analog, bukan jawaban langsung), langkah bernomor jelas, serta `starter` berisi kerangka dengan bagian kosong `___` / komentar penuntun (rasio baris non-komentar identik solusi < 50% dan tanpa ekspresi inti solusi agar lulus `inspectStarterSimilarity` di `scripts/verify-content.ts`).
  2. **`terapkan`** (Latihan 2 dan/atau 3): tanpa `**Contoh serupa:**`, instruksi spesifikasi input-proses-output tegas, `starter` hanya komentar penuntun atau signature fungsi kosong (`def nama(...): pass`) tanpa baris jawaban.
  3. **`gabungan`** (Latihan terakhir tiap bab): menggabungkan beberapa konsep bab ini + bab sebelumnya pada kasus olah data nyata; `starter` minimal.
- **Kebijakan cek:**
  - Fungsi diuji dengan `check.type: custom` lewat **pemanggilan fungsi untuk beberapa masukan** (termasuk kasus batas) agar solusi *hardcode* gagal.
  - Output file/JSON diuji dengan `check.type: custom` (`os.path.exists(...)`, `json.load(...)`, struktur & nilai).
  - *Peringatan skema `variable`:* Karena `getGlobal` pada `python.worker.ts` & `verify-content.ts` memakai `json.dumps(name)`, `check: variable` **hanya** untuk tipe JSON-native (`int`, `float`, `str`, `bool`, `list`, `dict`). Untuk `tuple`, `set`, instance `class`/`dataclass`, atau `datetime`, selalu gunakan `check.type: custom`.

### Tabel Rencana Latihan Lengkap (42 Latihan)

#### Bab 1 — `manipulasi-string-teks` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-01-01` | `terpandu` | `variable` | Bersihkan string nama kota kotor `"  bandung \n"` memakai `.strip()` dan `.title()`, simpan ke `kota_bersih`. Starter memakai kerangka `___`. |
| `py-m-01-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `bersihkan_harga(teks)` yang menghapus `"Rp"`, titik ribuan `"."`, dan spasi dari input seperti `" Rp 150.000 "` lalu mengembalikan `int`. Uji 3 masukan (`" Rp 150.000 "`, `"Rp25.000"`, `" 5000 "`). |
| `py-m-01-03` | `terapkan` | `stdout` (`cases` 3 `stdin`) | Baca satu baris teks CSV dari `input()` (mis. `" Alya , informatika , 88 "`), pecah dengan `.split(",")`, bersihkan spasi & huruf dengan `.strip()`/`.title()`, lalu cetak `"<Nama> (<Jurusan>) - Nilai: <Nilai>"`. |
| `py-m-01-04` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `ringkas_transaksi(baris_teks)` dari format `" 1 | notebook | 3 | 25000.5 "` (pemisah `|`): normalkan nama produk ke Title Case, hitung `jumlah * harga`, dan kembalikan string berformat `"Notebook: Rp75,001.50"` (`:,.2f`). Uji 2 variasi input. |

#### Bab 2 — `list-lanjutan-unpacking` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-02-01` | `terpandu` | `custom` | Dari list harga `[102.5, 105.0, 103.5, 108.25, 109.75]`, ambil 3 harga terakhir memakai negative slicing ke `tiga_terakhir`, dan bongkar elemen pertama & terakhir ke `(awal, akhir)` memakai `awal, *_, akhir = ...`. |
| `py-m-02-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `kelola_antrean(daftar, baru, batal)` yang menyalin list (tanpa memutasi input), menambah `baru` ke akhir, menghapus `batal` jika `batal in daftar` (`.remove()`), dan mengurutkan hasilnya menurun dengan `.sort(reverse=True)`. Uji dengan `batal` ada dan tidak ada + cek list input tidak berubah. |
| `py-m-02-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `dua_tertinggi(daftar_nilai)` yang mengurutkan salinan list menurun dengan `sorted(..., reverse=True)` tanpa mengubah list asli, lalu membongkar dua nilai teratas menjadi tuple `(juara_1, juara_2)`. Uji 2 list berbeda + pastikan list asli tetap utuh. |

#### Bab 3 — `kontrol-loop-pola-iterasi` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-03-01` | `terpandu` | `stdout` | Gunakan `enumerate(daftar_produk, start=1)` untuk mencetak daftar bernomor `"1. Notebook"`, `"2. Mouse"`, `"3. Keyboard"` dari list produk. |
| `py-m-03-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `cari_pertama_di_bawah(daftar_stok, batas)` menggunakan loop + `enumerate` + `break` untuk mengembalikan indeks pertama yang stoknya `< batas`, atau `-1` jika semua aman. Uji kasus ketemu di awal, di tengah, dan tidak ketemu. |
| `py-m-03-03` | `terapkan` | `variable` | Diberikan dua list sejajar `produk = ["Notebook", "Mouse", "Pulpen"]` dan `harga = [25000, -1, 5000]`, gunakan `zip()` dan `continue` untuk melewati harga `<= 0` dan menyusun list `katalog` berisi `["Notebook: 25000", "Pulpen: 5000"]`. |
| `py-m-03-04` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `hitung_omzet_harian(tabel_baris)` yang menerima list 2D `[[jumlah, harga], ...]` (melewati baris dengan `jumlah <= 0` memakai `continue`), memakai loop + unpacking untuk mengembalikan total omzet valid. Uji 2 tabel termasuk tabel kosong & baris negatif. |

#### Bab 4 — `comprehension` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-04-01` | `terpandu` | `variable` | Dari `nilai_mentah = [88, 57, 72, 64, 91]`, buat list `lulus` berisi nilai `>= 70` memakai *list comprehension* `[___ for ___ in ___ if ___]`. |
| `py-m-04-02` | `terapkan` | `custom` | Dari list nama kota kotor `[" bandung", "Jakarta ", "BANDUNG", "surabaya "]`, gunakan *set comprehension* + `.strip().title()` untuk menghasilkan set unik `kota_unik`, lalu buat `label_kota` dengan *list comprehension* terurut `sorted(...)`. Cek `isinstance(kota_unik, set)` dan isi kedua variabel. |
| `py-m-04-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `peta_predikat(daftar_pasangan)` yang menerima list tuple `[("Alya", 88), ("Citra", 64), ...]` dan mengembalikan *dict comprehension* `{nama: ("Lulus" if n >= 70 else "Remedial") for nama, n in ...}` hanya untuk nilai `0 <= n <= 100`. Uji 2 dataset input termasuk nilai di luar rentang. |

#### Bab 5 — `dictionary-lanjutan-bersarang` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-05-01` | `terpandu` | `custom` | Diberikan `stok = {"Notebook": 10, "Mouse": 5, "Lama": 1}`, hapus `"Lama"` memakai `.pop("Lama")`, ambil nilai `"Monitor"` secara aman dengan `.get("Monitor", 0)` ke variabel `monitor`, dan cek tipe `None` memakai `kosong = stok.get("TidakAda")` serta `is_kosong = kosong is None`. |
| `py-m-05-02` | `terapkan` | `stdout` | Diberikan *dict of lists* `nilai_jurusan = {"Informatika": [88, 64], "Statistika": [72, 57]}`, iterasi dengan `.items()` dalam urutan terurut nama jurusan (`sorted(...)`) dan cetak `"<Jurusan>: rata-rata <hasil>"` (`round(sum(daftar) / len(daftar), 1)`). |
| `py-m-05-03` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `cari_email_aman(daftar_pelanggan, target_nama)` atas data `list of dicts` di mana kunci `"email"` bisa tidak ada, bernilai `None`, atau string kosong `""`. Kembalikan email bersih jika ada (`is not None` dan truthy), atau `"Email belum tersedia"` jika kosong/tidak ditemukan. Uji 4 kasus (ada email, `None`, `""`, nama tidak ada). |
| `py-m-05-04` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `rekap_per_kategori(transaksi)` dari `list of dicts` (`[{"kategori": "Alat tulis", "jumlah": 3, "harga": 25000}, ...]`) yang mengembalikan dictionary total omzet per kategori menggunakan `.get(kat, 0)`. Uji 2 daftar transaksi berbeda termasuk list kosong. |

#### Bab 6 — `fungsi-lanjutan-lambda` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-06-01` | `terpandu` | `custom` (multi-call fungsi) | Buat fungsi `hitung_tagihan(harga: int, jumlah: int = 1, diskon_persen: float = 0.0) -> float` lengkap dengan *type hints* dan *docstring*, yang mengembalikan `round(harga * jumlah * (1 - diskon_persen / 100), 2)`. Uji positional, default, keyword call, dan `bool(hitung_tagihan.__doc__)`. |
| `py-m-06-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `cek_kelengkapan(daftar_baris)` yang memakai `all()` dan `any()` untuk mengembalikan tuple `(semua_punya_kota: bool, ada_omzet_tinggi: bool)` tanpa menyentuh variabel global apa pun. Uji 3 skenario daftar baris. |
| `py-m-06-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `urutkan_mahasiswa(daftar)` yang menerima `list of dicts` (`{"nama": ..., "nilai": ...}`) dan mengembalikan list baru terurut berdasarkan `"nilai"` tertinggi ke terendah lalu `"nama"` A–Z memakai `sorted(..., key=lambda m: (-m["nilai"], m["nama"]))`. Uji termasuk kasus nilai seri & cek list input tidak termutasi. |

#### Bab 7 — `error-lanjutan-validasi` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-07-01` | `terpandu` | `custom` (multi-call fungsi) | Buat fungsi `ambil_int_aman(kamus, kunci)` dengan multi-`except` (`KeyError`, `ValueError`, `TypeError`) untuk mengonversi `int(kamus[kunci])`, mengembalikan angkanya bila berhasil, atau `None` jika gagal. Uji kunci valid, `KeyError`, `"abc"` (`ValueError`), dan `None` (`TypeError`). |
| `py-m-07-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `validasi_nilai(nilai)` yang memeriksa `isinstance(nilai, (int, float)) and not isinstance(nilai, bool)` serta `0 <= nilai <= 100`. Jika gagal, `raise ValueError(...)`; jika valid, kembalikan `float(nilai)`. Uji nilai valid (`88`, `75.5`) dan invalid (`-1`, `105`, `"80"`, `True`) memicu `ValueError`. |
| `py-m-07-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `proses_baris_aman(baris_list)` yang memproses tiap dict `{"nama": ..., "nilai": ...}` memakai `try / except ... as e / else / finally`, mengembalikan dict `{"valid": [...], "error": [...], "total_dicek": int}`. Uji campuran baris valid dan berbagai baris rusak (nilai kosong, `KeyError`, `ValueError`). |

#### Bab 8 — `csv-json-dataset` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-08-01` | `terpandu` | `variable` | Buka dataset terpasang `nilai_mahasiswa.csv` (15–30 baris dengan spasi tepi, huruf acak, baris kosong/nilai hilang deterministik) memakai `with open("nilai_mahasiswa.csv", "r", encoding="utf-8", newline="")` dan `csv.DictReader`, lewati baris kosong/nilai tidak valid, dan hitung jumlah mahasiswa berstatus `"lulus"` (setelah `.strip().lower()`) ke variabel `jumlah_lulus`. |
| `py-m-08-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `filter_penjualan_kota(nama_file, kota)` yang membaca `penjualan.csv` (atau file uji berkolom sama) memakai `csv.DictReader`, membersihkan spasi/kapitalisasi `kota`, melewati baris rusak (`jumlah`/`harga_satuan` hilang atau format `"Rp ..."` dibersihkan sesuai spesifikasi latihan), lalu mengembalikan `list of dicts` `{transaksi_id, produk, total}`. Uji pada `"Bandung"`, `"Jakarta"`, dan `"Medan"`. |
| `py-m-08-03` | `terapkan` | `custom` (cek file JSON) | Baca `pelanggan.csv` dengan `csv.DictReader`, abaikan baris kosong/duplikat `pelanggan_id`, kelompokkan daftar nama pelanggan bersih per `segmen` (ternormalisasi `.strip().lower()`), lalu tulis ke `"ringkasan_segmen.json"` dengan `json.dump(..., indent=2)`. Validasi keberadaan file & isi `json.load(...)`. |
| `py-m-08-04` | `gabungan` | `custom` (cek file CSV & JSON) | Baca `harga_saham.csv`, lewati baris yang `harga_buka`/`harga_tutup`/`volume`-nya hilang atau tidak valid, hitung `perubahan = round(float(tutup) - float(buka), 2)`, lalu simpan hasil bersih ke `"ringkasan_saham.json"` sebagai list `{tanggal, ticker, perubahan, volume}`. Validasi dengan `json.load`. |

#### Bab 9 — `stdlib-untuk-data` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-09-01` | `terpandu` | `custom` (multi-call fungsi) | Buat fungsi `parse_tanggal_fleksibel(teks)` yang menerima 3 format tanggal tetap di dataset (`"%Y-%m-%d"`, `"%d-%m-%Y"`, `"%Y/%m/%d"`) memakai `datetime.strptime` + loop/`try except ValueError`, lalu mengembalikan format standar `"YYYY-MM-DD"`. Uji 3 format tersebut + 1 tanggal invalid (memicu `ValueError` atau mengembalikan `None` sesuai instruksi). |
| `py-m-09-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `ringkasan_statistik(daftar_angka)` memakai `statistics` (`mean`, `median`, `stdev`) yang mengembalikan `{"mean": ..., "median": ..., "stdev": ...}` dibulatkan 2 desimal (`stdev = 0.0` bila panjang `< 2`). Uji list ganjil, genap, dan 1 elemen. |
| `py-m-09-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `analisis_penjualan_produk(nama_file)` yang membaca dataset penjualan bersih/dibersihkan (`penjualan.csv`), memakai `Counter` untuk total unit per `produk` bersih dan `defaultdict(int)` untuk total omzet per `kategori` bersih, lalu mengembalikan `{"top_produk": ..., "omzet_kategori": ...}`. Uji pada `penjualan.csv` dan file uji mini. |

#### Bab 10 — `dasar-oop-dataclass` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-10-01` | `terpandu` | `custom` (cek class & method) | Buat class biasa `Mahasiswa` dengan `__init__(self, nama, nilai)`, method `is_lulus(self)` (`True` jika `nilai >= 70`), dan `__repr__(self)` (`"Mahasiswa(nama='Alya', nilai=88)"`). Uji membuat 2 instance (`88` dan `64`) dan memeriksa atribut, `is_lulus()`, dan `repr(...)`. |
| `py-m-10-02` | `terapkan` | `custom` (cek `@dataclass`) | Buat `@dataclass` bernama `Transaksi` dengan field `produk: str`, `jumlah: int`, `harga_satuan: int`, serta method `total(self) -> int`. Uji instansiasi, kesetaraan dua instance bernilai sama (`==`), dan `total()`. |
| `py-m-10-03` | `gabungan` | `custom` (cek class + dataset CSV) | Buat `@dataclass` `BarisSaham` (`tanggal: str`, `ticker: str`, `buka: float`, `tutup: float`, `volume: int`) dengan method `selisih(self) -> float`, lalu tulis fungsi `muat_saham(nama_file)` yang membaca `harga_saham.csv` (melewati baris kosong/hilang) menjadi `list[BarisSaham]`. Uji memanggil `muat_saham("harga_saham.csv")` dan mengecek jumlah objek valid, tipe `BarisSaham`, dan `selisih()` item pertama. |

#### Bab 11 *(Opsional)* — `regex-pembersihan-data` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-11-01` | `terpandu` | `custom` (multi-call fungsi) | Buat fungsi `ekstrak_angka(teks)` memakai `re.findall(r"\d+", teks)` untuk mengambil angka dari teks seperti `"Rp 150.000,-"` -> `150000`, atau `None` jika tidak ada digit. Uji 3 variasi teks. |
| `py-m-11-02` | `terapkan` | `custom` (multi-call fungsi) | Buat fungsi `rapikan_spasi(teks)` memakai `re.sub(r"\s+", " ", teks.strip())` untuk menormalisasi spasi ganda, tab, dan newline menjadi satu spasi tunggal. Uji 3 variasi string kotor. |
| `py-m-11-03` | `gabungan` | `custom` (multi-call fungsi) | Buat fungsi `ekstrak_kode_transaksi(teks)` memakai `re.search(r"TRX-(\d{4})-([A-Z]+)", teks)` yang menangani hasil `None` dengan aman dan mengembalikan tuple `(nomor, kota_kode)` atau `None`. Uji teks cocok dan gagal. |

#### Bab 12 — `proyek-akhir-pipeline-penjualan` (3 latihan)
*Catatan: Seluruh latihan Bab 12 diselesaikan **tanpa bergantung pada Bab 11 (Regex)**.*

| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-m-12-01` | `terpandu` | `custom` (multi-call fungsi) | Langkah 1 Pipeline: buat fungsi `bersihkan_baris(baris)` (menerima satu dict dari `csv.DictReader`) yang menormalkan `produk`, `kategori`, `kota` (`.strip().title()`), menormalkan format tanggal (Bab 9 `strptime`), membersihkan harga/angka berformat seperti `"Rp 150.000"` memakai `.replace()` + `.strip()` (tanpa `re`) + `try/except ValueError`, dan memvalidasi `jumlah > 0` serta `harga_satuan > 0` (jika gagal, `raise ValueError(...)`). Uji baris bersih, baris kotor dapat diperbaiki, dan baris rusak tak valid. |
| `py-m-12-02` | `terapkan` | `custom` (multi-call fungsi) | Langkah 2 Pipeline: buat fungsi `agregasi_per_kota(daftar_bersih)` dari list baris bersih yang memakai `defaultdict` untuk menghitung per kota: `{"total_omzet": int, "jumlah_transaksi": int, "total_unit": int}`. Uji pada data mini multi-kota. |
| `py-m-12-03` | `gabungan` | `custom` (cek fungsi + output JSON) | Langkah Final Pipeline End-to-End: buat fungsi `jalankan_pipeline(csv_masuk, json_keluar)` yang membaca `csv_masuk` (mis. `penjualan.csv` yang berisi 15–30 baris dengan cacat tetap & duplikat deterministik) memakai `csv.DictReader`, mengabaikan baris kosong/duplikat `transaksi_id`, memanggil `bersihkan_baris` + `try/except ValueError` per baris (mencatat `baris_valid` dan `baris_dilewati`), mengagregasi per kota, dan menyimpan ke `json_keluar` (`{"ringkasan_kota": ..., "baris_valid": ..., "baris_dilewati": ...}`). Uji langsung pada `penjualan.csv` dan fixture uji tambahan + cek file JSON hasil. |

*(Total rancangan: **39 latihan wajib** di Bab 1–10 & 12 + **3 latihan opsional** di Bab 11 = **42 latihan**.)*

---

## 5. Audit Dataset `public/datasets/*.csv` & Rencana Penyeragaman

### 5.1 Hasil Audit Kondisi Aktual `public/datasets/*.csv`

Saat ini seluruh 4 file di `public/datasets/` masih terlalu kecil (**5 baris data bersih + 1 header**) dan belum memiliki cacat terstruktur untuk latihan pembersihan:

| File | Kolom Aktual | Jumlah Baris Aktual | Status Kotor? | Catatan Konsistensi terhadap `docs/content-plan.md` & SQL V1 |
|---|---|---|---|---|
| `nilai_mahasiswa.csv` | `mahasiswa_id`, `nama`, `jurusan`, `semester`, `nilai_akhir`, `status` | 5 baris bersih | Belum ada | Cocok dengan `content-plan.md`. SQL V1 (`setupSql` terisolasi) kadang memakai alias kolom `nilai` atau `skor`. |
| `harga_saham.csv` | `tanggal`, `ticker`, `harga_buka`, `harga_tutup`, `volume` | 5 baris bersih (hanya ticker `DATA`) | Belum ada | Cocok dengan `content-plan.md`. SQL Bab 10 menyertakan ticker kedua `TECH`, sedangkan CSV saat ini belum punya. |
| `pelanggan.csv` | `pelanggan_id`, `nama`, `kota`, `bergabung`, `segmen` | 5 baris bersih | Belum ada | Cocok dengan `content-plan.md`. SQL V1 memakai tabel mini inline `(id, nama, kota, ...)`. |
| `penjualan.csv` | `transaksi_id`, `tanggal`, `produk`, `kategori`, `jumlah`, `harga_satuan`, `kota` | 5 baris bersih | Belum ada | Cocok dengan `content-plan.md`, tetapi **belum memiliki kolom `pelanggan_id`** untuk relasi ke `pelanggan.csv`. |

### 5.2 Skema Final Seragam & Spesifikasi Cacat Deterministik (15–30 Baris per File)

Sesuai keputusan pemilik, **tidak dibuat file kotor terpisah yang membingungkan**, melainkan keempat dataset di `public/datasets/*.csv` diperbesar menjadi **15 sampai 30 baris per file** dengan skema seragam dan **cacat tetap yang disengaja serta deterministik**:

1. **`nilai_mahasiswa.csv` (20 baris total termasuk header + cacat tetap):**
   - Kolom: `mahasiswa_id,nama,jurusan,semester,nilai_akhir,status`
   - Cacat deterministik (pada baris tertentu yang terdokumentasi tetap): spasi tepi (`" alya "`), kapitalisasi acak (`"INFORMATIKA"`, `"LULUS"`), baris kosong (`""`), nilai hilang (`""` / `"N/A"`), nilai di luar rentang (`120` atau `"-5"`), dan 1 baris duplikat `mahasiswa_id`.
2. **`harga_saham.csv` (22 baris total, 2 ticker `DATA` & `TECH`):**
   - Kolom: `tanggal,ticker,harga_buka,harga_tutup,volume`
   - Cacat deterministik: spasi tepi pada `ticker` (`" data "`), huruf kecil (`"tech"`), format tanggal campuran (`"2025-01-02"`, `"09-01-2025"`, `"2025/01/10"`), nilai hilang pada `volume`/`harga_tutup`, baris kosong, dan 1 duplikat tanggal+ticker.
3. **`pelanggan.csv` (18 baris total):**
   - Kolom: `pelanggan_id,nama,kota,bergabung,segmen`
   - Cacat deterministik: spasi tepi & huruf acak pada `kota`/`segmen` (`" BANDUNG "`, `"Mahasiswa"`), format tanggal `bergabung` bervariasi, baris kosong, 1 nilai hilang pada `kota`, dan 1 baris duplikat.
4. **`penjualan.csv` (25 baris total, diselaraskan relasi `pelanggan_id`):**
   - Kolom: `transaksi_id,tanggal,pelanggan_id,produk,kategori,jumlah,harga_satuan,kota`
   - Cacat deterministik: spasi tepi (`" bandung "`), huruf acak (`"ALAT TULIS"`, `"jakarta"`), angka berformat (`"Rp 150.000"`, `"Rp 25.000"`), baris kosong, nilai hilang (`jumlah = ""` atau `harga_satuan = "N/A"`), jumlah tidak valid (`"-2"` / `"0"`), format tanggal berbeda (`"02-02-2025"`, `"2025/02/03"`), serta 1–2 baris duplikat `transaksi_id`.

### 5.3 Penyelarasan dengan Python Beginner dan SQL V1
- **SQL V1:** Sesuai keputusan pemilik, **seluruh latihan SQL V1 tidak diubah**. Karena seluruh soal SQL di `src/content/courses/sql/*.mdx` memakai blok `setupSql` inline masing-masing (tidak membaca CSV), memperbesar dan memberi cacat pada `public/datasets/*.csv` **nol risiko** merusak `verify-content` maupun `audit-alt-answers` untuk SQL V1.
- **Python Beginner:** Latihan Beginner (Bab 1–12) juga tidak membaca CSV di `public/datasets/` secara langsung (Bab 12 membuat/membaca `"nilai.txt"` / `"laporan.txt"` / `StringIO`). Lima baris awal tiap CSV tetap selaras dengan nama/nilai contoh yang dikenal di Beginner (`Alya`, `Bima`, `Citra`, `Deni`, `DATA`, `Notebook`, `Bandung`, `Jakarta`), sedangkan cacat disengaja ditempatkan pada baris-baris deterministik berikutnya agar konsisten lintas materi.

---

## 6. Kebutuhan Platform *(Daftar Saja — Jangan Dikerjakan Sekarang)*

Berikut kebutuhan teknis platform sesuai keputusan **metadata kursus berbasis data**, **navbar minimal**, dan **dataset baca-saja lintas latihan & `/playground`**:

| # | Komponen / Kebutuhan | File Terkait di Repo | Detail Perubahan | Perkiraan Ukuran |
|---|---|---|---|---|
| 1 | **Metadata kursus berbasis data (pengganti enum `course` hardcoded)** | `src/content.config.ts`, `src/content/schema.ts`, `src/content/courses-meta/*.json` *(baru, 1 file per kursus)*, `src/lib/content-types.ts`, `src/lib/chapter-navigation.ts`, `src/components/CourseDetail.tsx`, `src/components/ChapterWorkspace.tsx` | - Buat collection baru `coursesMeta` (`src/content/courses-meta/*.json`) dengan skema Zod: `slug`, `title` (judul), `description` (deskripsi), `order` (urutan), `prerequisites` (array label/slug informatif), `status` (`aktif` \| `rencana` \| `ide` \| `draft`), `runtime` (`python` \| `sql` \| `js`), serta field opsional tampilan (`level`, `videoSrc`, `topics`, `highlights`). Gunakan `.passthrough()` / field opsional agar **extensible** untuk penamaan tier atau dekorasi masa depan tanpa membuatnya sekarang.<br>- Ubah `course` di `src/content/schema.ts` dan tipe TypeScript dari union literal (`z.enum(['python', 'sql', 'javascript'])`) menjadi `string` tervalidasi; `chapter-navigation.ts` mengurutkan kursus berdasarkan `order` dari metadata, bukan `COURSE_ORDER` hardcoded; runtime branching memakai properti `runtime` (default Python bila bukan `sql`).<br>- Hasil akhir: **menambah kursus baru = menambah folder konten MDX + 1 file metadata JSON, tanpa mengubah kode aplikasi.** *(Tabel Supabase `progress` & `last_position` sudah bertipe `text`, sehingga tidak butuh migrasi DB).* | **M** (6–7 file refactor tipe + skema collection baru + cek `astro check` & `vitest`) |
| 2 | **Beranda dinamis & penyederhanaan Navbar** | `src/pages/index.astro`, `src/pages/[course]/index.astro`, `src/components/SiteHeader.astro`, `src/lib/exercise-titles.ts`, *(opsional)* `src/components/HeaderAuthButton.tsx` | - **`index.astro` (Beranda):** baca `getCollection('coursesMeta')` dan jumlah bab dari `getCollection('courses')` secara dinamis, urutkan berdasarkan `order`, tampilkan kartu kursus lengkap dengan catatan **"Prasyarat"** informatif (tanpa gembok/kunci).<br>- **`[course]/index.astro`:** baca `title`, `description`, `prerequisites`, `topics`, `highlights`, `videoSrc` langsung dari metadata kursus alih-alih objek `COURSE_META` hardcoded.<br>- **`SiteHeader.astro`:** sederhanakan navbar menjadi hanya **Beranda** (`/`), **Playground** (`/playground`), dan **Keluar** (tombol auth/keluar via `HeaderAuthButton`)—menghapus dropdown `Learn`/`Practice` serta tidak menyertakan `"Community"` / `"Pricing"`.<br>- **`exercise-titles.ts`:** daftarkan judul ringkas untuk ID `py-m-01-01` s.d. `py-m-12-03` (atau pastikan fallback `getExerciseTitle` cukup rapi jika judul panjang). | **M** (4–5 file UI/halaman + uji tampilan responsif Beranda 3 kartu) |
| 3 | **Pre-load dataset baca-saja ke folder kerja tiap Run (Editor Bab & `/playground`)** | `src/lib/runners/types.ts`, `src/lib/runners/python-runtime.ts`, `src/lib/runners/python.worker.ts`, `src/components/Playground.tsx` | - Saat `python.worker.ts` inisialisasi, fetch seluruh CSV dari `/datasets/` (via manifest ringan atau daftar file dataset tetap) sekali per sesi worker ke cache memori.<br>- Di `executePython` (`python-runtime.ts`), setelah membuat `run_dir = tempfile.mkdtemp(prefix="codingdeh_")` dan `os.chdir(run_dir)`, salin seluruh CSV ke `run_dir` dan set mode baca-saja (`os.chmod(path, 0o444)`).<br>- Pada blok `finally` (`RUNTIME_CLEANUP_CODE`), ubah kembali izin file ke `0o644` sebelum `shutil.rmtree(run_dir, ignore_errors=True)` agar cleanup bersih.<br>- Karena `Playground.tsx` memakai `PythonRunner` yang sama, dataset otomatis tersedia pula di `/playground` (tambahkan catatan/daftar file dataset yang tersedia di panel info Playground). | **L** (lintas worker + runtime + unit test isolasi & read-only di `python-runtime.test.ts`) |
| 4 | **Akses dataset & validasi metadata di CLI (`verify-content`, `verify-examples`, `audit-alt-answers`)** | `scripts/verify-content.ts`, `scripts/verify-examples.ts`, `scripts/audit-alt-answers.ts`, *(helper preload Node bersama)* | - Buat helper preload bersama yang membaca `public/datasets/*.csv` via `node:fs/promises` dan menyuntikkannya ke `executePython` agar eksekusi CLI identik 100% dengan browser.<br>- Di `verify-content.ts`: tambahkan validasi silang bahwa setiap folder/frontmatter `course` punya file metadata di `coursesMeta` dan tidak ada ID duplikat.<br>- Di `verify-examples.ts`: jalankan contoh kode di `src/content/courses/python-menengah/*.mdx`.<br>- Di `audit-alt-answers.ts`: ubah daftar course dinamis (baca semua subdirektori di `src/content/courses/`) dan lengkapi kasus uji `alt1`/`alt2`/`wrong` untuk seluruh latihan `py-m-*`. | **M–L** (3 skrip + helper preload + ~42 kasus uji alternatif/salah) |
| 5 | **Pembaruan dokumentasi inti & tambalan Beginner** | `PRD.md`, `Brief.md`, `src/content/courses/python/03-tipe-data-string.mdx`, `04-operator.mdx`, `07-list.mdx`, `09-dictionary-tuple-set.mdx` | - Perbarui `PRD.md` & `Brief.md`: catat arsitektur metadata kursus berbasis data, penyederhanaan navbar (`Beranda`, `Playground`, `Keluar`), pre-load dataset 15–30 baris di editor & `/playground`, serta posisi `Python Menengah` di antara V1 dan track data lanjutan (definisi V1 tetap).<br>- Terapkan tambalan konsep Beginner di Bab 3, 4, 7, 9 sesuai Bagian 3A. | **S–M** (2 dokumen + 4 file MDX Beginner + re-run `verify-content` & `verify-examples`) |

---

## 7. Batasan Pyodide yang Relevan & Strategi Penanganannya

| Batasan Teknis Pyodide / Runner CodeHollow | Dampak pada Materi Python Menengah | Cara Menangani di Desain Latihan & Materi |
|---|---|---|
| **1. Tanpa akses jaringan (offline WASM sandbox)** | `urllib.request`, `requests`, `pip install` saat runtime tidak tersedia. | Seluruh latihan CSV/JSON (Bab 8, 9, 10, 12) memakai dataset terpasang lokal di `run_dir` atau string JSON lokal. |
| **2. `datetime.now()` / `date.today()` dan `random` tidak deterministik** | Output yang memakai waktu sistem sekarang atau angka acak gagal saat dicek otomatis. | Bab 9 fokus pada `datetime.strptime`, `.strftime`, dan selisih antar tanggal tetap dari dataset; semua cacat dataset disimpan statis (deterministik), dan fungsi contoh menghindari ketergantungan pada waktu nyata. |
| **3. Filesystem sementara per eksekusi (`tempfile.mkdtemp` + `shutil.rmtree`)** | File output siswa (mis. `.json`) di satu Run hilang saat Run selesai; latihan berikutnya tidak melihat file latihan sebelumnya. | Setiap latihan baca/tulis file harus mandiri: membaca CSV sumber read-only atau menulis lalu langsung membaca & memvalidasi file JSON dalam skrip yang sama. |
| **4. File dataset sumber bersifat baca-saja (`0o444`) di `run_dir`** | Percobaan membuka dataset sumber dengan mode `"w"` atau `"a"` akan memicu `PermissionError` (disengaja agar dataset asli tidak rusak). | Materi Bab 8 & 12 menegaskan bahwa dataset terpasang dibuka dengan mode `"r"`, sedangkan hasil olahan selalu ditulis ke file baru (mis. `"ringkasan_kota.json"` atau `"salinan.csv"`). |
| **5. `getGlobal` di `python.worker.ts` & `verify-content.ts` memakai `json.dumps()`** | `check: variable` gagal atau mengubah tipe untuk `set`, `tuple`, `datetime`, atau instance `class`/`@dataclass`. | Gunakan `check: variable` hanya untuk nilai JSON-native; gunakan `check: custom` untuk `tuple`, `set`, `datetime`, objek `class`/`@dataclass`, pemanggilan fungsi, dan isi file JSON. |
| **6. `input()` membungkam prompt (`_silent_prompt_input`)** | Teks prompt di `input("...")` tidak tampil di Terminal. | Minimalkan `input()` di Menengah (hanya dipakai saat melatih parsing stdin seperti `py-m-01-03`); utamakan fungsi berparameter dan pembacaan CSV terpasang. |
| **7. Timeout 10 detik & batas kode tersimpan 10 KB** | Loop berat atau dataset besar bisa mendekati timeout di perangkat lambat. | Dataset 15–30 baris per file cukup kaya untuk kasus kotor & agregasi, sekaligus selesai dieksekusi dalam beberapa milidetik. |

---

## 8. Risiko & Pertanyaan Tersisa

### Risiko Utama
1. **Performa & konsistensi pembacaan cacat di Bab 8–10:** Karena dataset `public/datasets/*.csv` kini mengandung baris kosong, format tanggal campuran, dan angka kotor sejak awal, latihan Bab 8–10 yang membaca file CSV langsung harus secara jelas menyebutkan baris mana yang dilewati atau dibersihkan agar tidak membingungkan siswa sebelum masuk Bab 12. *Mitigasi:* Beri helper/instruksi eksplisit di Bab 8–10 (mis. lewati baris bila kolom wajib kosong) dan simpan pembersihan terpadu lengkap di Bab 12.
2. **Kompatibilitas `os.chmod(..., 0o444)` + `shutil.rmtree` di Pyodide MEMFS:** Pada beberapa implementasi filesystem virtual Emscripten/MEMFS, menghapus file berizin `0o444` atau membuka mode `"w"` perlu diuji nyata apakah `PermissionError` muncul sesuai harapan dan `cleanup` tidak meninggalkan direktori `codingdeh_*`. *Mitigasi:* Jadikan pengujian permission & cleanup ini bagian wajib dari unit test saat implementasi pre-load dataset.
3. **False negative pada `check.type: custom`:** Variasi gaya implementasi fungsi/OOP (nama parameter, spasi, urutan key JSON) bisa ditolak jika cek terlalu kaku. *Mitigasi:* Setiap `py-m-*` wajib diuji minimal 2 solusi alternatif benar + 1 solusi salah khas di `scripts/audit-alt-answers.ts`.

### Pertanyaan Tersisa Sebelum Tahap B
*(Sebagian besar keputusan kurikulum & platform sudah terjawab di Bagian 0; tinggal 2 poin detail implementasi visual & data berikut jika ingin ditegaskan sebelum Tahap B dimulai:)*
1. **Aset visual kartu `Python Menengah` di Beranda:** Saat metadata kursus dibaca dinamis di `index.astro`, apakah kartu `Python Menengah` sementara memakai ulang video `/Python_anim.mp4`, atau kamu berencana menyiapkan video/ilustrasi baru?
2. **Apakah `/playground` perlu menampilkan daftar nama file dataset yang tersedia** (mis. `nilai_mahasiswa.csv`, `harga_saham.csv`, `pelanggan.csv`, `penjualan.csv`) di panel petunjuk/starter agar pengguna tahu file apa saja yang langsung bisa dibuka dengan `open("...")`?
