# PRD: CodeHollow

| | |
|---|---|
| **Versi dokumen** | 1.0 |
| **Tanggal** | 28 November 2026 |
| **Pemilik** | Faza |
| **Status** | Draft untuk dieksekusi AI agent |

---

## 1. Ringkasan

**CodeHollow** adalah platform belajar coding interaktif berbasis web, terinspirasi dari alur belajar platform seperti Codedex. Pengguna membaca materi singkat, lalu langsung menulis dan menjalankan kode di browser, dan sistem memeriksa jawabannya. Platform ini dibuat untuk **belajar pribadi dan dipakai segelintir adik kelas**, bukan untuk dikomersialkan.

Fokus kurikulum adalah **Python dan SQL (PostgreSQL)** dengan contoh bernuansa data, karena penggunanya mahasiswa Data Science. JavaScript menyusul sebagai kursus ringkas.

## 2. Latar Belakang dan Masalah

- Belajar dari video/dokumen pasif sulit dipertahankan. Dibutuhkan praktik langsung dengan umpan balik instan.
- Platform sejenis berbayar atau materinya tidak disesuaikan dengan kebutuhan data.
- Pemilik ingin kendali penuh atas materi, urutan belajar, dan data progres.
- Pemilik butuh penanda jelas "sudah belajar sampai mana".

## 3. Tujuan dan Non-Tujuan

### Tujuan
1. Pengguna bisa belajar Python dan SQL secara berurutan, dengan latihan yang langsung dijalankan dan dicek di browser.
2. Progres tersimpan permanen per akun dan bisa dilanjutkan dari perangkat mana pun.
3. Seluruh eksekusi kode berjalan di browser pengguna (tanpa server eksekusi).
4. Mudah di-selfhost dan murah dioperasikan (target biaya Rp0 pada skala kecil).
5. Materi mudah ditambah/diubah lewat file di repo, termasuk oleh AI agent.

### Non-Tujuan (tidak dikerjakan)
- Gamifikasi penuh (XP, streak, badge, leaderboard, maskot, karakter).
- Monetisasi, pembayaran, sertifikat resmi.
- Server eksekusi kode (Piston/Judge0) dan bahasa selain Python, JS, SQL pada V1.
- Panel admin/CMS berbasis web (materi dikelola lewat Git).
- Fitur sosial (komentar, forum, kolaborasi).
- Aplikasi mobile native.

> Catatan: aset visual, nama kursus, dan teks pelajaran **ditulis sendiri**, tidak disalin dari platform mana pun.

## 4. Pengguna

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Faza (pemilik)** | Mahasiswa Data Science, penulis materi sekaligus pengguna | Belajar terstruktur, tahu progres, mudah menambah materi |
| **Adik kelas** | Pemula yang diundang pemilik | Akun sederhana, materi Bahasa Indonesia, tidak perlu instal apa pun |

Skala target: **1 hingga ±50 pengguna aktif**.

## 5. Ruang Lingkup Rilis

| Rilis | Isi | Prioritas |
|---|---|---|
| **V1** | Python Fondasi + SQL/PostgreSQL, login, progres, export/import progres | Wajib |
| **V1.5** | JavaScript ringkas (±8 bab) | Opsional |
| **V2** | Track "Python untuk Data": NumPy, Pandas, Matplotlib, statistika deskriptif | Roadmap |

## 6. Kebutuhan Fungsional

Prioritas: **P0** wajib V1, **P1** sebaiknya ada di V1, **P2** setelah V1.

### 6.1 Akun dan Autentikasi

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Login dan registrasi dengan email + password (Supabase Auth) | P0 |
| FR-02 | Pendaftaran dibatasi: hanya email yang masuk daftar izin (allowlist) yang bisa mendaftar | P0 |
| FR-03 | Logout, dan reset password lewat email | P0 |
| FR-04 | Login dengan Google | P2 |

