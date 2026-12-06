# Rencana Konten Kursus 4: Algoritma dan Pemecahan Masalah (`algoritma`)

> **Batas Dokumen Perencanaan:** Dokumen ini berisi profil kursus, aturan desain uji efisiensi berbasis hitungan langkah/perbandingan di Pyodide, peta kurikulum 12 bab (maksimal 4 konsep baru per bab), rincian 37 latihan (`py-algo-01-01` s.d. `py-algo-12-03`), standar *scaffolding*, dan rencana dampak teknis kecil. **Belum ada file kode, skema Zod, metadata JSON, bab MDX, atau dataset yang dibuat atau diubah.** Menunggu persetujuan pemilik sebelum masuk ke tahap implementasi.

---

## 1. Profil & Metadata Kursus

| Atribut | Nilai yang Direncanakan |
|---|---|
| **Slug** | `algoritma` |
| **Judul** | `Algoritma dan Pemecahan Masalah` |
| **Urutan (`order`)** | `4` *(mengikuti `Python Fondasi` [1], `Python Menengah` [2], dan `OOP dan Struktur Data` [3]; saat implementasi nanti `src/content/courses-meta/sql.json` digeser dari `4` menjadi `5`)* |
| **Prasyarat Informatif** | `["OOP dan Struktur Data"]` *(bersifat advisori tanpa penguncian bab atau kursus, sesuai `docs/ROADMAP.md`)* |
| **Status Awal Implementasi** | `"segera"` saat metadata didaftarkan awal -> `"aktif"` saat Batch 1 siap dibangun Astro |
| **Runtime** | `python` (Pyodide Web Worker) |
| **Level Tampilan** | `LANJUT` *(catatan: tetap tanpa XP, badge, streak, atau gembok)* |
| **Kesinambungan dari Kursus 3 (`oop-struktur-data`)** | Pelajar sudah menguasai notasi Big-O berbasis hitungan langkah (`05-kompleksitas-big-o-langkah.mdx`), `Stack`, `Queue`/`collections.deque`, `HashTable`, serta `TreeNode`/BST iteratif & traversal *in-order* (`11-binary-tree-bst.mdx`). **Kursus 4 tidak mengulang dasar Big-O atau sintaks `deque`/`TreeNode` dari nol**, melainkan memperluasnya ke rekursi, pencarian/pengurutan terukur, pola jendela/pointer, *greedy*, *backtracking*, *dynamic programming*, dan *graph* BFS/DFS. |

---

## 2. Catatan Batasan Pyodide & Aturan Wajib Uji Efisiensi Berbasis Langkah

Sesuai `docs/ROADMAP.md` Bagian 5 dan karakteristik runtime Pyodide:

1. **Dilarang Mengukur Waktu Wall-Clock (`time.time()`, `time.perf_counter()`):**
   - Pengukuran detik/milidetik di WASM browser tidak deterministik karena perbedaan perangkat keras siswa, *thermal throttling*, pembatasan tab latar belakang, dan pembulatan timer resolusi tinggi oleh browser.
   - **Aturan Keras:** Seluruh latihan pembandingan kompleksitas ($O(\log n)$ vs $O(n)$ vs $O(n^2)$ vs $O(2^n)$) **wajib memakai counter langkah/perbandingan deterministik**, bukan waktu eksekusi.
2. **Dua Pola Counter di `check.type: custom`:**
   - **Pembungkus Pelacak Mandiri (`_Pelacak`):** Disuntikkan langsung di `check.code` untuk membungkus list uji (`__len__`, `__getitem__`, `__iter__`) agar check dapat memverifikasi jumlah akses nyata pada fungsi pengguna—sekaligus menjaga tiap bab tetap mandiri. Contoh:
     - *Binary Search* pada $N = 1.024$ elemen: wajib `pelacak.akses <= 11` (solusi *linear scan* terdeteksi dengan `~1.024` akses dan ditolak).
     - *Two Pointers* ($N = 500$) dan *Sliding Window* ($N = 500, k = 100$): wajib `pelacak.akses <= 500` (solusi hitung ulang `sum(data[i:i+k])` memicu `~40.000` akses dan ditolak).
   - **Counter Eksplisit dalam Nilai Kembalian:** Fungsi mengembalikan `(hasil, jumlah_operasi)`—misalnya `(nilai, jumlah_panggilan)` untuk *memoization* vs rekursi naif, `(hasil_urut, perbandingan, swap)` pada *sorting*, dan `(jarak, simpul_dikunjungi)` pada *BFS/DFS* (`<= len(graf)`).
