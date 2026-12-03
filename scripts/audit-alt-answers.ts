import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { extractFrontmatter } from '../src/lib/frontmatter';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { executeSql } from '../src/lib/runners/sql-runtime';
import { validate } from '../src/lib/validator';
import type { ChapterData, ExerciseDefinition } from '../src/lib/content-types';

interface TestCase {
  alt1: string;
  alt1Note: string;
  alt2: string;
  alt2Note: string;
  wrong: string;
  wrongNote: string;
}

const CASES: Record<string, TestCase> = {
  // === PYTHON ===
  'py-01-01': {
    alt1: "print('Halo, Codingdeh!')\n",
    alt1Note: 'Pakai tanda kutip tunggal',
    alt2: 'print("Halo," + " " + "Codingdeh!")\n',
    alt2Note: 'Penggabungan string dalam print()',
    wrong: 'print("Halo Codingdeh!")\n',
    wrongNote: 'Kurang tanda koma setelah Halo',
  },
  'py-01-02': {
    alt1: 'nama = "Rani"\nprint("Halo, " + nama + "!")\n',
    alt1Note: 'Penggabungan string dengan + (Rani)',
    alt2: 'nama = "Rani"\nprint(f"Halo, {nama}!")\n',
    alt2Note: 'Pakai f-string dengan nama Rani',
    wrong: 'nama = "Rani"\nprint(f"Halo, {nama}")\n',
    wrongNote: 'Kurang tanda seru di akhir',
  },
  'py-01-03': {
    alt1: 'nilai = 95\n',
    alt1Note: 'Nilai di atas 80 (95)',
    alt2: 'nilai = 80.5\n',
    alt2Note: 'Nilai float >= 80',
    wrong: 'nilai = 79\n',
    wrongNote: 'Nilai kurang dari 80',
  },
  'py-02-01': {
    alt1: "nama = 'Alya'\nnilai = 88\n",
    alt1Note: 'Pakai kutip tunggal untuk string',
    alt2: 'nilai = 88\nnama = "Alya"\n',
    alt2Note: 'Urutan assignment dibalik',
    wrong: 'nama = ""\nnilai = 88\n',
    wrongNote: 'Variabel nama belum diisi Alya',
  },
  'py-02-02': {
    alt1: 'jurusan = "Informatika"\nnilai = 88\nprint(jurusan + ": " + str(nilai))\n',
    alt1Note: 'Penggabungan string dengan + dan str()',
    alt2: 'jurusan = "Informatika"\nnilai = 88\nprint(f"{jurusan}:", nilai)\n',
    alt2Note: 'Dua argumen di print()',
    wrong: 'jurusan = "Informatika"\nnilai = 88\nprint(f"{jurusan}:{nilai}")\n',
    wrongNote: 'Tanpa spasi setelah titik dua',
  },
  'py-02-03': {
    alt1: "status = 'lulus'\n",
    alt1Note: 'Pakai kutip tunggal',
    alt2: 'status = "LULUS".lower()\n',
    alt2Note: 'Ekspresi menghasilkan "lulus"',
    wrong: 'status = "Lulus"\n',
    wrongNote: 'Huruf kapital L tidak sama dengan "lulus"',
  },
  'py-03-01': {
    alt1: 'harga = float(105)\n',
    alt1Note: 'Konversi eksplisit float(105)',
    alt2: 'harga = 105.00\n',
    alt2Note: 'Penulisan desimal 105.00',
    wrong: 'harga = 105\n',
    wrongNote: 'Tipe int, bukan float',
  },
  'py-03-02': {
    alt1: 'ticker = "DATA"\nharga = 105.0\nprint(ticker + " ditutup pada " + str(harga))\n',
    alt1Note: 'Konkatenasi string + str(harga)',
    alt2: 'ticker = "DATA"\nharga = 105.0\nprint(ticker, "ditutup pada", harga)\n',
    alt2Note: 'Argumen terpisah di print()',
    wrong: 'ticker = "DATA"\nharga = 105.0\nprint(f"{ticker} ditutup {harga}")\n',
    wrongNote: 'Kata "pada" hilang',
  },
  'py-03-03': {
    alt1: 'is_lulus = bool(1)\n',
    alt1Note: 'Fungsi bool(1)',
    alt2: 'is_lulus = 10 > 5\n',
    alt2Note: 'Ekspresi boolean bernilai True',
    wrong: 'is_lulus = 1\n',
    wrongNote: 'Integer 1, bukan boolean True',
  },
  'py-04-01': {
    alt1: 'jumlah = 3\nharga = 25000\ntotal = harga * jumlah\n',
    alt1Note: 'Urutan perkalian dibalik',
    alt2: 'jumlah = 3\nharga = 25000\ntotal = jumlah * harga * 1\n',
    alt2Note: 'Perkalian ekuivalen',
    wrong: 'jumlah = 3\nharga = 25000\ntotal = jumlah + harga\n',
    wrongNote: 'Penjumlahan, bukan perkalian',
  },
  'py-04-02': {
    alt1: 'buka = 102.5\ntutup = 105.0\nif tutup > buka:\n    print("naik")\nelse:\n    print("turun")\n',
    alt1Note: 'Pakai blok if/else',
    alt2: 'buka = 102.5\ntutup = 105.0\nprint("naik" if buka < tutup else "turun")\n',
    alt2Note: 'Kondisi dibalik buka < tutup',
    wrong: 'buka = 102.5\ntutup = 105.0\nprint("turun" if tutup > buka else "naik")\n',
    wrongNote: 'Logika terbalik, mencetak turun',
  },
  'py-04-03': {
    alt1: 'nilai = 88\nlayak = nilai >= 70 and nilai <= 100\n',
    alt1Note: 'Operator logika and eksplisit',
    alt2: 'nilai = 88\nlayak = (nilai >= 70) and (nilai <= 100)\n',
    alt2Note: 'Pakai tanda kurung',
    wrong: 'nilai = 88\nlayak = nilai > 100 and nilai >= 70\n',
    wrongNote: 'Kondisi salah (nilai > 100)',
  },
  'py-05-01': {
    alt1: 'nama = input()\nprint("Halo, " + nama)\n',
    alt1Note: 'Konkatenasi string',
    alt2: 'nama = input("Nama: ")\nprint(f"Halo, {nama}")\n',
    alt2Note: 'Memakai argumen prompt di input() yang diabaikan pada simulasi Codingdeh!',
    wrong: 'nama = input()\nprint(f"Halo {nama}")\n',
    wrongNote: 'Tanpa tanda koma setelah Halo',
  },
  'py-05-02': {
    alt1: 'teks = input()\njumlah = int(teks)\n',
    alt1Note: 'Simpan di variabel sementara lalu konversi int()',
    alt2: 'jumlah = int(input().strip())\n',
    alt2Note: 'Pakai .strip() sebelum int()',
    wrong: 'jumlah = input()\n',
    wrongNote: 'Tidak dikonversi ke integer (masih string)',
  },
  'py-05-03': {
    alt1: 'nilai = int(input())\nlulus = not (nilai < 70)\n',
    alt1Note: 'Logika negasi ekuivalen',
    alt2: 'nilai = float(input())\nlulus = nilai >= 70\n',
    alt2Note: 'Konversi float lalu bandingkan',
    wrong: 'nilai = int(input())\nlulus = nilai > 80\n',
    wrongNote: 'Batas salah (80 bukan 70)',
  },
  'py-06-01': {
    alt1: 'nilai = 64\nprint("lulus" if nilai >= 70 else "remedial")\n',
    alt1Note: 'Ekspresi kondisional satu baris',
    alt2: 'nilai = 64\nif nilai < 70:\n    print("remedial")\nelse:\n    print("lulus")\n',
    alt2Note: 'Kondisi dibalik < 70 dulu',
    wrong: 'nilai = 64\nif nilai >= 70:\n    print("remedial")\nelse:\n    print("lulus")\n',
    wrongNote: 'Cabang lulus dan remedial tertukar',
  },
  'py-06-02': {
    alt1: 'buka = 105.0\ntutup = 103.5\nif tutup > buka:\n    arah = "naik"\nelse:\n    arah = "turun"\n',
    alt1Note: 'Blok if/else standar',
    alt2: 'buka = 105.0\ntutup = 103.5\nperubahan = tutup - buka\narah = "naik" if perubahan > 0 else "turun"\n',
    alt2Note: 'Hitung perubahan = tutup - buka dulu',
    wrong: 'buka = 105.0\ntutup = 103.5\narah = "naik" if tutup < buka else "turun"\n',
    wrongNote: 'Kondisi salah (< bukan >)',
  },
  'py-06-03': {
    alt1: 'nilai = 88\nif nilai >= 85:\n    kategori = "tinggi"\nelif nilai >= 70:\n    kategori = "sedang"\nelse:\n    kategori = "rendah"\n',
    alt1Note: 'Variabel nilai = 88 dengan if/elif/else',
    alt2: 'nilai = 88\nif nilai < 70:\n    kategori = "rendah"\nelif nilai < 85:\n    kategori = "sedang"\nelse:\n    kategori = "tinggi"\n',
    alt2Note: 'Urutan batas dari kecil ke besar',
    wrong: 'nilai = 88\nif nilai >= 70:\n    kategori = "sedang"\nelif nilai >= 85:\n    kategori = "tinggi"\nelse:\n    kategori = "rendah"\n',
    wrongNote: 'Urutan elif salah (>= 70 menangkap 88 sebagai sedang)',
  },
  'py-07-01': {
    alt1: 'nilai = [88, 72, 64]\npertama = nilai[-3]\n',
    alt1Note: 'Indeks negatif -3 menunjuk elemen pertama',
    alt2: 'nilai = [88, 72, 64]\npertama, *_ = nilai\n',
    alt2Note: 'Unpacking elemen pertama',
    wrong: 'nilai = [88, 72, 64]\npertama = nilai[1]\n',
    wrongNote: 'Indeks 1 mengambil elemen kedua (72)',
  },
  'py-07-02': {
    alt1: 'harga = [105.0, 103.5, 108.25]\njumlah = len(harga)\nprint(jumlah)\n',
    alt1Note: 'Simpan len() di variabel sebelum cetak',
    alt2: 'harga = [105.0, 103.5, 108.25]\nprint(f"{len(harga)}")\n',
    alt2Note: 'Pakai f-string',
    wrong: 'harga = [105.0, 103.5, 108.25]\nprint(harga[-1])\n',
    wrongNote: 'Mencetak elemen terakhir bukan jumlah data',
  },
  'py-07-03': {
    alt1: 'nilai = [88, 72, 64]\nnilai += [91]\n',
    alt1Note: 'Pakai += [91]',
    alt2: 'nilai = [88, 72, 64]\nnilai.insert(len(nilai), 91)\n',
    alt2Note: 'Pakai insert di akhir list',
    wrong: 'nilai = [88, 72, 64]\nnilai.append("91")\n',
    wrongNote: 'Menambahkan string "91" bukan integer 91',
  },
  'py-08-01': {
    alt1: 'transaksi = [75000, 170000, 50000]\nprint(sum(transaksi))\n',
    alt1Note: 'Pakai fungsi bawaan sum()',
    alt2: 'transaksi = [75000, 170000, 50000]\ntotal = 0\nfor i in range(len(transaksi)):\n    total += transaksi[i]\nprint(total)\n',
    alt2Note: 'Loop for dengan range(len(...))',
    wrong: 'transaksi = [75000, 170000, 50000]\ntotal = 0\nfor nilai in transaksi:\n    total = nilai\nprint(total)\n',
    wrongNote: 'Menimpa total alih-alih menjumlahkan',
  },
  'py-08-02': {
    alt1: 'nilai = [88, 72, 64, 91]\njumlah_lulus = sum(1 for x in nilai if x >= 70)\n',
    alt1Note: 'Generator expression dengan sum()',
    alt2: 'nilai = [88, 72, 64, 91]\njumlah_lulus = len([x for x in nilai if x >= 70])\n',
    alt2Note: 'List comprehension dengan len()',
    wrong: 'nilai = [88, 72, 64, 91]\njumlah_lulus = 0\nfor angka in nilai:\n    if angka > 75:\n        jumlah_lulus += 1\n',
    wrongNote: 'Batas kelulusan salah (> 75 bukan >= 70)',
  },
  'py-08-03': {
    alt1: 'hitung = 0\nwhile hitung != 3:\n    hitung += 1\n',
    alt1Note: 'Kondisi != 3',
    alt2: 'hitung = 0\nwhile True:\n    hitung += 1\n    if hitung == 3:\n        break\n',
    alt2Note: 'While True dengan break',
    wrong: 'hitung = 0\nwhile hitung <= 3:\n    hitung += 1\n',
    wrongNote: 'Off-by-one: hitung menjadi 4',
  },
  'py-08-04': {
    alt1: 'harga = [105.0, 103.5]\nfor i in range(len(harga)):\n    print(harga[i])\n',
    alt1Note: 'Loop berbasis indeks',
    alt2: 'harga = [105.0, 103.5]\nprint("\\n".join(str(x) for x in harga))\n',
    alt2Note: 'Join dengan newline',
    wrong: 'harga = [105.0, 103.5]\nprint(harga)\n',
    wrongNote: 'Mencetak list sekaligus dalam satu baris',
  },
  'py-09-01': {
    alt1: 'profil = dict(nama="Alya", jurusan="Informatika")\n',
    alt1Note: 'Konstruktor dict()',
    alt2: 'profil = {}\nprofil["nama"] = "Alya"\nprofil["jurusan"] = "Informatika"\n',
    alt2Note: 'Penugasan per kunci setelah dict kosong',
    wrong: 'profil = {"nama": "Alya", "jurusan": "Statistika"}\n',
    wrongNote: 'Nilai jurusan salah',
  },
  'py-09-02': {
    alt1: 'kota = ["Bandung", "Jakarta", "Bandung"]\nunik = sorted(set(kota))\nprint(f"{unik[0]}, {unik[1]}")\n',
    alt1Note: 'Format f-string dari hasil sorted(set(...))',
    alt2: 'kota = ["Bandung", "Jakarta", "Bandung"]\nprint(", ".join(sorted(list(set(kota)))))\n',
    alt2Note: 'Konversi ke list dulu sebelum sorted',
    wrong: 'kota = ["Bandung", "Jakarta", "Bandung"]\nprint(", ".join(sorted(kota)))\n',
    wrongNote: 'Lupa menghapus duplikat (Bandung muncul dua kali)',
  },
  'py-09-03': {
    alt1: 'koordinat = tuple([6.9, 107.6])\n',
    alt1Note: 'Konstruktor tuple() dari list',
    alt2: 'koordinat = 6.9, 107.6\n',
    alt2Note: 'Tuple packing tanpa tanda kurung',
    wrong: 'koordinat = [6.9, 107.6]\n',
    wrongNote: 'List, bukan tuple',
  },
  'py-10-01': {
    alt1: 'def total_harga(jumlah, harga):\n    hasil = jumlah * harga\n    return hasil\ntotal = total_harga(3, 25000)\n',
    alt1Note: 'Pakai variabel lokal sebelum return',
    alt2: 'total_harga = lambda jumlah, harga: jumlah * harga\ntotal = total_harga(3, 25000)\n',
    alt2Note: 'Fungsi lambda',
    wrong: 'def total_harga(jumlah, harga):\n    print(jumlah * harga)\ntotal = total_harga(3, 25000)\n',
    wrongNote: 'Memakai print() bukan return (total menjadi None)',
  },
  'py-10-02': {
    alt1: 'def sapaan(nama):\n    print("Halo, " + nama)\nsapaan("Alya")\n',
    alt1Note: 'Konkatenasi string dalam fungsi',
    alt2: 'def sapaan(nama):\n    print("Halo,", nama)\nsapaan("Alya")\n',
    alt2Note: 'print() dengan dua argumen',
    wrong: 'def sapaan(nama):\n    return f"Halo, {nama}"\nsapaan("Alya")\n',
    wrongNote: 'Mengembalikan string tanpa mencetaknya',
  },
  'py-10-03': {
    alt1: 'def kategori_nilai(nilai):\n    return "tinggi" if nilai >= 85 else "rendah"\nkategori = kategori_nilai(91)\n',
    alt1Note: 'Ekspresi ternary dengan else "rendah"',
    alt2: 'def kategori_nilai(nilai):\n    if nilai >= 85:\n        return "tinggi"\n    else:\n        return "sedang"\nkategori = kategori_nilai(91)\n',
    alt2Note: 'if/else eksplisit',
    wrong: 'def kategori_nilai(nilai):\n    if nilai > 95:\n        return "tinggi"\n    return "lainnya"\nkategori = kategori_nilai(91)\n',
    wrongNote: 'Batas salah (> 95 bukan >= 85)',
  },
  'py-11-01': {
    alt1: 'teks = "abc"\ntry:\n    angka = int(teks)\nexcept Exception:\n    print("input tidak valid")\n',
    alt1Note: 'Menangkap Exception umum',
    alt2: 'teks = "abc"\ntry:\n    int(teks)\nexcept (ValueError, TypeError):\n    print("input tidak valid")\n',
    alt2Note: 'Tuple exception',
    wrong: 'teks = "abc"\ntry:\n    int(teks)\nexcept ZeroDivisionError:\n    print("input tidak valid")\n',
    wrongNote: 'Jenis exception salah (ZeroDivisionError tidak menangkap ValueError)',
  },
  'py-11-02': {
    alt1: 'pesan = ""\ntry:\n    hasil = 10 / 0\nexcept ZeroDivisionError:\n    pesan = "tidak bisa dibagi nol"\n',
    alt1Note: 'Simpan hasil ke variabel di dalam try',
    alt2: 'pesan = ""\ntry:\n    10 / 0\nexcept ZeroDivisionError:\n    pesan = "tidak " + "bisa dibagi nol"\n',
    alt2Note: 'Menyusun pesan wajib dari dua string',
    wrong: 'pesan = ""\ntry:\n    10 / 2\nexcept ZeroDivisionError:\n    pesan = "tidak bisa dibagi nol"\n',
    wrongNote: 'Tidak memicu pembagian nol (10 / 2)',
  },
  'py-11-03': {
    alt1: 'aman = False\nteks = "88"\ntry:\n    angka = int(teks)\nexcept ValueError:\n    aman = False\nelse:\n    aman = True\n',
    alt1Note: 'Pakai klausa else pada try/except',
    alt2: 'aman = False\nteks = "88"\ntry:\n    int(teks)\n    aman = True\nexcept Exception:\n    pass\n',
    alt2Note: 'Menangkap Exception',
    wrong: 'aman = False\nteks = "abc"\ntry:\n    int(teks)\n    aman = True\nexcept ValueError:\n    pass\n',
    wrongNote: 'Teks bukan "88", masuk except sehingga aman tetap False',
  },
  'py-12-01': {
    alt1: 'from math import ceil\nhasil = ceil(2.1)\n',
    alt1Note: 'Import langsung ceil dari math',
    alt2: 'import math as m\nhasil = m.ceil(2.1)\n',
    alt2Note: 'Alias modul math as m',
    wrong: 'import math\nhasil = math.floor(2.1)\n',
    wrongNote: 'Pembulatan ke bawah (floor), bukan ke atas',
  },
  'py-12-02': {
    alt1: 'with open("laporan.txt", "w") as f:\n    f.write("ringkasan nilai")\nf = open("laporan.txt", "r")\nprint(f.read())\nf.close()\n',
    alt1Note: 'open() dan close() manual tanpa with pada pembacaan',
    alt2: 'with open("laporan.txt", "w") as f:\n    f.write("ringkasan nilai")\nwith open("laporan.txt", "r") as f:\n    teks = f.read()\nprint(teks)\n',
    alt2Note: 'Simpan hasil f.read() di variabel sebelum print',
    wrong: 'with open("laporan.txt", "w") as f:\n    f.write("ringkasan nilai")\nwith open("laporan.txt", "r") as f:\n    print(f)\n',
    wrongNote: 'Mencetak objek file, bukan isinya',
  },
  'py-12-03': {
    alt1: 'f = open("nilai.txt", "w")\nf.write("Alya,88")\nf.close()\nf = open("nilai.txt", "r")\nisi = f.read()\nf.close()\n',
    alt1Note: 'open() dan close() manual tanpa with',
    alt2: 'with open("nilai.txt", "w") as f:\n    f.write("Alya,88")\nwith open("nilai.txt", "r") as f:\n    isi = f.readline()\n',
    alt2Note: 'Membaca baris tunggal dengan readline()',
    wrong: 'isi = "Alya,88"\n',
    wrongNote: 'Hardcode isi tanpa menulis file nilai.txt',
  },
  'py-12-04': {
    alt1: 'laporan = "Alya,88\\nBima,72"\nprint(len(laporan.split("\\n")))\n',
    alt1Note: 'Pakai split("\\n")',
    alt2: 'from io import StringIO\nlaporan = "Alya,88\\nBima,72"\nprint(len(StringIO(laporan).readlines()))\n',
    alt2Note: 'Pakai StringIO.readlines()',
    wrong: 'laporan = "Alya,88\\nBima,72"\nprint(len(laporan))\n',
    wrongNote: 'Menghitung jumlah karakter, bukan jumlah baris',
  },

  // === SQL ===
  'sql-01-01': {
    alt1: 'SELECT nama, kota FROM pelanggan ORDER BY id;\n',
    alt1Note: 'Dengan ORDER BY id eksplisit',
    alt2: 'SELECT p.nama, p.kota FROM pelanggan AS p;\n',
    alt2Note: 'Pakai alias tabel',
    wrong: 'SELECT kota, nama FROM pelanggan;\n',
    wrongNote: 'Urutan kolom terbalik (kota dulu, baru nama)',
  },
  'sql-01-02': {
    alt1: 'SELECT nama, total_belanja FROM pelanggan WHERE total_belanja >= 100000;\n',
    alt1Note: 'Pilih kolom yang diminta dengan kondisi batas minimal',
    alt2: 'SELECT nama, total_belanja FROM pelanggan WHERE total_belanja > 99999;\n',
    alt2Note: 'Kondisi ekuivalen > 99999 pada data latihan',
    wrong: 'SELECT nama, total_belanja FROM pelanggan WHERE total_belanja > 100000;\n',
    wrongNote: 'Memakai > bukan >= (untuk data ini masih sama kecuali ada 100000, coba < 100000)',
  },
  'sql-01-03': {
    alt1: 'SELECT nama, total_belanja FROM pelanggan ORDER BY total_belanja DESC;\n',
    alt1Note: 'Pilih kolom yang diminta dan urutkan menurun',
    alt2: 'SELECT nama, total_belanja FROM pelanggan ORDER BY 2 DESC;\n',
    alt2Note: 'ORDER BY posisi kolom ke-2 DESC',
    wrong: 'SELECT nama, total_belanja FROM pelanggan ORDER BY total_belanja ASC;\n',
    wrongNote: 'Urutan ASC (terkecil ke terbesar)',
  },
  'sql-02-01': {
    alt1: 'SELECT nama, nilai_akhir FROM mahasiswa WHERE NOT (nilai_akhir < 70);\n',
    alt1Note: 'Pakai NOT (nilai_akhir < 70)',
    alt2: 'SELECT nama, nilai_akhir FROM mahasiswa WHERE nilai_akhir BETWEEN 70 AND 100;\n',
    alt2Note: 'Pakai BETWEEN 70 AND 100',
    wrong: 'SELECT nama, nilai_akhir FROM mahasiswa WHERE nilai_akhir > 72;\n',
    wrongNote: 'Batas salah (Bima dengan 72 tidak ikut)',
  },
  'sql-02-02': {
    alt1: 'SELECT ticker, volume FROM saham WHERE harga_tutup > 104 AND volume > 1000;\n',
    alt1Note: 'Urutan kondisi WHERE dibalik',
    alt2: 'SELECT ticker, volume FROM saham WHERE volume > 1000 AND harga_tutup > 104.00;\n',
    alt2Note: 'Literal desimal 104.00',
    wrong: 'SELECT ticker, volume FROM saham WHERE volume > 1000 OR harga_tutup > 104;\n',
    wrongNote: 'Pakai OR bukan AND',
  },
  'sql-02-03': {
    alt1: "SELECT nama, kota FROM pelanggan WHERE kota = 'Bandung' OR kota = 'Jakarta';\n",
    alt1Note: 'Pakai operator OR alih-alih IN',
    alt2: "SELECT nama, kota FROM pelanggan WHERE kota != 'Surabaya';\n",
    alt2Note: 'Negasi kota != Surabaya (untuk data ini ekuivalen)',
    wrong: "SELECT nama, kota FROM pelanggan WHERE kota = 'Bandung' AND kota = 'Jakarta';\n",
    wrongNote: 'Pakai AND bukan OR (menghasilkan 0 baris)',
  },
  'sql-03-01': {
    alt1: 'SELECT harga_tutup FROM saham ORDER BY harga_tutup DESC FETCH FIRST 2 ROWS ONLY;\n',
    alt1Note: 'Standar SQL FETCH FIRST 2 ROWS ONLY',
    alt2: 'SELECT harga_tutup FROM saham ORDER BY 1 DESC LIMIT 2;\n',
    alt2Note: 'ORDER BY 1 DESC LIMIT 2',
    wrong: 'SELECT harga_tutup FROM saham ORDER BY harga_tutup ASC LIMIT 2;\n',
    wrongNote: 'Urutan ASC (harga terendah)',
  },
  'sql-03-02': {
    alt1: 'SELECT transaksi_id, tanggal FROM penjualan ORDER BY tanggal DESC, transaksi_id ASC;\n',
    alt1Note: 'Tie-breaker sekunder',
    alt2: 'SELECT transaksi_id, tanggal FROM penjualan ORDER BY 2 DESC;\n',
    alt2Note: 'ORDER BY 2 DESC',
    wrong: 'SELECT transaksi_id, tanggal FROM penjualan ORDER BY tanggal ASC;\n',
    wrongNote: 'Urutan ASC (paling lama dulu)',
  },
  'sql-03-03': {
    alt1: 'SELECT produk, jumlah FROM penjualan ORDER BY jumlah DESC FETCH FIRST 1 ROW ONLY;\n',
    alt1Note: 'FETCH FIRST 1 ROW ONLY',
    alt2: 'SELECT produk, jumlah FROM penjualan WHERE jumlah = (SELECT MAX(jumlah) FROM penjualan);\n',
    alt2Note: 'Subquery MAX(jumlah)',
    wrong: 'SELECT produk, jumlah FROM penjualan ORDER BY jumlah ASC LIMIT 1;\n',
    wrongNote: 'Mengambil jumlah paling sedikit (Keyboard)',
  },
  'sql-04-01': {
    alt1: 'SELECT jurusan, COUNT(*) AS jumlah, ROUND(AVG(nilai), 1) AS rata_rata FROM mahasiswa GROUP BY jurusan;\n',
    alt1Note: 'Pakai ROUND(AVG(nilai), 1)',
    alt2: 'SELECT jurusan, COUNT(nama) AS jumlah, AVG(nilai) AS rata_rata FROM mahasiswa GROUP BY 1;\n',
    alt2Note: 'COUNT(nama) dan GROUP BY 1',
    wrong: 'SELECT jurusan, COUNT(*) AS jumlah, SUM(nilai) AS rata_rata FROM mahasiswa GROUP BY jurusan;\n',
    wrongNote: 'Pakai SUM alih-alih AVG',
  },
  'sql-04-02': {
    alt1: 'SELECT SUM(harga_satuan * jumlah) AS omzet FROM penjualan;\n',
    alt1Note: 'Urutan perkalian dibalik',
    alt2: 'SELECT SUM(jumlah * harga_satuan) AS omzet FROM penjualan;\n',
    alt2Note: 'Urutan perkalian sesuai alias yang diminta',
    wrong: 'SELECT SUM(jumlah) AS omzet FROM penjualan;\n',
    wrongNote: 'Hanya menjumlahkan jumlah unit, tidak dikali harga_satuan',
  },
  'sql-04-03': {
    alt1: 'SELECT kota, COUNT(*) AS jumlah FROM penjualan GROUP BY kota HAVING COUNT(*) > 1;\n',
    alt1Note: 'HAVING COUNT(*) > 1',
    alt2: 'SELECT kota, COUNT(produk) AS jumlah FROM penjualan GROUP BY kota HAVING COUNT(produk) >= 2;\n',
    alt2Note: 'COUNT(produk)',
    wrong: 'SELECT kota, COUNT(*) AS jumlah FROM penjualan GROUP BY kota HAVING COUNT(*) > 2;\n',
    wrongNote: 'Batas salah (> 2 menghasilkan 0 baris)',
  },
  'sql-04-04': {
    alt1: 'SELECT COUNT(tanggal) AS hari FROM saham;\n',
    alt1Note: 'COUNT(tanggal) dengan alias hari',
    alt2: 'SELECT COUNT(*) AS hari FROM saham;\n',
    alt2Note: 'COUNT(*) dengan alias hari',
    wrong: 'SELECT COUNT(*) AS hari FROM saham WHERE harga_tutup > 200;\n',
    wrongNote: 'Masih ada WHERE harga_tutup > 200 (menghasilkan 0)',
  },
  'sql-05-01': {
    alt1: "INSERT INTO pelanggan VALUES (2, 'Citra', 'Bandung');\nSELECT id, nama, kota FROM pelanggan;\n",
    alt1Note: 'INSERT tanpa daftar kolom eksplisit + SELECT seluruh tabel',
    alt2: "INSERT INTO pelanggan (id, nama, kota) VALUES (2, 'Citra', 'Bandung');\nSELECT id, nama, kota FROM pelanggan;\n",
    alt2Note: 'INSERT dengan daftar kolom eksplisit + SELECT seluruh tabel',
    wrong: "INSERT INTO pelanggan (id, nama, kota) VALUES (2, 'Citra', 'Jakarta');\nSELECT id, nama, kota FROM pelanggan;\n",
    wrongNote: 'Kota salah (Jakarta bukan Bandung)',
  },
  'sql-05-02': {
    alt1: "UPDATE mahasiswa SET status = 'lulus' WHERE nama = 'Citra';\nSELECT nama, status FROM mahasiswa;\n",
    alt1Note: 'UPDATE terarah + SELECT seluruh tabel',
    alt2: "UPDATE mahasiswa SET status = 'lulus' WHERE nama = 'Citra';\nSELECT nama, status FROM mahasiswa ORDER BY nama;\n",
    alt2Note: 'Menampilkan seluruh tabel mahasiswa setelah update',
    wrong: "UPDATE mahasiswa SET status = 'lulus';\nSELECT nama, status FROM mahasiswa WHERE nama = 'Citra';\n",
    wrongNote: 'Lupa klausa WHERE pada UPDATE (mengubah semua baris)',
  },
  'sql-05-03': {
    alt1: 'DELETE FROM penjualan WHERE id = 3;\nSELECT id FROM penjualan ORDER BY id;\n',
    alt1Note: 'Dengan ORDER BY id',
    alt2: "DELETE FROM penjualan WHERE produk = 'Pulpen';\nSELECT id FROM penjualan;\n",
    alt2Note: 'Filter berdasarkan produk Pulpen (id 3)',
    wrong: 'DELETE FROM penjualan WHERE id != 3;\nSELECT id FROM penjualan;\n',
    wrongNote: 'Menghapus selain id 3',
  },
  'sql-06-01': {
    alt1: "CREATE TABLE saham (ticker TEXT, tanggal DATE, harga NUMERIC);\nSELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'saham' ORDER BY ordinal_position;\n",
    alt1Note: 'Tipe dan urutan kolom sesuai instruksi',
    alt2: "CREATE TABLE saham (ticker TEXT, tanggal DATE, harga DECIMAL);\nSELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'saham' ORDER BY ordinal_position;\n",
    alt2Note: 'DECIMAL sinonim NUMERIC di PostgreSQL',
    wrong: "CREATE TABLE saham (ticker TEXT, harga NUMERIC, tanggal DATE);\nSELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'saham' ORDER BY ordinal_position;\n",
    wrongNote: 'Urutan kolom tertukar (harga sebelum tanggal)',
  },
  'sql-06-02': {
    alt1: "CREATE TABLE transaksi (id INTEGER, produk TEXT, jumlah INTEGER);\nINSERT INTO transaksi VALUES (1, 'Notebook', 3);\nSELECT produk, jumlah FROM transaksi;\n",
    alt1Note: 'Memasukkan data wajib dan memilih kolom yang diminta',
    alt2: "CREATE TABLE transaksi (id INTEGER, produk TEXT, jumlah INTEGER);\nINSERT INTO transaksi (id, produk, jumlah) VALUES (1, 'Notebook', 3);\nSELECT produk, jumlah FROM transaksi;\n",
    alt2Note: 'INSERT dengan daftar kolom eksplisit',
    wrong: "CREATE TABLE transaksi (id INTEGER, produk TEXT, jumlah INTEGER);\nINSERT INTO transaksi VALUES (1, 'Notebook', 3);\n",
    wrongNote: 'Tidak ada SELECT/RETURNING sehingga tidak menghasilkan baris tabel',
  },
  'sql-06-03': {
    alt1: 'CREATE TABLE nilai (mahasiswa TEXT, skor INTEGER);\nSELECT mahasiswa, skor FROM nilai;\n',
    alt1Note: 'Pilih kolom yang diminta',
    alt2: 'CREATE TABLE nilai (mahasiswa TEXT, skor INT);\nSELECT mahasiswa, skor FROM nilai;\n',
    alt2Note: 'INT sinonim INTEGER di PostgreSQL',
    wrong: 'CREATE TABLE nilai (mahasiswa TEXT, skor INTEGER);\n',
    wrongNote: 'Tidak menampilkan kolom dengan SELECT',
  },
  'sql-07-01': {
    alt1: "CREATE TABLE pelanggan (id INTEGER PRIMARY KEY, nama TEXT NOT NULL);\nINSERT INTO pelanggan (id, nama) VALUES (1, 'Alya');\nSELECT id, nama FROM pelanggan;\n",
    alt1Note: 'INSERT dengan daftar kolom eksplisit',
    alt2: "CREATE TABLE pelanggan (id INTEGER PRIMARY KEY, nama TEXT NOT NULL);\nINSERT INTO pelanggan VALUES (1, 'Alya');\nSELECT id, nama FROM pelanggan;\n",
    alt2Note: 'INSERT tanpa daftar kolom',
    wrong: "CREATE TABLE pelanggan (id INTEGER PRIMARY KEY, nama TEXT NOT NULL);\nSELECT id, nama FROM pelanggan;\n",
    wrongNote: 'Mengikuti starter persis tanpa INSERT baris',
  },
  'sql-07-02': {
    alt1: 'CREATE TABLE nilai (mahasiswa_id INTEGER, skor INTEGER CHECK (skor >= 0 AND skor <= 100));\nINSERT INTO nilai VALUES (1, 88);\nSELECT mahasiswa_id, skor FROM nilai;\n',
    alt1Note: 'CHECK (skor >= 0 AND skor <= 100)',
    alt2: 'CREATE TABLE nilai (mahasiswa_id INTEGER, skor INTEGER CHECK (skor BETWEEN 0 AND 100));\nINSERT INTO nilai VALUES (1, 88);\nSELECT mahasiswa_id, skor FROM nilai;\n',
    alt2Note: 'CHECK dengan BETWEEN dan data yang diminta',
    wrong: 'CREATE TABLE nilai (mahasiswa_id INTEGER, skor INTEGER CHECK (skor BETWEEN 0 AND 100));\nINSERT INTO nilai VALUES (1, 105);\nSELECT mahasiswa_id, skor FROM nilai;\n',
    wrongNote: 'Nilai 105 melanggar CHECK constraint',
  },
  'sql-07-03': {
    alt1: 'CREATE TABLE pelanggan (id INTEGER PRIMARY KEY);\nCREATE TABLE pesanan (id INTEGER PRIMARY KEY, pelanggan_id INTEGER, FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id));\nINSERT INTO pelanggan VALUES (1);\nINSERT INTO pesanan VALUES (10, 1);\nSELECT id, pelanggan_id FROM pesanan;\n',
    alt1Note: 'Sintaks table-level FOREIGN KEY (...) REFERENCES',
    alt2: 'CREATE TABLE pelanggan (id INTEGER PRIMARY KEY);\nCREATE TABLE pesanan (id INTEGER PRIMARY KEY, pelanggan_id INTEGER REFERENCES pelanggan(id));\nINSERT INTO pelanggan VALUES (1);\nINSERT INTO pesanan VALUES (10, 1);\nSELECT id, pelanggan_id FROM pesanan;\n',
    alt2Note: 'Sintaks inline REFERENCES',
    wrong: 'CREATE TABLE pelanggan (id INTEGER PRIMARY KEY);\nCREATE TABLE pesanan (id INTEGER PRIMARY KEY, pelanggan_id INTEGER REFERENCES pelanggan(id));\nINSERT INTO pelanggan VALUES (1);\nINSERT INTO pesanan VALUES (10, 99);\nSELECT id, pelanggan_id FROM pesanan;\n',
    wrongNote: 'pelanggan_id 99 tidak ada di pelanggan (melanggar FK)',
  },
  'sql-08-01': {
    alt1: 'SELECT p.nama, ps.produk FROM pelanggan p INNER JOIN pesanan ps ON p.id = ps.pelanggan_id;\n',
    alt1Note: 'INNER JOIN dengan alias tabel',
    alt2: 'SELECT pelanggan.nama, pesanan.produk FROM pesanan JOIN pelanggan ON pesanan.pelanggan_id = pelanggan.id;\n',
    alt2Note: 'Urutan tabel di FROM/JOIN dibalik',
    wrong: 'SELECT pelanggan.nama, pesanan.produk FROM pelanggan JOIN pesanan ON pelanggan.id = pesanan.id;\n',
    wrongNote: 'Kunci join salah (pesanan.id bukan pesanan.pelanggan_id)',
  },
  'sql-08-02': {
    alt1: 'SELECT p.nama, ps.produk FROM pelanggan p LEFT OUTER JOIN pesanan ps ON p.id = ps.pelanggan_id;\n',
    alt1Note: 'LEFT OUTER JOIN dengan alias',
    alt2: 'SELECT pelanggan.nama, pesanan.produk FROM pesanan RIGHT JOIN pelanggan ON pesanan.pelanggan_id = pelanggan.id;\n',
    alt2Note: 'RIGHT JOIN ekuivalen',
    wrong: 'SELECT pelanggan.nama, pesanan.produk FROM pelanggan JOIN pesanan ON pelanggan.id = pesanan.pelanggan_id;\n',
    wrongNote: 'INNER JOIN menghilangkan pelanggan tanpa pesanan (Bima)',
  },
  'sql-08-03': {
    alt1: 'SELECT p.nama, COUNT(ps.id) AS jumlah FROM pelanggan p LEFT JOIN pesanan ps ON p.id = ps.pelanggan_id GROUP BY p.id, p.nama;\n',
    alt1Note: 'GROUP BY p.id, p.nama dengan alias',
    alt2: 'SELECT pelanggan.nama, COUNT(pesanan.pelanggan_id) AS jumlah FROM pelanggan LEFT JOIN pesanan ON pelanggan.id = pesanan.pelanggan_id GROUP BY pelanggan.nama;\n',
    alt2Note: 'COUNT(pesanan.pelanggan_id) alih-alih COUNT(pesanan.id)',
    wrong: 'SELECT pelanggan.nama, COUNT(pesanan.id) AS jumlah FROM pelanggan JOIN pesanan ON pelanggan.id = pesanan.pelanggan_id GROUP BY pelanggan.nama;\n',
    wrongNote: 'INNER JOIN menghilangkan Bima yang punya 0 pesanan',
  },
  'sql-08-04': {
    alt1: 'SELECT m.nama, j.fakultas FROM mahasiswa m INNER JOIN jurusan j ON m.kode_jurusan = j.kode;\n',
    alt1Note: 'INNER JOIN dengan alias tabel',
    alt2: 'SELECT mahasiswa.nama, jurusan.fakultas FROM jurusan JOIN mahasiswa ON jurusan.kode = mahasiswa.kode_jurusan;\n',
    alt2Note: 'Urutan tabel dibalik',
    wrong: 'SELECT mahasiswa.nama, jurusan.fakultas FROM mahasiswa JOIN jurusan ON mahasiswa.nama = jurusan.kode;\n',
    wrongNote: 'Kondisi join salah (nama = kode)',
  },
  'sql-09-01': {
    alt1: 'SELECT nama, nilai FROM mahasiswa WHERE nilai > (SELECT SUM(nilai) * 1.0 / COUNT(*) FROM mahasiswa);\n',
    alt1Note: 'Subquery rata-rata manual SUM/COUNT',
    alt2: 'WITH rata AS (SELECT AVG(nilai) AS avg_nilai FROM mahasiswa) SELECT nama, nilai FROM mahasiswa, rata WHERE nilai > rata.avg_nilai;\n',
    alt2Note: 'Pakai CTE alih-alih subquery inline',
    wrong: 'SELECT nama, nilai FROM mahasiswa WHERE nilai >= (SELECT AVG(nilai) FROM mahasiswa);\n',
    wrongNote: 'Memakai >= bukan > (untuk data ini AVG=74.67, coba nilai < AVG)',
  },
  'sql-09-02': {
    alt1: 'WITH omzet_kota AS (SELECT kota, SUM(jumlah * harga) AS omzet FROM penjualan GROUP BY kota HAVING SUM(jumlah * harga) > 100000) SELECT kota, omzet FROM omzet_kota;\n',
    alt1Note: 'HAVING di dalam CTE lalu SELECT luar',
    alt2: 'WITH omzet_kota AS (SELECT kota, SUM(harga * jumlah) AS omzet FROM penjualan GROUP BY kota) SELECT * FROM omzet_kota WHERE omzet > 100000;\n',
    alt2Note: 'SELECT * dari CTE dan urutan perkalian dibalik',
    wrong: 'WITH omzet_kota AS (SELECT kota, SUM(jumlah * harga) AS omzet FROM penjualan GROUP BY kota) SELECT kota, omzet FROM omzet_kota WHERE omzet > 150000;\n',
    wrongNote: 'Batas salah (> 150000 menghilangkan Bandung)',
  },
  'sql-09-03': {
    alt1: 'SELECT produk, jumlah FROM penjualan WHERE jumlah > (SELECT AVG(jumlah) FROM penjualan) ORDER BY jumlah DESC;\n',
    alt1Note: 'Dengan ORDER BY',
    alt2: 'WITH avg_j AS (SELECT AVG(jumlah) AS rata FROM penjualan) SELECT produk, jumlah FROM penjualan, avg_j WHERE jumlah > avg_j.rata;\n',
    alt2Note: 'Pakai CTE',
    wrong: 'SELECT produk, jumlah FROM penjualan WHERE jumlah < (SELECT AVG(jumlah) FROM penjualan);\n',
    wrongNote: 'Memakai < bukan > (di bawah rata-rata)',
  },
  'sql-10-01': {
    alt1: "CREATE INDEX IF NOT EXISTS idx_penjualan_kota ON penjualan(kota);\nSELECT indexname FROM pg_indexes WHERE tablename = 'penjualan';\n",
    alt1Note: 'Pakai IF NOT EXISTS dengan nama index wajib',
    alt2: "CREATE INDEX idx_penjualan_kota ON penjualan (kota);\nSELECT indexname FROM pg_indexes WHERE tablename = 'penjualan';\n",
    alt2Note: 'Spasi sintaks berbeda',
    wrong: "CREATE INDEX idx_penjualan_produk ON penjualan(produk);\nSELECT indexname FROM pg_indexes WHERE tablename = 'penjualan';\n",
    wrongNote: 'Index pada kolom produk, bukan kota',
  },
  'sql-10-02': {
    alt1: "CREATE INDEX idx_saham_ticker ON saham(ticker);\nSELECT COUNT(ticker) AS jumlah FROM saham WHERE ticker = 'DATA';\n",
    alt1Note: 'COUNT(ticker)',
    alt2: "CREATE INDEX saham_ticker_idx ON saham (ticker);\nSELECT COUNT(*) AS jumlah FROM saham WHERE ticker = 'DATA';\n",
    alt2Note: 'Nama index berbeda',
    wrong: "CREATE INDEX idx_saham_ticker ON saham(ticker);\nSELECT COUNT(*) AS jumlah FROM saham;\n",
    wrongNote: 'Lupa filter WHERE ticker = DATA (menghitung semua 3 baris)',
  },
  'sql-10-03': {
    alt1: "EXPLAIN ANALYZE SELECT * FROM penjualan WHERE kota = 'Bandung';\n",
    alt1Note: 'EXPLAIN ANALYZE tetap menghasilkan QUERY PLAN',
    alt2: "EXPLAIN SELECT * FROM penjualan WHERE kota = 'Bandung';\n",
    alt2Note: 'EXPLAIN sesuai starter',
    wrong: "SELECT 1 AS berhasil;\n",
    wrongNote: 'Tidak menjalankan EXPLAIN sama sekali',
  },
};