### 6.2 Navigasi dan Materi

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-10 | Halaman beranda berisi daftar kursus dengan progress bar per kursus | P0 |
| FR-11 | Halaman kursus berisi daftar bab berurutan dengan status (belum/sedang/selesai) | P0 |
| FR-12 | Halaman bab menampilkan materi (teks, contoh kode, gambar sederhana) dan latihan | P0 |
| FR-13 | Tombol **Lanjutkan** yang membuka bab terakhir yang belum selesai | P0 |
| FR-14 | Bab berikutnya terkunci sampai bab sebelumnya selesai, dengan opsi bebas-kunci yang bisa diaktifkan di pengaturan | P1 |
| FR-15 | Mode terang/gelap | P1 |
| FR-16 | Pencarian bab | P2 |

### 6.3 Editor dan Eksekusi Kode

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-20 | Editor kode (CodeMirror 6) dengan syntax highlighting, indentasi otomatis | P0 |
| FR-21 | Tombol **Run** menjalankan kode dan menampilkan output/error di panel hasil | P0 |
| FR-22 | **Python** dijalankan di browser dengan Pyodide, termasuk dukungan `input()` | P0 |
| FR-23 | **SQL** dijalankan di browser dengan PGlite (PostgreSQL asli berbasis WASM), hasil query tampil sebagai tabel | P0 |
| FR-24 | **JavaScript** dijalankan di Web Worker terisolasi, `console.log` ditangkap ke panel output | P1 (V1.5) |
| FR-25 | Eksekusi punya batas waktu (timeout 10 detik) dan tombol **Stop** | P0 |
| FR-26 | Tombol **Reset** mengembalikan editor ke starter code | P0 |
| FR-27 | Tiap latihan SQL berjalan di database sementara yang diisi ulang dari skema + data seed milik bab | P0 |
| FR-28 | Paket Pyodide (NumPy, Pandas, Matplotlib) dimuat hanya saat bab membutuhkannya | P2 |

### 6.4 Latihan dan Validasi

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-30 | Tombol **Cek Jawaban** memvalidasi hasil dan menampilkan lulus/gagal | P0 |
| FR-31 | Jenis validasi: (a) kecocokan stdout, (b) kecocokan nilai variabel, (c) kecocokan hasil query (kolom dan baris), (d) fungsi uji kustom | P0 |
| FR-32 | Umpan balik gagal informatif: menampilkan output yang diharapkan vs aktual, plus petunjuk | P0 |
| FR-33 | Tombol **Petunjuk** (hint) bertahap per latihan | P1 |
| FR-34 | Tombol **Lihat Solusi** yang aktif setelah beberapa kali gagal | P1 |
| FR-35 | Satu bab bisa punya banyak latihan, bab selesai bila semua latihan lulus | P0 |

### 6.5 Progres

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-40 | Status bab/latihan selesai disimpan di Supabase per user | P0 |
| FR-41 | Kode terakhir per latihan tersimpan otomatis (debounce) dan dipulihkan saat dibuka kembali | P0 |
| FR-42 | Posisi terakhir (kursus dan bab) tersimpan untuk tombol Lanjutkan | P0 |
| FR-43 | **Export** progres ke file JSON dan **Import** dari file JSON | P0 |
| FR-44 | Ukuran kode tersimpan dibatasi 10 KB per latihan | P0 |
| FR-45 | Progres tetap bisa dipakai sementara (localStorage) bila koneksi ke Supabase gagal, lalu disinkronkan kembali | P2 |

## 7. Kurikulum V1 (usulan awal)

Setiap bab: penjelasan singkat, 1 hingga 4 latihan, dan contoh bernuansa data (nilai mahasiswa, harga saham, data penjualan, dan sejenisnya).

### 7.1 Python Fondasi (±12 bab)

| # | Bab |
|---|---|
| 1 | Hello World dan `print()` |
| 2 | Variabel |
| 3 | Tipe data dan string |
| 4 | Operator |
| 5 | Input pengguna |
| 6 | Kondisional (`if/elif/else`) |
| 7 | List |
| 8 | Loop (`for`, `while`) |
| 9 | Dictionary, tuple, set |
| 10 | Fungsi |
| 11 | Penanganan error (`try/except`) |
| 12 | Modul dan file I/O |

