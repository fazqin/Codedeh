# Rencana Konten Kursus 3: OOP dan Struktur Data (`oop-struktur-data`)

> **Batas Dokumen Perencanaan:** Dokumen ini berisi profil kursus, aturan desain uji efisiensi berbasis hitungan langkah, peta kurikulum 12 bab (maksimal 4 konsep baru per bab), rincian 40 latihan (`py-oop-01-01` s.d. `py-oop-12-03`), standar *scaffolding*, dan rencana dampak teknis kecil. **Belum ada file kode, skema Zod, metadata JSON, bab MDX, atau dataset yang dibuat atau diubah.** Menunggu persetujuan pemilik sebelum masuk ke tahap implementasi.

---

## 1. Profil & Metadata Kursus

| Atribut | Nilai yang Direncanakan |
|---|---|
| **Slug** | `oop-struktur-data` |
| **Judul** | `OOP dan Struktur Data` |
| **Urutan (`order`)** | `3` *(setelah `Python Fondasi` [1] dan `Python Menengah` [2]; `SQL` bergeser ke [4], atau sebelum Kursus 4 `Algoritma dan Pemecahan Masalah`)* |
| **Prasyarat Informatif** | `["Python Menengah"]` *(bersifat advisori tanpa penguncian bab atau kursus, sesuai `docs/ROADMAP.md`)* |
| **Status Awal Implementasi** | `"segera"` saat metadata didaftarkan awal -> `"aktif"` saat Batch 1 siap dibangun Astro |
| **Runtime** | `python` (Pyodide Web Worker) |
| **Level Tampilan** | `MENENGAH–LANJUT` *(catatan: tanpa XP, badge, streak, atau gembok)* |
| **Cakupan Fondasi yang Dilanjutkan** | `src/content/courses/python-menengah/10-dasar-oop-dataclass.mdx` sudah mengajarkan `class`, `__init__`, `self`, atribut vs method, `@dataclass` + *type hints* field, serta menampilkan `__repr__` sebagai contoh kebiasaan. **Kursus 3 tidak mengulang sintaks dasar tersebut dari nol**, melainkan langsung melanjutkan ke enkapsulasi, pewarisan, komposisi, *dunder methods*, dan struktur data. |

---

## 2. Catatan Batasan Pyodide & Aturan Wajib Uji Efisiensi Berbasis Langkah

Sesuai `docs/ROADMAP.md` Bagian 5 dan keterbatasan sandbox Pyodide:

1. **Dilarang Mengukur Waktu Wall-Clock (`time.time()`, `time.perf_counter()`):**
   - Timer di browser/WASM tidak deterministik akibat perbedaan perangkat pengguna, *thermal throttling*, tab latar belakang, dan pembulatan resolusi timer browser (mitigasi Spectre).
   - **Aturan Keras:** Setiap latihan yang menguji efisiensi ($O(1)$ vs $O(n)$ vs $O(n^2)$ vs $O(\log n)$) **wajib menggunakan penghitung langkah/operasi deterministik**, bukan detik atau milidetik.
2. **Pola Counter Operasi pada `check.type: custom`:**
   - **Pembungkus/Koleksi Berlacak:** Mengirimkan objek urutan berkait/list khusus (`DaftarBerlacak` yang diperkenalkan sejak Bab 4) yang mencatat setiap akses `__getitem__` atau perbandingan, sehingga check menguji **(a) kebenaran nilai kembalian** dan **(b) `jumlah_langkah <= batas_maks`** untuk ukuran input $N$ tertentu (mis. $N = 500$ pada Bab 5, memisahkan $O(n) \le 500$ langkah dari $O(n^2) \approx 124.750$ langkah).
   - **Counter Eksplisit dalam Method Struktur Data:** Pada struktur data pointer/hash/tree (`find_with_steps`, `get_with_steps`, `search_with_steps`), method mengembalikan `(hasil, langkah)` atau mencatat atribut internal sehingga check memverifikasi bahwa traversal mengikuti sifat struktur data (mis. pencarian BST seimbang 15 node butuh $\le 4$ langkah; operasi `LRUCache` tetap $O(1)$ meski kapasitas/beban bertambah).