3. **Batas Kedalaman Rekursi Python (~1.000 frame) & Timeout 10 Detik:**
   - Latihan rekursi (Bab 1, 2, 3, 5, 9) memakai input terukur ($N \le 400$ untuk *Divide & Conquer*, $N \le 35$ untuk Fibonacci bermemo, grid $\le 15 \times 15$ untuk *backtracking*) agar aman dari `RecursionError` dan agar solusi eksponensial $O(2^n)$ yang salah tertangkap oleh batas langkah sebelum menyentuh timeout 10 detik.
   - Untuk skala lebih besar atau masalah optimasi bertahap (Bab 10 DP & Bab 11 BFS/DFS), materi menegaskan pendekatan **iteratif** (*tabulasi bottom-up* dan `deque` / stack eksplisit).
4. **Dataset CSV Terpasang Read-Only (`0o444`):**
   - Proyek akhir Bab 12 membaca `harga_saham.csv` dan `penjualan.csv` dengan mode `"r"` (aman terhadap baris kosong, spasi, dan format `"Rp ..."`), dan mengekspor laporan ke file JSON **baru** (`"rekomendasi_rute.json"`).

---

## 3. Aturan Penghitung Konsep & Peta Kurikulum 12 Bab

Mengikuti **Aturan Penghitung Konsep** (`≤ 4` konsep baru per bab; hanya konsep yang diajarkan **dan** dilatih yang dihitung):

### Ringkasan 12 Bab (Bab 1–12)