### 7.2 SQL / PostgreSQL (±10 bab)

| # | Bab |
|---|---|
| 1 | `SELECT` dasar |
| 2 | `WHERE` dan operator |
| 3 | `ORDER BY` dan `LIMIT` |
| 4 | Agregasi: `COUNT`, `SUM`, `AVG`, `GROUP BY`, `HAVING` |
| 5 | `INSERT`, `UPDATE`, `DELETE` |
| 6 | `CREATE TABLE` dan tipe data |
| 7 | Constraint, primary key, foreign key |
| 8 | `JOIN` |
| 9 | Subquery dan CTE |
| 10 | Index dan `EXPLAIN` |

### 7.3 Rilis berikutnya
- **V1.5, JavaScript (±8 bab):** console dan variabel, tipe data, kondisional, array, loop, fungsi, object, array methods (`map`/`filter`/`reduce`).
- **V2, Python untuk Data:** NumPy, Pandas (load, filter, groupby, merge, cleaning), Matplotlib, statistika deskriptif.

## 8. Format Konten

- Satu bab = satu file MDX di repo, dengan frontmatter yang mendefinisikan latihan.
- Dataset bersama berupa file CSV kecil di repo, dipakai lintas bab dan kursus.
- Bahasa materi: **Bahasa Indonesia**, istilah teknis tetap dalam bahasa Inggris.

Contoh struktur frontmatter:

```yaml
---
course: python
chapter: 6
slug: conditionals
title: Kondisional
exercises:
  - id: py-06-01
    instruction: "Cetak 'lulus' jika nilai >= 70, selain itu 'remedial'."
    starter: "nilai = 65\n# tulis kodemu di bawah\n"
    check:
      type: stdout
      expected: "remedial"
    hints:
      - "Gunakan if dan else."
    solution: "nilai = 65\nif nilai >= 70:\n    print('lulus')\nelse:\n    print('remedial')\n"
---
```

## 9. Kebutuhan Non-Fungsional

| Kategori | Kebutuhan |
|---|---|
| **Keamanan** | Kode pengguna hanya berjalan di browser pengguna. Row Level Security (RLS) aktif di semua tabel. Kunci `service_role` tidak boleh ada di frontend. Hanya `anon` key yang dipakai klien. |
| **Privasi** | Data yang disimpan hanya email, progres, dan kode latihan. Tidak ada pelacakan pihak ketiga. |
| **Performa** | Halaman memuat dalam 3 detik pada koneksi umum. Runtime Pyodide dan PGlite dimuat malas (lazy) dan di-cache browser. |
| **Ketersediaan** | Frontend statis, bisa di-host di mana saja. Ketersediaan data bergantung pada Supabase. |
| **Biaya** | Target Rp0/bulan (Supabase free tier, hosting statis gratis atau container sendiri). |
| **Portabilitas** | Tersedia `Dockerfile` dan `docker-compose.yml` (nginx statis) untuk selfhost. |
| **Kompatibilitas** | Browser modern (Chrome, Edge, Firefox, Safari versi terbaru), layar laptop prioritas, tampilan HP tetap terbaca. |
| **Aksesibilitas** | Kontras memadai, navigasi keyboard untuk editor dan tombol utama. |
| **Pemeliharaan** | Menambah bab cukup dengan menambah file MDX, tanpa mengubah kode aplikasi. |
| **Batas penyimpanan** | Maks 10 KB per latihan tersimpan. Target total data jauh di bawah kuota database gratis. |

## 10. Stack Teknis (ringkas, rinci di Architecture.md)