3. **Batasan Teknis Lain Pyodide Runner:**
   - **Timeout 10 detik & memori tab:** Ukuran input uji efisiensi cukup $N = 100\text{–}1.000$ elemen agar solusi $O(n^2)$ yang salah tetap selesai cepat dan gagal secara bersih oleh *assertion* batas langkah, bukan meledakkan timeout 10 detik.
   - **Batas kedalaman rekursi Python (~1.000):** Untuk tree berukuran kecil-menengah (15–31 node di Bab 11), rekursi aman; bila traversal memakai data lebih besar atau pointer berantai (Bab 8–9), utamakan pendekatan iteratif (`while curr is not None:`).
   - **`check: variable` vs `check: custom`:** Karena `getGlobal()` di `python.worker.ts` dan `audit-alt-answers.ts` memakai `json.dumps()`, seluruh latihan yang memeriksa instance `class`, `Node`, `Stack`, `Queue`, `HashTable`, `BST`, maupun *tuple* `(hasil, langkah)` **wajib memakai `check.type: custom`**.
   - **Dataset CSV Terpasang Read-Only (`0o444`):** Untuk latihan terapan seperti Bab 12 (`IndeksProdukCepat`), dataset sumber (`penjualan.csv`) hanya dibuka dengan mode `"r"`, sementara laporan baru ditulis ke file JSON terpisah (`"laporan_cache.json"`).

---

## 3. Aturan Penghitung Konsep & Peta Kurikulum 12 Bab

Mengikuti **Aturan Penghitung Konsep** dari `docs/content-plan-python-menengah.md` Bagian 0:
- Hanya hal yang **diajarkan dan dilatih** yang dihitung sebagai konsep baru (**maksimal 4 konsep baru per bab**).
- Pemakaian ulang sintaks dari Kursus 1–2 (`class`, `__init__`, `@dataclass`, `collections.deque` dasar list/dict, `try/except`, `csv.DictReader`, `json.dump`) serta kebiasaan gaya kode yang hanya tampil di contoh tanpa latihan **tidak dihitung** konsep baru.

### Ringkasan 12 Bab (Bab 1–12)