| Bab | Slug | Judul | Tujuan Belajar | Konsep Baru yang Diajarkan & Dilatih (Maks 4) | Hitungan Konsep | Contoh Kasus Data/Sistem | ID Latihan & Jenis Check |
|---:|---|---|---|---|---:|---|---|
| **1** | `rekursi-base-case` | Rekursi dan Base Case | Memecah masalah berstruktur bersarang secara rekursif dengan mendefinisikan *base case* yang menghentikan tumpukan panggilan (*call stack*). | 1. *Base case* vs *recursive case*<br>2. Alur *call stack* & pencegahan *infinite recursion*<br>3. Traversal rekursif pada data bersarang | **3/4** | Menghitung total nilai dalam daftar kategori bersarang & pelacakan jumlah panggilan | `py-algo-01-01` (`custom`)<br>`py-algo-01-02` (`custom`)<br>`py-algo-01-03` (`custom`) |
| **2** | `divide-conquer-memoization` | Divide & Conquer dan Rekursi Lanjutan | Menerapkan pola *Divide & Conquer* dan menyimpan hasil submasalah memakai *memoization* untuk memangkas panggilan berulang $O(2^n) \to O(n)$. | 1. Pola *Divide & Conquer* (pecah, selesaikan, gabung)<br>2. Deteksi submasalah tumpang tindih (*overlapping subproblems*)<br>3. *Memoization* top-down memakai `dict` | **3/4** | Perhitungan kombinasi jalur grid & Fibonacci $N=35$ dengan pencatat panggilan fungsi | `py-algo-02-01` (`custom`)<br>`py-algo-02-02` (`custom`)<br>`py-algo-02-03` (`custom`) |
| **3** | `pencarian-linear-binary` | Pencarian: Linear Search vs Binary Search | Membandingkan langkah akses $O(n)$ vs $O(\log n)$ melalui *Binary Search* iteratif/rekursif serta variasi pencarian batas (*lower/upper bound*). | 1. *Binary Search* (`low`, `high`, `mid`) pada data terurut<br>2. Audit perbandingan langkah $O(\log n)$ vs $O(n)$<br>3. Pencarian batas kiri & kanan pada data duplikat | **3/4** | Pencarian tanggal/kode terurut pada 1.024 entri dalam `<= 11` akses elemen | `py-algo-03-01` (`custom`)<br>`py-algo-03-02` (`custom`)<br>`py-algo-03-03` (`custom`)<br>`py-algo-03-04` (`custom`) |
| **4** | `pengurutan-dasar` | Pengurutan Dasar: Bubble, Selection, dan Insertion Sort | Mengimplementasikan dan membandingkan jumlah perbandingan serta *swap* antara *Bubble*, *Selection*, dan *Insertion Sort*. | 1. *Bubble Sort* + *early exit* saat tanpa *swap*<br>2. *Selection Sort* (minimalkan jumlah *swap*)<br>3. *Insertion Sort* (adaptif untuk data hampir terurut) | **3/4** | Mengukur perbandingan dan *swap* ketiga algoritma pada data acak vs hampir terurut | `py-algo-04-01` (`custom`)<br>`py-algo-04-02` (`custom`)<br>`py-algo-04-03` (`custom`) |
| **5** | `pengurutan-efisien` | Pengurutan Efisien: Merge Sort dan Quick Sort | Mengimplementasikan pengurutan $O(n \log n)$ menggunakan *Merge Sort* yang stabil serta *Quick Sort* berbasis *partition*. | 1. Penggabungan dua list terurut `merge(kiri, kanan)`<br>2. *Merge Sort* rekursif ($O(n \log n)$ terjamin)<br>3. *Partitioning* & strategi *pivot* *Quick Sort*<br>4. Uji perbandingan batas langkah $O(n \log n)$ vs $O(n^2)$ | **4/4** | Pengurutan 200 catatan transaksi dalam `<= 2.000` perbandingan | `py-algo-05-01` (`custom`)<br>`py-algo-05-02` (`custom`)<br>`py-algo-05-03` (`custom`) |
| **6** | `two-pointers` | Teknik Two Pointers | Memecahkan masalah pada deret terurut maupun *in-place* memakai dua penunjuk berlawanan ujung atau searah (*slow/fast*) dalam $O(n)$ langkah. | 1. Dua pointer ujung berlawanan (`left`, `right`)<br>2. Dua pointer searah (*slow & fast*) *in-place*<br>3. Penyatuan/pencocokan dua deret terurut | **3/4** | Pengecekan palindrom, pasangan target terurut $N=500$, & deduplikasi *in-place* | `py-algo-06-01` (`custom`)<br>`py-algo-06-02` (`custom`)<br>`py-algo-06-03` (`custom`) |
| **7** | `sliding-window` | Teknik Sliding Window | Menghitung agregat jendela tetap (*moving window*) dan rentang optimal dinamis dalam satu lintasan $O(n)$ tanpa mengulang penjumlahan. | 1. *Fixed sliding window* (geser `+ masuk - keluar` $O(1)$)<br>2. *Dynamic sliding window* (ekspansi `right`, susutkan `left`)<br>3. Audit pembungkus akses $O(n)$ vs $O(n \cdot k)$ | **3/4** | *Moving window* maksimum harga saham ($N=500, k=100$) & subteks unik terpanjang | `py-algo-07-01` (`custom`)<br>`py-algo-07-02` (`custom`)<br>`py-algo-07-03` (`custom`) |
| **8** | `greedy` | Algoritma Greedy | Merancang solusi pilihan optimal lokal yang terurut (*activity selection*, muatan, pecahan) serta memahami batas keberlakuannya. | 1. Sifat pilihan optimal lokal (*greedy choice*)<br>2. *Interval scheduling* (urut menurut waktu selesai)<br>3. Evaluasi batas kasus saat *greedy* optimal vs tidak | **3/4** | Penjadwalan maksimum tugas server tanpa tumpang tindih & penukaran koin standar | `py-algo-08-01` (`custom`)<br>`py-algo-08-02` (`custom`)<br>`py-algo-08-03` (`custom`) |
| **9** | `backtracking` | Backtracking Dasar | Menjelajahi ruang kombinasi dan jalur terkendala menggunakan pola *choose -> explore -> unchoose* disertai pemangkasan (*pruning*). | 1. Pola *Choose -> Explore -> Unchoose* (`.append()` / `.pop()`)<br>2. Pencarian kombinasi & *subset* terkendala<br>3. Pemangkasan cabang (*pruning*) & penjelajahan grid | **3/4** | Kombinasi paket produk sesuai anggaran & pencarian rute labirin berhalangan | `py-algo-09-01` (`custom`)<br>`py-algo-09-02` (`custom`)<br>`py-algo-09-03` (`custom`) |
| **10** | `dynamic-programming` | Pengenalan Dynamic Programming (Tabulasi 1D) | Mengubah masalah optimasi berulang menjadi tabel *bottom-up* 1D iteratif (*dp array*) untuk menuntaskan kasus di mana *greedy* gagal. | 1. Definisi state 1D (`dp[i]`) & kondisi awal<br>2. Relasi transisi *bottom-up* iteratif<br>3. Pola DP klasik (*coin change*, *max non-adjacent*, *0/1 knapsack* 1D) | **3/4** | Koin minimum pada pecahan non-kanonik (`[1, 3, 4]`) & optimasi promosi jeda hari | `py-algo-10-01` (`custom`)<br>`py-algo-10-02` (`custom`)<br>`py-algo-10-03` (`custom`) |
| **11** | `graph-bfs-dfs` | Representasi Graph dan Traversal BFS / DFS | Memodelkan jaringan hubungan memakai *adjacency list* lalu menjelajahinya menggunakan BFS (`deque`) untuk jalur terpendek dan DFS untuk keterhubungan. | 1. *Adjacency List* (`dict` of `list`, berarah & tak berarah)<br>2. Pelacakan `visited` pencegah siklus tak berhingga<br>3. BFS (`deque`) untuk jarak terpendek *unweighted*<br>4. DFS untuk komponen terhubung & audit kunjungan simpul | **4/4** | Rute distribusi antarkota terpendek (`Bandung`, `Jakarta`, `Surabaya`, `Medan`) | `py-algo-11-01` (`custom`)<br>`py-algo-11-02` (`custom`)<br>`py-algo-11-03` (`custom`) |
| **12** | `proyek-akhir-mesin-rute-pencarian` | Proyek Akhir: Mesin Pencari & Rekomendasi Rute/Data | Menggabungkan *Merge/Binary Search*, *Sliding Window*, *BFS*, dan *DP* di atas dataset CSV bawaan (`penjualan.csv` & `harga_saham.csv`) lalu ekspor ke JSON baru. | 1. Pemilihan & perangkaian algoritma hibrida sesuai kendala data<br>2. Integrasi analisis dataset CSV read-only + laporan jejak langkah ke JSON baru | **2/4** | Mesin indeks saham + analisis tren jendela + rekomendasi rute & paket omzet | `py-algo-12-01` (`custom`)<br>`py-algo-12-02` (`custom`)<br>`py-algo-12-03` (`custom`) |

