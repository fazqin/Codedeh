# Roadmap Kurikulum & Evolusi Platform CodeHollow

> **Sifat dokumen:** Dokumen ini adalah **visi jangka panjang**, bukan komitmen jadwal atau cakupan final. Urutan, jumlah bab, maupun rincian topik dapat disesuaikan berdasarkan umpan balik belajar pemilik dan adik kelas.

---

## 1. Prinsip & Keputusan Desain

1. **Urutan Lurus sebagai Rekomendasi, Tanpa Penguncian:**
   - Jalur Python disusun berurutan **1 -> 7** sebagai alur belajar yang *disarankan* dari nol hingga *machine learning* klasik.
   - **Tidak ada penguncian** bab maupun penguncian kursus. Setiap pengguna bebas membuka kursus mana pun; keterkaitan antar-kursus cukup ditampilkan sebagai catatan **"Prasyarat"** yang informatif di kartu kursus.
2. **Tanpa Gamifikasi Berlebih (Aturan `Brief.md` Tetap Berlaku):**
   - Untuk saat ini **tidak** dibuat label tier, XP, *streak*, *badge*, *leaderboard*, atau ikon kunci/gembok. Progres tetap terbatas pada centang selesai, progress bar, dan tombol **Lanjutkan** (`Brief.md`).
   - Skema metadata kursus ke depan dibuat cukup fleksibel sehingga dekorasi visual atau penamaan tier bila suatu saat diinginkan dapat ditambahkan pada layer tampilan/metadata **tanpa mengubah model data progres inti** (`progress`, `saved_code`, `last_position` di Supabase).
3. **Definisi V1 Tidak Berubah:**
   - Cakupan rilis **V1** tetap **Python Fondasi** (`python`, 12 bab) dan **SQL / PostgreSQL** (`sql`, 10 bab) beserta autentikasi allowlist, editor/runner di browser, simpan progres, dan export/import JSON.
4. **Rilis Per Kursus:**
   - Setelah V1 stabil, pengembangan dilanjutkan secara bertahap **per kursus** agar tiap rilis dapat langsung dipakai belajar dan diverifikasi (`verify-content`, `audit-answers`) tanpa menunggu seluruh rantai 7 kursus selesai.

---

## 2. Peta Jalur Kurikulum

### A. Rantai Lurus Python (Urutan yang Disarankan)