| Bab | Slug | Judul | Tujuan Belajar | Konsep Baru yang Diajarkan & Dilatih (Maks 4) | Hitungan Konsep | Contoh Kasus Data/Sistem | ID Latihan & Jenis Check |
|---:|---|---|---|---|---:|---|---|
| **1** | `encapsulation-property` | Encapsulation dan `@property` | Melindungi atribut internal objek dari nilai tidak sah memakai konvensi `_atribut`, `@property`, dan `@<nama>.setter`, serta properti terhitung read-only. | 1. Enkapsulasi & konvensi atribut internal `_attr`<br>2. `@property` (getter & *computed property* read-only)<br>3. `@<attr>.setter` dengan validasi `raise ValueError` | **3/4** | Model `ItemStok` & `DompetTransaksi` yang mencegah stok/saldo negatif dan menghitung status otomatis | `py-oop-01-01` (`custom`)<br>`py-oop-01-02` (`custom`)<br>`py-oop-01-03` (`custom`) |
| **2** | `inheritance-super` | Inheritance dan `super()` | Mengelompokkan logika bersama pada *parent class*, mewarisinya ke *subclass*, memanggil `super()`, dan meng-override method. | 1. Pewarisan *single inheritance* `class Anak(Induk):` & `issubclass()`<br>2. `super().__init__(...)` & `super().method()`<br>3. *Method overriding* pada subclass | **3/4** | Hierarki `EntitasData` -> `PelangganVIP` dan `Tagihan` -> `TagihanPajak` / `TagihanDiskon` | `py-oop-02-01` (`custom`)<br>`py-oop-02-02` (`custom`)<br>`py-oop-02-03` (`custom`) |
| **3** | `polymorphism-composition` | Polymorphism dan Composition | Memproses tipe objek berbeda secara seragam lewat antarmuka yang sama (*duck typing*) serta merakit komponen memakai *composition* daripada pewarisan kaku. | 1. *Polymorphism* & *duck typing* (panggilan method seragam tanpa cek tipe)<br>2. *Composition* (*has-a*: merakit objek komponen ke dalam class utama)<br>3. Kontrak abstrak sederhana (`raise NotImplementedError`) | **3/4** | Sistem `EksporCSV`/`EksporJSON` dan `MesinAntreanTugas` yang merakit `LoggerMemori` | `py-oop-03-01` (`stdout`)<br>`py-oop-03-02` (`custom`)<br>`py-oop-03-03` (`custom`) |
| **4** | `dunder-methods` | Dunder Methods (`__len__`, `__eq__`, `__iter__`, `__getitem__`) | Membuat class buatan sendiri kompatibel dengan `len()`, `==`/`<`, perulangan `for`, dan pengindeksan `obj[i]`. | 1. `__len__(self)` untuk `len(obj)`<br>2. `__eq__(self, other)` (+ `NotImplemented`) & `__lt__` untuk kesetaraan/urutan<br>3. `__iter__(self)` agar objek *iterable*<br>4. `__getitem__(self, idx)` untuk indeks/slice (termasuk pelacak akses) | **4/4** | `KumpulanTransaksi` yang mendukung `len()`, slicing, iterasi, plus `DaftarBerlacak` | `py-oop-04-01` (`custom`)<br>`py-oop-04-02` (`custom`)<br>`py-oop-04-03` (`custom`)<br>`py-oop-04-04` (`custom`) |
| **5** | `kompleksitas-big-o-langkah` | Analisis Kompleksitas dan Big-O (Berbasis Hitungan Langkah) | Membedakan biaya $O(1)$, $O(n)$, dan $O(n^2)$ dengan menghitung operasi/perbandingan deterministik, serta mengoptimasi nested loop ke lookup `set`/`dict`. | 1. Pertumbuhan langkah terhadap ukuran input $N$: $O(1)$, $O(n)$, $O(n^2)$<br>2. Penghitungan operasi dominan lewat counter/pembungkus<br>3. Optimasi $O(n^2) \to O(n)$ via *trade-off* memori `set`/`dict`<br>4. Verifikasi batas langkah maksimum | **4/4** | Audit duplikat ID transaksi & pencarian pasangan target pada $N = 500$ elemen | `py-oop-05-01` (`custom`)<br>`py-oop-05-02` (`custom`)<br>`py-oop-05-03` (`custom`) |
| **6** | `stack-lifo` | Stack (LIFO) | Merancang struktur data `Stack` (*Last-In, First-Out*) dengan operasi $O(1)$ dan menerapkannya pada validasi kurung, ekspresi *postfix*, dan fitur *Undo/Redo*. | 1. Prinsip LIFO & antarmuka `Stack` (`push`, `pop`, `peek`, `is_empty`)<br>2. Penanganan stack kosong aman (`IndexError`)<br>3. Aplikasi Stack: *balanced brackets*, *postfix*, dan dua stack *Undo/Redo* | **3/4** | Validator formula laporan, evaluator *Reverse Polish Notation*, dan `EditorUndo` | `py-oop-06-01` (`custom`)<br>`py-oop-06-02` (`custom`)<br>`py-oop-06-03` (`custom`)<br>`py-oop-06-04` (`custom`) |
| **7** | `queue-deque-fifo` | Queue dan Deque (FIFO) | Membangun antrean *First-In, First-Out* berkinerja $O(1)$ memakai `collections.deque`, memahami biaya geser `list.pop(0)` $O(n)$, serta memakai antrean dua ujung. | 1. Prinsip FIFO (`enqueue`, `dequeue`, `front`) & biaya geser `list.pop(0)` $O(n)$<br>2. `collections.deque` (`append`, `popleft`) untuk $O(1)$<br>3. Simulasi *round-robin* berbasis antrean<br>4. Operasi dua ujung (`appendleft`/`pop`) untuk jalur prioritas | **4/4** | Simulasi antrean tiket layanan pelanggan (*round-robin* & jalur VIP/reguler) | `py-oop-07-01` (`custom`)<br>`py-oop-07-02` (`custom`)<br>`py-oop-07-03` (`custom`) |
| **8** | `singly-linked-list` | Singly Linked List (Node dan Traversal) | Membangun struktur data berbasis referensi objek `Node(data, next)`, menelusuri pointer berantai, serta menyisipkan, menghapus, dan membalik rantai node. | 1. Class `Node(data, next=None)` & tautan referensi objek<br>2. `SinglyLinkedList`: `head`, `prepend` $O(1)$ vs `append` traversal<br>3. Traversal `while curr is not None:` (`to_list`, `find`)<br>4. Penghapusan & pembalikan pointer node (`prev.next = curr.next`) | **4/4** | Rantai blok log transaksi berurutan yang disisip di kepala atau dibalik *in-place* | `py-oop-08-01` (`custom`)<br>`py-oop-08-02` (`custom`)<br>`py-oop-08-03` (`custom`)<br>`py-oop-08-04` (`custom`) |
| **9** | `doubly-linked-list` | Doubly Linked List dan Manipulasi Pointer | Membangun node dua arah (`prev` dan `next`) dengan pointer `head` dan `tail` untuk operasi $O(1)$ di kedua ujung serta pelepas node langsung. | 1. `DNode(data, prev=None, next=None)` dengan pointer `head` dan `tail`<br>2. Operasi dua ujung $O(1)$ (`append_front`, `append_back`, `pop_front`, `pop_back`)<br>3. Pelepas node langsung $O(1)$ (`hapus_node`) & riwayat dua arah | **3/4** | `RiwayatNavigasi` (*Back/Forward*) dengan pemotongan cabang saat kunjungan baru | `py-oop-09-01` (`custom`)<br>`py-oop-09-02` (`custom`)<br>`py-oop-09-03` (`custom`)<br>`py-oop-09-04` (`custom`) |
| **10** | `hash-table-chaining` | Hash Table dan Penanganan Collision (Chaining) | Memahami mekanisme internal `dict` dengan membangun `HashTable` memakai fungsi hash, *separate chaining*, dan *auto-rehash* saat *load factor* tinggi. | 1. Fungsi hash modulo kapasitas (`_indeks(kunci)`)<br>2. *Separate chaining* (list bucket `[kunci, nilai]`) untuk *collision*<br>3. Operasi `put`, `get`, `remove` & pembaruan kunci kembar<br>4. *Load factor* & *auto-rehash* + pelacakan *probe* | **4/4** | Indeks cache kode SKU produk & perbandingan probe sebelum vs sesudah *rehash* | `py-oop-10-01` (`custom`)<br>`py-oop-10-02` (`custom`)<br>`py-oop-10-03` (`custom`) |
| **11** | `binary-tree-bst` | Pengenalan Binary Tree dan BST Dasar | Mengenal struktur pohon biner bercabang dua (`TreeNode`), aturan *Binary Search Tree*, pencarian terarah $O(h)$, dan traversal *in-order* sebagai jembatan ke Kursus 4. | 1. `TreeNode(val, left=None, right=None)` & istilah *root/leaf*<br>2. Aturan & penyisipan *Binary Search Tree* (`left < val < right`)<br>3. Pencarian BST terarah dengan penghitung langkah ($O(h)$)<br>4. *In-order traversal* (`kiri -> akar -> kanan`) menghasilkan urutan terurut | **4/4** | Indeks skor mahasiswa pada BST seimbang 15 node (pencarian $\le 4$ langkah) | `py-oop-11-01` (`custom`)<br>`py-oop-11-02` (`custom`)<br>`py-oop-11-03` (`custom`) |
| **12** | `proyek-akhir-lru-indeks` | Proyek Akhir: Mini Cache & Indeks Data | Menggabungkan enkapsulasi, komposisi, *dunder methods*, *Doubly Linked List*, *Hash Map*, dan *Stack* menjadi `LRUCache` $O(1)$ terintegrasi dengan dataset CSV. | 1. Arsitektur komposit **Hash Map + Doubly Linked List** (*O(1) LRU Cache* dengan sentinel `head`/`tail`)<br>2. Integrasi sistem + audit langkah (`hits`, `misses`, `total_langkah`) ke JSON | **2/4** | `LRUCache` berkapasitas terbatas & `IndeksProdukCepat` atas `penjualan.csv` | `py-oop-12-01` (`custom`)<br>`py-oop-12-02` (`custom`)<br>`py-oop-12-03` (`custom`) |

