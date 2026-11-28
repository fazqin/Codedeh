# Brief: Codingdeh!

> Ringkasan proyek untuk AI agent pelaksana. Baca file ini dulu, lalu `PRD.md` (apa yang dibangun) dan `Architecture.md` (bagaimana membangunnya). Bila ada konflik, urutan prioritas: **PRD.md → Architecture.md → Brief.md**.

## 1. Apa ini

**Codingdeh!** adalah platform belajar coding interaktif berbasis web. Pengguna membaca materi singkat, menulis kode di editor browser, menjalankannya, dan sistem langsung mengecek jawabannya. Terinspirasi dari alur belajar platform seperti Codedex, tetapi versi sederhana untuk **belajar pribadi dan dipakai segelintir adik kelas**. Tidak dikomersialkan.

## 2. Untuk siapa

| Pengguna | Kebutuhan |
|---|---|
| **Faza** (pemilik, mahasiswa Data Science) | Belajar terstruktur, tahu sudah sampai bab mana, mudah menambah materi |
| **Adik kelas** (undangan, ±50 orang maksimal) | Akun sederhana, materi Bahasa Indonesia, tanpa instal apa pun |

## 3. Tujuan dan batasan

**Dibangun:**
- Kursus **Python Fondasi** (±12 bab) dan **SQL/PostgreSQL** (±10 bab) dengan contoh bernuansa data.
- Editor + Run + Cek Jawaban, semua dijalankan **di browser** (Pyodide, PGlite).
- Login dan progres tersimpan per akun (Supabase), tombol **Lanjutkan**, **Export/Import** progres JSON.
- Mudah di-selfhost (Docker + nginx) dan murah (target Rp0).

**Tidak dibangun:**
- Gamifikasi penuh (XP, streak, badge, leaderboard, maskot).
- Server eksekusi kode, panel admin/CMS, fitur sosial, monetisasi.
- Aset, nama kursus, atau teks yang disalin dari Codedex. **Semua konten ditulis sendiri.**

## 4. Keputusan yang sudah final

| Hal | Keputusan |
|---|---|
| Nama | Codingdeh! |
| Framework | Astro + React islands + TypeScript + Tailwind |
| Editor | CodeMirror 6 |
| Eksekusi | Python = Pyodide, SQL = PGlite, JS = Web Worker (semua di browser) |
| Auth dan data | Supabase (Auth email+password, Postgres + RLS) |
| Materi | File MDX di repo (bukan di Supabase) |
| Pendaftaran | Dibatasi allowlist email |
| Bahasa materi | Bahasa Indonesia, istilah teknis tetap Inggris |
| Gamifikasi | Hanya centang selesai, progress bar, tombol Lanjutkan |
| Rilis | **V1** Python + SQL, **V1.5** JavaScript ringkas (±8 bab), **V2** Python untuk Data (NumPy, Pandas, Matplotlib, statistika deskriptif) |
| Deploy | Docker + nginx (atau Cloudflare Pages/Vercel) |

## 5. Aturan wajib

1. **Semua konfigurasi dan rahasia dari `.env`.** Jangan menulis URL/kunci di kode. Commit hanya `.env.example`. `.env` masuk `.gitignore`.
2. **Hanya `anon` key di frontend.** `SUPABASE_SERVICE_ROLE_KEY` tidak boleh berawalan `PUBLIC_`, tidak boleh ada di build atau image Docker.
3. **RLS aktif di semua tabel**, dan harus diuji dengan dua akun.
4. **Kode pengguna hanya berjalan di browser pengguna**, dengan timeout 10 detik dan tombol Stop.
5. **Menambah bab = menambah satu file MDX**, tanpa mengubah kode aplikasi.
6. **ID latihan tidak boleh berubah** setelah ada pengguna (dipakai sebagai kunci kode tersimpan).
7. **Materi ditulis sendiri.** Jangan menyalin teks dari Codedex atau sumber berhak cipta lain.
8. **`npm run verify-content` harus hijau** sebelum materi di-commit (solusi tiap latihan harus lolos cek-nya).

## 6. Urutan pengerjaan

| Milestone | Hasil |
|---|---|
| M1 Kerangka | Struktur repo, `.env.example`, `.gitignore`, `getConfig()` |
| M2 Python runner | Editor + Pyodide Worker + Run + panel stdin + timeout/Stop |
| M3 Validator dan latihan | Komponen `Exercise`, 4 jenis check, hint, solusi, reset |
| M4 Supabase | Migrasi, login, allowlist, simpan progres/kode, Lanjutkan, Export/Import |
| M5 SQL runner | PGlite Worker + tabel hasil + `setupSql` |
| M6 Konten V1 | Seluruh bab Python dan SQL |
| M7 Docker | Dockerfile, compose, `env.js` runtime, header nginx |
| M8 Polish | Mode gelap, hint bertahap, perapihan UI |

Kerjakan berurutan, commit terpisah per milestone, uji sebelum lanjut. Detail tiap milestone dan kriteria selesainya ada di `Architecture.md` bagian 13.

## 7. Definisi selesai (V1)

V1 selesai bila seluruh **Kriteria Penerimaan** di `PRD.md` bagian 12 lulus, antara lain: allowlist berfungsi, semua bab Python dan SQL bisa dijalankan dan dicek, progres lintas perangkat utuh, RLS terbukti memisahkan data antar akun, Export/Import bekerja, `while True` dihentikan timeout, dan `docker compose up` menjalankan aplikasi dari `.env`.

## 8. Hal yang perlu ditanyakan ke pemilik

Agent tidak perlu menunggu jawaban untuk memulai. Gunakan asumsi di `PRD.md` bagian 14, tetapi tanyakan bila menemui:
- Trigger allowlist pada `auth.users` ditolak oleh Supabase (gunakan cadangan Auth Hook, lalu laporkan).
- Perubahan scope kurikulum atau urutan kursus.
- Kebutuhan kunci/akses Supabase yang belum diisi di `.env`.

## 9. Dokumen terkait

- `PRD.md`: kebutuhan fungsional, kurikulum, model data, kriteria penerimaan, risiko.
- `Architecture.md`: arsitektur, struktur repo, konfigurasi `.env`, runner, keamanan, deployment, rencana milestone.
