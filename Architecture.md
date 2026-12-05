# Architecture: CodeHollow

| | |
|---|---|
| **Versi dokumen** | 1.0 |
| **Tanggal** | 28 November 2026 |
| **Rujukan** | `PRD.md` (kebutuhan), `Brief.md` (ringkasan) |
| **Pembaca utama** | AI agent pelaksana |

---

## 1. Prinsip Desain

1. **Statis dulu.** Frontend adalah situs statis. Satu-satunya backend adalah Supabase (Auth + Postgres).
2. **Eksekusi kode 100% di browser.** Tidak ada server yang menjalankan kode pengguna.
3. **Materi = file di repo.** Menambah bab = menambah satu file MDX, tanpa mengubah kode aplikasi.
4. **Rahasia hanya di `.env`.** Tidak ada kunci, URL, atau kredensial yang ditulis di kode.
5. **Aman secara default.** RLS aktif di semua tabel, hanya `anon` key di klien.
6. **Sederhana.** Hindari abstraksi yang tidak dibutuhkan V1.

## 2. Gambaran Sistem

```
┌──────────────────────── Browser Pengguna ────────────────────────┐
│                                                                  │
│  Astro (halaman statis) + React islands                          │
│   ├─ Viewer materi (MDX)                                         │
│   ├─ Editor (CodeMirror 6)                                       │
│   ├─ Runner layer ──┬─ PythonRunner  → Web Worker + Pyodide      │
│   │                 ├─ SqlRunner     → Web Worker + PGlite       │
│   │                 └─ JsRunner      → Web Worker (V1.5)         │
│   ├─ Validator (cek jawaban)                                     │
│   └─ Progress store ─── Supabase JS client ──┐                   │
└──────────────────────────────────────────────┼───────────────────┘
                                               │ HTTPS (anon key + JWT user)
                                  ┌────────────▼────────────┐
                                  │ Supabase                │
                                  │  ├─ Auth (email+pass)   │
                                  │  └─ Postgres + RLS      │
                                  └─────────────────────────┘

Host statis: nginx (Docker)  atau  Cloudflare Pages / Vercel
```

## 3. Stack

| Lapisan | Teknologi | Alasan |
|---|---|---|
| Framework | Astro + React islands | Konten MDX statis, JS hanya dimuat di komponen interaktif |
| Bahasa | TypeScript | Tipe untuk skema latihan dan data progres |
| Styling | Tailwind CSS | Cepat dan konsisten |
| Editor | CodeMirror 6 | Ringan, modular (Python, JS, SQL) |
| Python | Pyodide (WASM) di Web Worker | Tanpa server |
| SQL | PGlite (PostgreSQL WASM) di Web Worker | Sintaks Postgres asli |
| JavaScript | Web Worker terisolasi | Tanpa server |
| Auth + DB | Supabase (`@supabase/supabase-js`) | Login dan progres siap pakai |
| Konten | Astro Content Collections + MDX, skema divalidasi Zod | Frontmatter ber-tipe |
| Uji | Vitest | Unit test validator dan runner |
| Deploy | Docker multi-stage + nginx | Selfhost satu container |

## 4. Struktur Repo