*(Total: **12 bab**, **40 latihan**; seluruh bab memenuhi **≤ 4 konsep baru** dan **3–4 latihan per bab**.)*

---

## 4. Rincian Rencana Latihan Per Bab (`py-oop-{bab}-{nomor}`)

### Bab 1 — `encapsulation-property` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-01-01` | `terpandu` | `custom` | Class `ProdukInventaris(nama, stok)` dengan atribut internal `_stok`, `@property def stok`, `@stok.setter` yang melempar `ValueError` jika `< 0`, serta properti read-only `status` (`"Habis"` jika `0`, selain itu `"Tersedia"`). |
| `py-oop-01-02` | `terapkan` | `custom` | Class `RentangNilai(nama, nilai)` yang memvalidasi `0 <= nilai <= 100` dan bukan `bool` lewat setter `self.nilai = nilai` (dipanggil juga dari `__init__`), serta properti terhitung `predikat` (`>=85` `"A"`, `>=70` `"B"`, `>=55` `"C"`, selain itu `"D"`). |
| `py-oop-01-03` | `gabungan` | `custom` | Class `DompetTransaksi(pemilik, saldo_awal=0)` dengan `_saldo` read-only (`@property def saldo` tanpa setter; mengubah `d.saldo = 10` harus memicu `AttributeError`), plus method `setor(jumlah)` (`> 0`) dan `tarik(jumlah)` (`0 < jumlah <= saldo`). |