// Fix sql-01-02 wrong & sql-09-01 wrong so they actually produce wrong results on the fixture data!
CASES['sql-01-02'].wrong = 'SELECT nama, total_belanja FROM pelanggan WHERE total_belanja < 100000;\n';
CASES['sql-01-02'].wrongNote = 'Memakai < bukan >= (mengambil Bima)';
CASES['sql-09-01'].wrong = 'SELECT nama, nilai FROM mahasiswa WHERE nilai < (SELECT AVG(nilai) FROM mahasiswa);\n';
CASES['sql-09-01'].wrongNote = 'Memakai < bukan > (di bawah rata-rata)';

async function main() {
  const contentRoot = join(process.cwd(), 'src', 'content', 'courses');
  const courses = ['python', 'sql'];
  const exercises: Array<{ course: string; file: string; ex: ExerciseDefinition }> = [];

  for (const course of courses) {
    const dir = join(contentRoot, course);
    const files = (await readdir(dir)).filter((f) => f.endsWith('.mdx')).sort();
    for (const file of files) {
      const src = await readFile(join(dir, file), 'utf8');
      const { frontmatter } = extractFrontmatter(src, `${course}/${file}`);
      const chapter = parse(frontmatter) as ChapterData;
      for (const ex of chapter.exercises) {
        exercises.push({ course, file: `${course}/${file}`, ex });
      }
    }
  }

  console.log(`Loaded ${exercises.length} exercises.`);
  for (const { ex } of exercises) {
    if (!CASES[ex.id]) throw new Error(`Missing test case for ${ex.id}`);
  }

  const { loadPyodide } = await import('pyodide');
  const pyodide = await loadPyodide({ indexURL: join(process.cwd(), 'node_modules', 'pyodide') + '/' });
  const pythonRuntime: PythonRuntime = {
    setStdout: pyodide.setStdout.bind(pyodide),
    setStderr: pyodide.setStderr.bind(pyodide),
    setStdin: pyodide.setStdin.bind(pyodide),
    runPythonAsync: pyodide.runPythonAsync.bind(pyodide),
    getGlobal: (name: string) => {
      try {
        return JSON.parse(String(pyodide.runPython(`__import__('json').dumps(${name})`)));
      } catch {
        return undefined;
      }
    },
    getGlobalRepr: (name: string) => {
      try {
        return String(pyodide.runPython(`repr(${name})`));
      } catch {
        return undefined;
      }
    },
  };
  pyodide.runPython("__codingdeh_initial_names = set(globals()); __codingdeh_initial_names.add('__codingdeh_initial_names')");

  async function resetPython() {
    await pythonRuntime.runPythonAsync(`
      def __codingdeh_reset():
        names = [name for name in globals() if name not in __codingdeh_initial_names]
        for name in names:
          globals().pop(name, None)
      __codingdeh_reset()
    `);
  }

  const pglite = await import('@electric-sql/pglite');
  const db = new pglite.PGlite();

  async function runCase(course: string, ex: ExerciseDefinition, code: string) {
    if (course === 'python') {
      await resetPython();
      const res = await executePython(pythonRuntime, {
        code,
        stdin: ex.stdin,
        timeoutMs: 10_000,
        inspectVars: ex.check.type === 'variable' ? [ex.check.name] : undefined,
        customCheck: ex.check.type === 'custom' ? ex.check.code : undefined,
      });
      return { res, val: validate(ex.check, res) };
    } else {
      const res = await executeSql(db, {
        code,
        setupSql: ex.setupSql,
        timeoutMs: 10_000,
      });
      return { res, val: validate(ex.check, res) };
    }
  }

  const results: Array<{
    id: string;
    file: string;
    checkType: string;
    alt1Passed: boolean;
    alt1Note: string;
    alt1Msg: string;
    alt2Passed: boolean;
    alt2Note: string;
    alt2Msg: string;
    wrongPassed: boolean;
    wrongNote: string;
    wrongMsg: string;
  }> = [];

  for (const { course, file, ex } of exercises) {
    const tc = CASES[ex.id];
    const r1 = await runCase(course, ex, tc.alt1);
    const r2 = await runCase(course, ex, tc.alt2);
    const rw = await runCase(course, ex, tc.wrong);

    results.push({
      id: ex.id,
      file,
      checkType: ex.check.type,
      alt1Passed: r1.val.passed,
      alt1Note: tc.alt1Note,
      alt1Msg: r1.val.message + (r1.val.passed ? '' : ` (exp=${JSON.stringify(r1.val.expected)}, act=${JSON.stringify(r1.val.actual)})`),
      alt2Passed: r2.val.passed,
      alt2Note: tc.alt2Note,
      alt2Msg: r2.val.message + (r2.val.passed ? '' : ` (exp=${JSON.stringify(r2.val.expected)}, act=${JSON.stringify(r2.val.actual)})`),
      wrongPassed: rw.val.passed,
      wrongNote: tc.wrongNote,
      wrongMsg: rw.val.message,
    });
  }

  console.log('__JSON_START__');
  console.log(JSON.stringify(results));
  console.log('__JSON_END__');

  const alt1Fail = results.filter((r) => !r.alt1Passed);
  const alt2Fail = results.filter((r) => !r.alt2Passed);
  const wrongPass = results.filter((r) => r.wrongPassed);

  console.log(`\nSummary (${results.length} exercises):`);
  console.log(`- alt1 rejected (false negative): ${alt1Fail.length}`);
  console.log(`- alt2 rejected (false negative): ${alt2Fail.length}`);
  console.log(`- wrong accepted (false positive): ${wrongPass.length}`);

  if (alt1Fail.length || alt2Fail.length || wrongPass.length) {
    process.exitCode = 1;
  }

  if (alt1Fail.length || alt2Fail.length) {
    console.log('\nRejected valid alternatives:');
    for (const r of results) {
      if (!r.alt1Passed) console.log(`  ${r.id} alt1 [${r.alt1Note}]: ${r.alt1Msg}`);
      if (!r.alt2Passed) console.log(`  ${r.id} alt2 [${r.alt2Note}]: ${r.alt2Msg}`);
    }
  }
  if (wrongPass.length) {
    console.log('\nAccepted WRONG answers:');
    for (const r of wrongPass) {
      console.log(`  ${r.id} wrong [${r.wrongNote}]: ${r.wrongMsg}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
