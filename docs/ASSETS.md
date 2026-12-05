# Daftar Aset Gambar, Video, Ikon, dan Font — CodeHollow

Dokumen ini mencatat seluruh aset visual, font, dan ikon yang terdapat di repositori CodeHollow beserta sumber dan lisensinya. Aset yang sumber asalnya tidak terdokumentasi atau tidak dapat dipastikan di repositori ditandai **TIDAK DIKETAHUI** untuk ditinjau dan diganti/dilengkapi oleh pemilik proyek.

## 1. Aset Gambar & Video Biner (`public/`)

| File | Peran di Proyek | Sumber | Lisensi |
|---|---|---|---|
| `public/Logo.png` | Logo resmi & ikon tab (favicon) **CodeHollow** (`Base.astro`, `SiteHeader.astro`, `AuthBar.tsx`, `CourseDetail.tsx`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/scroll-asset.png` | Aset gulungan perkamen 16-bit untuk dropdown menu navbar (`global.css`, `MedievalScrollDropdown.tsx`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/scrollbar.png` | Thumb pedang pixel pada scrollbar pembelah panel (`SwordScrollPane.tsx`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/kinton_progress_bar.png` | Aset awan/bola energi kuning pada progress bar (`KintonProgressBar.tsx`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/petir_bar.png` | Tekstur aliran petir biru pada progress bar latihan selesai (`global.css`, `KintonProgressBar.tsx`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/Title_hero.png` | Ilustrasi teks judul hero (*Coding Odyssey*) di landing page (`index.astro`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/Landing_hero.mp4` | Video animasi latar bagian hero di landing page (`index.astro`, fallback `[course]/index.astro`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/Login_page.mp4` | Video animasi latar halaman login (`login.astro`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/Login_form.png` | Bingkai utama kotak form login batu rune hijau & ungu (`global.css`, `AuthForm.tsx`) | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/Button_polos_1.png` | Bingkai batu lumut input Email pada halaman login (`global.css`, `AuthForm.tsx`) | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/Button_polos_2.png` | Bingkai batu lumut input Password pada halaman login (`global.css`, `AuthForm.tsx`) | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/Button_motif_hijau.png` | Aset tombol batu motif rune hijau *(tersimpan di `public/`, tidak aktif di runtime saat ini)* | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/Button_motif_ungu.png` | Aset tombol batu lumut aksen ungu *(tersimpan di `public/`, tidak aktif di runtime saat ini)* | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/button_rock_normal.png` | Tombol batu lumut 16-bit kondisi normal di halaman login (`global.css`, `AuthForm.tsx`) | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/button_rock_pressed.png` | Tombol batu lumut 16-bit kondisi tertekan (`:active`) di halaman login (`global.css`, `AuthForm.tsx`) | Disiapkan pemilik proyek (sumber eksternal TIDAK DIKETAHUI) | TIDAK DIKETAHUI |
| `public/Python_anim.mp4` | Video ilustrasi kartu & banner kursus Python (`index.astro`, `[course]/index.astro`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/SQL_anim.mp4` | Video ilustrasi kartu & banner kursus SQL (`index.astro`, `[course]/index.astro`) | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/stone-pixel-buttons.jpg` | Gambar referensi desain tombol batu pixel *(tidak dimuat di runtime)* | TIDAK DIKETAHUI | TIDAK DIKETAHUI |
| `public/rock_texture.png` | Gambar tekstur batu mentah di `public/` *(tidak direferensikan di kode runtime)* | TIDAK DIKETAHUI | TIDAK DIKETAHUI |

## 2. Font (`package.json` & `src/styles/global.css`)

| Font | Paket NPM | Sumber | Lisensi |
|---|---|---|---|
| **Press Start 2P** | `@fontsource/press-start-2p` (`^5.3.0`) | Fontsource / Google Fonts (`https://fontsource.org/fonts/press-start-2p`) | OFL-1.1 |
| **Pixelify Sans** | `@fontsource/pixelify-sans` (`^5.3.0`) | Fontsource / Google Fonts (`https://fontsource.org/fonts/pixelify-sans`) | OFL-1.1 |
| **Geist Variable** | `@fontsource-variable/geist` (`^5.3.0`) | Fontsource / Vercel (`https://fontsource.org/fonts/geist`) | OFL-1.1 |
| **Silkscreen** | Google Fonts CDN (`Base.astro`) | Google Fonts (`https://fonts.google.com/specimen/Silkscreen`) | OFL-1.1 |

## 3. Paket Ikon & Grafik Buatan Kode Internal

| Aset / Paket | Peran di Proyek | Sumber | Lisensi |
|---|---|---|---|
| **pixelarticons** (`^2.4.2`) | Ikon UI 24×24 (*run, check, done, reset, hint, stop, prev, next, up, down, list, close, alert, terminal, code, book*) lewat `src/components/PixelIcon.tsx` | `https://github.com/halfmage/pixelarticons` | MIT |
| **lucide-react** (`^1.87.0`) | Ikon `XIcon` pada komponen dialog (`src/components/ui/dialog.tsx`) | `https://lucide.dev` | ISC |
| **Tekstur batu tombol pixel** (`.stone-btn` SVG `24×16`) | Pola bintik batu pixel inline CSS (`src/styles/global.css`) | Dibuat internal di repositori | Mengikuti repositori proyek |
| **Rumput pixel animasi** (`GrassDivider.astro`) | Divider rumput bergoyang berbasis HTML Canvas 2D di bawah hero landing page | Dibuat internal di repositori | Mengikuti repositori proyek |
| **Ikon level sinyal 3-batang** (`<svg viewBox="0 0 12 10">`) | Indikator level `PEMULA` di kartu/banner kursus (`index.astro`, `CourseDetail.tsx`) | Dibuat internal di repositori | Mengikuti repositori proyek |
| **Ikon panah gulungan** | Panah pixel dropdown gulungan (`MedievalScrollDropdown.tsx`) | Dibuat internal di repositori | Mengikuti repositori proyek |