### Bab 2 — `inheritance-super` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-02-01` | `terpandu` | `custom` | Class induk `EntitasData(nama, aktif=True)` dengan `ringkas()`, serta subclass `PelangganVIP(EntitasData)` yang memakai `super().__init__(nama, aktif)`, menambah `diskon_persen`, dan meng-override `ringkas()`. Cek `issubclass` & `isinstance`. |
| `py-oop-02-02` | `terapkan` | `custom` | Class induk `AkunPengguna(username)` dengan `hak_akses()` mengembalikan `["baca"]`, serta subclass `AdminSistem(AkunPengguna)` memakai `super().hak_akses()` dan menambah `"tulis"` serta `"hapus"` tanpa memutasi list milik `AkunPengguna`. |
| `py-oop-02-03` | `gabungan` | `custom` | Class induk `Tagihan(id_tagihan, nominal)` (`total_akhir()` mengembalikan `float(nominal)`), subclass `TagihanPajak(Tagihan)` (+ `pajak_persen`), dan `TagihanDiskon(Tagihan)` (- `potongan`, minimal `0.0`). Uji pemanggilan seragam pada list campuran. |

### Bab 3 — `polymorphism-composition` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-03-01` | `terpandu` | `stdout` | Buat `FormatterTeks` (`"<nama>: <nilai>"`) dan `FormatterRingkas` (`"<nama>(<nilai>)"`) masing-masing memiliki `.format(baris)` serta fungsi polimorfik `cetak_semua(formatter, daftar_baris)`. |
| `py-oop-03-02` | `terapkan` | `custom` | Kontrak `PenilaiRisiko` (`hitung(transaksi)` -> `raise NotImplementedError`), dua subclass `PenilaiNominal` (`1` per kelipatan `100000`) & `PenilaiKotaLuar`, serta `total_skor(daftar_penilai, transaksi)` tanpa cek tipe eksplisit. |
| `py-oop-03-03` | `gabungan` | `custom` | Komposisi pada `MesinAntreanTugas(logger, kalkulator)` di mana `logger` (`LoggerMemori`) dan `kalkulator` disuntikkan sebagai komponen internal; `proses(daftar_pesanan)` mencatat log dan mengembalikan total tagihan. |

### Bab 4 — `dunder-methods` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-04-01` | `terpandu` | `custom` | Class `KeranjangData(items)` dengan `__len__` dan `__eq__` (mengembalikan `NotImplemented` jika `other` bukan `KeranjangData`). |
| `py-oop-04-02` | `terapkan` | `custom` | Class `KatalogBaris(daftar)` dengan `__iter__` (mendukung `for` & `list()`) serta `__getitem__` (mendukung indeks tunggal dan slicing, tetap membungkus slice sebagai list atau `KatalogBaris` sesuai spesifikasi). |
| `py-oop-04-03` | `terapkan` | `custom` | Class `VersiRilis(mayor, minor, patch)` dengan `__eq__` dan `__lt__` agar list `[VersiRilis(1,10,0), VersiRilis(1,2,0)]` terurut benar oleh `sorted()`. |
| `py-oop-04-04` | `gabungan` | `custom` | Class `DaftarBerlacak(data)` dengan `__len__` dan `__getitem__` yang menghitung setiap akses indeks lewat `self.jumlah_akses += 1` serta method `reset_hitungan()`. |

### Bab 5 — `kompleksitas-big-o-langkah` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-05-01` | `terpandu` | `custom` | Fungsi `cari_linear_terhitung(daftar, target)` yang menelusuri `daftar` (kompatibel dengan objek berlacak) sambil menghitung langkah perbandingan dan mengembalikan `(indeks_atau_minus_1, jumlah_langkah)`. Uji posisi awal, akhir, dan tidak ditemukan (`jumlah_langkah == len(daftar)`). |
| `py-oop-05-02` | `terapkan` | `custom` | Optimasi `ada_duplikat_efisien(daftar_id)` berbasis `set` yang mengembalikan `(bool_duplikat, jumlah_langkah)`. Check menguji input `list(range(500))` dan mewajibkan `jumlah_langkah <= 500` (menolak solusi nested loop $O(n^2)$). |
| `py-oop-05-03` | `gabungan` | `custom` | Fungsi `cari_pasangan_jumlah(angka, target)` memakai `set` komplemen untuk menemukan dua indeks/nilai berjumlah `target` dan mengembalikan `(pasangan_atau_None, jumlah_langkah)` dengan batas `jumlah_langkah <= len(angka)` pada $N = 400$. |