```
codehollow/
├─ .env.example              # template, DI-COMMIT (tanpa nilai rahasia)
├─ .env                      # nilai asli, JANGAN di-commit
├─ .gitignore                # wajib memuat .env, .env.*, kecuali .env.example
├─ Dockerfile
├─ docker-compose.yml
├─ docker/
│  ├─ nginx.conf
│  └─ entrypoint.sh          # membuat /env.js dari environment saat container start
├─ supabase/
│  └─ migrations/
│     ├─ 0001_progress.sql   # tabel progress, saved_code + RLS
│     └─ 0002_allowlist.sql  # tabel allowed_emails + trigger pendaftaran
├─ scripts/
│  └─ verify-content.ts      # jalankan solusi tiap latihan lewat runner, harus lulus
├─ public/
│  └─ datasets/              # CSV bersama (nilai_mahasiswa.csv, saham.csv, ...)
├─ src/
│  ├─ content/
│  │  ├─ config.ts           # skema Zod untuk frontmatter
│  │  └─ courses/
│  │     ├─ python/01-hello-world.mdx ...
│  │     ├─ sql/01-select-dasar.mdx ...
│  │     └─ javascript/ ...  # V1.5
│  ├─ pages/
│  │  ├─ index.astro         # beranda: daftar kursus + progres
│  │  ├─ login.astro
│  │  └─ [course]/[chapter].astro
│  ├─ components/            # React islands
│  │  ├─ CodeEditor.tsx
│  │  ├─ OutputPanel.tsx
│  │  ├─ Exercise.tsx        # editor + Run + Cek + Hint + Solusi + Reset
│  │  ├─ ProgressBar.tsx
│  │  └─ AuthForm.tsx
│  ├─ lib/
│  │  ├─ config.ts           # getConfig(): baca env runtime/build
│  │  ├─ supabase.ts         # klien Supabase tunggal
│  │  ├─ progress.ts         # store progres + sinkronisasi
│  │  ├─ validator.ts        # logika cek jawaban
│  │  └─ runners/
│  │     ├─ types.ts         # interface Runner
│  │     ├─ python.worker.ts
│  │     ├─ sql.worker.ts
│  │     ├─ js.worker.ts
│  │     └─ index.ts         # pilih runner per bahasa, kelola timeout
│  └─ layouts/
└─ tests/
```

## 5. Konfigurasi dan Rahasia (`.env`)

### 5.1 Aturan wajib
- Semua nilai konfigurasi dibaca dari environment. **Dilarang menulis URL/kunci langsung di kode.**
- `.env` masuk `.gitignore`. Yang di-commit hanya `.env.example`.
- Variabel berawalan `PUBLIC_` **akan terlihat di browser**. Hanya nilai yang memang aman publik boleh diberi awalan itu.
- `SUPABASE_SERVICE_ROLE_KEY` **tidak boleh** berawalan `PUBLIC_`, tidak boleh ada di build frontend, dan tidak boleh masuk image Docker.

### 5.2 Daftar variabel

| Variabel | Tampil di browser? | Wajib | Fungsi | Dipakai oleh |
|---|---|---|---|---|
| `PUBLIC_SUPABASE_URL` | Ya (aman) | Ya | URL project Supabase | Frontend |
| `PUBLIC_SUPABASE_ANON_KEY` | Ya (aman karena dilindungi RLS) | Ya | Kunci anon Supabase | Frontend |
| `PUBLIC_SITE_URL` | Ya | Ya | URL situs untuk redirect email (reset password) | Frontend |
| `PUBLIC_APP_NAME` | Ya | Tidak | Nama aplikasi, default `CodeHollow` | Frontend |
| `SUPABASE_SERVICE_ROLE_KEY` | **Tidak** | Tidak dipakai M4 | Disiapkan untuk kebutuhan admin masa depan, tidak dibaca aplikasi | Tidak ada pada M4 |
| `SUPABASE_DB_URL` | **Tidak** | Tidak dipakai M4 | Connection string Postgres untuk kebutuhan migrasi masa depan | Tidak ada pada M4 |

### 5.3 `.env.example`

```dotenv
# ===== Frontend (aman terlihat di browser) =====
PUBLIC_SUPABASE_URL=
PUBLIC_SUPABASE_ANON_KEY=
PUBLIC_SITE_URL=http://localhost:8080
PUBLIC_APP_NAME=CodeHollow

# ===== Rahasia (JANGAN diberi awalan PUBLIC_, jangan masuk Docker image) =====
# Tidak dipakai M4. Biarkan kosong.
SUPABASE_SERVICE_ROLE_KEY=
# Tidak dipakai M4. Biarkan kosong.
SUPABASE_DB_URL=
```