*(Total: **12 bab**, **37 latihan**; seluruh bab memenuhi **≤ 4 konsep baru** dan **3–4 latihan per bab**.)*

---

## 4. Rincian Rencana Latihan Per Bab (`py-algo-{bab}-{nomor}`)

### Bab 1 — `rekursi-base-case` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-01-01` | `terpandu` | `custom` | Fungsi `faktorial_aman(n)` dengan *base case* `n in (0, 1) -> 1`, validasi `n < 0` atau `bool`/non-`int` (`raise ValueError`), dan panggilan rekursif `n * faktorial_aman(n - 1)`. |
| `py-algo-01-02` | `terapkan` | `custom` | Fungsi `jumlah_bersarang(data)` yang menjumlahkan seluruh angka di dalam list bertingkat tak seragam seperti `[10, [20, [5, 15]], [], 30]` memakai rekursi + `isinstance(..., list)`. |
| `py-algo-01-03` | `gabungan` | `custom` | Fungsi `pangkat_terhitung(basis, eksponen)` mengembalikan `(hasil, jumlah_panggilan)` secara rekursif (menolak eksponen `< 0` dengan `ValueError`) untuk mengamati kedalaman *call stack*. |

### Bab 2 — `divide-conquer-memoization` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-02-01` | `terpandu` | `custom` | Fungsi `maks_divide_conquer(angka)` yang mencari nilai maksimum list tidak kosong dengan membelah dua di `mid = len(angka) // 2` dan menggabungkan `max(kiri, kanan)`. |
| `py-algo-02-02` | `terapkan` | `custom` | Fungsi `fib_memo_terhitung(n)` memakai dictionary `memo` dan mengembalikan `(nilai, jumlah_panggilan)`. Uji pada `n = 35` bahwa nilai benar (`9227465`) dan `jumlah_panggilan <= 71` (menolak $O(2^n)$ naif). |
| `py-algo-02-03` | `gabungan` | `custom` | Fungsi `jumlah_jalur_grid(baris, kolom)` menghitung banyaknya rute unik dari `(0, 0)` ke `(baris - 1, kolom - 1)` hanya bergerak ke kanan atau bawah, memakai *memoization* serta mengembalikan `(total_rute, jumlah_panggilan)` dengan syarat `jumlah_panggilan <= baris * kolom * 3` pada grid `12 x 12`. |