### Bab 6 — `stack-lifo` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-06-01` | `terpandu` | `custom` | Implementasi class `Stack` dengan `push(item)`, `pop()` (`raise IndexError` jika kosong), `peek()` (`raise IndexError` jika kosong), `is_empty()`, dan `__len__()`. |
| `py-oop-06-02` | `terapkan` | `custom` | Fungsi `cek_kurung_seimbang(ekspresi)` memakai `Stack` untuk memvalidasi pasangan `()`, `[]`, `{}` beserta variasi salah urutan `([)]` dan kurung berlebih. |
| `py-oop-06-03` | `terapkan` | `custom` | Fungsi `evaluasi_postfix(token_list)` menghitung ekspresi *postfix* (`+`, `-`, `*`, `//`) memakai `Stack`. |
| `py-oop-06-04` | `gabungan` | `custom` | Class `EditorUndo` menggunakan dua stack internal (`undo_stack` dan `redo_stack`) dengan method `tulis(teks)`, `undo()`, `redo()`, dan `isi_sekarang()`. |

### Bab 7 — `queue-deque-fifo` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-07-01` | `terpandu` | `custom` | Implementasi class `Queue` memakai `collections.deque` dengan `enqueue(item)`, `dequeue()` (`raise IndexError` saat kosong), `front()`, `is_empty()`, dan `__len__()`. |
| `py-oop-07-02` | `terapkan` | `custom` | Fungsi `simulasi_round_robin(daftar_tugas, kuota)` menggunakan `Queue` (`[(nama, sisa_beban)]`) yang mengembalikan `(urutan_selesai, total_putaran_dequeue)` dalam langkah deterministik tanpa `list.pop(0)`. |
| `py-oop-07-03` | `gabungan` | `custom` | Fungsi `antrean_layanan_ganda(kejadian)` menggunakan `collections.deque` (`append` untuk `"REG"`, `appendleft` untuk `"VIP"`, `popleft` untuk `"LAYANI"`) dengan mengembalikan `(daftar_dilayani, jumlah_langkah)` terukur (`<= 2 * len(kejadian)`). |

### Bab 8 — `singly-linked-list` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-08-01` | `terpandu` | `custom` | Class `Node(data, next=None)` dan `SinglyLinkedList` dengan `prepend(data)`, `__len__()`, dan `to_list()`. Check memverifikasi atribut `ll.head.data` dan `ll.head.next.data`. |
| `py-oop-08-02` | `terapkan` | `custom` | Tambahkan `append(data)` dan `find_with_steps(target)` yang menelusuri `Node` satu per satu dan mengembalikan `(bool_ketemu, jumlah_node_dikunjungi)`. |
| `py-oop-08-03` | `terapkan` | `custom` | Tambahkan `remove(target)` untuk menghapus kemunculan pertama `target` (`True` jika terhapus, `False` jika absen) pada kepala, tengah, dan ekor rantai node. |
| `py-oop-08-04` | `gabungan` | `custom` | Fungsi `balik_linked_list(ll)` membalik arah pointer `.next` seluruh node secara *in-place* (check memverifikasi objek `Node` asal dipertahankan di `ll.head` baru, bukan membuat list baru!). |

### Bab 9 — `doubly-linked-list` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-09-01` | `terpandu` | `custom` | `DNode(data, prev=None, next=None)` dan `DoublyLinkedList` dengan `append_front`, `append_back`, `to_list_maju()`, dan `to_list_mundur()`. Check memeriksa simetri pointer `head`/`tail`/`prev`/`next`. |
| `py-oop-09-02` | `terapkan` | `custom` | Tambahkan `pop_front()` dan `pop_back()` pada `DoublyLinkedList`, memastikan `head`/`tail` kembali `None` saat node terakhir dicabut dan melempar `IndexError` bila kosong. |
| `py-oop-09-03` | `terapkan` | `custom` | Tambahkan `hapus_node(node)` untuk mencabut objek `DNode` langsung tanpa traversal ($O(1)$), diuji di posisi kepala, tengah, ekor, dan satu-satunya node. |
| `py-oop-09-04` | `gabungan` | `custom` | Class `RiwayatNavigasi(halaman_awal)` memakai *doubly linked list* dengan `kunjungi(url)` (memotong riwayat maju lama), `mundur(langkah=1)`, `maju(langkah=1)`, dan `saat_ini()`. |

### Bab 10 — `hash-table-chaining` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-10-01` | `terpandu` | `custom` | Class `HashTable(kapasitas=8)` dengan `_indeks(kunci)`, `put(kunci, nilai)`, dan `get(kunci, default=None)` memakai *separate chaining* sehingga dua kunci yang berkolisi tetap tersimpan dan nilai kunci lama dapat diperbarui. |
| `py-oop-10-02` | `terapkan` | `custom` | Tambahkan `remove(kunci)` (`True`/`False`), `keys()`, `__len__()`, dan `load_factor()`. |
| `py-oop-10-03` | `gabungan` | `custom` | Tambahkan *auto-rehash* saat `load_factor() > 0.75` (menggandakan kapasitas menjadi `2 * kapasitas` dan memetakan ulang semua entri) serta `get_with_steps(kunci)` -> `(nilai, probe_bucket)`. Uji 100 entri membuktikan kapasitas bertambah dan rata-rata probe tetap $\le 2$. |