### 5.4 Cara nilai sampai ke aplikasi

Situs statis menanamkan variabel `PUBLIC_*` saat build, sehingga ganti nilai berarti build ulang. Agar satu image Docker bisa dipakai dengan `.env` mana pun, aplikasi memakai **config runtime**:

1. Saat container start, `docker/entrypoint.sh` membaca environment dan menulis `/usr/share/nginx/html/env.js`:
   ```js
   window.__ENV__ = {
     SUPABASE_URL: "…", SUPABASE_ANON_KEY: "…",
     SITE_URL: "…", APP_NAME: "…"
   };
   ```
2. Semua halaman memuat `<script src="/env.js">` sebelum bundel aplikasi.
3. `src/lib/config.ts` mengekspos `getConfig()`: membaca `window.__ENV__` bila ada (produksi/Docker), lalu cadangan `import.meta.env.PUBLIC_*` (mode dev). Hanya file ini yang boleh membaca env.
4. Bila variabel wajib kosong, `getConfig()` melempar error yang jelas ("PUBLIC_SUPABASE_URL belum diisi di .env").

`docker-compose.yml` memakai `env_file: .env`. Karena `SUPABASE_SERVICE_ROLE_KEY` dan `SUPABASE_DB_URL` tidak dibaca entrypoint (hanya empat variabel di atas yang ditulis ke `env.js`), kunci rahasia tidak pernah sampai ke browser.

## 6. Pipeline Konten

### 6.1 Skema frontmatter (Zod, `src/content/config.ts`)

```ts
exercise = {
  id: string,                 // unik global, mis. "py-06-01"
  instruction: string,
  starter: string,
  stdin?: string,             // isi awal panel input (Python)
  setupSql?: string,          // skema + data seed (SQL)
  datasets?: string[],        // nama CSV di /public/datasets (V2)
  check: Check,               // lihat 7.2
  hints?: string[],
  solution: string,
}
chapter = {
  course: "python" | "sql" | "javascript",
  chapter: number,
  slug: string,
  title: string,
  exercises: exercise[],
}
```

### 6.2 Aturan
- Urutan bab ditentukan nomor `chapter`. ID bab untuk progres: `{course}/{slug}`.
- ID latihan harus unik dan **tidak boleh diubah** setelah ada pengguna, karena dipakai sebagai kunci `saved_code`.
- `npm run verify-content` menjalankan **solusi** tiap latihan lewat runner terkait (Pyodide dan PGlite berjalan di Node) dan memastikan lolos `check`-nya. Wajib hijau sebelum commit materi.

## 7. Eksekusi dan Validasi Kode

### 7.1 Interface Runner

```ts
interface RunRequest  { code: string; stdin?: string; setupSql?: string; timeoutMs: number }
interface RunResult   {
  ok: boolean;
  stdout?: string;                       // Python/JS
  rows?: { columns: string[]; data: unknown[][] };  // SQL
  error?: string;
  vars?: Record<string, unknown>;        // nilai variabel (Python), untuk check tipe "variable"
  timedOut?: boolean;
}
interface Runner { run(req: RunRequest): Promise<RunResult>; stop(): void }
```

### 7.2 Jenis `check`

| type | Cara cek |
|---|---|
| `stdout` | stdout sama dengan `expected` (trim ujung baris, opsi `ignoreCase`) |
| `variable` | nilai variabel `name` sama dengan `expected` (setelah kode jalan) |
| `query` | hasil query sama dengan `expectedRows`/`expectedColumns`. Urutan baris diabaikan kecuali `ordered: true` |
| `custom` | potongan Python dari frontmatter yang dievaluasi setelah kode pengguna; hasil harus `True`/`False`, atau tuple `(True/False, "pesan")` opsional |

Umpan balik gagal selalu menampilkan **diharapkan vs aktual**.