| Urutan | Kursus | Ringkasan Isi | Status | Catatan Batasan Pyodide / Desain |
|---:|---|---|---|---|
| **1** | **Python Fondasi** (`python`) | `print()`, variabel, tipe data dasar, operator, `input()`, kondisional (`if/elif/else`), `list`, `loop` (`for`/`while`), `dictionary`/`tuple`/`set` dasar, fungsi (`def`/`return`), `try/except` dasar, modul `math` & file I/O teks sederhana. *(12 bab, 41 latihan; mencakup rencana tambalan `str()`, `in`/`not in`, `sum`/`min`/`max`/`round`/`abs`, dan mutasi dict + `.items()`).* | **Sedang dikerjakan** *(12 bab V1 sudah berjalan; rencana tambalan Beginner dicatat untuk sinkronisasi)* | Berjalan di Pyodide Web Worker (timeout 10 detik). `input()` tanpa menampilkan prompt teks; filesystem MEMFS sementara per eksekusi; check `variable` memakai `json.dumps()`. |
| **2** | **Python Menengah** (`python-menengah`) | Manipulasi string & pembersihan teks, list lanjutan & *tuple unpacking*, kontrol loop (`range`, `break`, `continue`, `enumerate`, `zip`), *comprehension*, dictionary lanjutan & data bersarang, fungsi lanjutan (`scope`, `lambda`, *type hints*, *docstring*), error lanjutan & validasi, CSV & JSON dengan dataset terpasang, standard library data (`datetime`, `statistics`, `Counter`, `defaultdict`), dasar OOP & `@dataclass`, regex *(opsional)*, dan proyek akhir *pipeline* penjualan. | **Rencana** *(Tahap A di `docs/content-plan-python-menengah.md`)* | Tanpa jaringan (tidak ada `requests`/`urllib`); pre-load dataset CSV sebagai salinan baca-saja per eksekusi; hindari `datetime.now()` / `random` tanpa seed agar check deterministik; check objek/`tuple`/`set`/`dataclass` wajib memakai `custom`. |
| **3** | **OOP dan Struktur Data** | Pewarisan (*inheritance*), komposisi, *dunder methods* (`__len__`, `__eq__`, `__lt__`), abstraksi sederhana, serta implementasi & pemakaian struktur data (*stack*, *queue*, *deque*, *linked list*, *hash map*, *binary tree*, *graph* dasar). | **Ide** | Semua kode berjalan di Pyodide Worker dengan batas waktu 10 detik dan memori tab browser. **Catatan desain:** pemeriksaan kecepatan/kompleksitas **wajib memakai hitungan langkah/operasi** (mis. counter perbandingan atau iterasi), **bukan** waktu eksekusi (`time.perf_counter()`), karena waktu di browser tidak deterministik. |
| **4** | **Algoritma dan Pemecahan Masalah** | *Binary search*, algoritma pengurutan klasik (*merge/quick/insertion sort*), rekursi, *two pointers*, *sliding window*, *greedy*, penjelajahan *BFS/DFS*, dan pengenalan *dynamic programming* dasar. | **Ide** | Batas kedalaman rekursi standar Python (`~1000`) & timeout 10 detik per eksekusi. **Catatan desain:** uji efisiensi solusi **wajib memakai hitungan langkah/operasi**, bukan timer wall-clock; ukuran input uji harus terukur agar solusi naif gagal karena melebihi batas langkah sebelum menyentuh timeout 10 detik. |
| **5** | **Python untuk Data (`NumPy`, `Pandas`)** | Array multidimensi `NumPy`, operasi vektor, *broadcasting*, *boolean masking*, `Series` & `DataFrame` `Pandas`, baca CSV, seleksi `.loc`/`.iloc`, filter, pembersihan data, `groupby`, dan `merge`. *(Menampung porsi awal track "Python untuk Data" V2 di `PRD.md`).* | **Ide** | **Memerlukan spike teknis terlebih dahulu** (lihat Bagian 4). Pemuatan `numpy` & `pandas` di Pyodide membutuhkan unduhan WASM/wheel besar dan konsumsi RAM tab yang tinggi; paket hanya dimuat *lazy* pada bab yang membutuhkan; ukuran dataset harus tetap kecil (puluhan baris). |
| **6** | **Statistika, Visualisasi, dan Query (`Matplotlib`, `SciPy`, `sqlite3` + `Pandas`)** | Statistika deskriptif & inferensial dasar (`scipy.stats`), visualisasi grafik (`matplotlib`: line, bar, scatter, histogram), serta integrasi query SQL atas data lokal memakai `sqlite3` + `pd.read_sql_query()`. | **Ide** | **Memerlukan spike teknis & komponen viewer grafik.** Di Pyodide tidak ada GUI window (`plt.show()`): backend `Agg` harus menyimpan plot ke buffer PNG/SVG base64 untuk dirender di UI output. `scipy` menambah ukuran unduhan secara signifikan. `sqlite3` berjalan di `:memory:` / MEMFS sementara per eksekusi. |
| **7** | **Machine Learning Klasik (`scikit-learn`)** | Alur pemodelan dasar: *train/test split*, preprocessing/pipeline, regresi linear, klasifikasi dasar, evaluasi metrik (MAE/RMSE/Accuracy/F1), serta *cross-validation* ringan pada dataset kecil. | **Ide** | **Memerlukan hasil positif spike teknis.** `scikit-learn` + `scipy` + `numpy` sangat berat untuk pemuatan awal browser; dataset harus berukuran sangat kecil agar training selesai cepat (< 10 detik); `random_state` wajib ditetapkan eksplisit agar hasil deterministik pada validator. |

### B. Kursus Samping (Berdiri Sendiri di Luar Rantai Python)

| Kursus | Ringkasan Isi | Status | Catatan Runtime |
|---|---|---|---|
| **SQL / PostgreSQL** (`sql`) | `SELECT`, `WHERE`, `ORDER BY`/`LIMIT`, agregasi (`COUNT`, `SUM`, `AVG`, `GROUP BY`, `HAVING`), `INSERT`/`UPDATE`/`DELETE`, `CREATE TABLE` & tipe data, constraint & relasi (`PK`, `FK`, `CHECK`), `JOIN`, subquery & CTE, serta index & `EXPLAIN`. *(10 bab, 32 latihan).* | **Sedang dikerjakan** *(10 bab V1 sudah berjalan di repo)* | Berjalan di **PGlite** (PostgreSQL WASM) di Web Worker terpisah, bukan Pyodide. Setiap latihan berjalan di database sementara yang diisi ulang dari `setupSql` milik bab. |

*(Catatan: Rencana kursus JavaScript ringkas V1.5 yang tercatat di `PRD.md` tetap bersifat opsional terpisah di luar jalur utama Data Science di atas.)*

---

## 3. Rencana Rilis Per Kursus

1. **Rilis V1 (Tidak Berubah):**
   - `Python Fondasi` (12 bab) + `SQL / PostgreSQL` (10 bab), login allowlist Supabase, progres tersinkron, export/import JSON, Playground, dan deployment Docker/statis.