### Bab 11 — `binary-tree-bst` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-11-01` | `terpandu` | `custom` | `TreeNode(val, left=None, right=None)` dan `BST` dengan `insert(val)` (nilai duplikat diabaikan) dan `contains(target)`. Check memverifikasi struktur cabang `root.left.val < root.val < root.right.val`. |
| `py-oop-11-02` | `terapkan` | `custom` | Tambahkan `inorder()` (mengembalikan list terurut menaik lewat traversal kiri-akar-kanan), `min_value()`, dan `max_value()` (`None` bila pohon kosong). |
| `py-oop-11-03` | `gabungan` | `custom` | Tambahkan `search_with_steps(target)` mengembalikan `(bool_ketemu, jumlah_node_dikunjungi)`. Uji pohon berimbang 15 node (`[8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15]`) dan pastikan pencarian node terjauh maupun tidak ditemukan butuh `<= 4` langkah. |

### Bab 12 — `proyek-akhir-lru-indeks` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-oop-12-01` | `terpandu` | `custom` | Class `LRUCache(kapasitas)` memakai kombinasi `dict` + `DoublyLinkedList` (node sentinel `head`/`tail`) dengan `@property def kapasitas` (minimal `1`), `get(kunci)` (mengembalikan `None` bila miss), dan `put(kunci, nilai)` (menggusur *least recently used* saat penuh). |
| `py-oop-12-02` | `terapkan` | `custom` | Tambahkan metrik `hits`, `misses`, `hit_rate()`, `__len__()`, dan penghitung operasi internal yang memastikan 500 operasi berurutan pada `kapasitas=50` selesai dengan `maks_langkah_per_operasi <= 5` ($O(1)$ murni, bukan `list.remove()`). |
| `py-oop-12-03` | `gabungan` | `custom` | Class `IndeksProdukCepat(csv_file, kapasitas_cache=3)` yang memuat agregat produk dari `penjualan.csv` (tetap read-only) ke `HashTable`/`dict`, menyediakan `cari_produk(nama)` lewat `LRUCache`, mencatat `Stack` riwayat pencarian (`undo_cari()`), serta `ekspor_laporan("laporan_cache.json")`. |

---

## 5. Standar Materi, Scaffolding Latihan & Verifikasi

Seluruh bab dan latihan wajib mematuhi standar yang sudah teruji pada `python-menengah`:

1. **Prosa Materi:** **150 sampai 300 kata** di luar blok kode berpagar, Bahasa Indonesia natural (*"kamu"*), istilah teknis tetap dalam bahasa Inggris (`encapsulation`, `property`, `inheritance`, `polymorphism`, `composition`, `stack`, `queue`, `node`, `pointer`, `chaining`, `traversal`), diakhiri 1 bagian **`**Kesalahan umum:**`** (1–3 kalimat + contoh ringkas).
2. **Contoh Kode:** 1–2 contoh kode runnable bernuansa data/sistem beserta blok **`**Output:**`** yang dicocokkan otomatis oleh `npm run verify-examples`.
3. **Scaffolding Tiap Latihan (`py-oop-*`):**
   - Seluruh string multi-baris (`instruction`, `starter`, `check.code`, `hints`, `solution`) memakai **YAML block scalar `|`** agar aman terhadap tanda `:` dan kutip.
   - `instruction` memuat: tujuan jelas, **`**Contoh serupa:**`** (domain analog + Output) pada latihan terpandu, daftar bernomor **`**Langkah:**`**, serta menyebut persis nama class, method, argumen, tipe exception, nama file, dan format return yang dikunci `check`.
   - `starter` memakai komentar penuntun + blank `___` (atau stub `pass`) yang **wajib gagal saat diuji `check`** dan lolos pemeriksaan **`inspectStarterSimilarity`** di `scripts/verify-content.ts` (**0 peringatan** pada `oop-struktur-data`: < 50% baris non-komentar identik solusi dan bebas ekspresi inti solusi).
   - `hints` minimal **3 tingkat bertahap** (konsep/bentuk umum -> kerangka `___` -> hampir jadi).
   - **Tanjakan kesulitan bertahap** dari latihan 1 (*terpandu*), latihan 2 (*terapkan*), hingga latihan 3–4 (*gabungan*/terintegrasi).