| Lapisan | Pilihan |
|---|---|
| Framework | Astro + React islands |
| Styling | Tailwind CSS |
| Editor | CodeMirror 6 |
| Eksekusi Python | Pyodide |
| Eksekusi SQL | PGlite |
| Eksekusi JS | Web Worker |
| Auth dan database | Supabase (Auth + Postgres + RLS) |
| Konten | MDX di repo Git |
| Deploy | Docker + nginx, atau Cloudflare Pages/Vercel |

## 11. Model Data (Supabase)

```sql
create table progress (
  user_id uuid references auth.users not null,
  course text not null,
  chapter text not null,
  completed_at timestamptz default now(),
  primary key (user_id, course, chapter)
);

create table saved_code (
  user_id uuid references auth.users not null,
  exercise_id text not null,
  code text not null check (length(code) <= 10240),
  updated_at timestamptz default now(),
  primary key (user_id, exercise_id)
);

alter table progress enable row level security;
alter table saved_code enable row level security;

create policy "own rows" on progress
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on saved_code
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Allowlist pendaftaran diimplementasikan di sisi Supabase (misalnya tabel `allowed_emails` yang dicek oleh trigger/hook saat sign-up), detailnya di Architecture.md.

## 12. Kriteria Penerimaan V1

1. Pengguna yang ada di allowlist bisa mendaftar, login, dan logout. Email di luar allowlist ditolak.
2. Kursus Python dan SQL tampil dengan seluruh bab, dan setiap latihan bisa dijalankan dan dicek di browser.
3. Kode salah menghasilkan umpan balik yang jelas, kode benar menandai latihan lulus. Bab selesai bila semua latihannya lulus.
4. Progres, kode terakhir, dan tombol Lanjutkan berfungsi lintas perangkat setelah login ulang.
5. Pengguna A tidak bisa membaca atau mengubah data pengguna B (diuji manual terhadap RLS).
6. Export dan Import JSON memulihkan progres dengan benar.
7. Kode tak berujung (`while True`) dihentikan oleh timeout tanpa membekukan halaman.
8. Aplikasi berjalan lewat `docker compose up` dan bisa dibuka di browser.
9. Menambah satu bab baru hanya dengan menambah satu file MDX.

## 13. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Project Supabase free di-pause karena tidak aktif | Login dan progres tidak bisa diakses sementara | Tombol Export JSON, dan resume lewat dashboard |
| Ukuran unduhan Pyodide/PGlite besar | Muat pertama lambat | Lazy load, cache browser, indikator loading |
| Kunci jawaban terkirim ke browser | Pengguna bisa mengintip solusi | Diterima untuk konteks belajar pribadi, dicatat sebagai keterbatasan |
| Kebocoran data karena RLS salah konfigurasi | Data user terbaca user lain | Uji RLS wajib di kriteria penerimaan, tidak ada `service_role` di klien |
| Latihan dengan kode tak berujung | Tab browser membeku | Eksekusi di Worker dengan timeout dan tombol Stop |
| Kualitas materi tidak konsisten | Pengalaman belajar buruk | Template bab baku, review manual sebelum dipublikasikan |
| Pendaftaran terbuka disalahgunakan | Kuota habis | Allowlist email |

## 14. Asumsi dan Keputusan Terbuka

Asumsi berikut dipakai sampai ada koreksi dari pemilik:

| # | Keputusan | Asumsi saat ini |
|---|---|---|
| 1 | Pendaftaran | Dibatasi allowlist email |
| 2 | Metode login | Email + password |
| 3 | Bahasa materi | Bahasa Indonesia |
| 4 | Hosting | Docker + nginx, opsi deploy gratis |
| 5 | Backup progres | Export/Import JSON |
| 6 | Gamifikasi | Hanya centang selesai, progress bar, tombol Lanjutkan |
| 7 | Urutan kursus | Python dan SQL di V1, JavaScript V1.5, track data V2 |

## 15. Referensi Dokumen Lain

- `Brief.md`: ringkasan proyek untuk AI agent.
- `Architecture.md`: arsitektur teknis, struktur repo, alur data, dan konfigurasi Supabase.