2. **Rilis Berikutnya (Berurutan Per Kursus):**
   - **Rilis Kursus 2:** `Python Menengah` + refactoring metadata kursus berbasis data + dataset baca-saja terpasang di editor & `/playground` + tambalan bab Beginner.
   - **Rilis Kursus 3:** `OOP dan Struktur Data` (dilengkapi mekanisme penghitung langkah di harness validasi).
   - **Rilis Kursus 4:** `Algoritma dan Pemecahan Masalah`.
   - **Gerbang Prasyarat (Spike Teknis):** Evaluasi Pyodide `NumPy`/`Pandas`/`Matplotlib`/`SciPy`/`scikit-learn` + batas hosting statis.
   - **Rilis Kursus 5:** `Python untuk Data` (`NumPy`, `Pandas`).
   - **Rilis Kursus 6:** `Statistika, Visualisasi, dan Query` (`Matplotlib`, `SciPy`, `sqlite3` + `Pandas`).
   - **Rilis Kursus 7:** `Machine Learning Klasik` (`scikit-learn`).

---

## 4. Pekerjaan Prasyarat Sebelum Kursus 5–7: Spike Teknis Pyodide (`NumPy` & `Pandas`)

Sebelum menulis satu bab pun untuk Kursus 5 sampai 7, wajib dilakukan **spike teknis terpisah** *(estimasi ukuran: **M**, sekitar 2–4 jam eksperimen & laporan tertulis, tidak dikerjakan sekarang)* untuk menjawab empat pertanyaan kelayakan berikut:

1. **Ukuran Unduhan & Aset:**
   - Mengukur total ukuran unduhan (kompresi gzip/brotli & unkompresi) saat memuat paket `numpy` dan `pandas` (serta perkiraan lanjutan untuk `matplotlib`, `scipy`, `scikit-learn`).
   - Membandingkan strategi **self-host wheel di `/pyodide/`** vs **memuat wheel dari CDN resmi Pyodide** (konsekuensi offline, CSP, dan keandalan).
2. **Waktu Muat Pertama (*Cold Start*) & Cache:**
   - Mengukur waktu `loadPackage(['numpy', 'pandas'])` pada pemuatan pertama dan pemuatan ulang dari cache browser, serta merancang indikator progres unduhan di UI agar pengguna tidak mengira aplikasi macet.
3. **Konsumsi Memori Browser:**
   - Mengukur lonjakan memori tab Web Worker saat mengimpor `pandas` dan menjalankan operasi dasar `DataFrame` pada dataset 15–30 baris, termasuk efek penghentian/restart Worker saat tombol **Stop** atau timeout 10 detik dipicu.
4. **Batas Hosting Statis di Cloudflare Pages dan Vercel:**
   - Memverifikasi apakah aset wheel Pyodide yang di-bundle melanggar batas ukuran berkas tunggal atau batas total berkas/deployment pada **Cloudflare Pages** (mis. batas ukuran berkas statis per file) dan **Vercel** (batas ukuran aset deployment statis), sekaligus menentukan konfigurasi header cache (`Cache-Control: immutable`) yang aman.

---

## 5. Catatan Desain Khusus Kursus 3 dan 4: Uji Efisiensi Berbasis Hitungan Langkah

Untuk materi struktur data (Kursus 3) dan algoritma (Kursus 4), membandingkan kinerja solusi $O(n)$ vs $O(n^2)$ atau $O(\log n)$ vs $O(n)$ **tidak boleh mengandalkan pengukuran waktu** (`time.time()`, `time.perf_counter()`):

- **Alasan:** Waktu eksekusi di WASM/browser sangat dipengaruhi spesifikasi perangkat adik kelas, *thermal throttling*, tab latar belakang, proses JIT/interpreter Pyodide, serta pembulatan resolusi timer oleh browser demi mitigasi *side-channel* (Spectre). Solusi benar berpotensi gagal acak (*flaky*), sedangkan solusi salah bisa lolos di laptop cepat.
- **Pola Check yang Disarankan:**
  - Gunakan **penghitung langkah/operasi** deterministik di dalam `check.type: custom` — misalnya dengan mengirimkan objek pembungkus/list khusus yang mencatat setiap akses elemen (`__getitem__`), perbandingan, atau pemanggilan fungsi pembantu/rekursi.
  - Uji dua hal secara terpisah: **(1) kebenaran output** pada berbagai masukan, dan **(2) batas maksimum jumlah langkah** untuk masukan berukuran $N$ (mis. memastikan *binary search* pada 1.024 elemen memicu `<= 12` kali akses/perbandingan, bukan `1.024` kali).