4. **Kesiapan Audit Otomatis (`npm run verify-content`, `verify-examples`, `audit-answers`):**
   - Setiap latihan `py-oop-01-01` s.d. `py-oop-12-03` wajib memiliki 3 kasus uji di `scripts/audit-alt-answers.ts` (`alt1`, `alt2`, dan `wrong` yang menangkap kesalahan khas — termasuk kesalahan kompleksitas $O(n^2)$ yang lolos secara fungsional namun **gagal oleh counter langkah** pada Bab 5, 7, 10, 11, 12!).

---

## 6. Rencana Dampak Teknis Kecil Saat Implementasi Nanti

Berkat fondasi platform berbasis data yang sudah dibangun, penambahan Kursus 3 tidak memerlukan perubahan UI, validator, ataupun runner:

| Komponen | File Terkait | Perubahan yang Diperlukan Saat Implementasi |
|---|---|---|
| **Metadata Kursus** | `src/content/courses-meta/oop-struktur-data.json` *(baru)* & `src/content/courses-meta/sql.json` | Tambah metadata `oop-struktur-data` dengan `order: 3`, `prerequisites: ["Python Menengah"]`, `runtime: "python"`, dan status `"segera"`/`"aktif"`; geser `order` pada `sql.json` dari `3` menjadi `4` agar urutan kartu Beranda konsisten. |
| **Konten Bab MDX** | `src/content/courses/oop-struktur-data/01-*.mdx` s.d. `12-*.mdx` *(baru)* | Tulis bertahap per batch (Batch 1: Bab 1–4, Batch 2: Bab 5–8, Batch 3: Bab 9–12). |
| **Skrip Verifikasi** | `scripts/verify-content.ts`, `scripts/verify-examples.ts`, `scripts/audit-alt-answers.ts` | `verify-content.ts`, `verify-examples.ts`, dan `audit-alt-answers.ts` sudah memindai subdirektori `src/content/courses/` secara dinamis; cukup tambahkan 40 entri `CASES['py-oop-...']` di `audit-alt-answers.ts`. |
| **Pengujian Frontmatter** | `tests/content-frontmatter.test.ts` | Perbarui `expect(files).toHaveLength(...)` bertahap per batch (`34 -> 38 -> 42 -> 46`) serta tambahkan `metaSlugs.has('oop-struktur-data')` dan pengecekan `hints.length >= 3` untuk `oop-struktur-data`. |
| **Judul Ringkas Silabus** *(opsional)* | `src/lib/exercise-titles.ts` | `getExerciseTitle()` sudah memiliki fallback baris pertama `instruction`; entri eksplisit `py-oop-*` dapat ditambahkan agar ringkasan silabus lebih seragam. |

---

## 7. Poin Keputusan Desain untuk Pemilik Sebelum Tahap Implementasi

1. **Pergeseran `order` di `sql.json` (`3` -> `4`):** Saat `oop-struktur-data` didaftarkan sebagai urutan `3`, apakah `SQL` langsung digeser ke `order: 4` (mengikuti urutan Python 1–2–3 lalu SQL sebagai kursus samping di posisi akhir Beranda)?
2. **Aset Video Kartu Kursus 3 di Beranda:** Metadata `python.json` (`/Python_anim.mp4`), `python-menengah.json` (`/Python_inter.mp4`), dan `sql.json` (`/SQL_anim.mp4`) memakai video MP4 masing-masing. Apakah kartu `oop-struktur-data` menunggu video baru, memakai salah satu video sementara, atau dikosongkan (`videoSrc` opsional)?
3. **Nama File Kontrak Bab 4 (`DaftarBerlacak` vs Inline di Bab 5):** Di rancangan di atas, `DaftarBerlacak` (`__getitem__` + counter akses) diperkenalkan terlebih dahulu pada latihan `py-oop-04-04` lalu dipakai kembali sebagai alat ukur langkah di Bab 5. Apakah pola ini disetujui, atau `check.code` di Bab 5 lebih baik menyuntikkan objek berlacak internal langsung saat pengujian tanpa bergantung pada ingatan Bab 4? *(Catatan: menyuntikkan pembungkus berlacak di `check.code` Bab 5 membuat Bab 5 tetap mandiri meski siswa melompat bab.)*
4. **Cakupan Bab 11 (`binary-tree-bst`) sebagai Jembatan ke Kursus 4:** Bab 11 menargetkan `BST` (`insert`, `contains`, `inorder`, `min`/`max`, `search_with_steps`) dan sengaja menunda *BFS/DFS graph*, *AVL/balancing*, dan *delete node BST* ke Kursus 4 (*Algoritma dan Pemecahan Masalah*) agar beban tiap bab tetap $\le 4$ konsep. Apakah batas ini sudah pas?