### Bab 3 — `pencarian-linear-binary` (4 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-03-01` | `terpandu` | `custom` | Fungsi `binary_search_terhitung(data, target)` memakai `low`, `high`, `mid` untuk mengembalikan `(indeks_atau_minus_1, jumlah_akses)`. Diuji dengan pembungkus `_Pelacak` 1.024 elemen agar `pelacak.akses <= 11` dan `jumlah_akses == pelacak.akses`. |
| `py-algo-03-02` | `terapkan` | `custom` | Fungsi `cari_batas_kiri(data, target)` mencari indeks kemunculan **pertama** `target` dalam list terurut berduplikat (`[10, 20, 20, 20, 30] -> 1`) memakai *Binary Search* dalam `<= 12` akses untuk `N = 1.000`. |
| `py-algo-03-03` | `terapkan` | `custom` | Fungsi `hitung_kemunculan_terurut(data, target)` memanfaatkan pencarian batas kiri & batas kanan dalam $O(\log n)$ (maksimal `<= 25` akses pada `N = 1.000`). |
| `py-algo-03-04` | `gabungan` | `custom` | Fungsi `binary_search_rekursif(data, target)` versi rekursif memakai parameter indeks `(low, high)` tanpa membuat potongan slice `data[mid+1:]` (karena slicing menyalin elemen $O(n)$!); diverifikasi `_Pelacak` `N = 1.024` dengan `pelacak.akses <= 11`. |

### Bab 4 — `pengurutan-dasar` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-04-01` | `terpandu` | `custom` | Fungsi `bubble_sort_terhitung(data)` mengembalikan `(hasil_urut_baru, perbandingan, swap)` dengan *early exit* ketika satu lintasan tidak melakukan *swap* (memastikan data sudah terurut `[1, 2, 3, 4, 5]` hanya butuh `4` perbandingan dan `0` swap, serta list asli tidak berubah). |
| `py-algo-04-02` | `terapkan` | `custom` | Fungsi `selection_sort_terhitung(data)` mengembalikan `(hasil_urut_baru, perbandingan, swap)`, memverifikasi jumlah `swap <= len(data) - 1` (menempatkan tiap elemen minimal sekali swap saja). |
| `py-algo-04-03` | `gabungan` | `custom` | Fungsi `insertion_sort_terhitung(data)` mengembalikan `(hasil_urut_baru, perbandingan, pergeseran)` dan memverifikasi sifat adaptifnya (`<= n` perbandingan pada data sudah terurut). |

### Bab 5 — `pengurutan-efisien` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-05-01` | `terpandu` | `custom` | Fungsi `gabung_terurut(kiri, kanan)` menggabungkan dua list terurut menjadi `(hasil_urut, langkah_perbandingan)` dalam `langkah <= len(kiri) + len(kanan)` tanpa memanggil `sorted()`. |
| `py-algo-05-02` | `terapkan` | `custom` | Fungsi `merge_sort_terhitung(data)` mengurutkan secara stabil dan mengembalikan `(hasil_urut, total_perbandingan)` dengan syarat `< 2.000` perbandingan pada input acak terbalik $N = 200$ (menolak $O(n^2)$ yang butuh `19.900` perbandingan). |
| `py-algo-05-03` | `gabungan` | `custom` | Fungsi `quick_sort_terhitung(data)` memilih pivot indeks tengah (`data[len(data) // 2]`) dan mengembalikan `(hasil_urut, total_perbandingan)` dengan syarat `< 2.500` perbandingan baik pada data acak maupun data sudah terurut $N = 200$. |

### Bab 6 — `two-pointers` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-06-01` | `terpandu` | `custom` | Fungsi `cek_palindrom_bersih(teks)` memakai dua pointer `left`/`right` dari ujung berlawanan untuk mengecek alfanumerik (mengabaikan spasi, tanda baca, dan kapital) serta mengembalikan `(bool_palindrom, langkah_gerak)` dengan `langkah_gerak <= len(teks)`. |
| `py-algo-06-02` | `terapkan` | `custom` | Fungsi `pasangan_terurut(data, target)` memakai dua pointer `left` dan `right` pada deret terurut; diuji lewat `_Pelacak` $N = 500$ agar `pelacak.akses <= 500` (menolak `set` maupun *nested loop* yang mengakses berlebih atau melanggar batas). |
| `py-algo-06-03` | `gabungan` | `custom` | Fungsi `hapus_duplikat_terurut(nums)` memodifikasi list terurut *in-place* memakai *slow & fast pointer* dan mengembalikan `(panjang_unik, nums[:panjang_unik])` dalam satu lintasan. |