### 7.3 Python
- Pyodide dimuat di Web Worker saat pertama dibutuhkan, lalu di-cache browser.
- `input()` dilayani dari **panel stdin** yang diisi pengguna sebelum Run (satu baris per pemanggilan). Alasan: pendekatan interaktif memerlukan `SharedArrayBuffer` dan header COOP/COEP yang bisa merusak sumber daya pihak ketiga. Bila stdin habis, kembalikan error yang jelas.
- stdout/stderr ditangkap ke `RunResult`.
- Paket (NumPy, Pandas, Matplotlib) dimuat hanya bila bab meminta (V2).

### 7.4 SQL
- Satu instance PGlite per halaman bab, di dalam Web Worker.
- Setiap Run/Reset: `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`, lalu jalankan `setupSql` bab, lalu kode pengguna. Dengan begitu tiap eksekusi mulai dari keadaan bersih.
- Hasil `SELECT` dikembalikan sebagai kolom + baris dan dirender sebagai tabel.

### 7.5 JavaScript (V1.5)
- Web Worker dari Blob, `console.log` diganti agar menulis ke buffer output.
- Tidak ada akses DOM halaman utama.

### 7.6 Timeout dan Stop
- Semua runner dibungkus pengatur timeout (default **10 detik**). Bila lewat, Worker di-`terminate()` dan dibuat ulang, hasil ditandai `timedOut`.
- Tombol **Stop** memanggil `terminate()` yang sama.
- Pembuatan ulang Worker Python butuh memuat Pyodide lagi dari cache. Tampilkan indikator "memulai ulang runtime".

## 8. Autentikasi dan Allowlist

- Supabase Auth, metode **email + password**. Verifikasi email **tetap aktif** (mencegah orang lain mendaftar memakai email yang ada di allowlist).
- Email bawaan Supabase punya batas kirim yang ketat (cek angka terkini di dashboard). Bila mengganggu, pasang SMTP kustom (misalnya penyedia email dengan tier gratis) di pengaturan Auth.
- Sesi disimpan oleh `supabase-js`. Halaman bab yang butuh progres mengarahkan ke `/login` bila belum masuk.
- **Allowlist:**

```sql
-- 0002_allowlist.sql
create table allowed_emails (email text primary key);
alter table allowed_emails enable row level security;   -- tanpa policy: tidak terbaca klien

create function check_signup_allowed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from allowed_emails where lower(email) = lower(new.email)) then
    raise exception 'Email belum diizinkan mendaftar';
  end if;
  return new;
end $$;

create trigger before_signup_allowlist
before insert on auth.users
for each row execute function check_signup_allowed();
```

- Menambah pengguna: isi `allowed_emails` lewat Dashboard Supabase (Table Editor/SQL). M4 tidak memakai skrip service-role.
- Trigger dibuat `BEFORE INSERT` agar penolakan terjadi sebelum row dibuat. Bila project Supabase menolak trigger pada `auth.users`, gunakan Auth Hook **Before User Created** dengan function `public.check_signup_allowed_hook(jsonb)` di `0002_allowlist.sql`.
- Uji kedua jalur pada project nyata: signup email allowlist harus berhasil setelah verifikasi; signup email di luar allowlist harus ditolak dan tidak membuat akun.

## 9. Model Data dan Keamanan

Migrasi `0001_progress.sql`:

```sql
create table progress (
  user_id uuid references auth.users on delete cascade not null,
  course text not null,
  chapter text not null,
  completed_at timestamptz default now(),
  primary key (user_id, course, chapter)
);

create table saved_code (
  user_id uuid references auth.users on delete cascade not null,
  exercise_id text not null,
  code text not null check (length(code) <= 10240),
  updated_at timestamptz default now(),
  primary key (user_id, exercise_id)
);

create table last_position (
  user_id uuid primary key references auth.users on delete cascade,
  course text not null,
  chapter text not null,
  updated_at timestamptz default now()
);

alter table progress      enable row level security;
alter table saved_code    enable row level security;
alter table last_position enable row level security;

create policy "own rows" on progress      using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on saved_code    using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on last_position using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Aturan keamanan:
- Klien hanya memakai `anon` key. Tidak ada kode yang membaca `service_role`.
- Uji RLS wajib: dua akun, akun A tidak boleh membaca/menulis baris akun B.
- Tambahkan header di nginx: `Content-Security-Policy` (batasi `connect-src` ke Supabase dan sumber Pyodide/PGlite), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Kode pengguna tidak pernah dikirim ke server mana pun selain tersimpan di `saved_code` milik sendiri.

## 10. Alur Data Progres

1. **Masuk bab:** muat `progress` (selesai/belum), `saved_code` bab itu, dan perbarui `last_position`.
2. **Mengetik:** kode disimpan ke `saved_code` dengan *debounce* (±1,5 detik), `upsert` berdasarkan `(user_id, exercise_id)`.
3. **Cek Jawaban lulus:** tandai latihan lulus di state. Bila semua latihan bab lulus, `upsert` ke `progress`.
4. **Beranda:** hitung progress bar per kursus dari jumlah `progress` dibanding jumlah bab di koleksi konten.
5. **Lanjutkan:** buka `last_position`, atau bab pertama yang belum selesai bila kosong.
6. **Export/Import:** Export membaca ketiga tabel milik user menjadi satu JSON. Import melakukan `upsert` dengan validasi skema (tolak data di luar skema/ukuran).
7. **Gagal koneksi:** tampilkan banner "progres belum tersimpan". M4 tidak memakai localStorage atau antrean offline; Supabase menjadi satu-satunya sumber progres.

## 11. Deployment

### 11.1 Dockerfile (multi-stage)
1. Tahap `build`: `node` → `npm ci` → `npm run build` (menghasilkan `dist/`). Build **tidak** memerlukan kunci rahasia.
2. Tahap akhir: `nginx:alpine`, salin `dist/`, `nginx.conf`, dan `entrypoint.sh`. Entrypoint menulis `env.js` lalu menjalankan nginx.

### 11.2 docker-compose.yml (ringkas)

```yaml
services:
  web:
    build: .
    ports: ["8080:80"]
    env_file: .env
    restart: unless-stopped