### Bab 7 — `sliding-window` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-07-01` | `terpandu` | `custom` | Fungsi `maks_jumlah_jendela(data, k)` menghitung jumlah maksimum subderet sepanjang tepat `k` (mengembalikan `None` bila `k <= 0` atau `k > len(data)`). Diuji dengan `_Pelacak` $N = 500, k = 100$ mewajibkan `pelacak.akses <= 500` (menolak hitung ulang `sum()` tiap geser yang memicu `40.100` akses!). |
| `py-algo-07-02` | `terapkan` | `custom` | Fungsi `subarray_terpendek_min(angka, target)` memakai *dynamic sliding window* pada bilangan positif untuk mencari panjang minimum subderet dengan jumlah `>= target` (atau `0` bila mustahil), diuji dengan `pelacak.akses <= 2 * N`. |
| `py-algo-07-03` | `gabungan` | `custom` | Fungsi `karakter_unik_terpanjang(teks)` memakai *dynamic window* + kamus indeks terakhir kemunculan karakter untuk mengembalikan panjang subteks terpanjang tanpa karakter berulang dalam `O(n)` langkah. |

### Bab 8 — `greedy` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-08-01` | `terpandu` | `custom` | Fungsi `tukar_koin_greedy(jumlah, pecahan)` mengurutkan `pecahan` menurun lalu mengembalikan kamus `{pecahan: banyak_keping}` (hanya pecahan yang terpakai) memakai pembagian bulat `//` dan sisa `%`. |
| `py-algo-08-02` | `terapkan` | `custom` | Fungsi `jadwalkan_aktivitas_maks(daftar_interval)` menerima tuple `(nama, mulai, selesai)`, mengurutkan berdasarkan `selesai` terkecil, dan memilih sebanyak mungkin jadwal tanpa tumpang tindih (`mulai >= selesai_terakhir`). |
| `py-algo-08-03` | `gabungan` | `custom` | Fungsi `muat_kontainer_maks(daftar_paket, kapasitas)` menerima `(kode, berat)` dan memilih paket terbanyak secara *greedy* (urut berat teringan), mengembalikan `{"paket": [...], "total_berat": int}`. |

### Bab 9 — `backtracking` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-09-01` | `terpandu` | `custom` | Fungsi `buat_kombinasi_paket(items, ukuran)` memakai backtracking (`append`/`pop`) mengembalikan semua kombinasi berpanjang `ukuran` dalam bentuk list of lists terurut sesuai indeks asal. |
| `py-algo-09-02` | `terapkan` | `custom` | Fungsi `subset_jumlah_target(kandidat, target)` mencari semua kombinasi unik dari `kandidat` bilangan positif (tiap elemen maksimal 1x, `kandidat` mungkin punya nilai berulang atau terurut) yang jumlahnya tepat `target` disertai *pruning* saat `total > target`. |
| `py-algo-09-03` | `gabungan` | `custom` | Fungsi `cari_jalur_labirin(grid)` (`0` = jalan, `1` = tembok) mencari satu jalur sah dari `(0, 0)` ke `(baris - 1, kolom - 1)` dengan 4 arah menggunakan backtracking + `visited`, mengembalikan daftar koordinat `[(r, c), ...]` atau `None`. |

### Bab 10 — `dynamic-programming` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-10-01` | `terpandu` | `custom` | Fungsi `koin_minimum_dp(koin_list, target)` menggunakan tabel `dp` 1D ukuran `target + 1` untuk mengembalikan jumlah keping minimum (atau `-1` jika mustahil). Check mewajibkan keberhasilan pada kasus non-kanonik `[1, 3, 4]` target `6 -> 2` (di mana greedy gagal menghasilkan `3`). |
| `py-algo-10-02` | `terapkan` | `custom` | Fungsi `laba_maks_jeda_hari(keuntungan)` menggunakan tabel DP 1D `dp[i] = max(dp[i-1], dp[i-2] + keuntungan[i])` untuk memaksimalkan laba tanpa memilih dua hari berturut-turut. |
| `py-algo-10-03` | `gabungan` | `custom` | Fungsi `knapsack_kapasitas(daftar_item, kapasitas)` menerima `[(berat, nilai)]` dan menghitung total nilai maksimum (tanpa melebihi `kapasitas`) memakai tabel DP 1D iterasi mundur `range(kapasitas, berat - 1, -1)`. |