```

### 11.3 Alternatif hosting gratis
Cloudflare Pages/Vercel: isi variabel `PUBLIC_*` di dashboard hosting dan build dengan `npm run build`. Dalam mode ini `env.js` tidak dipakai dan `getConfig()` memakai nilai build.

### 11.4 Setup dan uji Supabase (manual, sekali)
1. Buat project Supabase, lalu salin **Project URL** dan **anon key** ke `.env`.
2. Biarkan `SUPABASE_SERVICE_ROLE_KEY` dan `SUPABASE_DB_URL` kosong pada M4. Keduanya tidak dipakai aplikasi.
3. Di **Authentication → Providers**, aktifkan Email dan pertahankan verifikasi email.
4. Di SQL Editor, jalankan `supabase/migrations/0001_progress.sql`.
5. Jalankan `supabase/migrations/0002_allowlist.sql`.
6. Pastikan tabel `progress`, `saved_code`, `last_position`, dan `allowed_emails` ada serta RLS aktif.
7. Isi `allowed_emails` lewat Table Editor dengan **email pemilik terlebih dahulu**, lalu dua email akun uji/adik kelas. Email harus huruf kecil.
8. Di **Authentication → URL Configuration**, set **Site URL** dan **Redirect URLs** sesuai `PUBLIC_SITE_URL`.
9. Daftarkan akun allowlist, buka email verifikasi, lalu masuk.
10. Uji logout, login ulang, dan reset password.
11. Daftarkan email di luar `allowed_emails`; signup harus ditolak dan tidak boleh membuat user baru.
12. Jika trigger pada `auth.users` ditolak atau tidak mencegah signup, buka **Authentication → Hooks → Before User Created**, pilih function `public.check_signup_allowed_hook`, lalu ulangi uji pada langkah 9 dan 11.
13. Dengan dua akun, pastikan akun A hanya dapat membaca/menulis baris milik A; akses akun A ke baris akun B dan insert dengan `user_id` akun B harus ditolak. Ulangi dari akun B.
14. Di bab latihan, ubah kode lalu tunggu debounce sekitar 1,5 detik; muat ulang dan pastikan kode pulih.
15. Luluskan latihan, buka beranda, dan pastikan status bab, progress bar, serta `Lanjutkan` benar.
16. Uji batas kode 10 KB; kode lebih besar harus ditolak.
17. Uji **Export JSON**, **Import JSON** valid, JSON rusak, field tambahan, schema salah, dan kode lebih dari 10 KB.
18. Uji login ulang pada browser/perangkat lain; pastikan akun A tidak melihat progres akun B.

Jangan menyatakan allowlist atau RLS lulus hanya dari file SQL; hasil uji harus berasal dari project Supabase nyata.

## 12. Strategi Pengujian

| Level | Isi | Alat |
|---|---|---|
| Unit | `validator.ts` (semua jenis check), parser frontmatter | Vitest |
| Konten | `verify-content`: solusi tiap latihan lulus check-nya | Skrip Node |
| Runner | Output Python/SQL benar, error tertangkap, timeout menghentikan `while True` | Vitest + Node |
| Keamanan | Uji RLS dua akun, allowlist menolak email asing | Manual terdokumentasi |
| Manual | Alur daftar → belajar → logout → login ulang → progres utuh | Checklist |

## 13. Rencana Implementasi untuk AI Agent

| Milestone | Hasil | Selesai jika |
|---|---|---|
| **M1 Kerangka** | Astro + Tailwind + struktur repo, `.env.example`, `.gitignore`, `getConfig()` | `npm run dev` jalan, variabel kosong menghasilkan error jelas |
| **M2 Python runner** | Editor + Pyodide Worker + Run + stdin + timeout/Stop | `while True` berhenti, output tampil |
| **M3 Validator dan latihan** | Komponen `Exercise`, 4 jenis check, hint, solusi, reset | 1 bab Python contoh lulus end-to-end |
| **M4 Supabase** | Migrasi, login, allowlist, simpan progres/kode, Lanjutkan, Export/Import | Kriteria penerimaan PRD no. 1, 4, 5, 6 lulus |
| **M5 SQL runner** | PGlite Worker + tabel hasil + `setupSql` | 1 bab SQL contoh lulus end-to-end |
| **M6 Konten V1** | Seluruh bab Python (±12) dan SQL (±10) | `verify-content` hijau |
| **M7 Docker** | Dockerfile, compose, entrypoint `env.js`, nginx headers | `docker compose up` menjalankan aplikasi dari `.env` |
| **M8 Polish** | Mode gelap, hint bertahap, perapihan UI | Kriteria penerimaan PRD semua lulus |

Pengerjaan berurutan. Tiap milestone di-commit terpisah dan diuji sebelum lanjut.

## 14. Keputusan Arsitektur (ringkas)

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Eksekusi kode | Di browser | Aman, tanpa server, biaya nol |
| Materi | MDX di repo | Tidak memakai kuota DB, mudah dikelola AI agent |
| `input()` Python | Panel stdin | Hindari `SharedArrayBuffer` dan COOP/COEP |
| Config | `env.js` runtime | Satu image untuk semua lingkungan, nilai cukup diisi di `.env` |
| Pendaftaran | Allowlist via trigger Postgres | Cegah penyalahgunaan kuota |
| Gamifikasi | Minimal | Sesuai tujuan belajar pribadi |

## 15. Keterbatasan yang Diterima
- Solusi latihan terkirim ke browser (validasi di klien).
- Perubahan materi memerlukan build/deploy ulang.
- Progres bergantung pada Supabase free tier (bisa di-pause saat lama tidak aktif). Cadangan: Export JSON.