### Bab 11 — `graph-bfs-dfs` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-11-01` | `terpandu` | `custom` | Fungsi `bangun_graf(daftar_sisi, simpul_awal=None)` membentuk *adjacency list* tak berarah (`dict` of sorted lists) dan `hitung_komponen(graf)` menghitung jumlah pulau/komponen terhubung memakai DFS + set `visited`. |
| `py-algo-11-02` | `terapkan` | `custom` | Fungsi `bfs_jalur_terpendek(graf, asal, tujuan)` menggunakan `collections.deque`, set `visited`, dan kamus `parent` untuk mengembalikan `(jarak_hop, jalur_list)` atau `(-1, [])` bila tidak terhubung. |
| `py-algo-11-03` | `gabungan` | `custom` | Fungsi `bfs_terhitung(graf, asal, tujuan)` mengembalikan `(jarak_hop_atau_minus_1, jumlah_kunjungan)` dan diuji pada graf bersiklus agar setiap simpul hanya dikunjungi maksimal `1` kali (`jumlah_kunjungan <= len(graf)`). |

### Bab 12 — `proyek-akhir-mesin-rute-pencarian` (3 latihan)
| ID | Tingkat | Jenis Check | Deskripsi Tugas & Target Uji |
|---|---|---|---|
| `py-algo-12-01` | `terpandu` | `custom` | Fungsi `muat_saham_terurut(csv_saham, ticker)` membaca `harga_saham.csv` (read-only, lewati baris kosong/`N/A`, normalkan format tanggal campuran `YYYY-MM-DD`, urutkan menaik berdasarkan tanggal memakai *Merge Sort*), lalu `cari_saham_binary(daftar_terurut, target_tgl)` mengembalikan `(baris_atau_None, langkah_binary)` dengan syarat `langkah_binary <= 4` untuk ticker `DATA`/`TECH`. |
| `py-algo-12-02` | `terapkan` | `custom` | Fungsi `analisis_tren_saham(daftar_harga, k)` memakai *Sliding Window* $O(n)$ untuk mencari `rata_tertinggi_k` (rata-rata jendela $k$ hari tertinggi dibulatkan 2 desimal) dan satu lintasan `profit_maks` (*one-pass greedy/DP* beli lalu jual), diuji lewat `_Pelacak` agar `akses <= 2 * N`. |
| `py-algo-12-03` | `gabungan` | `custom` | Fungsi `rekomendasi_rute_dan_paket(graf_kota, csv_penjualan, asal, anggaran, json_keluar)` menggabungkan: (1) `BFS` jarak terpendek dari `asal` ke seluruh kota tujuan yang memiliki omzet valid di `penjualan.csv` (read-only, bersih `"Rp"` & deduplikasi `transaksi_id`), (2) `DP 0/1 Knapsack` memilih kombinasi produk beromzet tertinggi per unit biaya dalam `anggaran`, lalu mengekspor hasilnya ke file JSON baru (mis. `"rekomendasi_rute.json"`). |

---

## 5. Standar Materi, Scaffolding Latihan & Verifikasi

1. **Prosa Materi:** **150 sampai 300 kata** di luar blok kode berpagar, Bahasa Indonesia natural (*"kamu"*), istilah teknis tetap dalam bahasa Inggris (`base case`, `call stack`, `memoization`, `pivot`, `partition`, `two pointers`, `sliding window`, `greedy`, `backtracking`, `pruning`, `tabulation`, `adjacency list`), ditutup 1 bagian **`**Kesalahan umum:**`**.
2. **Contoh Kode:** 1–2 contoh runnable dalam satu file dengan blok **`**Output:**`** yang lolos otomatis di `npm run verify-examples`.
3. **Scaffolding Tiap Latihan (`py-algo-*`):**
   - Seluruh teks multi-baris di frontmatter YAML menggunakan **block scalar `|`**.
   - `instruction` wajib memuat tujuan, **`**Contoh serupa:**`** (domain analog + `Output`), daftar bernomor **`**Langkah:**`**, serta menyebut persis nama fungsi, tipe return, tuple langkah, nama file, dan format JSON yang dikunci `check`.
   - `starter` menyediakan kerangka/komentar + `___`/`pass` yang **wajib gagal saat diuji `check`** dan lolos **`inspectStarterSimilarity`** dengan **0 peringatan** pada `algoritma`.
   - `hints` minimal **3 tingkat bertahap**.
   - Semua 37 latihan wajib memiliki kasus uji `alt1`, `alt2`, dan `wrong` di `scripts/audit-alt-answers.ts` (termasuk kasus `wrong` berkinerja naif $O(2^n)$ / $O(n^2)$ / $O(n \cdot k)$ yang lolos fungsional namun **gagal oleh counter langkah**!).

---

## 6. Rencana Dampak Teknis Kecil Saat Implementasi Nanti

| Komponen | File Terkait | Perubahan yang Diperlukan Saat Implementasi |
|---|---|---|
| **Metadata Kursus** | `src/content/courses-meta/algoritma.json` *(baru)* & `src/content/courses-meta/sql.json` | Tambah metadata `algoritma` dengan `order: 4`, `prerequisites: ["OOP dan Struktur Data"]`, `runtime: "python"`, `status: "segera"`/`"aktif"`; geser `"order"` di `sql.json` dari `4` menjadi `5`. |
| **Konten Bab MDX** | `src/content/courses/algoritma/01-*.mdx` s.d. `12-*.mdx` *(baru)* | Tulis bertahap per batch (Batch 1: Bab 1–4, Batch 2: Bab 5–8, Batch 3: Bab 9–12). |
| **Skrip Verifikasi** | `scripts/verify-content.ts`, `scripts/verify-examples.ts`, `scripts/audit-alt-answers.ts` | Seluruh skrip sudah memindai folder kursus dinamis; cukup tambahkan 37 entri `CASES['py-algo-...']` di `audit-alt-answers.ts`. |
| **Pengujian Frontmatter** | `tests/content-frontmatter.test.ts` | Perbarui `expect(files).toHaveLength(...)` bertahap (`46 -> 50 -> 54 -> 58`), tambahkan `metaSlugs.has('algoritma')`, dan ikutkan `parsed.course === 'algoritma'` pada pengecekan `hints.length >= 3`. |
| **Judul Ringkas Silabus** *(opsional)* | `src/lib/exercise-titles.ts` | Boleh ditambahkan entri `py-algo-*` atau tetap memakai fallback baris pertama `instruction`. |

---

## 7. Poin Keputusan Desain untuk Pemilik Sebelum Tahap Implementasi

1. **Pergeseran `order` di `sql.json` (`4` -> `5`):** Apakah `SQL` langsung digeser ke `"order": 5` ketika `algoritma.json` didaftarkan pada `"order": 4` agar urutan kartu Beranda tetap jalur Python 1–4 lalu SQL?
2. **Aset `videoSrc` Kartu Kursus 4 (`algoritma.json`):** Saat ini tersedia `/Python_anim.mp4`, `/Python_inter.mp4`, `/OOP.mp4`, dan `/SQL_anim.mp4`. Untuk `algoritma.json`, apakah sementara dikosongkan (`videoSrc` dihilangkan agar fallback ke `/Python_anim.mp4` tanpa broken asset) sampai video khusus siap?
3. **Skala Input Uji Efisiensi di Browser & `audit-answers`:** Rencana memakai $N = 1.024$ (*Binary Search*), $N = 200$ (*Merge/Quick Sort*), $N = 400\text{–}500$ (*Two Pointers* / *Sliding Window*), $N = 35$ (*Fibonacci memoization*), dan grid `12 x 12`. Apakah ukuran uji ini sudah pas (cukup memisahkan $O(\log n)/O(n)/O(n \log n)$ dari solusi naif lewat batas langkah tanpa memakan timeout 10 detik atau batas rekursi ~1.000)?
4. **Cakupan Bab 11 (`graph-bfs-dfs`):** Bab 11 sengaja membatasi pada *Adjacency List*, komponen terhubung, dan *BFS* jarak terpendek *unweighted* (menunda *Dijkstra / weighted shortest path*, *Union-Find*, dan *topological sort* jika tidak perlu agar tidak melewati 4 konsep baru). Apakah batas ini disetujui?
