import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { extractFrontmatter } from '../src/lib/frontmatter';
import { loadDatasetsFromDisk } from '../src/lib/datasets-node';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { executeSql } from '../src/lib/runners/sql-runtime';
import { evaluateExercise } from '../src/lib/exercise-runner';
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
    alt1: "kampus = 'Codingdeh'\nprint('Selamat datang di ' + kampus + '!')\n",
    alt1Note: 'Pakai tanda kutip tunggal dan konkatenasi string',
    alt2: 'kampus = "Codingdeh"\nprint("Selamat datang di", kampus + "!")\n',
    alt2Note: 'Dua argumen print()',
    wrong: 'kampus = "Codingdeh"\nprint(f"Selamat datang di {kampus}")\n',
    wrongNote: 'Kurang tanda seru di akhir',
  },
  'py-01-02': {
    alt1: "nama = 'Rani'\nnilai = 65\nprint('Awal - ' + nama + ': ' + str(nilai))\nnilai = 80\nprint('Akhir - ' + nama + ': ' + str(nilai))\n",
    alt1Note: 'Konkatenasi string dengan str() dan kutip tunggal',
    alt2: 'nama = "Rani"\nnilai = 65\nprint(f"Awal - {nama}:", nilai)\nnilai = 80\nprint(f"Akhir - {nama}:", nilai)\n',
    alt2Note: 'Dua argumen print()',
    wrong: 'nama = "Rani"\nnilai = 65\nnilai = 80\nprint(f"Awal - {nama}: {nilai}")\nprint(f"Akhir - {nama}: {nilai}")\n',
    wrongNote: 'Mengubah nilai sebelum mencetak baris Awal (keduanya mencetak 80)',
  },
  'py-01-03': {
    alt1: 'matkul = "Statistika"\nbatas_lulus = 70\nbatas_lulus = 75\npeserta = "Bima"\nnilai = 82\nringkasan = peserta + " (" + matkul + "): " + str(nilai) + " / min " + str(batas_lulus)\nprint(ringkasan)\n',
    alt1Note: 'Perbarui batas_lulus dan susun ringkasan dengan konkatenasi',
    alt2: "matkul = 'Statistika'\nbatas_lulus = 75\npeserta = 'Bima'\nnilai = 82\nringkasan = f'{peserta} ({matkul}): {nilai} / min {batas_lulus}'\n",
    alt2Note: 'Langsung menetapkan batas_lulus = 75 dengan kutip tunggal',
    wrong: 'matkul = "Statistika"\nbatas_lulus = 70\npeserta = "Bima"\nnilai = 82\nringkasan = f"{peserta} ({matkul}): {nilai} / min {batas_lulus}"\n',
    wrongNote: 'Lupa memperbarui batas_lulus dari 70 menjadi 75',
  },
  'py-02-01': {
    alt1: "nama = 'Sari'\nnilai = 65\nnilai = 86\nprint('Nilai ' + nama + ': ' + str(nilai))\n",
    alt1Note: 'Pakai tanda kutip tunggal dan konkatenasi string',
    alt2: 'nama = "Sari"\nnilai = 0\nnilai = 86\nprint(f"Nilai {nama}:", nilai)\n',
    alt2Note: 'Nilai awal berbeda sebelum diperbarui ke 86 dan dua argumen print()',
    wrong: 'nama = "Sari"\nnilai = 65\nprint(f"Nilai {nama}: {nilai}")\n',
    wrongNote: 'Lupa memperbarui nilai dari 65 ke 86',
  },
  'py-02-02': {
    alt1: 'produk = "Buku"\nstok = 20\nprint("Awal:", produk, "=", stok)\nstok = 14\nprint("Akhir:", produk, "=", stok)\n',
    alt1Note: 'Pakai argumen terpisah di print()',
    alt2: "produk = 'Buku'\nstok = 20\nprint('Awal: ' + produk + ' = ' + str(stok))\nstok = 14\nprint('Akhir: ' + produk + ' = ' + str(stok))\n",
    alt2Note: 'Konkatenasi string dengan kutip tunggal',
    wrong: 'produk = "Buku"\nstok = 20\nstok = 14\nprint(f"Awal: {produk} = {stok}")\nprint(f"Akhir: {produk} = {stok}")\n',
    wrongNote: 'Memperbarui stok sebelum mencetak baris Awal (keduanya mencetak 14)',
  },
  'py-02-03': {
    alt1: 'uts = 72\nuas = 88\nsementara = uts\nuts = uas\nuas = sementara\nlaporan = f"UTS: {uts}, UAS: {uas}"\nprint(laporan)\n',
    alt1Note: 'Pertukaran variabel pakai variabel sementara',
    alt2: 'uts = 72\nuas = 88\nuts, uas = uas, uts\nlaporan = "UTS: " + str(uts) + ", UAS: " + str(uas)\n',
    alt2Note: 'Tuple unpacking lalu konkatenasi string',
    wrong: 'uts = 72\nuas = 88\nuts = uas\nuas = uts\nlaporan = f"UTS: {uts}, UAS: {uas}"\n',
    wrongNote: 'Menukar tanpa variabel sementara (keduanya jadi 88)',
  },
  'py-03-01': {
    alt1: 'ticker = "DATA"\nharga = float(105)\nis_aktif = bool(1)\nprint(type(harga))\n',
    alt1Note: 'Konversi eksplisit float(105) dan bool(1)',
    alt2: "ticker = 'DATA'\nharga = 105.00\nis_aktif = 10 > 5\nprint(type(harga))\n",
    alt2Note: 'Penulisan desimal 105.00 dan ekspresi boolean',
    wrong: 'ticker = "DATA"\nharga = 105\nis_aktif = True\nprint(type(harga))\n',
    wrongNote: 'harga bertipe int (105), bukan float (105.0)',
  },
  'py-03-02': {
    alt1: 'teks_volume = "1200"\nteks_harga = "108.5"\nvolume = int(teks_volume)\nharga = float(teks_harga)\nis_naik = bool(1)\nlaporan = "DATA: " + str(harga) + " | volume " + str(volume) + " | naik=" + str(is_naik)\nprint(laporan)\n',
    alt1Note: 'Konversi bool(1) dan konkatenasi string untuk laporan',
    alt2: "teks_volume = '1200'\nteks_harga = '108.5'\nharga = float(teks_harga)\nvolume = int(teks_volume)\nis_naik = True\nlaporan = f'DATA: {harga} | volume {volume} | naik={is_naik}'\n",
    alt2Note: 'Urutan konversi harga lalu volume dengan kutip tunggal',
    wrong: 'teks_volume = "1200"\nteks_harga = "108.5"\nvolume = int(teks_volume)\nharga = float(teks_harga)\nis_naik = "True"\nlaporan = f"DATA: {harga} | volume {volume} | naik={is_naik}"\n',
    wrongNote: 'is_naik berupa string "True", bukan boolean True',
  },
  'py-03-03': {
    alt1: 'skor_teks = "85"\nbonus_teks = "2.5"\nskor = int(skor_teks)\nbonus = float(bonus_teks)\nis_lulus = skor >= 70\nringkasan = "Skor: " + str(skor) + " (+" + str(bonus) + "), Lulus: " + str(is_lulus)\nprint(ringkasan)\n',
    alt1Note: 'Boolean dari perbandingan dan konkatenasi string',
    alt2: 'skor = int("85")\nbonus = float("2.5")\nis_lulus = True\nringkasan = f"Skor: {skor} (+{bonus}), Lulus: {is_lulus}"\n',
    alt2Note: 'Konversi langsung tanpa variabel teks sementara',
    wrong: 'skor_teks = "85"\nbonus_teks = "2.5"\nskor = float(skor_teks)\nbonus = float(bonus_teks)\nis_lulus = True\nringkasan = f"Skor: {skor} (+{bonus}), Lulus: {is_lulus}"\n',
    wrongNote: 'skor dikonversi jadi float (85.0), bukan int (85)',
  },
  'py-03-04': {
    alt1: "kode = 104\nawalan = 'PRD-'\nlabel = awalan + str(kode)\nprint(label, type(label))\n",
    alt1Note: 'Pakai tanda kutip tunggal dan satu panggilan print()',
    alt2: 'kode = 104\nawalan = "PRD-"\nkode_teks = str(kode)\nlabel = f"{awalan}{kode_teks}"\nprint(label)\nprint(type(label))\n',
    alt2Note: 'Konversi str(kode) ke variabel perantara lalu f-string',
    wrong: 'kode = 104\nawalan = "PRD-"\nlabel = awalan + kode\nprint(label)\n',
    wrongNote: 'Menggabungkan str dan int dengan + tanpa str() memicu TypeError',
  },
  'py-04-01': {
    alt1: 'jumlah = 3\nharga = 25000\npotongan = 10000\nsubtotal = harga * jumlah\ntotal_bayar = subtotal - potongan\nprint(total_bayar)\n',
    alt1Note: 'Urutan perkalian dibalik',
    alt2: 'jumlah = 3\nharga = 25000\npotongan = 10000\nsubtotal = 25000 * 3\ntotal_bayar = subtotal - potongan\n',
    alt2Note: 'Perkalian langsung angka lalu dikurangi potongan',
    wrong: 'jumlah = 3\nharga = 25000\npotongan = 10000\nsubtotal = jumlah * harga\ntotal_bayar = subtotal + potongan\n',
    wrongNote: 'Menambah potongan bukannya mengurangi',
  },
  'py-04-02': {
    alt1: 'rata_rata = (78 + 86 + 91) / 3\nstatus = "remedial" if rata_rata < 80 else "lulus"\nprint(f"Rata-rata: {rata_rata} ({status})")\n',
    alt1Note: 'Menghitung rata-rata langsung dan membalik syarat < 80',
    alt2: 'nilai_1 = 78\nnilai_2 = 86\nnilai_3 = 91\nrata_rata = (nilai_1 + nilai_2 + nilai_3) / 3\nif rata_rata >= 80:\n    status = "lulus"\nelse:\n    status = "remedial"\nprint(f"Rata-rata: {rata_rata} ({status})")\n',
    alt2Note: 'Memakai blok if/else lengkap',
    wrong: 'n1 = 78\nn2 = 86\nn3 = 91\nrata_rata = n1 + n2 + n3 / 3\nstatus = "lulus" if rata_rata >= 80 else "remedial"\n',
    wrongNote: 'Lupa tanda kurung sehingga hanya n3 dibagi 3 (194.333...)',
  },
  // Alasan update py-04-03: instruksi diubah untuk melatih abs() dan round(..., 2) pada kasus penurunan harga saham.
  'py-04-03': {
    alt1: 'buka = 210.0\ntutup = 195.0\nvolume = 1500\nselisih_harga = abs(buka - tutup)\nperubahan_persen = round(((tutup - buka) * 100) / buka, 2)\narah = "naik" if buka < tutup else "turun"\nsinyal_kuat = (abs(perubahan_persen) >= 5) and (volume >= 1000)\nringkasan = f"{arah} ({perubahan_persen}%), selisih={selisih_harga}, kuat={sinyal_kuat}"\nprint(ringkasan)\n',
    alt1Note: 'Pakai abs(buka - tutup) dan tanda kurung tambahan pada round/and',
    alt2: 'buka = 210.0\ntutup = 195.0\nvolume = 1500\nselisih = tutup - buka\nselisih_harga = abs(selisih)\nperubahan_persen = round((selisih / buka) * 100, 2)\narah = "turun" if tutup <= buka else "naik"\nsinyal_kuat = not (abs(perubahan_persen) < 5 or volume < 1000)\nringkasan = arah + " (" + str(perubahan_persen) + "%), selisih=" + str(selisih_harga) + ", kuat=" + str(sinyal_kuat)\nprint(ringkasan)\n',
    alt2Note: 'Hukum De Morgan dan konkatenasi string dengan str()',
    wrong: 'buka = 210.0\ntutup = 195.0\nvolume = 1500\nselisih_harga = tutup - buka\nperubahan_persen = (tutup - buka) / buka * 100\narah = "naik" if tutup > buka else "turun"\nsinyal_kuat = abs(perubahan_persen) >= 5 and volume >= 1000\nringkasan = f"{arah} ({perubahan_persen}%), selisih={selisih_harga}, kuat={sinyal_kuat}"\n',
    wrongNote: 'Lupa memakai abs() (selisih negatif -15.0) dan round(..., 2)',
  },
  'py-04-04': {
    alt1: 'total_barang = 53\nkapasitas_dus = 12\njumlah_dus = total_barang // kapasitas_dus\nsisa_barang = total_barang - (jumlah_dus * kapasitas_dus)\nada_sisa = sisa_barang != 0\ncatatan = f"{jumlah_dus} dus penuh, sisa {sisa_barang}"\nprint(catatan)\n',
    alt1Note: 'Hitung sisa dari pengurangan dan != 0',
    alt2: 'total_barang = 53\nkapasitas_dus = 12\njumlah_dus = int(total_barang / kapasitas_dus)\nsisa_barang = total_barang % kapasitas_dus\nada_sisa = not (sisa_barang == 0)\ncatatan = str(jumlah_dus) + " dus penuh, sisa " + str(sisa_barang)\nprint(catatan)\n',
    alt2Note: 'Pakai int(/) dan konkatenasi string',
    wrong: 'total_barang = 53\nkapasitas_dus = 12\njumlah_dus = total_barang / kapasitas_dus\nsisa_barang = total_barang % kapasitas_dus\nada_sisa = sisa_barang > 0\ncatatan = f"{jumlah_dus} dus penuh, sisa {sisa_barang}"\n',
    wrongNote: 'Memakai / (hasil float 4.416...) bukan // (4)',
  },
  'py-05-01': {
    alt1: 'kota = input()\nprint("Tujuan: " + kota)\n',
    alt1Note: 'Konkatenasi string setelah input()',
    alt2: 'kota = input("Kota: ").strip()\nprint(f"Tujuan: {kota}")\n',
    alt2Note: 'Pakai prompt pada input() dan .strip()',
    wrong: 'print("Tujuan: Bandung")\n',
    wrongNote: 'Menulis jawaban mentah (hardcode) tanpa input() gagal di kasus ke-2',
  },
  'py-05-02': {
    alt1: 'harga = int(input())\njumlah = int(input())\nprint("Total: " + str(harga * jumlah))\n',
    alt1Note: 'Hitung langsung dan gabung string dengan str()',
    alt2: 'a = input()\nb = input()\ntotal = int(a) * int(b)\nprint(f"Total: {total}")\n',
    alt2Note: 'Baca ke str dulu lalu konversi int() saat perkalian',
    wrong: 'harga = int(input())\njumlah = input()\nprint(f"Total: {harga * jumlah}")\n',
    wrongNote: 'Lupa int() pada baris kedua sehingga string diulang bukan dikali',
  },
  'py-05-03': {
    alt1: 'nama = input()\nnilai = int(input())\nif nilai >= 70:\n    print(f"{nama}: Lulus")\nelse:\n    print(f"{nama}: Remedial")\n',
    alt1Note: 'Pakai blok if/else lengkap',
    alt2: 'nama = input()\nnilai = float(input())\nstatus = "Remedial" if nilai < 70 else "Lulus"\nprint(f"{nama}: {status}")\n',
    alt2Note: 'Konversi float lalu syarat dibalik < 70',
    wrong: 'nama = input()\nnilai = int(input())\nstatus = "Lulus" if nilai > 70 else "Remedial"\nprint(f"{nama}: {status}")\n',
    wrongNote: 'Operator salah (> 70 menolak nilai batas tepat 70)',
  },
  'py-05-04': {
    alt1: 'nama = input()\na = float(input())\nb = float(input())\nprint("Rata-rata " + nama + ": " + str((a + b) / 2))\n',
    alt1Note: 'Hitung rata-rata dan gabung string',
    alt2: 'nama = input()\ntugas = float(input())\nujian = float(input())\ntotal = tugas + ujian\nprint(f"Rata-rata {nama}: {total / 2}")\n',
    alt2Note: 'Simpan jumlah dulu sebelum dibagi 2',
    wrong: 'nama = input()\ntugas = float(input())\nujian = float(input())\nrata = tugas + ujian / 2\nprint(f"Rata-rata {nama}: {rata}")\n',
    wrongNote: 'Lupa tanda kurung sehingga hanya ujian yang dibagi 2',
  },
  'py-06-01': {
    alt1: 'stok = 4\nkategori_stok = "segera isi ulang" if stok < 5 else "aman"\nprint(kategori_stok)\n',
    alt1Note: 'Ekspresi kondisional satu baris',
    alt2: 'stok = 4\nif stok >= 5:\n    kategori_stok = "aman"\nelse:\n    kategori_stok = "segera isi ulang"\nprint(kategori_stok)\n',
    alt2Note: 'Kondisi dibalik >= 5 dulu',
    wrong: 'stok = 4\nif stok > 5:\n    kategori_stok = "segera isi ulang"\nelse:\n    kategori_stok = "aman"\nprint(kategori_stok)\n',
    wrongNote: 'Operator salah (> 5 menghasilkan "aman")',
  },
  'py-06-02': {
    alt1: 'nilai = 78\nif nilai < 70:\n    predikat = "C"\nelif nilai < 85:\n    predikat = "B"\nelse:\n    predikat = "A"\nlaporan = f"Nilai {nilai}: Predikat {predikat}"\nprint(laporan)\n',
    alt1Note: 'Urutan batas dari kecil ke besar',
    alt2: 'nilai = 78\nif nilai >= 85:\n    predikat = "A"\nelif nilai >= 70 and nilai < 85:\n    predikat = "B"\nelse:\n    predikat = "C"\nlaporan = "Nilai " + str(nilai) + ": Predikat " + predikat\nprint(laporan)\n',
    alt2Note: 'Syarat rentang eksplisit dan konkatenasi string',
    wrong: 'nilai = 78\nif nilai >= 70:\n    predikat = "B"\nelif nilai >= 85:\n    predikat = "A"\nelse:\n    predikat = "C"\nlaporan = f"Nilai {nilai}: Predikat{predikat}"\n',
    wrongNote: 'Spasi sebelum predikat hilang pada laporan',
  },
  'py-06-03': {
    alt1: 'belanja = int(input())\npotongan = 0\nif belanja >= 200000:\n    potongan = 30000\nelif belanja >= 100000:\n    potongan = 10000\nprint("Bayar: " + str(belanja - potongan))\n',
    alt1Note: 'Nilai awal potongan = 0 dan konkatenasi string',
    alt2: 'belanja = int(input())\nif belanja < 100000:\n    bayar = belanja\nelif belanja < 200000:\n    bayar = belanja - 10000\nelse:\n    bayar = belanja - 30000\nprint(f"Bayar: {bayar}")\n',
    alt2Note: 'Urutan kondisi naik < 100000 lalu < 200000',
    wrong: 'belanja = int(input())\nif belanja >= 100000:\n    potongan = 10000\nelif belanja >= 200000:\n    potongan = 30000\nelse:\n    potongan = 0\nprint(f"Bayar: {belanja - potongan}")\n',
    wrongNote: 'Urutan cabang salah (>= 100000 menangkap 200000 sebelum >= 200000)',
  },
  'py-06-04': {
    alt1: 'nilai = int(input())\nhadir = int(input())\nif not (0 <= nilai <= 100):\n    print("Nilai tidak valid")\nelse:\n    if nilai >= 70 and hadir >= 75:\n        print("Lulus")\n    else:\n        print("Tidak lulus")\n',
    alt1Note: 'Validasi rentang 0 <= nilai <= 100 dengan if bersarang',
    alt2: 'nilai = int(input())\nhadir = int(input())\nif nilai < 0 or nilai > 100:\n    status = "Nilai tidak valid"\nelif nilai < 70 or hadir < 75:\n    status = "Tidak lulus"\nelse:\n    status = "Lulus"\nprint(status)\n',
    alt2Note: 'Menggunakan or untuk syarat gagal lalu else untuk Lulus',
    wrong: 'nilai = int(input())\nhadir = int(input())\nif nilai < 0 or nilai > 100:\n    print("Nilai tidak valid")\nelif nilai >= 70 or hadir >= 75:\n    print("Lulus")\nelse:\n    print("Tidak lulus")\n',
    wrongNote: 'Memakai or alih-alih and untuk syarat lulus (meloloskan hadir < 75)',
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
  // Latihan baru py-07-04 melatih sum(), min(), max(), in, dan not in.
  'py-07-04': {
    alt1: 'nilai = [88, 72, 64, 91]\ntotal = 88 + 72 + 64 + 91\nterendah = sorted(nilai)[0]\ntertinggi = sorted(nilai)[-1]\nada_100 = not (100 not in nilai)\ntidak_ada_nol = not (0 in nilai)\nprint(total)\n',
    alt1Note: 'Pakai sorted() dan negasi logika untuk in/not in',
    alt2: 'nilai = [88, 72, 64, 91]\ntotal = sum(nilai)\nterendah = min(nilai)\ntertinggi = max(nilai)\nada_100 = 100 in [88, 72, 64, 91]\ntidak_ada_nol = 0 not in [88, 72, 64, 91]\nprint(f"{total}")\n',
    alt2Note: 'Pakai sum/min/max dan cek in/not in langsung pada literal',
    wrong: 'nilai = [88, 72, 64, 91]\ntotal = sum(nilai)\nterendah = max(nilai)\ntertinggi = min(nilai)\nada_100 = 100 in nilai\ntidak_ada_nol = 0 in nilai\n',
    wrongNote: 'Tertukar min/max dan memakai in alih-alih not in untuk tidak_ada_nol',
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
  // Latihan baru py-09-04 melatih mutasi dict d[k]=v dan .keys()/.values()/.items().
  'py-09-04': {
    alt1: 'stok = {"Notebook": 10, "Mouse": 5}\nstok["Mouse"] = 8\nstok["Keyboard"] = 3\ndaftar_kunci = [k for k in stok.keys()]\ndaftar_nilai = [v for v in stok.values()]\ndaftar_item = [item for item in stok.items()]\n',
    alt1Note: 'Mengonversi view keys/values/items ke list dengan comprehension',
    alt2: 'stok = dict(Notebook=10, Mouse=5)\nstok.update({"Mouse": 8, "Keyboard": 3})\ndaftar_kunci = list(stok.keys())\ndaftar_nilai = list(stok.values())\ndaftar_item = list(stok.items())\n',
    alt2Note: 'Memakai .update() lalu list(keys/values/items)',
    wrong: 'stok = {"Notebook": 10, "Mouse": 5}\nstok["Keyboard"] = 3\ndaftar_kunci = list(stok.keys())\ndaftar_nilai = list(stok.values())\ndaftar_item = list(stok.items())\n',
    wrongNote: 'Lupa memperbarui stok["Mouse"] menjadi 8',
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

  // === PYTHON MENENGAH (BATCH 1: BAB 1-4) ===
  'py-m-01-01': {
    alt1: 'kota_kotor = "  bandung \\n"\nbersih = kota_kotor.strip()\nkota_bersih = bersih.lower().capitalize()\nawalan = kota_bersih[0:3]\nprint(kota_bersih, awalan)\n',
    alt1Note: 'Pakai .capitalize() setelah .strip() dan slicing eksplisit [0:3]',
    alt2: 'kota_kotor = "  bandung \\n"\nkota_bersih = kota_kotor.lstrip().rstrip().title()\nawalan = kota_bersih[:-4]\n',
    alt2Note: 'Pakai .lstrip().rstrip() dan negative slicing [:-4]',
    wrong: 'kota_kotor = "  bandung \\n"\nkota_bersih = kota_kotor.strip()\nawalan = kota_bersih[:3]\n',
    wrongNote: 'Lupa mengubah ke Title Case (tetap "bandung")',
  },
  'py-m-01-02': {
    alt1: 'def bersihkan_harga(teks):\n    t = teks.strip()\n    if t.startswith("Rp"):\n        t = t[2:]\n    return int(t.replace(".", "").strip())\n',
    alt1Note: 'Hapus awalan "Rp" pakai startswith + slicing [2:]',
    alt2: 'def bersihkan_harga(teks):\n    s = teks.replace("Rp", "").replace(".", "").replace(" ", "")\n    return int(s)\n',
    alt2Note: 'Hapus spasi memakai .replace(" ", "") selain .strip()',
    wrong: 'def bersihkan_harga(teks):\n    return int(teks.replace("Rp", "").strip())\n',
    wrongNote: 'Lupa menghapus titik pemisah ribuan "." sebelum int()',
  },
  'py-m-01-03': {
    alt1: 'nama, jurusan, nilai = [x.strip() for x in input().split(",")]\nprint(f"{nama.title()} ({jurusan.title()}) - Nilai: {nilai}")\n',
    alt1Note: 'Unpacking list comprehension dan format f-string',
    alt2: 'baris = input().split(",")\nprint(baris[0].strip().title() + " (" + baris[1].strip().title() + ") - Nilai: " + baris[2].strip())\n',
    alt2Note: 'Konkatenasi string memakai +',
    wrong: 'a, b, c = input().split(",")\nprint(f"{a} ({b}) - Nilai: {c}")\n',
    wrongNote: 'Lupa .strip() dan .title() pada nama/jurusan',
  },
  'py-m-01-04': {
    alt1: 'def ringkas_transaksi(baris_teks):\n    kode, produk, qty, harga = [p.strip() for p in baris_teks.split("|")]\n    nomor = kode.replace("TRX-", "", 1) if kode.startswith("TRX-") else kode\n    total = int(qty) * float(harga)\n    return f"{produk.title()} (#{nomor}): Rp{total:,.2f}"\n',
    alt1Note: 'Pakai unpacking + .replace("TRX-", "", 1)',
    alt2: 'def ringkas_transaksi(baris_teks):\n    parts = baris_teks.split("|")\n    k = parts[0].strip()\n    nomor = k[4:] if k[:4] == "TRX-" else k\n    nama = parts[1].strip().title()\n    nilai = int(parts[2].strip()) * float(parts[3].strip())\n    return "{} (#{}): Rp{:,.2f}".format(nama, nomor, nilai)\n',
    alt2Note: 'Pakai slicing k[:4] dan str.format()',
    wrong: 'def ringkas_transaksi(baris_teks):\n    kode, produk, qty, harga = [p.strip() for p in baris_teks.split("|")]\n    total = int(qty) * float(harga)\n    return f"{produk.title()} (#{kode}): Rp{total:,.2f}"\n',
    wrongNote: 'Lupa memotong awalan "TRX-" dari kode transaksi',
  },
  'py-m-02-01': {
    alt1: 'harga = [102.5, 105.0, 103.5, 108.25, 109.75]\ntiga_terakhir = harga[2:]\ncadangan = harga[:]\ncadangan += [110.0, 112.5]\nterhapus = cadangan.pop(0)\nada_105 = 105.0 in cadangan\n',
    alt1Note: 'Pakai slicing positif [2:], salinan [:], dan +=',
    alt2: 'harga = [102.5, 105.0, 103.5, 108.25, 109.75]\ntiga_terakhir = harga[-3:]\ncadangan = list(harga)\ncadangan.extend((110.0, 112.5))\nterhapus = cadangan[0]\ndel cadangan[0]\nada_105 = not (105.0 not in cadangan)\n',
    alt2Note: 'Salinan list(), extend tuple, dan del cadangan[0]',
    wrong: 'harga = [102.5, 105.0, 103.5, 108.25, 109.75]\ntiga_terakhir = harga[-3:]\ncadangan = harga\ncadangan.extend([110.0, 112.5])\nterhapus = cadangan.pop(0)\nada_105 = 105.0 in cadangan\n',
    wrongNote: 'Memakai cadangan = harga tanpa .copy() sehingga list harga asli ikut berubah',
  },
  'py-m-02-02': {
    alt1: 'def kelola_antrean(daftar, baru, batal):\n    salinan = daftar[:]\n    salinan.insert(0, baru)\n    if batal in salinan:\n        salinan.pop(salinan.index(batal))\n    return sorted(salinan, reverse=True)\n',
    alt1Note: 'Pakai slice copy [:], pop(index()), dan sorted()',
    alt2: 'def kelola_antrean(daftar, baru, batal):\n    res = [baru] + list(daftar)\n    while batal in res:\n        res.remove(batal)\n        break\n    res.sort(reverse=True)\n    return res\n',
    alt2Note: 'Sisipkan di depan via [baru] + list(daftar)',
    wrong: 'def kelola_antrean(daftar, baru, batal):\n    daftar.insert(0, baru)\n    if batal in daftar:\n        daftar.remove(batal)\n    daftar.sort(reverse=True)\n    return daftar\n',
    wrongNote: 'Memutasi langsung list daftar asli tanpa menyalin dulu',
  },
  'py-m-02-03': {
    alt1: 'def dua_tertinggi(daftar_nilai):\n    salinan = daftar_nilai.copy()\n    salinan.sort(reverse=True)\n    return salinan[:2]\n',
    alt1Note: 'Pakai .copy() lalu .sort(reverse=True)',
    alt2: 'def dua_tertinggi(daftar_nilai):\n    return sorted(daftar_nilai)[-2:][::-1]\n',
    alt2Note: 'Urutkan naik lalu ambil 2 terakhir dibalik',
    wrong: 'def dua_tertinggi(daftar_nilai):\n    daftar_nilai.sort(reverse=True)\n    return daftar_nilai[:2]\n',
    wrongNote: 'Memutasi list asli dengan .sort() tanpa .copy()',
  },
  'py-m-03-01': {
    alt1: 'nomor_genap = list(range(2, 11, 2))\n',
    alt1Note: 'Konversi langsung list(range(2, 11, 2))',
    alt2: 'nomor_genap = []\nfor x in range(1, 11):\n    if x % 2 == 0:\n        nomor_genap.append(x)\n',
    alt2Note: 'Iterasi range(1, 11) dan filter genap dengan % 2 == 0',
    wrong: 'nomor_genap = list(range(2, 10, 2))\n',
    wrongNote: 'Batas atas 10 tidak mengikutsertakan angka 10',
  },
  'py-m-03-02': {
    alt1: 'def cari_stok_menipis(daftar_stok, batas):\n    for i, s in enumerate(daftar_stok):\n        if s < batas:\n            return i\n    return -1\n',
    alt1Note: 'Early return langsung di dalam enumerate loop',
    alt2: 'def cari_stok_menipis(daftar_stok, batas):\n    posisi = -1\n    for idx in range(len(daftar_stok)):\n        if daftar_stok[idx] < batas:\n            posisi = idx\n            break\n    return posisi\n',
    alt2Note: 'Pakai range(len(...)) + break',
    wrong: 'def cari_stok_menipis(daftar_stok, batas):\n    hasil = -1\n    for idx, stok in enumerate(daftar_stok):\n        if stok < batas:\n            hasil = idx\n    return hasil\n',
    wrongNote: 'Lupa break sehingga mengembalikan indeks terakhir yang < batas, bukan pertama',
  },
  'py-m-03-03': {
    alt1: 'produk = ["Notebook", "Mouse", "Pulpen"]\nharga = [25000, 0, 5000]\nkatalog = [f"{p}: {h}" for p, h in zip(produk, harga) if h > 0]\n',
    alt1Note: 'List comprehension dengan zip()',
    alt2: 'produk = ["Notebook", "Mouse", "Pulpen"]\nharga = [25000, 0, 5000]\nkatalog = []\nfor i in range(len(produk)):\n    if harga[i] > 0:\n        katalog.append(produk[i] + ": " + str(harga[i]))\n',
    alt2Note: 'Loop indeks dengan range(len(...)) dan konkatenasi',
    wrong: 'produk = ["Notebook", "Mouse", "Pulpen"]\nharga = [25000, 0, 5000]\nkatalog = [f"{p}: {h}" for p, h in zip(produk, harga)]\n',
    wrongNote: 'Lupa melewati harga <= 0 (Mouse 0 ikut masuk)',
  },
  'py-m-03-04': {
    alt1: 'def hitung_omzet_harian(tabel_hari):\n    return sum(qty * price for hari in tabel_hari for qty, price in hari if qty > 0)\n',
    alt1Note: 'Generator expression bersarang dengan sum()',
    alt2: 'def hitung_omzet_harian(tabel_hari):\n    total = 0\n    for baris in tabel_hari:\n        for item in baris:\n            if item[0] > 0:\n                total += item[0] * item[1]\n    return total\n',
    alt2Note: 'Nested loop akses indeks item[0], item[1]',
    wrong: 'def hitung_omzet_harian(tabel_hari):\n    total = 0\n    for hari in tabel_hari:\n        for qty, harga in hari:\n            total += qty * harga\n    return total\n',
    wrongNote: 'Lupa melewati baris jumlah <= 0 sehingga retur mengurangi omzet',
  },
  'py-m-04-01': {
    alt1: 'nilai_mentah = [88, 57, 70, 64, 91]\nlulus = []\nfor x in nilai_mentah:\n    if x >= 70:\n        lulus.append(x)\n',
    alt1Note: 'Loop for + append() konvensional',
    alt2: 'nilai_mentah = [88, 57, 70, 64, 91]\nlulus = list(filter(lambda x: x >= 70, nilai_mentah))\n',
    alt2Note: 'Fungsi filter()',
    wrong: 'nilai_mentah = [88, 57, 70, 64, 91]\nlulus = [n for n in nilai_mentah if n > 70]\n',
    wrongNote: 'Operator > 70 menolak nilai batas 70',
  },
  'py-m-04-02': {
    alt1: 'kota_mentah = [" bandung", "Jakarta ", "BANDUNG", "surabaya "]\nkota_unik = set([k.strip().title() for k in kota_mentah])\nlabel_kota = ["Kota: " + k for k in sorted(kota_unik)]\n',
    alt1Note: 'Konversi set() dari list comprehension dan + string',
    alt2: 'kota_mentah = [" bandung", "Jakarta ", "BANDUNG", "surabaya "]\nkota_unik = set()\nfor k in kota_mentah:\n    kota_unik.add(k.strip().title())\nlabel_kota = [f"Kota: {kota}" for kota in sorted(kota_unik)]\n',
    alt2Note: 'Membangun set dengan loop .add()',
    wrong: 'kota_mentah = [" bandung", "Jakarta ", "BANDUNG", "surabaya "]\nkota_unik = [k.strip().title() for k in kota_mentah]\nlabel_kota = [f"Kota: {k}" for k in sorted(kota_unik)]\n',
    wrongNote: 'kota_unik berupa list bukan set dan masih mengandung duplikat Bandung',
  },
  'py-m-04-03': {
    alt1: 'def peta_predikat(daftar_pasangan):\n    hasil = {}\n    for nama, nilai in daftar_pasangan:\n        if 0 <= nilai <= 100:\n            hasil[nama] = "Lulus" if nilai >= 70 else "Remedial"\n    return hasil\n',
    alt1Note: 'Loop for + mutasi dict',
    alt2: 'def peta_predikat(daftar_pasangan):\n    return dict((k, "Remedial" if v < 70 else "Lulus") for k, v in daftar_pasangan if v >= 0 and v <= 100)\n',
    alt2Note: 'Konstruktor dict() dengan generator',
    wrong: 'def peta_predikat(daftar_pasangan):\n    return {nama: ("Lulus" if n >= 70 else "Remedial") for nama, n in daftar_pasangan}\n',
    wrongNote: 'Lupa menyaring rentang valid 0 <= n <= 100 (120 dan -5 ikut masuk)',
  },
  'py-m-04-04': {
    alt1: 'def evaluasi_batch(daftar_nilai):\n    valid = True\n    istimewa = False\n    for n in daftar_nilai:\n        if not (0 <= n <= 100):\n            valid = False\n        if 90 <= n <= 100:\n            istimewa = True\n    return {"semua_valid": valid, "ada_istimewa": istimewa}\n',
    alt1Note: 'Evaluasi manual memakai flag boolean dalam loop',
    alt2: 'def evaluasi_batch(daftar_nilai):\n    return dict(\n        semua_valid=all([0 <= x <= 100 for x in daftar_nilai]),\n        ada_istimewa=any([90 <= x <= 100 for x in daftar_nilai]),\n    )\n',
    alt2Note: 'Pakai dict() dan list comprehension di dalam all()/any()',
    wrong: 'def evaluasi_batch(daftar_nilai):\n    return {\n        "semua_valid": all(0 <= n <= 100 for n in daftar_nilai),\n        "ada_istimewa": any(n >= 90 for n in daftar_nilai),\n    }\n',
    wrongNote: 'ada_istimewa menganggap nilai invalid > 100 seperti 120 sebagai istimewa',
  },
  'py-m-05-01': {
    alt1: 'stok = {"Notebook": 10, "Mouse": 5, "Lama": 1}\nstok.update({"Mouse": 8, "Keyboard": 3})\ndihapus = stok["Lama"]\ndel stok["Lama"]\nmonitor = stok["Monitor"] if "Monitor" in stok else 0\nkosong = stok.get("TidakAda", None)\nis_kosong = True if kosong is None else False\n',
    alt1Note: 'Pakai .update(), del, dan ekspresi kondisional in',
    alt2: 'stok = dict(Notebook=10, Mouse=5, Lama=1)\nstok["Mouse"] = 8\nstok["Keyboard"] = 3\ndihapus = stok.pop("Lama", None)\nmonitor = stok.get("Monitor") or 0\nkosong = stok.get("TidakAda")\nis_kosong = kosong is None\n',
    alt2Note: 'Pakai konstruktor dict() dan .pop() dengan nilai default',
    wrong: 'stok = {"Notebook": 10, "Mouse": 5, "Lama": 1}\nstok["Mouse"] = 8\nstok["Keyboard"] = 3\ndihapus = stok.pop("Lama")\nmonitor = stok.get("Monitor")\nkosong = stok.get("TidakAda")\nis_kosong = kosong is None\n',
    wrongNote: 'Lupa default 0 pada .get("Monitor", 0) sehingga monitor bernilai None',
  },
  'py-m-05-02': {
    alt1: 'nilai_jurusan = {"Statistika": [72, 57], "Informatika": [88, 64, 91]}\nfor jurusan in sorted(nilai_jurusan.keys()):\n    print(jurusan + ": " + str(len(nilai_jurusan[jurusan])) + " mhs")\n',
    alt1Note: 'Iterasi sorted(.keys()) + konkatenasi string',
    alt2: 'nilai_jurusan = {"Statistika": [72, 57], "Informatika": [88, 64, 91]}\nbaris = [f"{k}: {len(v)} mhs" for k, v in sorted(nilai_jurusan.items())]\nprint("\\n".join(baris))\n',
    alt2Note: 'List comprehension atas sorted(.items()) + join newline',
    wrong: 'nilai_jurusan = {"Statistika": [72, 57], "Informatika": [88, 64, 91]}\nfor jurusan, daftar in nilai_jurusan.items():\n    print(f"{jurusan}: {len(daftar)} mhs")\n',
    wrongNote: 'Lupa mengurutkan dengan sorted() sehingga Statistika tampil sebelum Informatika',
  },
  'py-m-05-03': {
    alt1: 'def cari_email_aman(daftar_pelanggan, target_nama):\n    for p in daftar_pelanggan:\n        if p.get("nama") == target_nama:\n            mail = p.get("email")\n            if not mail or not mail.strip():\n                return "Email belum tersedia"\n            return mail.strip()\n    return "Email belum tersedia"\n',
    alt1Note: 'Early return dengan pemeriksaan truthiness if not mail',
    alt2: 'def cari_email_aman(daftar_pelanggan, target_nama):\n    cocok = [p.get("email") for p in daftar_pelanggan if p.get("nama") == target_nama]\n    if not cocok or cocok[0] is None or cocok[0].strip() == "":\n        return "Email belum tersedia"\n    return cocok[0].strip()\n',
    alt2Note: 'List comprehension filter + cek None dan string kosong',
    wrong: 'def cari_email_aman(daftar_pelanggan, target_nama):\n    for p in daftar_pelanggan:\n        if p["nama"] == target_nama:\n            return p["email"].strip()\n    return "Email belum tersedia"\n',
    wrongNote: 'Mengakses p["email"].strip() langsung memicu AttributeError pada None dan KeyError saat kunci absen',
  },
  'py-m-05-04': {
    alt1: 'def rekap_per_kategori(transaksi):\n    hasil = {}\n    for row in transaksi:\n        k = row["kategori"]\n        if k not in hasil:\n            hasil[k] = 0\n        hasil[k] += row["jumlah"] * row["harga"]\n    return hasil\n',
    alt1Note: 'Inisialisasi manual if k not in hasil',
    alt2: 'def rekap_per_kategori(transaksi):\n    hasil = {}\n    for row in transaksi:\n        hasil.setdefault(row["kategori"], 0)\n        hasil[row["kategori"]] += row["harga"] * row["jumlah"]\n    return hasil\n',
    alt2Note: 'Memakai .setdefault() dan urutan perkalian dibalik',
    wrong: 'def rekap_per_kategori(transaksi):\n    hasil = {}\n    for row in transaksi:\n        hasil[row["kategori"]] = row["jumlah"] * row["harga"]\n    return hasil\n',
    wrongNote: 'Menimpa kategori alih-alih menjumlahkan dengan .get(kat, 0)',
  },
  'py-m-06-01': {
    alt1: 'def hitung_tagihan(harga, jumlah=1, diskon_persen=0.0):\n    faktor = (100 - diskon_persen) / 100\n    return round(jumlah * harga * faktor, 2)\n',
    alt1Note: 'Menghitung faktor diskon (100 - diskon_persen) / 100',
    alt2: 'def hitung_tagihan(harga, jumlah=1, diskon_persen=0.0):\n    kotor = harga * jumlah\n    potongan = kotor * diskon_persen / 100\n    return round(kotor - potongan, 2)\n',
    alt2Note: 'Mengurangi potongan dari total kotor',
    wrong: 'def hitung_tagihan(harga, jumlah=1, diskon_persen=0.0):\n    return round(harga * jumlah * (1 - diskon_persen), 2)\n',
    wrongNote: 'Lupa membagi diskon_persen dengan 100',
  },
  'py-m-06-02': {
    alt1: 'def ringkasan_angka(daftar_angka, target=80):\n    rata = round(sum(daftar_angka) / len(daftar_angka), 2)\n    terkecil = min(daftar_angka)\n    terbesar = max(daftar_angka)\n    jarak = round(abs(target - rata), 2)\n    return (rata, terbesar - terkecil, jarak)\n',
    alt1Note: 'Urutan abs(target - rata) dibalik dan kurung tuple eksplisit',
    alt2: 'def ringkasan_angka(daftar_angka, target=80):\n    total = 0\n    for x in daftar_angka:\n        total += x\n    rata = round(total / len(daftar_angka), 2)\n    urut = sorted(daftar_angka)\n    return rata, urut[-1] - urut[0], round(abs(rata - target), 2)\n',
    alt2Note: 'Mengakumulasi manual + mengambil min/max via sorted()',
    wrong: 'def ringkasan_angka(daftar_angka, target=80):\n    rata = round(sum(daftar_angka) / len(daftar_angka), 2)\n    rentang = max(daftar_angka) - min(daftar_angka)\n    selisih = round(rata - target, 2)\n    return rata, rentang, selisih\n',
    wrongNote: 'Lupa abs() sehingga selisih bisa bernilai negatif (-1.25)',
  },
  'py-m-06-03': {
    alt1: 'def urutkan_mahasiswa(daftar):\n    hasil = daftar.copy()\n    hasil.sort(key=lambda item: (-item["nilai"], item["nama"]))\n    return hasil\n',
    alt1Note: 'Salin dengan .copy() lalu .sort(key=lambda ...)',
    alt2: 'def urutkan_mahasiswa(daftar):\n    urut_nama = sorted(daftar, key=lambda m: m["nama"])\n    return sorted(urut_nama, key=lambda m: m["nilai"], reverse=True)\n',
    alt2Note: 'Memanfaatkan sifat stable sort Python dua tahap (nama A-Z lalu nilai DESC)',
    wrong: 'def urutkan_mahasiswa(daftar):\n    return sorted(daftar, key=lambda m: m["nilai"], reverse=True)\n',
    wrongNote: 'Tidak menangani tie-breaker nama A-Z (mempertahankan urutan asal Citra sebelum Alya)',
  },
  'py-m-07-01': {
    alt1: 'def ambil_int_aman(kamus, kunci):\n    try:\n        return int(kamus[kunci])\n    except KeyError:\n        return None\n    except ValueError:\n        return None\n    except TypeError:\n        return None\n',
    alt1Note: 'Blok except terpisah untuk masing-masing error',
    alt2: 'def ambil_int_aman(kamus, kunci):\n    try:\n        nilai = kamus[kunci]\n    except KeyError:\n        return None\n    try:\n        return int(nilai)\n    except (ValueError, TypeError):\n        return None\n',
    alt2Note: 'Memisahkan try untuk akses dictionary dan konversi int',
    wrong: 'def ambil_int_aman(kamus, kunci):\n    try:\n        return int(kamus[kunci])\n    except ValueError:\n        return None\n',
    wrongNote: 'Hanya menangkap ValueError sehingga KeyError/TypeError tidak tertangkap',
  },
  'py-m-07-02': {
    alt1: 'def validasi_nilai(nilai):\n    if isinstance(nilai, bool):\n        raise ValueError("Boolean ditolak")\n    if not isinstance(nilai, (int, float)):\n        raise ValueError("Bukan angka")\n    if nilai < 0 or nilai > 100:\n        raise ValueError("Di luar rentang")\n    return float(nilai)\n',
    alt1Note: 'Validasi terpisah per kondisi dengan batas < 0 or > 100',
    alt2: 'def validasi_nilai(nilai):\n    angka_sah = (type(nilai) is int or type(nilai) is float) and 0 <= nilai <= 100\n    if not angka_sah:\n        raise ValueError("Tidak valid")\n    return float(nilai)\n',
    alt2Note: 'Memeriksa type(nilai) persis int/float',
    wrong: 'def validasi_nilai(nilai):\n    if not isinstance(nilai, (int, float)) or not (0 <= nilai <= 100):\n        raise ValueError("Tidak valid")\n    return float(nilai)\n',
    wrongNote: 'Lupa menolak bool (isinstance(True, int) bernilai True dan lolos sebagai 1.0)',
  },
  'py-m-07-03': {
    alt1: 'def proses_baris_aman(baris_list):\n    valid, error = [], []\n    total = 0\n    for b in baris_list:\n        try:\n            if not isinstance(b["nama"], str) or len(b["nama"].strip()) == 0:\n                raise ValueError("nama invalid")\n            if isinstance(b["nilai"], bool):\n                raise ValueError("bool invalid")\n            angka = int(b["nilai"])\n            if angka < 0 or angka > 100:\n                raise ValueError("rentang invalid")\n        except KeyError as err:\n            error.append(f"Key hilang: {err}")\n        except (ValueError, TypeError) as err:\n            error.append(str(err))\n        else:\n            valid.append({"nama": b["nama"].strip(), "nilai": angka})\n        finally:\n            total += 1\n    return {"valid": valid, "error": error, "total_dicek": total}\n',
    alt1Note: 'Memisahkan except KeyError as err dan ValueError/TypeError',
    alt2: 'def proses_baris_aman(baris_list):\n    hasil = {"valid": [], "error": [], "total_dicek": 0}\n    for item in baris_list:\n        try:\n            nama = item.get("nama") if "nama" in item else item["nama"]\n            if not isinstance(nama, str) or not nama.strip():\n                raise ValueError("nama kosong")\n            raw = item["nilai"]\n            if isinstance(raw, bool):\n                raise TypeError("boolean tidak diizinkan")\n            n = int(raw)\n            if not (0 <= n <= 100):\n                raise ValueError("nilai invalid")\n        except (KeyError, ValueError, TypeError) as exc:\n            hasil["error"].append(str(exc))\n        else:\n            hasil["valid"].append({"nama": nama.strip(), "nilai": n})\n        finally:\n            hasil["total_dicek"] += 1\n    return hasil\n',
    alt2Note: 'Langsung mengisi struktur dictionary hasil di tiap cabang try/except/else/finally',
    wrong: 'def proses_baris_aman(baris_list):\n    valid, error, total_dicek = [], [], 0\n    for baris in baris_list:\n        try:\n            nama = baris["nama"].strip()\n            nilai = int(baris["nilai"])\n        except (KeyError, ValueError, TypeError) as e:\n            error.append(str(e))\n        else:\n            valid.append({"nama": nama, "nilai": nilai})\n        finally:\n            total_dicek += 1\n    return {"valid": valid, "error": error, "total_dicek": total_dicek}\n',
    wrongNote: 'Lupa memvalidasi rentang 0..100 sehingga Citra (120) masuk valid',
  },
  'py-m-08-01': {
    alt1: 'import csv\n\njumlah_lulus = 0\nwith open("nilai_mahasiswa.csv", "r", encoding="utf-8", newline="") as f:\n    reader = csv.reader(f)\n    next(reader)\n    for kolom in reader:\n        if len(kolom) < 6:\n            continue\n        try:\n            angka = int(kolom[4].strip())\n        except ValueError:\n            continue\n        if 0 <= angka <= 100 and kolom[5].strip().lower() == "lulus":\n            jumlah_lulus += 1\n',
    alt1Note: 'Membaca dengan csv.reader berbasis indeks kolom',
    alt2: 'import csv\n\njumlah_lulus = 0\nwith open("nilai_mahasiswa.csv", encoding="utf-8", newline="") as f:\n    baris_valid = []\n    for r in csv.DictReader(f):\n        if r and (r.get("nilai_akhir") or "").strip().isdigit():\n            n = int(r["nilai_akhir"].strip())\n            if 0 <= n <= 100 and (r.get("status") or "").strip().lower() == "lulus":\n                baris_valid.append(r)\n    jumlah_lulus = len(baris_valid)\n',
    alt2Note: 'Memakai .isdigit() (otomatis menolak "-5", "N/A", "") sebelum int() dan len()',
    wrong: 'import csv\n\njumlah_lulus = 0\nwith open("nilai_mahasiswa.csv", "r", encoding="utf-8", newline="") as f:\n    for baris in csv.DictReader(f):\n        if baris and (baris.get("status") or "").strip().lower() == "lulus":\n            jumlah_lulus += 1\n',
    wrongNote: 'Tidak memvalidasi nilai_akhir (0..100) sehingga Intan (N/A) dan Joko (120) ikut terhitung (12 != 10)',
  },
  'py-m-08-02': {
    alt1: 'import csv\n\ndef filter_penjualan_kota(nama_file, kota):\n    hasil = []\n    tercatat = []\n    with open(nama_file, encoding="utf-8", newline="") as f:\n        for row in csv.DictReader(f):\n            if not row:\n                continue\n            tid = (row.get("transaksi_id") or "").strip()\n            if not tid or tid in tercatat:\n                continue\n            tercatat.append(tid)\n            if (row.get("kota") or "").strip().lower() != kota.strip().lower():\n                continue\n            try:\n                qty = int((row.get("jumlah") or "").strip())\n                harga = int((row.get("harga_satuan") or "").replace("Rp", "").replace(".", "").replace(" ", ""))\n            except ValueError:\n                continue\n            if qty > 0 and harga > 0:\n                hasil.append({"transaksi_id": tid, "produk": (row.get("produk") or "").strip().title(), "total": qty * harga})\n    return hasil\n',
    alt1Note: 'Memakai list tercatat dan perbandingan .lower() untuk kota',
    alt2: 'import csv\n\ndef filter_penjualan_kota(nama_file, kota):\n    hasil = []\n    seen = set()\n    target = kota.strip().title()\n    with open(nama_file, "r", encoding="utf-8", newline="") as berkas:\n        pembaca = csv.reader(berkas)\n        header = next(pembaca)\n        for sel in pembaca:\n            if len(sel) < len(header):\n                continue\n            tid, _, _, prod, _, jml_s, hrg_s, k_s = [s.strip() for s in sel]\n            if not tid or tid in seen:\n                continue\n            seen.add(tid)\n            if k_s.title() != target:\n                continue\n            try:\n                j, h = int(jml_s), int(hrg_s.replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if j > 0 and h > 0:\n                hasil.append({"transaksi_id": tid, "produk": prod.title(), "total": j * h})\n    return hasil\n',
    alt2Note: 'Membaca dengan csv.reader dan tuple unpacking 8 kolom',
    wrong: 'import csv\n\ndef filter_penjualan_kota(nama_file, kota):\n    hasil = []\n    with open(nama_file, "r", encoding="utf-8", newline="") as f:\n        for row in csv.DictReader(f):\n            if not row:\n                continue\n            if (row.get("kota") or "").strip().title() != kota.strip().title():\n                continue\n            try:\n                qty = int((row.get("jumlah") or "").strip())\n                harga = int((row.get("harga_satuan") or "").replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if qty > 0 and harga > 0:\n                hasil.append({"transaksi_id": row["transaksi_id"].strip(), "produk": row["produk"].strip().title(), "total": qty * harga})\n    return hasil\n',
    wrongNote: 'Lupa melewati duplikat transaksi_id (Jakarta menghasilkan 8 item alih-alih 7)',
  },
  'py-m-08-03': {
    alt1: 'import csv\nimport json\n\nringkasan = {}\nseen = set()\nwith open("pelanggan.csv", "r", encoding="utf-8", newline="") as f:\n    for r in csv.DictReader(f):\n        if not r:\n            continue\n        pid = (r.get("pelanggan_id") or "").strip()\n        if not pid or pid in seen:\n            continue\n        seen.add(pid)\n        seg = (r.get("segmen") or "").strip().lower()\n        if seg in ("mahasiswa", "umum", "bisnis"):\n            ringkasan.setdefault(seg, []).append((r.get("nama") or "").strip())\n\nwith open("ringkasan_segmen.json", "w", encoding="utf-8") as f:\n    f.write(json.dumps(ringkasan, indent=2))\n\nwith open("log.txt", "a", encoding="utf-8") as f:\n    f.write("Ekspor segmen selesai\\n")\n\nwith open("log.txt", "r", encoding="utf-8") as f:\n    baris_log = [line.strip() for line in f if line.strip()]\n',
    alt1Note: 'Pakai .setdefault() dan json.dumps() + f.write()',
    alt2: 'import csv\nimport json\n\nringkasan = {"mahasiswa": [], "umum": [], "bisnis": []}\nids = set()\nwith open("pelanggan.csv", "r", encoding="utf-8", newline="") as f:\n    reader = csv.reader(f)\n    next(reader)\n    for row in reader:\n        if len(row) < 5:\n            continue\n        pid, nama, _, _, seg = [x.strip() for x in row]\n        seg_kecil = seg.lower()\n        if pid and pid not in ids and seg_kecil in ringkasan:\n            ids.add(pid)\n            ringkasan[seg_kecil].append(nama)\n\nwith open("ringkasan_segmen.json", "w", encoding="utf-8") as f:\n    json.dump(ringkasan, f)\n\nwith open("log.txt", "a", encoding="utf-8") as f:\n    f.write("OK\\n")\n\nbaris_log = []\nwith open("log.txt", "r", encoding="utf-8") as f:\n    for baris in f:\n        baris_log.append(baris.strip())\n',
    alt2Note: 'Membaca dengan csv.reader dan menampung di dict awal 3 segmen',
    wrong: 'import csv\nimport json\n\nringkasan = {}\nwith open("pelanggan.csv", "r", encoding="utf-8", newline="") as f:\n    for r in csv.DictReader(f):\n        if not r:\n            continue\n        seg = (r.get("segmen") or "").strip().lower()\n        if seg and seg != "n/a":\n            ringkasan.setdefault(seg, []).append((r.get("nama") or "").strip())\n\nwith open("ringkasan_segmen.json", "w", encoding="utf-8") as f:\n    json.dump(ringkasan, f, indent=2)\n\nwith open("log.txt", "a", encoding="utf-8") as f:\n    f.write("Selesai\\n")\n\nwith open("log.txt", "r", encoding="utf-8") as f:\n    baris_log = [line.strip() for line in f]\n',
    wrongNote: 'Lupa deduplikasi pelanggan_id sehingga Deni muncul dua kali di bisnis',
  },
  'py-m-08-04': {
    alt1: 'import csv\nimport json\n\nbersih = []\nseen = set()\nwith open("harga_saham.csv", encoding="utf-8", newline="") as f:\n    reader = csv.reader(f)\n    next(reader)\n    for col in reader:\n        if len(col) < 5:\n            continue\n        tgl, tkr = col[0].strip(), col[1].strip().upper()\n        if (tgl, tkr) in seen:\n            continue\n        try:\n            b, t, v = float(col[2].strip()), float(col[3].strip()), int(col[4].strip())\n        except ValueError:\n            continue\n        seen.add((tgl, tkr))\n        bersih.append({"tanggal": tgl, "ticker": tkr, "perubahan": round(t - b, 2), "volume": v})\n\nwith open("saham_bersih.csv", "w", encoding="utf-8", newline="") as f:\n    w = csv.writer(f)\n    w.writerows([["tanggal", "ticker", "perubahan", "volume"]] + [[x["tanggal"], x["ticker"], x["perubahan"], x["volume"]] for x in bersih])\n\nwith open("ringkasan_saham.json", "w", encoding="utf-8") as f:\n    f.write(json.dumps(bersih, indent=2))\n',
    alt1Note: 'Pakai csv.reader, writer.writerows(), dan json.dumps()',
    alt2: 'import csv\nimport json\n\nhasil = []\nunik = set()\nwith open("harga_saham.csv", "r", encoding="utf-8", newline="") as f:\n    for row in csv.DictReader(f):\n        if not row:\n            continue\n        tgl = (row.get("tanggal") or "").strip()\n        tkr = (row.get("ticker") or "").strip().upper()\n        try:\n            selisih = round(float(row["harga_tutup"].strip()) - float(row["harga_buka"].strip()), 2)\n            vol = int(row["volume"].strip())\n        except (ValueError, AttributeError):\n            continue\n        if tgl and tkr and (tgl, tkr) not in unik:\n            unik.add((tgl, tkr))\n            hasil.append({"tanggal": tgl, "ticker": tkr, "perubahan": selisih, "volume": vol})\n\nwith open("saham_bersih.csv", "w", encoding="utf-8", newline="") as f:\n    cw = csv.writer(f)\n    cw.writerow(["tanggal", "ticker", "perubahan", "volume"])\n    for h in hasil:\n        cw.writerow([h["tanggal"], h["ticker"], h["perubahan"], h["volume"]])\n\nwith open("ringkasan_saham.json", "w", encoding="utf-8") as f:\n    json.dump(hasil, f, indent=2)\n',
    alt2Note: 'Tangkap AttributeError selain ValueError saat validasi field',
    wrong: 'import csv\nimport json\n\ndata = []\nwith open("harga_saham.csv", "r", encoding="utf-8", newline="") as f:\n    for row in csv.DictReader(f):\n        if not row:\n            continue\n        try:\n            perubahan = round(float(row["harga_tutup"]) - float(row["harga_buka"]), 2)\n            vol = int(row["volume"])\n        except ValueError:\n            continue\n        data.append({"tanggal": row["tanggal"].strip(), "ticker": row["ticker"].strip().upper(), "perubahan": perubahan, "volume": vol})\n\nwith open("saham_bersih.csv", "w", encoding="utf-8", newline="") as f:\n    w = csv.writer(f)\n    w.writerow(["tanggal", "ticker", "perubahan", "volume"])\n    for x in data:\n        w.writerow([x["tanggal"], x["ticker"], x["perubahan"], x["volume"]])\n\nwith open("ringkasan_saham.json", "w", encoding="utf-8") as f:\n    json.dump(data, f)\n',
    wrongNote: 'Lupa deduplikasi (tanggal, ticker) sehingga jumlah baris 16 bukan 15',
  },
  'py-m-09-01': {
    alt1: 'from datetime import datetime\n\ndef parse_tanggal_fleksibel(teks):\n    bersih = teks.strip()\n    for pola in ["%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"]:\n        try:\n            return datetime.strptime(bersih, pola).strftime("%Y-%m-%d")\n        except ValueError:\n            pass\n    return None\n',
    alt1Note: 'Pakai list pola dan langsung return hasil strftime',
    alt2: 'import datetime\n\ndef parse_tanggal_fleksibel(teks):\n    s = teks.strip()\n    if "/" in s:\n        return datetime.datetime.strptime(s, "%Y/%m/%d").strftime("%Y-%m-%d")\n    try:\n        return datetime.datetime.strptime(s, "%Y-%m-%d").strftime("%Y-%m-%d")\n    except ValueError:\n        try:\n            return datetime.datetime.strptime(s, "%d-%m-%Y").strftime("%Y-%m-%d")\n        except ValueError:\n            return None\n',
    alt2Note: 'Memakai import datetime dan blok try/except bertingkat',
    wrong: 'from datetime import datetime\n\ndef parse_tanggal_fleksibel(teks):\n    try:\n        return datetime.strptime(teks.strip(), "%Y-%m-%d").strftime("%Y-%m-%d")\n    except ValueError:\n        return None\n',
    wrongNote: 'Hanya mendukung format %Y-%m-%d (gagal untuk 04-02-2025 dan 2025/02/12)',
  },
  'py-m-09-02': {
    alt1: 'from statistics import mean, median, stdev\n\ndef ringkasan_statistik(daftar_angka):\n    return {\n        "mean": round(mean(daftar_angka), 2),\n        "median": round(median(daftar_angka), 2),\n        "stdev": 0.0 if len(daftar_angka) < 2 else round(stdev(daftar_angka), 2),\n    }\n',
    alt1Note: 'Impor fungsi langsung dan ekspresi kondisional stdev',
    alt2: 'import statistics as st\n\ndef ringkasan_statistik(daftar_angka):\n    s = 0.0\n    if len(daftar_angka) > 1:\n        s = round(st.stdev(daftar_angka), 2)\n    return dict(mean=round(st.mean(daftar_angka), 2), median=round(st.median(daftar_angka), 2), stdev=s)\n',
    alt2Note: 'Alias modul statistics as st dan konstruktor dict()',
    wrong: 'import statistics\n\ndef ringkasan_statistik(daftar_angka):\n    return {\n        "mean": round(statistics.mean(daftar_angka), 2),\n        "median": round(statistics.median(daftar_angka), 2),\n        "stdev": round(statistics.stdev(daftar_angka), 2),\n    }\n',
    wrongNote: 'Lupa menjaga len < 2 sehingga ringkasan_statistik([50]) memicu StatisticsError',
  },
  'py-m-09-03': {
    alt1: 'import csv\nfrom collections import Counter, defaultdict\n\ndef analisis_penjualan_produk(nama_file):\n    counter = Counter()\n    omzet = defaultdict(int)\n    terlihat = set()\n    with open(nama_file, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            tid = (r.get("transaksi_id") or "").strip()\n            if not tid or tid in terlihat:\n                continue\n            terlihat.add(tid)\n            try:\n                q = int((r.get("jumlah") or "").strip())\n                h = int((r.get("harga_satuan") or "").replace("Rp", "").replace(".", "").replace(" ", ""))\n            except ValueError:\n                continue\n            if q > 0 and h > 0:\n                counter[(r.get("produk") or "").strip().title()] += q\n                omzet[(r.get("kategori") or "").strip().title()] += q * h\n    return {"top_produk": counter.most_common(2), "omzet_kategori": dict(omzet)}\n',
    alt1Note: 'Menghapus spasi dengan .replace() dan cek kondisi positif tergabung',
    alt2: 'import csv\nfrom collections import Counter, defaultdict\n\ndef analisis_penjualan_produk(nama_file):\n    unit = Counter()\n    omzet = defaultdict(lambda: 0)\n    ids = []\n    with open(nama_file, "r", encoding="utf-8", newline="") as berkas:\n        pembaca = csv.reader(berkas)\n        next(pembaca)\n        for sel in pembaca:\n            if len(sel) < 8:\n                continue\n            tid, _, _, prod, kat, jml_s, hrg_s, _ = [x.strip() for x in sel]\n            if not tid or tid in ids:\n                continue\n            ids.append(tid)\n            try:\n                j, h = int(jml_s), int(hrg_s.replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if j > 0 and h > 0:\n                unit.update({prod.title(): j})\n                omzet[kat.title()] += j * h\n    return {"top_produk": unit.most_common(2), "omzet_kategori": dict(omzet)}\n',
    alt2Note: 'Memakai csv.reader, Counter.update(), dan defaultdict(lambda: 0)',
    wrong: 'import csv\nfrom collections import Counter, defaultdict\n\ndef analisis_penjualan_produk(nama_file):\n    unit = Counter()\n    omzet = defaultdict(int)\n    with open(nama_file, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            try:\n                j = int(r["jumlah"])\n                h = int(r["harga_satuan"].replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if j > 0 and h > 0:\n                unit[r["produk"].strip().title()] += j\n                omzet[r["kategori"].strip().title()] += j * h\n    return {"top_produk": unit.most_common(2), "omzet_kategori": dict(omzet)}\n',
    wrongNote: 'Lupa deduplikasi transaksi_id (Notebook menjadi 22 bukan 18 dan Alat Tulis 862000)',
  },
  'py-m-10-01': {
    alt1: 'class Mahasiswa:\n    def __init__(self, nama, nilai):\n        self.nama = nama\n        self.nilai = nilai\n\n    def is_lulus(self):\n        if self.nilai >= 70:\n            return True\n        return False\n\nm1 = Mahasiswa(nama="Alya", nilai=88)\nm2 = Mahasiswa(nama="Citra", nilai=64)\n',
    alt1Note: 'Method is_lulus dengan if/return eksplisit dan keyword arguments',
    alt2: 'class Mahasiswa:\n    def __init__(self, nama: str, nilai: int) -> None:\n        self.nama = nama\n        self.nilai = nilai\n\n    def is_lulus(self) -> bool:\n        return not (self.nilai < 70)\n\nm1 = Mahasiswa("Alya", 88)\nm2 = Mahasiswa("Citra", 64)\n',
    alt2Note: 'Type hints di method __init__/is_lulus dan negasi < 70',
    wrong: 'class Mahasiswa:\n    def __init__(self, nama, nilai):\n        self.nama = nama\n        self.nilai = nilai\n\n    def is_lulus(self):\n        return self.nilai > 70\n\nm1 = Mahasiswa("Alya", 88)\nm2 = Mahasiswa("Citra", 64)\n',
    wrongNote: 'Operator > 70 menolak nilai batas tepat 70',
  },
  'py-m-10-02': {
    alt1: 'from dataclasses import dataclass\n\n@dataclass\nclass Transaksi:\n    produk: str\n    jumlah: int\n    harga_satuan: int\n\n    def total(self):\n        return self.harga_satuan * self.jumlah\n',
    alt1Note: 'Tanpa return annotation pada method total()',
    alt2: 'import dataclasses\n\n@dataclasses.dataclass\nclass Transaksi:\n    produk: str\n    jumlah: int\n    harga_satuan: int\n\n    def total(self) -> int:\n        hasil = self.jumlah * self.harga_satuan\n        return hasil\n',
    alt2Note: 'Memakai @dataclasses.dataclass lengkap',
    wrong: 'class Transaksi:\n    def __init__(self, produk, jumlah, harga_satuan):\n        self.produk = produk\n        self.jumlah = jumlah\n        self.harga_satuan = harga_satuan\n\n    def total(self):\n        return self.jumlah * self.harga_satuan\n',
    wrongNote: 'Class biasa tanpa dekorator @dataclass gagal di is_dataclass dan ==',
  },
  'py-m-10-03': {
    alt1: 'import csv\nfrom dataclasses import dataclass\n\n@dataclass\nclass BarisSaham:\n    tanggal: str\n    ticker: str\n    buka: float\n    tutup: float\n    volume: int\n\n    def selisih(self) -> float:\n        return round(self.tutup - self.buka, 2)\n\ndef muat_saham(nama_file):\n    daftar = []\n    unik = set()\n    with open(nama_file, encoding="utf-8", newline="") as f:\n        reader = csv.reader(f)\n        next(reader)\n        for col in reader:\n            if len(col) < 5:\n                continue\n            tgl, tkr = col[0].strip(), col[1].strip().upper()\n            if (tgl, tkr) in unik:\n                continue\n            try:\n                b, t, v = float(col[2]), float(col[3]), int(col[4])\n            except ValueError:\n                continue\n            unik.add((tgl, tkr))\n            daftar.append(BarisSaham(tgl, tkr, b, t, v))\n    return daftar\n',
    alt1Note: 'Memuat data memakai csv.reader alih-alih DictReader',
    alt2: 'import csv\nfrom dataclasses import dataclass\n\n@dataclass\nclass BarisSaham:\n    tanggal: str\n    ticker: str\n    buka: float\n    tutup: float\n    volume: int\n\n    def selisih(self) -> float:\n        return round(-self.buka + self.tutup, 2)\n\ndef muat_saham(nama_file):\n    hasil = []\n    tercatat = []\n    with open(nama_file, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            tgl = (r.get("tanggal") or "").strip()\n            tkr = (r.get("ticker") or "").strip().upper()\n            if not tgl or not tkr or (tgl, tkr) in tercatat:\n                continue\n            try:\n                obj = BarisSaham(\n                    tanggal=tgl,\n                    ticker=tkr,\n                    buka=float(r["harga_buka"]),\n                    tutup=float(r["harga_tutup"]),\n                    volume=int(r["volume"]),\n                )\n            except ValueError:\n                continue\n            tercatat.append((tgl, tkr))\n            hasil.append(obj)\n    return hasil\n',
    alt2Note: 'Instansiasi BarisSaham dengan keyword arguments di dalam blok try',
    wrong: 'import csv\nfrom dataclasses import dataclass\n\n@dataclass\nclass BarisSaham:\n    tanggal: str\n    ticker: str\n    buka: float\n    tutup: float\n    volume: int\n\n    def selisih(self) -> float:\n        return round(self.tutup - self.buka, 2)\n\ndef muat_saham(nama_file):\n    hasil = []\n    with open(nama_file, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            try:\n                hasil.append(BarisSaham(r["tanggal"].strip(), r["ticker"].strip().upper(), float(r["harga_buka"]), float(r["harga_tutup"]), int(r["volume"])))\n            except ValueError:\n                continue\n    return hasil\n',
    wrongNote: 'Lupa deduplikasi (tanggal, ticker) sehingga jumlah 16 alih-alih 15',
  },
  'py-m-11-01': {
    alt1: 'import re\n\ndef ekstrak_angka(teks):\n    hasil = re.sub(r"\\D", "", teks)\n    return int(hasil) if hasil else None\n',
    alt1Note: 'Pakai re.sub(r"\\D", "", teks) untuk menyisakan digit saja',
    alt2: 'import re\n\ndef ekstrak_angka(teks):\n    digit = re.findall(r"[0-9]+", teks)\n    return None if len(digit) == 0 else int("".join(digit))\n',
    alt2Note: 'Kelas karakter [0-9]+ dengan ternary',
    wrong: 'import re\n\ndef ekstrak_angka(teks):\n    bagian = re.findall(r"\\d+", teks)\n    return int("".join(bagian))\n',
    wrongNote: 'Tidak mengecek list kosong sehingga input "Gratis" memicu ValueError',
  },
  'py-m-11-02': {
    alt1: 'import re\n\ndef rapikan_spasi(teks):\n    bersih = re.sub(r"[ \\t\\n\\r]+", " ", teks)\n    return bersih.strip()\n',
    alt1Note: 'Kelas whitespace eksplisit lalu .strip() di akhir',
    alt2: 'import re\n\ndef rapikan_spasi(teks):\n    tanpa_tepi = re.sub(r"^\\s+|\\s+$", "", teks)\n    return re.sub(r"\\s+", " ", tanpa_tepi)\n',
    alt2Note: 'Memangkas tepi dengan anchor regex ^ dan $ lalu menormalkan spasi tengah',
    wrong: 'import re\n\ndef rapikan_spasi(teks):\n    return re.sub(r"\\s+", " ", teks)\n',
    wrongNote: 'Lupa .strip() sehingga menyisakan spasi di awal/akhir hasil',
  },
  'py-m-11-03': {
    alt1: 'import re\n\ndef ekstrak_kode_transaksi(teks):\n    hasil = re.search(r"TRX-([0-9]{4})-([A-Z]+)", teks)\n    if hasil is not None:\n        return hasil.groups()\n    return None\n',
    alt1Note: 'Memakai [0-9]{4} dan .groups() setelah cek is not None',
    alt2: 'import re\n\ndef ekstrak_kode_transaksi(teks):\n    pola = re.compile(r"TRX-(\\d{4})-([A-Z]+)")\n    m = pola.search(teks)\n    return (m.group(1), m.group(2)) if m else None\n',
    alt2Note: 'Memakai re.compile() dan ekspresi kondisional',
    wrong: 'import re\n\ndef ekstrak_kode_transaksi(teks):\n    cocok = re.match(r"TRX-(\\d{4})-([A-Z]+)", teks)\n    return None if cocok is None else (cocok.group(1), cocok.group(2))\n',
    wrongNote: 'Memakai re.match() yang gagal ketika kode TRX-... tidak berada di awal string',
  },
  'py-m-12-01': {
    alt1: 'from datetime import datetime\n\ndef bersihkan_baris(baris):\n    tid = (baris.get("transaksi_id") or "").strip()\n    pid = (baris.get("pelanggan_id") or "").strip()\n    produk = (baris.get("produk") or "").strip().title()\n    kategori = (baris.get("kategori") or "").strip().title()\n    kota = (baris.get("kota") or "").strip().title()\n    if not all([tid, pid, produk, kategori, kota]):\n        raise ValueError("Kosong")\n    tgl = None\n    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):\n        try:\n            tgl = datetime.strptime((baris.get("tanggal") or "").strip(), fmt).strftime("%Y-%m-%d")\n            break\n        except ValueError:\n            pass\n    if not tgl:\n        raise ValueError("Tanggal salah")\n    jml = int((baris.get("jumlah") or "").strip())\n    hrg = int((baris.get("harga_satuan") or "").replace("Rp", "").replace(".", "").replace(" ", ""))\n    if jml <= 0 or hrg <= 0:\n        raise ValueError("Non-positif")\n    return {"transaksi_id": tid, "tanggal": tgl, "pelanggan_id": pid, "produk": produk, "kategori": kategori, "jumlah": jml, "harga_satuan": hrg, "kota": kota, "omzet": jml * hrg}\n',
    alt1Note: 'Pakai all([...]) untuk validasi kolom teks wajib dan .replace() spasi',
    alt2: 'from datetime import datetime\n\ndef bersihkan_baris(baris):\n    wajib = {k: (baris.get(k) or "").strip() for k in ("transaksi_id", "pelanggan_id", "produk", "kategori", "kota", "tanggal", "jumlah", "harga_satuan")}\n    if any(not v for v in wajib.values()):\n        raise ValueError("Kolom kosong")\n    tgl_ok = ""\n    for f in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):\n        try:\n            tgl_ok = datetime.strptime(wajib["tanggal"], f).strftime("%Y-%m-%d")\n            break\n        except ValueError:\n            continue\n    if not tgl_ok:\n        raise ValueError("Tanggal invalid")\n    q = int(wajib["jumlah"])\n    p = int(wajib["harga_satuan"].replace("Rp", "").replace(".", "").strip())\n    if q <= 0 or p <= 0:\n        raise ValueError("Angka invalid")\n    return {"transaksi_id": wajib["transaksi_id"], "tanggal": tgl_ok, "pelanggan_id": wajib["pelanggan_id"], "produk": wajib["produk"].title(), "kategori": wajib["kategori"].title(), "jumlah": q, "harga_satuan": p, "kota": wajib["kota"].title(), "omzet": q * p}\n',
    alt2Note: 'Dict comprehension pembersihan awal sebelum parsing tanggal dan angka',
    wrong: 'from datetime import datetime\n\ndef bersihkan_baris(baris):\n    tgl = datetime.strptime(baris["tanggal"].strip(), "%Y-%m-%d").strftime("%Y-%m-%d")\n    q = int(baris["jumlah"])\n    p = int(baris["harga_satuan"].replace("Rp", "").replace(".", "").strip())\n    return {"transaksi_id": baris["transaksi_id"], "tanggal": tgl, "pelanggan_id": baris["pelanggan_id"], "produk": baris["produk"].strip().title(), "kategori": baris["kategori"].strip().title(), "jumlah": q, "harga_satuan": p, "kota": baris["kota"].strip().title(), "omzet": q * p}\n',
    wrongNote: 'Tidak mengecek jumlah <= 0 dan hanya mendukung satu format tanggal',
  },
  'py-m-12-02': {
    alt1: 'import csv\n\ndef muat_peta_pelanggan(csv_pelanggan):\n    peta = {}\n    with open(csv_pelanggan, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            pid = (r.get("pelanggan_id") or "").strip()\n            if pid and pid not in peta:\n                seg = (r.get("segmen") or "").strip().lower()\n                peta[pid] = {"nama": (r.get("nama") or "").strip(), "segmen": "tidak_diketahui" if seg in ("", "n/a") else seg}\n    return peta\n\ndef agregasi_per_kota(daftar_bersih, peta_pelanggan):\n    hasil = {}\n    for d in daftar_bersih:\n        k = d["kota"]\n        if k not in hasil:\n            hasil[k] = {"total_omzet": 0, "jumlah_transaksi": 0, "total_unit": 0, "pelanggan_aktif": []}\n        hasil[k]["total_omzet"] += d["omzet"]\n        hasil[k]["jumlah_transaksi"] += 1\n        hasil[k]["total_unit"] += d["jumlah"]\n        nama = peta_pelanggan.get(d["pelanggan_id"], {}).get("nama")\n        if nama and nama not in hasil[k]["pelanggan_aktif"]:\n            hasil[k]["pelanggan_aktif"].append(nama)\n            hasil[k]["pelanggan_aktif"].sort()\n    return hasil\n',
    alt1Note: 'Tanpa defaultdict, membangun list pelanggan_aktif unik terurut langsung',
    alt2: 'import csv\nfrom collections import defaultdict\n\ndef muat_peta_pelanggan(csv_pelanggan):\n    peta = {}\n    with open(csv_pelanggan, "r", encoding="utf-8", newline="") as f:\n        rd = csv.reader(f)\n        next(rd)\n        for row in rd:\n            if len(row) < 5:\n                continue\n            pid, nama, _, _, seg = [x.strip() for x in row]\n            if pid and pid not in peta:\n                s_low = seg.lower()\n                peta[pid] = {"nama": nama, "segmen": s_low if s_low and s_low != "n/a" else "tidak_diketahui"}\n    return peta\n\ndef agregasi_per_kota(daftar_bersih, peta_pelanggan):\n    omzet = defaultdict(int)\n    trx = defaultdict(int)\n    unit = defaultdict(int)\n    nama_kota = defaultdict(set)\n    for row in daftar_bersih:\n        k = row["kota"]\n        omzet[k] += row["omzet"]\n        trx[k] += 1\n        unit[k] += row["jumlah"]\n        if row["pelanggan_id"] in peta_pelanggan:\n            nama_kota[k].add(peta_pelanggan[row["pelanggan_id"]]["nama"])\n    return {k: {"total_omzet": omzet[k], "jumlah_transaksi": trx[k], "total_unit": unit[k], "pelanggan_aktif": sorted(nama_kota[k])} for k in omzet}\n',
    alt2Note: 'Memakai csv.reader untuk pelanggan dan defaultdict terpisah per metrik',
    wrong: 'import csv\n\ndef muat_peta_pelanggan(csv_pelanggan):\n    peta = {}\n    with open(csv_pelanggan, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            pid = (r.get("pelanggan_id") or "").strip()\n            if pid:\n                peta[pid] = {"nama": r["nama"].strip(), "segmen": r["segmen"].strip().lower()}\n    return peta\n\ndef agregasi_per_kota(daftar_bersih, peta_pelanggan):\n    return {}\n',
    wrongNote: 'Tidak menormalkan segmen "n/a" menjadi "tidak_diketahui" dan mengembalikan agregasi kosong',
  },
  'py-m-12-03': {
    alt1: 'import csv\nimport json\nfrom datetime import datetime\n\ndef bersihkan_baris(baris):\n    tid = (baris.get("transaksi_id") or "").strip()\n    pid = (baris.get("pelanggan_id") or "").strip()\n    produk = (baris.get("produk") or "").strip().title()\n    kategori = (baris.get("kategori") or "").strip().title()\n    kota = (baris.get("kota") or "").strip().title()\n    if not tid or not pid or not produk or not kategori or not kota:\n        raise ValueError("Kosong")\n    tgl = None\n    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):\n        try:\n            tgl = datetime.strptime((baris.get("tanggal") or "").strip(), fmt).strftime("%Y-%m-%d")\n            break\n        except ValueError:\n            pass\n    if tgl is None:\n        raise ValueError("Tanggal salah")\n    jml = int((baris.get("jumlah") or "").strip())\n    hrg = int((baris.get("harga_satuan") or "").replace("Rp", "").replace(".", "").strip())\n    if jml <= 0 or hrg <= 0:\n        raise ValueError("Non-positif")\n    return {"transaksi_id": tid, "tanggal": tgl, "pelanggan_id": pid, "produk": produk, "kategori": kategori, "jumlah": jml, "harga_satuan": hrg, "kota": kota, "omzet": jml * hrg}\n\ndef jalankan_pipeline(csv_penjualan, csv_pelanggan, json_keluar):\n    peta = {}\n    with open(csv_pelanggan, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            pid = (r.get("pelanggan_id") or "").strip()\n            if pid and pid not in peta:\n                peta[pid] = (r.get("nama") or "").strip()\n    bersih, seen, skip = [], set(), 0\n    with open(csv_penjualan, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            tid = (r.get("transaksi_id") or "").strip()\n            if not tid or tid in seen:\n                skip += 1\n                continue\n            seen.add(tid)\n            try:\n                bersih.append(bersihkan_baris(r))\n            except ValueError:\n                skip += 1\n    kota_map = {}\n    for d in bersih:\n        k = d["kota"]\n        b = kota_map.setdefault(k, {"total_omzet": 0, "jumlah_transaksi": 0, "total_unit": 0, "pelanggan_aktif": []})\n        b["total_omzet"] += d["omzet"]\n        b["jumlah_transaksi"] += 1\n        b["total_unit"] += d["jumlah"]\n        nm = peta.get(d["pelanggan_id"])\n        if nm and nm not in b["pelanggan_aktif"]:\n            b["pelanggan_aktif"].append(nm)\n            b["pelanggan_aktif"].sort()\n    laporan = {"ringkasan_kota": kota_map, "baris_valid": len(bersih), "baris_dilewati": skip}\n    with open(json_keluar, "w", encoding="utf-8") as f:\n        f.write(json.dumps(laporan, indent=2))\n    return laporan\n',
    alt1Note: 'Menyatukan logika di dalam jalankan_pipeline + setdefault + json.dumps()',
    alt2: 'import csv\nimport json\nfrom collections import defaultdict\nfrom datetime import datetime\n\ndef jalankan_pipeline(csv_penjualan, csv_pelanggan, json_keluar):\n    pel = {}\n    with open(csv_pelanggan, "r", encoding="utf-8", newline="") as fp:\n        rd = csv.reader(fp)\n        next(rd)\n        for col in rd:\n            if len(col) >= 2 and col[0].strip() and col[0].strip() not in pel:\n                pel[col[0].strip()] = col[1].strip()\n    ringkas = defaultdict(lambda: {"total_omzet": 0, "jumlah_transaksi": 0, "total_unit": 0, "names": set()})\n    valid, skip, seen = 0, 0, set()\n    with open(csv_penjualan, "r", encoding="utf-8", newline="") as fj:\n        for row in csv.DictReader(fj):\n            tid = (row.get("transaksi_id") or "").strip()\n            if not tid or tid in seen:\n                skip += 1\n                continue\n            seen.add(tid)\n            tgl_ok = False\n            for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):\n                try:\n                    datetime.strptime((row.get("tanggal") or "").strip(), fmt)\n                    tgl_ok = True\n                    break\n                except ValueError:\n                    pass\n            try:\n                q = int((row.get("jumlah") or "").strip())\n                h = int((row.get("harga_satuan") or "").replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                skip += 1\n                continue\n            if not tgl_ok or q <= 0 or h <= 0:\n                skip += 1\n                continue\n            valid += 1\n            k = (row.get("kota") or "").strip().title()\n            ringkas[k]["total_omzet"] += q * h\n            ringkas[k]["jumlah_transaksi"] += 1\n            ringkas[k]["total_unit"] += q\n            if (row.get("pelanggan_id") or "").strip() in pel:\n                ringkas[k]["names"].add(pel[row["pelanggan_id"].strip()])\n    out = {"ringkasan_kota": {k: {"total_omzet": v["total_omzet"], "jumlah_transaksi": v["jumlah_transaksi"], "total_unit": v["total_unit"], "pelanggan_aktif": sorted(v["names"])} for k, v in ringkas.items()}, "baris_valid": valid, "baris_dilewati": skip}\n    with open(json_keluar, "w", encoding="utf-8") as fo:\n        json.dump(out, fo, indent=2)\n    return out\n',
    alt2Note: 'Implementasi inline dengan csv.reader untuk pelanggan dan defaultdict untuk agregasi',
    wrong: 'import csv\nimport json\n\ndef jalankan_pipeline(csv_penjualan, csv_pelanggan, json_keluar):\n    skip = 0\n    bersih = []\n    with open(csv_penjualan, encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            try:\n                q = int(r["jumlah"])\n                h = int(r["harga_satuan"].replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                skip += 1\n                continue\n            if q <= 0 or h <= 0:\n                skip += 1\n                continue\n            bersih.append(r)\n    laporan = {"ringkasan_kota": {}, "baris_valid": len(bersih), "baris_dilewati": skip}\n    with open(json_keluar, "w", encoding="utf-8") as f:\n        json.dump(laporan, f)\n    return laporan\n',
    wrongNote: 'Lupa deduplikasi transaksi_id (baris_valid=20 bukan 19) dan ringkasan_kota kosong',
  },

  // === OOP & STRUKTUR DATA ===
  'py-oop-01-01': {
    alt1: 'class ProdukInventaris:\n    def __init__(self, nama, stok):\n        self.nama = nama\n        if stok < 0:\n            raise ValueError("Negatif")\n        self._stok = stok\n\n    @property\n    def stok(self):\n        return self._stok\n\n    @stok.setter\n    def stok(self, val):\n        if val < 0:\n            raise ValueError("Negatif")\n        self._stok = val\n\n    @property\n    def status(self):\n        if self._stok == 0:\n            return "Habis"\n        return "Tersedia"\n',
    alt1Note: 'Validasi eksplisit di __init__ dan if/return pada status',
    alt2: 'class ProdukInventaris:\n    def __init__(self, nama, stok):\n        self.nama = nama\n        self.stok = stok\n\n    @property\n    def stok(self):\n        return self._stok\n\n    @stok.setter\n    def stok(self, val):\n        if not (val >= 0):\n            raise ValueError("Harus >= 0")\n        self._stok = val\n\n    @property\n    def status(self):\n        return "Tersedia" if self.stok > 0 else "Habis"\n',
    alt2Note: 'Membaca self.stok > 0 di properti status',
    wrong: 'class ProdukInventaris:\n    def __init__(self, nama, stok):\n        self.nama = nama\n        self._stok = stok\n\n    @property\n    def stok(self):\n        return self._stok\n\n    @stok.setter\n    def stok(self, nilai):\n        self._stok = nilai\n\n    @property\n    def status(self):\n        return "Habis" if self._stok == 0 else "Tersedia"\n',
    wrongNote: 'Lupa menolak nilai negatif (< 0) dengan raise ValueError',
  },
  'py-oop-01-02': {
    alt1: 'class RentangNilai:\n    def __init__(self, nama, nilai):\n        self.nama = nama\n        self.nilai = nilai\n\n    @property\n    def nilai(self):\n        return self._nilai\n\n    @nilai.setter\n    def nilai(self, v):\n        if type(v) not in (int, float) or v < 0 or v > 100:\n            raise ValueError("Invalid")\n        self._nilai = v\n\n    @property\n    def predikat(self):\n        n = self._nilai\n        return "A" if n >= 85 else "B" if n >= 70 else "C" if n >= 55 else "D"\n',
    alt1Note: 'Pakai type(v) not in (int, float) dan ekspresi ternary bertingkat',
    alt2: 'class RentangNilai:\n    def __init__(self, nama, nilai):\n        self.nama = nama\n        self.nilai = nilai\n\n    @property\n    def nilai(self):\n        return self._nilai\n\n    @nilai.setter\n    def nilai(self, v):\n        if isinstance(v, bool) or not isinstance(v, (int, float)):\n            raise ValueError("Bukan angka")\n        if not (0 <= v <= 100):\n            raise ValueError("Di luar rentang")\n        self._nilai = float(v)\n\n    @property\n    def predikat(self):\n        for batas, huruf in ((85, "A"), (70, "B"), (55, "C")):\n            if self._nilai >= batas:\n                return huruf\n        return "D"\n',
    alt2Note: 'Iterasi tabel ambang predikat',
    wrong: 'class RentangNilai:\n    def __init__(self, nama, nilai):\n        self.nama = nama\n        self.nilai = nilai\n\n    @property\n    def nilai(self):\n        return self._nilai\n\n    @nilai.setter\n    def nilai(self, v):\n        if not isinstance(v, (int, float)) or not (0 <= v <= 100):\n            raise ValueError("Invalid")\n        self._nilai = v\n\n    @property\n    def predikat(self):\n        return "A" if self._nilai >= 85 else "B" if self._nilai >= 70 else "C" if self._nilai >= 55 else "D"\n',
    wrongNote: 'Lupa menolak bool sehingga RentangNilai("Citra", True) lolos sebagai 1',
  },
  'py-oop-01-03': {
    alt1: 'class DompetTransaksi:\n    def __init__(self, pemilik, saldo_awal=0):\n        if saldo_awal < 0:\n            raise ValueError("Negatif")\n        self.pemilik = pemilik\n        self._saldo = saldo_awal\n\n    @property\n    def saldo(self):\n        return self._saldo\n\n    def setor(self, jumlah):\n        if jumlah <= 0:\n            raise ValueError("Harus > 0")\n        self._saldo += jumlah\n        return self.saldo\n\n    def tarik(self, jumlah):\n        if jumlah <= 0:\n            raise ValueError("Harus > 0")\n        if jumlah > self._saldo:\n            raise ValueError("Kurang")\n        self._saldo -= jumlah\n        return self.saldo\n',
    alt1Note: 'Memisahkan validasi tarik <= 0 dan > _saldo',
    alt2: 'class DompetTransaksi:\n    def __init__(self, pemilik, saldo_awal=0):\n        if not (saldo_awal >= 0):\n            raise ValueError("Negatif")\n        self.pemilik = pemilik\n        self._saldo = saldo_awal\n\n    saldo = property(lambda self: self._saldo)\n\n    def setor(self, jumlah):\n        if not (jumlah > 0):\n            raise ValueError("Salah")\n        self._saldo = self._saldo + jumlah\n        return self._saldo\n\n    def tarik(self, jumlah):\n        if not (0 < jumlah <= self._saldo):\n            raise ValueError("Salah")\n        self._saldo = self._saldo - jumlah\n        return self._saldo\n',
    alt2Note: 'Memakai property() fungsional dan rentang 0 < jumlah <= _saldo',
    wrong: 'class DompetTransaksi:\n    def __init__(self, pemilik, saldo_awal=0):\n        if saldo_awal < 0:\n            raise ValueError("Negatif")\n        self.pemilik = pemilik\n        self.saldo = saldo_awal\n\n    def setor(self, jumlah):\n        if jumlah <= 0:\n            raise ValueError("Harus > 0")\n        self.saldo += jumlah\n        return self.saldo\n\n    def tarik(self, jumlah):\n        if jumlah <= 0 or jumlah > self.saldo:\n            raise ValueError("Invalid")\n        self.saldo -= jumlah\n        return self.saldo\n',
    wrongNote: 'Membuat saldo sebagai atribut publik biasa sehingga d.saldo = 999 tidak melempar AttributeError',
  },
  'py-oop-02-01': {
    alt1: 'class EntitasData:\n    def __init__(self, nama, aktif=True):\n        self.nama = nama\n        self.aktif = aktif\n\n    def ringkas(self):\n        return self.nama + " (aktif=" + str(self.aktif) + ")"\n\nclass PelangganVIP(EntitasData):\n    def __init__(self, nama, diskon_persen, aktif=True):\n        super().__init__(nama=nama, aktif=aktif)\n        self.diskon_persen = diskon_persen\n\n    def ringkas(self):\n        dasar = super().ringkas()\n        return dasar + f" [VIP {self.diskon_persen}%]"\n',
    alt1Note: 'Memanggil super().__init__ dengan keyword arguments',
    alt2: 'class EntitasData:\n    def __init__(self, nama, aktif=True):\n        self.nama = nama\n        self.aktif = aktif\n\n    def ringkas(self):\n        return f"{self.nama} (aktif={self.aktif})"\n\nclass PelangganVIP(EntitasData):\n    def __init__(self, nama, diskon_persen, aktif=True):\n        EntitasData.__init__(self, nama, aktif)\n        self.diskon_persen = diskon_persen\n\n    def ringkas(self):\n        return f"{EntitasData.ringkas(self)} [VIP {self.diskon_persen}%]"\n',
    alt2Note: 'Memanggil method induk secara eksplisit lewat nama class induk',
    wrong: 'class EntitasData:\n    def __init__(self, nama, aktif=True):\n        self.nama = nama\n        self.aktif = aktif\n\n    def ringkas(self):\n        return f"{self.nama} (aktif={self.aktif})"\n\nclass PelangganVIP(EntitasData):\n    def __init__(self, nama, diskon_persen, aktif=True):\n        self.diskon_persen = diskon_persen\n\n    def ringkas(self):\n        return f"{self.nama} (aktif={self.aktif}) [VIP {self.diskon_persen}%]"\n',
    wrongNote: 'Lupa memanggil super().__init__(nama, aktif) sehingga self.nama tidak ada (AttributeError)',
  },
  'py-oop-02-02': {
    alt1: 'class AkunPengguna:\n    def __init__(self, username):\n        self.username = username\n\n    def hak_akses(self):\n        return ["baca"]\n\nclass AdminSistem(AkunPengguna):\n    def hak_akses(self):\n        daftar = list(super().hak_akses())\n        daftar.extend(["tulis", "hapus"])\n        return daftar\n',
    alt1Note: 'Membuat salinan list dengan .extend()',
    alt2: 'class AkunPengguna:\n    def __init__(self, username):\n        self.username = username\n\n    def hak_akses(self):\n        return ["baca"]\n\nclass AdminSistem(AkunPengguna):\n    def hak_akses(self):\n        return [*super().hak_akses(), "tulis", "hapus"]\n',
    alt2Note: 'Menggunakan list unpacking [*super().hak_akses(), ...]',
    wrong: 'class AkunPengguna:\n    def __init__(self, username):\n        self.username = username\n\n    def hak_akses(self):\n        return ["baca"]\n\nclass AdminSistem(AkunPengguna):\n    def hak_akses(self):\n        return ["tulis", "hapus"]\n',
    wrongNote: 'Lupa memanggil super().hak_akses() sehingga izin "baca" hilang',
  },
  'py-oop-02-03': {
    alt1: 'class Tagihan:\n    def __init__(self, id_tagihan, nominal):\n        self.id_tagihan = id_tagihan\n        self.nominal = nominal\n\n    def total_akhir(self):\n        return round(float(self.nominal), 2)\n\nclass TagihanPajak(Tagihan):\n    def __init__(self, id_tagihan, nominal, pajak_persen=11):\n        super().__init__(id_tagihan, nominal)\n        self.pajak_persen = pajak_persen\n\n    def total_akhir(self):\n        return round(self.nominal + self.nominal * self.pajak_persen / 100, 2)\n\nclass TagihanDiskon(Tagihan):\n    def __init__(self, id_tagihan, nominal, potongan):\n        super().__init__(id_tagihan, nominal)\n        self.potongan = potongan\n\n    def total_akhir(self):\n        sisa = float(self.nominal - self.potongan)\n        return round(sisa if sisa > 0 else 0.0, 2)\n',
    alt1Note: 'Menghitung pajak dan batas minimal 0 dengan ekspresi kondisional',
    alt2: 'class Tagihan:\n    def __init__(self, id_tagihan, nominal):\n        self.id_tagihan = id_tagihan\n        self.nominal = nominal\n\n    def total_akhir(self):\n        return float(round(self.nominal, 2))\n\nclass TagihanPajak(Tagihan):\n    def __init__(self, id_tagihan, nominal, pajak_persen=11):\n        super().__init__(id_tagihan, nominal)\n        self.pajak_persen = pajak_persen\n\n    def total_akhir(self):\n        return round(super().total_akhir() * (100 + self.pajak_persen) / 100, 2)\n\nclass TagihanDiskon(Tagihan):\n    def __init__(self, id_tagihan, nominal, potongan):\n        super().__init__(id_tagihan, nominal)\n        self.potongan = potongan\n\n    def total_akhir(self):\n        hasil = super().total_akhir() - self.potongan\n        return round(0.0 if hasil < 0 else hasil, 2)\n',
    alt2Note: 'Memakai super().total_akhir() di kedua subclass',
    wrong: 'class Tagihan:\n    def __init__(self, id_tagihan, nominal):\n        self.id_tagihan = id_tagihan\n        self.nominal = nominal\n\n    def total_akhir(self):\n        return round(float(self.nominal), 2)\n\nclass TagihanPajak(Tagihan):\n    def __init__(self, id_tagihan, nominal, pajak_persen=11):\n        super().__init__(id_tagihan, nominal)\n        self.pajak_persen = pajak_persen\n\n    def total_akhir(self):\n        return round(self.nominal * (1 + self.pajak_persen / 100), 2)\n\nclass TagihanDiskon(Tagihan):\n    def __init__(self, id_tagihan, nominal, potongan):\n        super().__init__(id_tagihan, nominal)\n        self.potongan = potongan\n\n    def total_akhir(self):\n        return round(float(self.nominal - self.potongan), 2)\n',
    wrongNote: 'TagihanDiskon lupa membatasi minimal 0.0 sehingga nominal 20000 - potongan 30000 menjadi -10000.0',
  },
  'py-oop-03-01': {
    alt1: 'class FormatterTeks:\n    def format(self, baris):\n        return baris["nama"] + ": " + str(baris["nilai"])\n\nclass FormatterRingkas:\n    def format(self, baris):\n        return baris["nama"] + "(" + str(baris["nilai"]) + ")"\n\ndef cetak_semua(formatter, daftar_baris):\n    print("\\n".join(formatter.format(b) for b in daftar_baris))\n\ndata = [{"nama": "Alya", "nilai": 88}, {"nama": "Bima", "nilai": 72}]\ncetak_semua(FormatterTeks(), data)\ncetak_semua(FormatterRingkas(), data)\n',
    alt1Note: 'Konkatenasi string + cetak via join newline',
    alt2: 'class FormatterTeks:\n    def format(self, baris):\n        return "{nama}: {nilai}".format(**baris)\n\nclass FormatterRingkas:\n    def format(self, baris):\n        return "{nama}({nilai})".format(**baris)\n\ndef cetak_semua(formatter, daftar_baris):\n    for idx in range(len(daftar_baris)):\n        print(formatter.format(daftar_baris[idx]))\n\ndata = [{"nama": "Alya", "nilai": 88}, {"nama": "Bima", "nilai": 72}]\nfor f in [FormatterTeks(), FormatterRingkas()]:\n    cetak_semua(f, data)\n',
    alt2Note: 'Memakai str.format(**baris) dan memanggil dalam loop polimorfik',
    wrong: 'class FormatterTeks:\n    def format(self, baris):\n        return f"{baris[\'nama\']}: {baris[\'nilai\']}"\n\nclass FormatterRingkas:\n    def format(self, baris):\n        return f"{baris[\'nama\']} - {baris[\'nilai\']}"\n\ndef cetak_semua(formatter, daftar_baris):\n    for baris in daftar_baris:\n        print(formatter.format(baris))\n\ndata = [{"nama": "Alya", "nilai": 88}, {"nama": "Bima", "nilai": 72}]\ncetak_semua(FormatterTeks(), data)\ncetak_semua(FormatterRingkas(), data)\n',
    wrongNote: 'Format FormatterRingkas salah memakai tanda hubung alih-alih tanda kurung',
  },
  'py-oop-03-02': {
    alt1: 'class PenilaiRisiko:\n    def hitung(self, transaksi):\n        raise NotImplementedError\n\nclass PenilaiNominal(PenilaiRisiko):\n    def hitung(self, transaksi):\n        return int(transaksi["nominal"] // 100000)\n\nclass PenilaiKotaLuar(PenilaiRisiko):\n    def __init__(self, kota_asal):\n        self.kota_asal = kota_asal\n\n    def hitung(self, transaksi):\n        if transaksi["kota"] == self.kota_asal:\n            return 0\n        return 2\n\ndef total_skor(daftar_penilai, transaksi):\n    skor = 0\n    for p in daftar_penilai:\n        skor += p.hitung(transaksi)\n    return skor\n',
    alt1Note: 'Loop akumulator di total_skor dan if/return terpisah',
    alt2: 'class PenilaiRisiko:\n    def hitung(self, transaksi):\n        raise NotImplementedError()\n\nclass PenilaiNominal(PenilaiRisiko):\n    def hitung(self, transaksi):\n        return transaksi.get("nominal", 0) // 100000\n\nclass PenilaiKotaLuar(PenilaiRisiko):\n    def __init__(self, kota_asal):\n        self.kota_asal = kota_asal\n\n    def hitung(self, transaksi):\n        return 0 if transaksi.get("kota") == self.kota_asal else 2\n\ndef total_skor(daftar_penilai, transaksi):\n    return sum([p.hitung(transaksi) for p in daftar_penilai])\n',
    alt2Note: 'Memakai .get() dan list comprehension di dalam sum()',
    wrong: 'class PenilaiRisiko:\n    def hitung(self, transaksi):\n        return 0\n\nclass PenilaiNominal(PenilaiRisiko):\n    def hitung(self, transaksi):\n        return transaksi["nominal"] // 100000\n\nclass PenilaiKotaLuar(PenilaiRisiko):\n    def __init__(self, kota_asal):\n        self.kota_asal = kota_asal\n\n    def hitung(self, transaksi):\n        return 2 if transaksi["kota"] != self.kota_asal else 0\n\ndef total_skor(daftar_penilai, transaksi):\n    return sum(p.hitung(transaksi) for p in daftar_penilai)\n',
    wrongNote: 'PenilaiRisiko.hitung mengembalikan 0 alih-alih melempar NotImplementedError',
  },
  'py-oop-03-03': {
    alt1: 'class LoggerMemori:\n    def __init__(self):\n        self.log = []\n\n    def catat(self, pesan):\n        self.log += [pesan]\n\nclass KalkulatorBiaya:\n    def hitung(self, jumlah, harga):\n        return harga * jumlah\n\nclass MesinAntreanTugas:\n    def __init__(self, logger, kalkulator):\n        self.logger = logger\n        self.kalkulator = kalkulator\n\n    def proses(self, daftar_pesanan):\n        jumlah_total = 0\n        for p in daftar_pesanan:\n            sub = self.kalkulator.hitung(p["jumlah"], p["harga"])\n            self.logger.catat(p["produk"] + ": " + str(sub))\n            jumlah_total += sub\n        return jumlah_total\n',
    alt1Note: 'Pakai += list di logger dan konkatenasi pesan',
    alt2: 'class LoggerMemori:\n    def __init__(self):\n        self.log = list()\n\n    def catat(self, pesan):\n        self.log.append(pesan)\n\nclass KalkulatorBiaya:\n    def hitung(self, jumlah, harga):\n        return jumlah * harga\n\nclass MesinAntreanTugas:\n    def __init__(self, logger, kalkulator):\n        self.logger = logger\n        self.kalkulator = kalkulator\n\n    def proses(self, daftar_pesanan):\n        biaya_list = []\n        for p in daftar_pesanan:\n            b = self.kalkulator.hitung(p["jumlah"], p["harga"])\n            self.logger.catat(f"{p[\'produk\']}: {b}")\n            biaya_list.append(b)\n        return sum(biaya_list)\n',
    alt2Note: 'Menampung tiap biaya ke list lalu sum()',
    wrong: 'class LoggerMemori:\n    def __init__(self):\n        self.log = []\n\n    def catat(self, pesan):\n        self.log.append(pesan)\n\nclass KalkulatorBiaya:\n    def hitung(self, jumlah, harga):\n        return jumlah * harga\n\nclass MesinAntreanTugas(LoggerMemori, KalkulatorBiaya):\n    def __init__(self, logger, kalkulator):\n        self.logger = logger\n        self.kalkulator = kalkulator\n\n    def proses(self, daftar_pesanan):\n        total = 0\n        for item in daftar_pesanan:\n            biaya = self.kalkulator.hitung(item["jumlah"], item["harga"])\n            self.logger.catat(f"{item[\'produk\']}: {biaya}")\n            total += biaya\n        return total\n',
    wrongNote: 'Memakai multiple inheritance dari LoggerMemori dan KalkulatorBiaya alih-alih composition murni',
  },
  'py-oop-04-01': {
    alt1: 'class KeranjangData:\n    def __init__(self, items):\n        self._items = items.copy() if isinstance(items, list) else list(items)\n\n    def __len__(self):\n        hitung = 0\n        for _ in self._items:\n            hitung += 1\n        return hitung\n\n    def __eq__(self, other):\n        if type(self) is not type(other):\n            return NotImplemented\n        return self._items == other._items\n',
    alt1Note: 'Menghitung __len__ dengan loop dan memeriksa type(self) is not type(other)',
    alt2: 'class KeranjangData:\n    def __init__(self, items):\n        self._items = [*items]\n\n    def __len__(self):\n        return self._items.__len__()\n\n    def __eq__(self, other):\n        return self._items == other._items if isinstance(other, KeranjangData) else NotImplemented\n',
    alt2Note: 'Memakai unpacking [*items] dan ekspresi ternary pada __eq__',
    wrong: 'class KeranjangData:\n    def __init__(self, items):\n        self._items = list(items)\n\n    def __len__(self):\n        return len(self._items)\n\n    def __eq__(self, other):\n        return self._items == other\n',
    wrongNote: 'Membandingkan self._items == other secara langsung membuat KeranjangData == list bernilai True',
  },
  'py-oop-04-02': {
    alt1: 'class KatalogBaris:\n    def __init__(self, daftar):\n        self._daftar = list(daftar)\n\n    def __iter__(self):\n        for elemen in self._daftar:\n            yield elemen\n\n    def __getitem__(self, indeks):\n        return self._daftar[indeks]\n',
    alt1Note: 'Implementasi __iter__ memakai generator yield',
    alt2: 'class KatalogBaris:\n    def __init__(self, daftar):\n        self._daftar = tuple(daftar)\n\n    def __iter__(self):\n        return iter(self._daftar)\n\n    def __getitem__(self, idx):\n        if isinstance(idx, slice):\n            return list(self._daftar[idx])\n        return self._daftar[idx]\n',
    alt2Note: 'Menyimpan sebagai tuple internal dan mengonversi hasil slice ke list',
    wrong: 'class KatalogBaris:\n    def __init__(self, daftar):\n        self._daftar = list(daftar)\n\n    def __iter__(self):\n        return iter(self._daftar)\n\n    def __getitem__(self, indeks):\n        return self._daftar[0]\n',
    wrongNote: '__getitem__ mengabaikan parameter indeks dan selalu mengembalikan elemen ke-0',
  },
  'py-oop-04-03': {
    alt1: 'class VersiRilis:\n    def __init__(self, mayor, minor, patch):\n        self.mayor = mayor\n        self.minor = minor\n        self.patch = patch\n\n    def __eq__(self, other):\n        if not isinstance(other, VersiRilis):\n            return NotImplemented\n        return (self.mayor, self.minor, self.patch) == (other.mayor, other.minor, other.patch)\n\n    def __lt__(self, other):\n        if not isinstance(other, VersiRilis):\n            return NotImplemented\n        return (self.mayor, self.minor, self.patch) < (other.mayor, other.minor, other.patch)\n',
    alt1Note: 'Perbandingan tuple langsung tanpa helper method _kunci()',
    alt2: 'class VersiRilis:\n    def __init__(self, mayor, minor, patch):\n        self.mayor, self.minor, self.patch = mayor, minor, patch\n\n    def __eq__(self, other):\n        if not isinstance(other, VersiRilis):\n            return NotImplemented\n        return self.mayor == other.mayor and self.minor == other.minor and self.patch == other.patch\n\n    def __lt__(self, other):\n        if not isinstance(other, VersiRilis):\n            return NotImplemented\n        if self.mayor != other.mayor:\n            return self.mayor < other.mayor\n        if self.minor != other.minor:\n            return self.minor < other.minor\n        return self.patch < other.patch\n',
    alt2Note: 'Membandingkan field mayor, minor, patch satu per satu',
    wrong: 'class VersiRilis:\n    def __init__(self, mayor, minor, patch):\n        self.mayor = mayor\n        self.minor = minor\n        self.patch = patch\n\n    def __eq__(self, other):\n        return isinstance(other, VersiRilis) and str(self.mayor) == str(other.mayor)\n\n    def __lt__(self, other):\n        return f"{self.mayor}.{self.minor}.{self.patch}" < f"{other.mayor}.{other.minor}.{other.patch}"\n',
    wrongNote: 'Membandingkan versi sebagai string menyebabkan "1.10.0" < "1.2.0"',
  },
  'py-oop-04-04': {
    alt1: 'class DaftarBerlacak:\n    def __init__(self, data):\n        self._data = data.copy() if isinstance(data, list) else list(data)\n        self.jumlah_akses = 0\n\n    def __len__(self):\n        return self._data.__len__()\n\n    def __getitem__(self, idx):\n        nilai = self._data[idx]\n        self.jumlah_akses = self.jumlah_akses + 1\n        return nilai\n\n    def reset_hitungan(self):\n        self.jumlah_akses = 0\n',
    alt1Note: 'Mengambil nilai dulu sebelum menambah jumlah_akses',
    alt2: 'class DaftarBerlacak:\n    def __init__(self, data):\n        self._data = list(data)\n        self.jumlah_akses = 0\n\n    def __len__(self):\n        return len(self._data)\n\n    def __getitem__(self, i):\n        self.jumlah_akses += len(range(i.start or 0, i.stop or len(self._data), i.step or 1)) if isinstance(i, slice) else 1\n        return self._data[i]\n\n    def reset_hitungan(self):\n        self.jumlah_akses = 0\n',
    alt2Note: 'Menangani integer dan slice pada penghitungan akses',
    wrong: 'class DaftarBerlacak:\n    def __init__(self, data):\n        self._data = list(data)\n        self.jumlah_akses = 0\n\n    def __len__(self):\n        self.jumlah_akses += 1\n        return len(self._data)\n\n    def __getitem__(self, indeks):\n        self.jumlah_akses += 1\n        return self._data[indeks]\n\n    def reset_hitungan(self):\n        self.jumlah_akses = 0\n',
    wrongNote: 'Ikut menambah jumlah_akses saat len(db) dipanggil',
  },
  'py-oop-05-01': {
    alt1: 'def cari_linear_terhitung(data, target):\n    langkah = 0\n    for idx, val in enumerate(data):\n        langkah += 1\n        if val == target:\n            return idx, langkah\n    return -1, langkah\n',
    alt1Note: 'Memakai enumerate(data) yang mengiterasi pembungkus pelacak secara linear',
    alt2: 'def cari_linear_terhitung(data, target):\n    i = 0\n    langkah = 0\n    while i < len(data):\n        langkah += 1\n        if data[i] == target:\n            return i, langkah\n        i += 1\n    return (-1, langkah)\n',
    alt2Note: 'Memakai loop while berbasis indeks',
    wrong: 'def cari_linear_terhitung(data, target):\n    langkah = 0\n    if target in data:\n        return data.index(target), 1\n    return -1, len(data)\n',
    wrongNote: 'Mengembalikan jumlah langkah hardcoded tanpa membaca seluruh elemen secara sinkron',
  },
  'py-oop-05-02': {
    alt1: 'def ada_duplikat_efisien(daftar_id):\n    unik = set()\n    langkah = 0\n    for i in range(len(daftar_id)):\n        langkah += 1\n        item = daftar_id[i]\n        if item in unik:\n            return True, langkah\n        unik.add(item)\n    return False, langkah\n',
    alt1Note: 'Iterasi berbasis indeks dengan set lookup O(1)',
    alt2: 'def ada_duplikat_efisien(daftar_id):\n    terlihat = {}\n    langkah = 0\n    for x in daftar_id:\n        langkah += 1\n        if x in terlihat:\n            return True, langkah\n        terlihat[x] = True\n    return False, langkah\n',
    alt2Note: 'Memakai dictionary lookup sebagai alternatif set',
    wrong: 'def ada_duplikat_efisien(daftar_id):\n    langkah = 0\n    for i in range(len(daftar_id)):\n        for j in range(i + 1, len(daftar_id)):\n            langkah += 1\n            if daftar_id[i] == daftar_id[j]:\n                return True, langkah\n    return False, langkah\n',
    wrongNote: 'Nested loop O(n^2) melebihi batas <= 500 langkah pada 500 elemen',
  },
  'py-oop-05-03': {
    alt1: 'def cari_pasangan_jumlah(angka, target):\n    indeks_map = {}\n    langkah = 0\n    for i in range(len(angka)):\n        langkah += 1\n        val = angka[i]\n        komplemen = target - val\n        if komplemen in indeks_map:\n            return (min(val, komplemen), max(val, komplemen)), langkah\n        indeks_map[val] = i\n    return None, langkah\n',
    alt1Note: 'Memakai dictionary komplemen dan iterasi indeks',
    alt2: 'def cari_pasangan_jumlah(angka, target):\n    terlihat = set()\n    langkah = 0\n    for n in angka:\n        langkah += 1\n        if (target - n) in terlihat:\n            a, b = (n, target - n) if n <= target - n else (target - n, n)\n            return (a, b), langkah\n        terlihat.add(n)\n    return None, langkah\n',
    alt2Note: 'Mengurutkan tuple pasangan dengan ekspresi kondisional',
    wrong: 'def cari_pasangan_jumlah(angka, target):\n    langkah = 0\n    for i in range(len(angka)):\n        for j in range(i + 1, len(angka)):\n            langkah += 1\n            if angka[i] + angka[j] == target:\n                return (min(angka[i], angka[j]), max(angka[i], angka[j])), langkah\n    return None, langkah\n',
    wrongNote: 'Nested loop O(n^2) melebihi batas <= 400 langkah pada N=400',
  },
  'py-oop-06-01': {
    alt1: 'class Stack:\n    def __init__(self):\n        self._items = []\n\n    def push(self, item):\n        self._items += [item]\n\n    def pop(self):\n        if not self._items:\n            raise IndexError("Kosong")\n        return self._items.pop()\n\n    def peek(self):\n        if not self._items:\n            raise IndexError("Kosong")\n        return self._items[len(self._items) - 1]\n\n    def is_empty(self):\n        return not self._items\n\n    def __len__(self):\n        return self._items.__len__()\n',
    alt1Note: 'Memakai += [item] dan truthiness if not self._items',
    alt2: 'class Stack:\n    def __init__(self):\n        self._data = list()\n\n    def push(self, item):\n        self._data.append(item)\n\n    def pop(self):\n        try:\n            return self._data.pop()\n        except IndexError:\n            raise IndexError("Stack kosong")\n\n    def peek(self):\n        if len(self._data) == 0:\n            raise IndexError("Stack kosong")\n        return self._data[-1]\n\n    def is_empty(self):\n        return len(self) == 0\n\n    def __len__(self):\n        return len(self._data)\n',
    alt2Note: 'Penanganan try/except pada pop() dan nama atribut internal _data',
    wrong: 'class Stack:\n    def __init__(self):\n        self._items = []\n\n    def push(self, item):\n        self._items.append(item)\n\n    def pop(self):\n        return self._items.pop() if self._items else None\n\n    def peek(self):\n        return self._items[-1] if self._items else None\n\n    def is_empty(self):\n        return len(self._items) == 0\n\n    def __len__(self):\n        return len(self._items)\n',
    wrongNote: 'Mengembalikan None alih-alih melempar IndexError saat pop/peek stack kosong',
  },
  'py-oop-06-02': {
    alt1: 'def cek_kurung_seimbang(ekspresi):\n    buka = "([{"\n    tutup = ")]}"\n    st = []\n    for ch in ekspresi:\n        if ch in buka:\n            st.append(tutup[buka.index(ch)])\n        elif ch in tutup:\n            if not st or st.pop() != ch:\n                return False\n    return not st\n',
    alt1Note: 'Mendorong pasangan kurung tutup yang diharapkan ke stack',
    alt2: 'def cek_kurung_seimbang(ekspresi):\n    cocok = {"(": ")", "[": "]", "{": "}"}\n    st = []\n    for k in ekspresi:\n        if k in cocok:\n            st.append(k)\n        elif k in cocok.values():\n            if len(st) == 0 or cocok[st.pop()] != k:\n                return False\n    return len(st) == 0\n',
    alt2Note: 'Memetakan buka -> tutup dan membandingkan cocok[st.pop()]',
    wrong: 'def cek_kurung_seimbang(ekspresi):\n    hitung = 0\n    for ch in ekspresi:\n        if ch in "([{":\n            hitung += 1\n        elif ch in ")]}":\n            hitung -= 1\n            if hitung < 0:\n                return False\n    return hitung == 0\n',
    wrongNote: 'Hanya memakai penghitung angka sehingga urutan salah "([)]" lolos sebagai True',
  },
  'py-oop-06-03': {
    alt1: 'def evaluasi_postfix(token_list):\n    ops = {\n        "+": lambda a, b: a + b,\n        "-": lambda a, b: a - b,\n        "*": lambda a, b: a * b,\n        "//": lambda a, b: a // b,\n    }\n    st = []\n    for t in token_list:\n        if t in ops:\n            b = st.pop()\n            a = st.pop()\n            st.append(ops[t](a, b))\n        else:\n            st.append(int(t))\n    return st.pop()\n',
    alt1Note: 'Tabel dispatch operator berbasis lambda',
    alt2: 'def evaluasi_postfix(token_list):\n    st = []\n    for t in token_list:\n        if t not in ("+", "-", "*", "//"):\n            st.append(int(t))\n            continue\n        kanan, kiri = st.pop(), st.pop()\n        if t == "+":\n            st.append(kiri + kanan)\n        elif t == "-":\n            st.append(kiri - kanan)\n        elif t == "*":\n            st.append(kiri * kanan)\n        elif t == "//":\n            st.append(kiri // kanan)\n    return st[0]\n',
    alt2Note: 'Early continue untuk angka sebelum mencabut dua operan',
    wrong: 'def evaluasi_postfix(token_list):\n    st = []\n    for t in token_list:\n        if t in ("+", "-", "*", "//"):\n            a = st.pop()\n            b = st.pop()\n            if t == "+":\n                st.append(a + b)\n            elif t == "-":\n                st.append(a - b)\n            elif t == "*":\n                st.append(a * b)\n            else:\n                st.append(a // b)\n        else:\n            st.append(int(t))\n    return st[-1]\n',
    wrongNote: 'Urutan operan terbalik (kanan - kiri) menghasilkan -7 untuk 10 3 -',
  },
  'py-oop-06-04': {
    alt1: 'class EditorUndo:\n    def __init__(self):\n        self._history = [""]\n        self._future = []\n\n    def tulis(self, teks):\n        self._history.append(self._history[-1] + teks)\n        self._future = []\n\n    def undo(self):\n        if len(self._history) > 1:\n            self._future.append(self._history.pop())\n            return True\n        return False\n\n    def redo(self):\n        if self._future:\n            self._history.append(self._future.pop())\n            return True\n        return False\n\n    def isi_sekarang(self):\n        return self._history[-1]\n',
    alt1Note: 'Menyetel ulang redo list dengan literal []',
    alt2: 'class EditorUndo:\n    def __init__(self):\n        self._teks = ""\n        self._undo = []\n        self._redo = []\n\n    def tulis(self, teks):\n        self._undo.append(self._teks)\n        self._teks += teks\n        self._redo.clear()\n\n    def undo(self):\n        if not self._undo:\n            return False\n        self._redo.append(self._teks)\n        self._teks = self._undo.pop()\n        return True\n\n    def redo(self):\n        if not self._redo:\n            return False\n        self._undo.append(self._teks)\n        self._teks = self._redo.pop()\n        return True\n\n    def isi_sekarang(self):\n        return self._teks\n',
    alt2Note: 'Menyimpan teks aktif terpisah dari riwayat sebelum perubahan',
    wrong: 'class EditorUndo:\n    def __init__(self):\n        self._undo_stack = [""]\n        self._redo_stack = []\n\n    def tulis(self, teks):\n        self._undo_stack.append(self._undo_stack[-1] + teks)\n\n    def undo(self):\n        if len(self._undo_stack) <= 1:\n            return False\n        self._redo_stack.append(self._undo_stack.pop())\n        return True\n\n    def redo(self):\n        if not self._redo_stack:\n            return False\n        self._undo_stack.append(self._redo_stack.pop())\n        return True\n\n    def isi_sekarang(self):\n        return self._undo_stack[-1]\n',
    wrongNote: 'Lupa mengosongkan _redo_stack saat tulis() dipanggil setelah undo()',
  },
  'py-oop-07-01': {
    alt1: 'from collections import deque\n\nclass Queue:\n    def __init__(self):\n        self._items = deque()\n\n    def enqueue(self, item):\n        self._items.append(item)\n\n    def dequeue(self):\n        if not self._items:\n            raise IndexError("Kosong")\n        return self._items.popleft()\n\n    def front(self):\n        if not self._items:\n            raise IndexError("Kosong")\n        return self._items[0]\n\n    def is_empty(self):\n        return not self._items\n\n    def __len__(self):\n        return self._items.__len__()\n',
    alt1Note: 'Pakai truthiness if not self._items',
    alt2: 'from collections import deque\n\nclass Queue:\n    def __init__(self):\n        self._items = deque()\n\n    def enqueue(self, item):\n        self._items.append(item)\n\n    def dequeue(self):\n        return self._items.popleft()\n\n    def front(self):\n        return self._items[0]\n\n    def is_empty(self):\n        return len(self) == 0\n\n    def __len__(self):\n        return len(self._items)\n',
    alt2Note: 'Mengandalkan IndexError bawaan deque saat popleft/akses [0] kosong',
    wrong: 'class Queue:\n    def __init__(self):\n        self._items = []\n\n    def enqueue(self, item):\n        self._items.append(item)\n\n    def dequeue(self):\n        return self._items.pop(0)\n\n    def front(self):\n        return self._items[0]\n\n    def is_empty(self):\n        return len(self._items) == 0\n\n    def __len__(self):\n        return len(self._items)\n',
    wrongNote: 'Memakai list biasa + pop(0) alih-alih collections.deque',
  },
  'py-oop-07-02': {
    alt1: 'from collections import deque\n\ndef simulasi_round_robin(daftar_tugas, kuota):\n    q = deque([[n, w] for n, w in daftar_tugas])\n    selesai = []\n    putaran = 0\n    while len(q) > 0:\n        tugas = q.popleft()\n        putaran += 1\n        tugas[1] -= kuota\n        if tugas[1] > 0:\n            q.append(tugas)\n        else:\n            selesai.append(tugas[0])\n    return (selesai, putaran)\n',
    alt1Note: 'Mengubah sisa beban secara in-place pada list 2 elemen',
    alt2: 'from collections import deque\n\ndef simulasi_round_robin(daftar_tugas, kuota):\n    q = deque(daftar_tugas)\n    selesai, putaran = [], 0\n    while q:\n        nama, beban = q.popleft()\n        putaran += 1\n        if beban <= kuota:\n            selesai.append(nama)\n        else:\n            q.append((nama, beban - kuota))\n    return selesai, putaran\n',
    alt2Note: 'Memeriksa beban <= kuota sebelum mengurangi sisa',
    wrong: 'from collections import deque\n\ndef simulasi_round_robin(daftar_tugas, kuota):\n    q = deque(daftar_tugas)\n    selesai, putaran = [], 0\n    while q:\n        nama, beban = q.popleft()\n        putaran += 1\n        if beban - kuota > 0:\n            q.appendleft((nama, beban - kuota))\n        else:\n            selesai.append(nama)\n    return selesai, putaran\n',
    wrongNote: 'Mengembalikan sisa tugas ke depan (appendleft) alih-alih belakang antrean (append)',
  },
  'py-oop-07-03': {
    alt1: 'from collections import deque\n\ndef antrean_layanan_ganda(kejadian):\n    dq = deque()\n    keluar = []\n    langkah = 0\n    for baris in kejadian:\n        langkah += 1\n        if baris == "LAYANI":\n            if len(dq) > 0:\n                keluar.append(dq.popleft())\n        else:\n            jenis, nama = baris.split(":", 1)\n            if jenis == "VIP":\n                dq.appendleft(nama)\n            elif jenis == "REG":\n                dq.append(nama)\n    return keluar, langkah\n',
    alt1Note: 'Memecah prefix dengan split(":", 1)',
    alt2: 'from collections import deque\n\ndef antrean_layanan_ganda(kejadian):\n    dq, keluar, langkah = deque(), [], 0\n    for k in kejadian:\n        langkah += 1\n        if k.startswith("VIP:"):\n            dq.appendleft(k.split(":", 1)[1])\n        elif k.startswith("REG:"):\n            dq.append(k.split(":", 1)[1])\n        elif k == "LAYANI" and len(dq):\n            keluar.append(dq.popleft())\n    return (keluar, langkah)\n',
    alt2Note: 'Satu baris inisialisasi deque, list, dan langkah',
    wrong: 'from collections import deque\n\ndef antrean_layanan_ganda(kejadian):\n    dq = deque()\n    dilayani = []\n    langkah = 0\n    for cmd in kejadian:\n        langkah += 1\n        if cmd.startswith("VIP:"):\n            dq.append(cmd[4:])\n        elif cmd.startswith("REG:"):\n            dq.append(cmd[4:])\n        elif cmd == "LAYANI" and dq:\n            dilayani.append(dq.popleft())\n    return dilayani, langkah\n',
    wrongNote: 'VIP dimasukkan ke belakang dengan append() alih-alih appendleft()',
  },
  'py-oop-08-01': {
    alt1: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n        self._panjang = 0\n\n    def prepend(self, data):\n        node = Node(data)\n        node.next = self.head\n        self.head = node\n        self._panjang += 1\n\n    def to_list(self):\n        out, cur = [], self.head\n        while cur:\n            out.append(cur.data)\n            cur = cur.next\n        return out\n\n    def __len__(self):\n        return self._panjang\n',
    alt1Note: 'Menjaga _panjang O(1) dan menyambung node.next sebelum memindah head',
    alt2: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def prepend(self, data):\n        self.head = Node(data, next=self.head)\n\n    def to_list(self):\n        res = []\n        p = self.head\n        while p is not None:\n            res += [p.data]\n            p = p.next\n        return res\n\n    def __len__(self):\n        return len(self.to_list())\n',
    alt2Note: 'Memakai keyword next=self.head dan __len__ melalui to_list()',
    wrong: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def prepend(self, data):\n        self.head = Node(data)\n\n    def to_list(self):\n        res, cur = [], self.head\n        while cur is not None:\n            res.append(cur.data)\n            cur = cur.next\n        return res\n\n    def __len__(self):\n        return len(self.to_list())\n',
    wrongNote: 'Lupa menyambung next=self.head saat prepend sehingga rantai lama terputus',
  },
  'py-oop-08-02': {
    alt1: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n        self._tail = None\n\n    def append(self, data):\n        n = Node(data)\n        if not self.head:\n            self.head = self._tail = n\n        else:\n            self._tail.next = n\n            self._tail = n\n\n    def to_list(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def find_with_steps(self, target):\n        steps, cur = 0, self.head\n        while cur is not None:\n            steps += 1\n            if cur.data == target:\n                return True, steps\n            cur = cur.next\n        return False, steps\n',
    alt1Note: 'Menyimpan pointer _tail untuk append O(1)',
    alt2: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if self.head is None:\n            self.head = Node(data)\n            return\n        c = self.head\n        while c.next:\n            c = c.next\n        c.next = Node(data)\n\n    def to_list(self):\n        hasil, c = [], self.head\n        while c is not None:\n            hasil.append(c.data)\n            c = c.next\n        return hasil\n\n    def find_with_steps(self, target):\n        langkah = 0\n        c = self.head\n        while c:\n            langkah += 1\n            if c.data == target:\n                return (True, langkah)\n            c = c.next\n        return (False, langkah)\n',
    alt2Note: 'Menguji truthiness while c.next dan early return saat head None',
    wrong: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if self.head is None:\n            self.head = Node(data)\n        else:\n            self.head.next = Node(data)\n\n    def to_list(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def find_with_steps(self, target):\n        langkah, c = 0, self.head\n        while c:\n            langkah += 1\n            if c.data == target:\n                return True, langkah\n            c = c.next\n        return False, langkah\n',
    wrongNote: 'Selalu menimpa self.head.next alih-alih menelusuri sampai node terakhir',
  },
  'py-oop-08-03': {
    alt1: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        n = Node(data)\n        if not self.head:\n            self.head = n\n            return\n        c = self.head\n        while c.next:\n            c = c.next\n        c.next = n\n\n    def to_list(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def remove(self, target):\n        sentinel = Node(None, self.head)\n        prev, curr = sentinel, self.head\n        while curr is not None:\n            if curr.data == target:\n                prev.next = curr.next\n                self.head = sentinel.next\n                return True\n            prev, curr = curr, curr.next\n        return False\n',
    alt1Note: 'Memakai dummy sentinel node untuk menyatukan kasus head & tengah',
    alt2: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if self.head is None:\n            self.head = Node(data)\n            return\n        cur = self.head\n        while cur.next is not None:\n            cur = cur.next\n        cur.next = Node(data)\n\n    def to_list(self):\n        res, cur = [], self.head\n        while cur:\n            res.append(cur.data)\n            cur = cur.next\n        return res\n\n    def remove(self, target):\n        prev, curr = None, self.head\n        while curr:\n            if curr.data == target:\n                if prev is None:\n                    self.head = curr.next\n                else:\n                    prev.next = curr.next\n                return True\n            prev = curr\n            curr = curr.next\n        return False\n',
    alt2Note: 'Memakai prev = None dalam satu loop while',
    wrong: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if self.head is None:\n            self.head = Node(data)\n            return\n        cur = self.head\n        while cur.next is not None:\n            cur = cur.next\n        cur.next = Node(data)\n\n    def to_list(self):\n        res, cur = [], self.head\n        while cur:\n            res.append(cur.data)\n            cur = cur.next\n        return res\n\n    def remove(self, target):\n        if self.head is None:\n            return False\n        prev = self.head\n        curr = self.head.next\n        while curr is not None:\n            if curr.data == target:\n                prev.next = curr.next\n                return True\n            prev, curr = curr, curr.next\n        return False\n',
    wrongNote: 'Lupa memeriksa self.head.data == target sehingga node kepala gagal dihapus',
  },
  'py-oop-08-04': {
    alt1: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if not self.head:\n            self.head = Node(data)\n            return\n        c = self.head\n        while c.next:\n            c = c.next\n        c.next = Node(data)\n\n    def to_list(self):\n        res, c = [], self.head\n        while c:\n            res.append(c.data)\n            c = c.next\n        return res\n\ndef balik_linked_list(ll):\n    prev = None\n    curr = ll.head\n    while curr:\n        curr.next, prev, curr = prev, curr, curr.next\n    ll.head = prev\n    return ll\n',
    alt1Note: 'Tuple assignment simultan curr.next, prev, curr = prev, curr, curr.next',
    alt2: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        n = Node(data)\n        if self.head is None:\n            self.head = n\n            return\n        c = self.head\n        while c.next is not None:\n            c = c.next\n        c.next = n\n\n    def to_list(self):\n        out, c = [], self.head\n        while c is not None:\n            out.append(c.data)\n            c = c.next\n        return out\n\ndef balik_linked_list(ll):\n    if ll.head is None or ll.head.next is None:\n        return ll\n    prev, cur = None, ll.head\n    while cur is not None:\n        nxt = cur.next\n        cur.next = prev\n        prev = cur\n        cur = nxt\n    ll.head = prev\n    return ll\n',
    alt2Note: 'Early return untuk linked list kosong atau 1 node',
    wrong: 'class Node:\n    def __init__(self, data, next=None):\n        self.data = data\n        self.next = next\n\nclass SinglyLinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        if self.head is None:\n            self.head = Node(data)\n            return\n        c = self.head\n        while c.next is not None:\n            c = c.next\n        c.next = Node(data)\n\n    def to_list(self):\n        out, c = [], self.head\n        while c is not None:\n            out.append(c.data)\n            c = c.next\n        return out\n\ndef balik_linked_list(ll):\n    baru = None\n    for x in ll.to_list():\n        baru = Node(x, baru)\n    ll.head = baru\n    return ll\n',
    wrongNote: 'Membuat objek Node baru dari to_list() alih-alih membalik pointer Node secara in-place',
  },
  'py-oop-09-01': {
    alt1: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data, self.prev, self.next = data, prev, next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = self.tail = None\n\n    def append_front(self, data):\n        n = DNode(data)\n        if not self.head:\n            self.head = self.tail = n\n            return\n        n.next = self.head\n        self.head.prev = n\n        self.head = n\n\n    def append_back(self, data):\n        n = DNode(data)\n        if not self.tail:\n            self.head = self.tail = n\n            return\n        n.prev = self.tail\n        self.tail.next = n\n        self.tail = n\n\n    def to_list_maju(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def to_list_mundur(self):\n        out, c = [], self.tail\n        while c:\n            out.append(c.data)\n            c = c.prev\n        return out\n',
    alt1Note: 'Menghubungkan pointer prev/next terpisah setelah konstruksi DNode',
    alt2: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_front(self, data):\n        baru = DNode(data, None, self.head)\n        if self.head is not None:\n            self.head.prev = baru\n        else:\n            self.tail = baru\n        self.head = baru\n\n    def append_back(self, data):\n        baru = DNode(data, self.tail, None)\n        if self.tail is not None:\n            self.tail.next = baru\n        else:\n            self.head = baru\n        self.tail = baru\n\n    def to_list_maju(self):\n        hasil, p = [], self.head\n        while p is not None:\n            hasil += [p.data]\n            p = p.next\n        return hasil\n\n    def to_list_mundur(self):\n        hasil, p = [], self.tail\n        while p is not None:\n            hasil += [p.data]\n            p = p.prev\n        return hasil\n',
    alt2Note: 'Memakai += [p.data] dan pola else untuk kasus node pertama',
    wrong: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_front(self, data):\n        baru = DNode(data, prev=None, next=self.head)\n        if self.head is None:\n            self.head = self.tail = baru\n        else:\n            self.head = baru\n\n    def append_back(self, data):\n        baru = DNode(data, prev=self.tail, next=None)\n        if self.tail is None:\n            self.head = self.tail = baru\n        else:\n            self.tail.next = baru\n            self.tail = baru\n\n    def to_list_maju(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def to_list_mundur(self):\n        out, c = [], self.tail\n        while c:\n            out.append(c.data)\n            c = c.prev\n        return out\n',
    wrongNote: 'Lupa mengisi self.head.prev = baru pada append_front sehingga traversal mundur terputus',
  },
  'py-oop-09-02': {
    alt1: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_back(self, data):\n        n = DNode(data, prev=self.tail)\n        if not self.tail:\n            self.head = self.tail = n\n        else:\n            self.tail.next = n\n            self.tail = n\n\n    def to_list_maju(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def pop_front(self):\n        if not self.head:\n            raise IndexError("Kosong")\n        val = self.head.data\n        self.head = self.head.next\n        if self.head is None:\n            self.tail = None\n        else:\n            self.head.prev = None\n        return val\n\n    def pop_back(self):\n        if not self.tail:\n            raise IndexError("Kosong")\n        val = self.tail.data\n        self.tail = self.tail.prev\n        if self.tail is None:\n            self.head = None\n        else:\n            self.tail.next = None\n        return val\n',
    alt1Note: 'Menggeser head/tail lalu mengecek None daripada membandingkan head is tail',
    alt2: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data, self.prev, self.next = data, prev, next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = self.tail = None\n\n    def append_back(self, data):\n        b = DNode(data, self.tail, None)\n        if self.head is None:\n            self.head = self.tail = b\n        else:\n            self.tail.next = b\n            self.tail = b\n\n    def to_list_maju(self):\n        r, p = [], self.head\n        while p is not None:\n            r.append(p.data)\n            p = p.next\n        return r\n\n    def pop_front(self):\n        if self.head is None:\n            raise IndexError("Empty")\n        d = self.head.data\n        if self.head.next is None:\n            self.head = self.tail = None\n        else:\n            self.head = self.head.next\n            self.head.prev = None\n        return d\n\n    def pop_back(self):\n        if self.tail is None:\n            raise IndexError("Empty")\n        d = self.tail.data\n        if self.tail.prev is None:\n            self.head = self.tail = None\n        else:\n            self.tail = self.tail.prev\n            self.tail.next = None\n        return d\n',
    alt2Note: 'Memeriksa head.next is None / tail.prev is None untuk kasus 1 elemen',
    wrong: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_back(self, data):\n        b = DNode(data, prev=self.tail)\n        if self.tail is None:\n            self.head = self.tail = b\n        else:\n            self.tail.next = b\n            self.tail = b\n\n    def to_list_maju(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def pop_front(self):\n        if self.head is None:\n            raise IndexError("Kosong")\n        d = self.head.data\n        self.head = self.head.next\n        return d\n\n    def pop_back(self):\n        if self.tail is None:\n            raise IndexError("Kosong")\n        d = self.tail.data\n        self.tail = self.tail.prev\n        return d\n',
    wrongNote: 'Lupa mereset prev/next dan tail saat node terakhir dicabut',
  },
  'py-oop-09-03': {
    alt1: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data, self.prev, self.next = data, prev, next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = self.tail = None\n\n    def append_back(self, data):\n        n = DNode(data, prev=self.tail)\n        if not self.head:\n            self.head = self.tail = n\n        else:\n            self.tail.next = n\n            self.tail = n\n        return n\n\n    def to_list_maju(self):\n        out, c = [], self.head\n        while c:\n            out.append(c.data)\n            c = c.next\n        return out\n\n    def hapus_node(self, node):\n        sebelum, sesudah = node.prev, node.next\n        if sebelum is None:\n            self.head = sesudah\n        else:\n            sebelum.next = sesudah\n        if sesudah is None:\n            self.tail = sebelum\n        else:\n            sesudah.prev = sebelum\n        node.prev = node.next = None\n        return node.data\n',
    alt1Note: 'Menyimpan sebelum/sesudah dulu sebelum memperbarui tautan',
    alt2: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_back(self, data):\n        b = DNode(data, self.tail, None)\n        if self.tail:\n            self.tail.next = b\n        else:\n            self.head = b\n        self.tail = b\n        return b\n\n    def to_list_maju(self):\n        r, p = [], self.head\n        while p is not None:\n            r.append(p.data)\n            p = p.next\n        return r\n\n    def hapus_node(self, node):\n        if node is self.head:\n            self.head = node.next\n        if node is self.tail:\n            self.tail = node.prev\n        if node.prev:\n            node.prev.next = node.next\n        if node.next:\n            node.next.prev = node.prev\n        node.prev = None\n        node.next = None\n        return node.data\n',
    alt2Note: 'Memeriksa identitas node is self.head dan node is self.tail',
    wrong: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass DoublyLinkedList:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def append_back(self, data):\n        b = DNode(data, self.tail, None)\n        if self.tail is None:\n            self.head = self.tail = b\n        else:\n            self.tail.next = b\n            self.tail = b\n        return b\n\n    def to_list_maju(self):\n        r, p = [], self.head\n        while p:\n            r.append(p.data)\n            p = p.next\n        return r\n\n    def hapus_node(self, node):\n        node.prev.next = node.next\n        node.next.prev = node.prev\n        return node.data\n',
    wrongNote: 'Lupa menjaga kasus node.prev is None / node.next is None (AttributeError pada head/tail)',
  },
  'py-oop-09-04': {
    alt1: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data, self.prev, self.next = data, prev, next\n\nclass RiwayatNavigasi:\n    def __init__(self, halaman_awal):\n        self._curr = DNode(halaman_awal)\n\n    def kunjungi(self, url):\n        n = DNode(url, prev=self._curr)\n        self._curr.next = n\n        self._curr = n\n\n    def mundur(self, langkah=1):\n        sisa = langkah\n        while sisa > 0 and self._curr.prev is not None:\n            self._curr = self._curr.prev\n            sisa -= 1\n        return self._curr.data\n\n    def maju(self, langkah=1):\n        sisa = langkah\n        while sisa > 0 and self._curr.next is not None:\n            self._curr = self._curr.next\n            sisa -= 1\n        return self._curr.data\n\n    def saat_ini(self):\n        return self._curr.data\n',
    alt1Note: 'Memakai while sisa > 0 pada mundur/maju',
    alt2: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass RiwayatNavigasi:\n    def __init__(self, halaman_awal):\n        self._curr = DNode(halaman_awal)\n\n    def kunjungi(self, url):\n        baru = DNode(url)\n        baru.prev = self._curr\n        self._curr.next = baru\n        self._curr = baru\n\n    def mundur(self, langkah=1):\n        for _ in range(langkah):\n            if self._curr.prev:\n                self._curr = self._curr.prev\n        return self._curr.data\n\n    def maju(self, langkah=1):\n        for _ in range(langkah):\n            if self._curr.next:\n                self._curr = self._curr.next\n        return self._curr.data\n\n    def saat_ini(self):\n        return self._curr.data\n',
    alt2Note: 'Memakai truthiness if self._curr.prev dalam loop range(langkah)',
    wrong: 'class DNode:\n    def __init__(self, data, prev=None, next=None):\n        self.data = data\n        self.prev = prev\n        self.next = next\n\nclass RiwayatNavigasi:\n    def __init__(self, halaman_awal):\n        self._riwayat = [halaman_awal]\n        self._idx = 0\n\n    def kunjungi(self, url):\n        self._riwayat.append(url)\n        self._idx += 1\n\n    def mundur(self, langkah=1):\n        self._idx = max(0, self._idx - langkah)\n        return self._riwayat[self._idx]\n\n    def maju(self, langkah=1):\n        self._idx = min(len(self._riwayat) - 1, self._idx + langkah)\n        return self._riwayat[self._idx]\n\n    def saat_ini(self):\n        return self._riwayat[self._idx]\n',
    wrongNote: 'Lupa memotong cabang maju lama ketika kunjungi() dipanggil setelah mundur()',
  },
  'py-oop-10-01': {
    alt1: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n\n    def _indeks(self, kunci):\n        total = 0\n        for ch in str(kunci):\n            total += ord(ch)\n        return total % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        idx = self._indeks(kunci)\n        for item in self._buckets[idx]:\n            if item[0] == kunci:\n                item[1] = nilai\n                return\n        self._buckets[idx].append([kunci, nilai])\n\n    def get(self, kunci, default=None):\n        idx = self._indeks(kunci)\n        for item in self._buckets[idx]:\n            if item[0] == kunci:\n                return item[1]\n        return default\n',
    alt1Note: 'Menghitung total ord() dengan loop dan akses item[0]/item[1]',
    alt2: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [list() for _ in range(kapasitas)]\n\n    def _indeks(self, kunci):\n        return sum(map(ord, str(kunci))) % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for i, (k, _) in enumerate(b):\n            if k == kunci:\n                b[i] = [kunci, nilai]\n                return\n        b.append([kunci, nilai])\n\n    def get(self, kunci, default=None):\n        for k, v in self._buckets[self._indeks(kunci)]:\n            if k == kunci:\n                return v\n        return default\n',
    alt2Note: 'Memakai map(ord, ...) dan mengganti pasangan b[i] via enumerate',
    wrong: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n\n    def _indeks(self, kunci):\n        return sum(ord(ch) for ch in str(kunci)) % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        self._buckets[self._indeks(kunci)] = [[kunci, nilai]]\n\n    def get(self, kunci, default=None):\n        for k, v in self._buckets[self._indeks(kunci)]:\n            if k == kunci:\n                return v\n        return default\n',
    wrongNote: 'Menimpa seluruh bucket saat collision alih-alih melakukan chaining',
  },
  'py-oop-10-02': {
    alt1: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return sum(ord(c) for c in str(kunci)) % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for pair in b:\n            if pair[0] == kunci:\n                pair[1] = nilai\n                return\n        b.append([kunci, nilai])\n        self._jumlah += 1\n\n    def get(self, kunci, default=None):\n        for k, v in self._buckets[self._indeks(kunci)]:\n            if k == kunci:\n                return v\n        return default\n\n    def remove(self, kunci):\n        b = self._buckets[self._indeks(kunci)]\n        for i in range(len(b)):\n            if b[i][0] == kunci:\n                del b[i]\n                self._jumlah -= 1\n                return True\n        return False\n\n    def keys(self):\n        hasil = []\n        for b in self._buckets:\n            for k, _ in b:\n                hasil.append(k)\n        return hasil\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return len(self) / len(self._buckets)\n',
    alt1Note: 'Menghapus dengan del b[i] dan mengumpulkan keys() via nested loop',
    alt2: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return sum(ord(c) for c in str(kunci)) % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for p in b:\n            if p[0] == kunci:\n                p[1] = nilai\n                return\n        b.append([kunci, nilai])\n        self._jumlah += 1\n\n    def get(self, kunci, default=None):\n        for k, v in self._buckets[self._indeks(kunci)]:\n            if k == kunci:\n                return v\n        return default\n\n    def remove(self, kunci):\n        idx = self._indeks(kunci)\n        awal = len(self._buckets[idx])\n        self._buckets[idx] = [p for p in self._buckets[idx] if p[0] != kunci]\n        if len(self._buckets[idx]) < awal:\n            self._jumlah -= 1\n            return True\n        return False\n\n    def keys(self):\n        return [p[0] for b in self._buckets for p in b]\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return self._jumlah / len(self._buckets)\n',
    alt2Note: 'Menyaring bucket dengan list comprehension pada remove()',
    wrong: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return sum(ord(c) for c in str(kunci)) % len(self._buckets)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for p in b:\n            if p[0] == kunci:\n                p[1] = nilai\n        b.append([kunci, nilai])\n        self._jumlah += 1\n\n    def get(self, kunci, default=None):\n        for k, v in self._buckets[self._indeks(kunci)]:\n            if k == kunci:\n                return v\n        return default\n\n    def remove(self, kunci):\n        b = self._buckets[self._indeks(kunci)]\n        for i, p in enumerate(b):\n            if p[0] == kunci:\n                b.pop(i)\n                self._jumlah -= 1\n                return True\n        return False\n\n    def keys(self):\n        return [p[0] for b in self._buckets for p in b]\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return self._jumlah / len(self._buckets)\n',
    wrongNote: 'Lupa return saat memperbarui kunci lama sehingga self._jumlah bertambah untuk kunci duplikat',
  },
  'py-oop-10-03': {
    alt1: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return hash(kunci) % len(self._buckets)\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return self._jumlah / len(self._buckets)\n\n    def _rehash(self):\n        semua = [p for b in self._buckets for p in b]\n        self._buckets = [[] for _ in range(len(self._buckets) * 2)]\n        self._jumlah = 0\n        for k, v in semua:\n            self.put(k, v)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for p in b:\n            if p[0] == kunci:\n                p[1] = nilai\n                return\n        b.append([kunci, nilai])\n        self._jumlah += 1\n        if self.load_factor() > 0.75:\n            self._rehash()\n\n    def get_with_steps(self, kunci):\n        langkah = 0\n        for k, v in self._buckets[self._indeks(kunci)]:\n            langkah += 1\n            if k == kunci:\n                return (v, langkah)\n        return (None, langkah)\n',
    alt1Note: 'Mengumpulkan pasangan lalu memasukkan ulang via self.put() saat rehash',
    alt2: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return hash(kunci) % len(self._buckets)\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return self._jumlah / len(self._buckets)\n\n    def _rehash(self):\n        lama = self._buckets\n        self._buckets = [[] for _ in range(len(lama) * 2)]\n        for b in lama:\n            for p in b:\n                self._buckets[self._indeks(p[0])].append(p)\n\n    def put(self, kunci, nilai):\n        if (self._jumlah + 1) / len(self._buckets) > 0.75:\n            pass\n        b = self._buckets[self._indeks(kunci)]\n        for p in b:\n            if p[0] == kunci:\n                p[1] = nilai\n                return\n        b.append([kunci, nilai])\n        self._jumlah += 1\n        if self.load_factor() > 0.75:\n            self._rehash()\n\n    def get_with_steps(self, kunci):\n        b = self._buckets[self._indeks(kunci)]\n        for idx, (k, v) in enumerate(b, start=1):\n            if k == kunci:\n                return v, idx\n        return None, len(b)\n',
    alt2Note: 'Memakai enumerate(..., start=1) untuk menghitung jumlah probe bucket',
    wrong: 'class HashTable:\n    def __init__(self, kapasitas=8):\n        self._buckets = [[] for _ in range(kapasitas)]\n        self._jumlah = 0\n\n    def _indeks(self, kunci):\n        return hash(kunci) % len(self._buckets)\n\n    def __len__(self):\n        return self._jumlah\n\n    def load_factor(self):\n        return self._jumlah / len(self._buckets)\n\n    def put(self, kunci, nilai):\n        b = self._buckets[self._indeks(kunci)]\n        for p in b:\n            if p[0] == kunci:\n                p[1] = nilai\n                return\n        b.append([kunci, nilai])\n        self._jumlah += 1\n\n    def get_with_steps(self, kunci):\n        probe = 0\n        for k, v in self._buckets[self._indeks(kunci)]:\n            probe += 1\n            if k == kunci:\n                return v, probe\n        return None, probe\n',
    wrongNote: 'Tanpa auto-rehash sehingga load_factor mencapai 25.0 dan rata-rata probe > 2.5',
  },
  'py-oop-11-01': {
    alt1: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def _sisip(self, node, val):\n        if node is None:\n            return TreeNode(val)\n        if val < node.val:\n            node.left = self._sisip(node.left, val)\n        elif val > node.val:\n            node.right = self._sisip(node.right, val)\n        return node\n\n    def insert(self, val):\n        self.root = self._sisip(self.root, val)\n\n    def contains(self, target):\n        def cari(node):\n            if node is None:\n                return False\n            if target == node.val:\n                return True\n            return cari(node.left) if target < node.val else cari(node.right)\n        return cari(self.root)\n',
    alt1Note: 'Implementasi rekursif untuk insert() dan contains()',
    alt2: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val, self.left, self.right = val, left, right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        parent, curr = None, self.root\n        while curr is not None:\n            parent = curr\n            if val < curr.val:\n                curr = curr.left\n            elif val > curr.val:\n                curr = curr.right\n            else:\n                return\n        baru = TreeNode(val)\n        if parent is None:\n            self.root = baru\n        elif val < parent.val:\n            parent.left = baru\n        else:\n            parent.right = baru\n\n    def contains(self, target):\n        n = self.root\n        while n:\n            if n.val == target:\n                return True\n            n = n.left if target < n.val else n.right\n        return False\n',
    alt2Note: 'Iterasi melacak pointer parent sebelum menautkan TreeNode baru',
    wrong: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        if self.root is None:\n            self.root = TreeNode(val)\n            return\n        c = self.root\n        while True:\n            if val >= c.val:\n                if c.left is None:\n                    c.left = TreeNode(val)\n                    return\n                c = c.left\n            else:\n                if c.right is None:\n                    c.right = TreeNode(val)\n                    return\n                c = c.right\n\n    def contains(self, target):\n        c = self.root\n        while c:\n            if target == c.val:\n                return True\n            c = c.left if target < c.val else c.right\n        return False\n',
    wrongNote: 'Arah kiri/kanan terbalik saat insert sehingga melanggar aturan BST',
  },
  'py-oop-11-02': {
    alt1: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        if not self.root:\n            self.root = TreeNode(val)\n            return\n        c = self.root\n        while True:\n            if val < c.val:\n                if not c.left:\n                    c.left = TreeNode(val)\n                    return\n                c = c.left\n            elif val > c.val:\n                if not c.right:\n                    c.right = TreeNode(val)\n                    return\n                c = c.right\n            else:\n                return\n\n    def inorder(self):\n        out, stack, curr = [], [], self.root\n        while curr or stack:\n            while curr:\n                stack.append(curr)\n                curr = curr.left\n            curr = stack.pop()\n            out.append(curr.val)\n            curr = curr.right\n        return out\n\n    def min_value(self):\n        vals = self.inorder()\n        return vals[0] if vals else None\n\n    def max_value(self):\n        vals = self.inorder()\n        return vals[-1] if vals else None\n',
    alt1Note: 'In-order traversal iteratif berbasis stack',
    alt2: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val, self.left, self.right = val, left, right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        def add(n, v):\n            if not n:\n                return TreeNode(v)\n            if v < n.val:\n                n.left = add(n.left, v)\n            elif v > n.val:\n                n.right = add(n.right, v)\n            return n\n        self.root = add(self.root, val)\n\n    def inorder(self):\n        def rec(n):\n            return [] if not n else rec(n.left) + [n.val] + rec(n.right)\n        return rec(self.root)\n\n    def min_value(self):\n        c = self.root\n        while c and c.left:\n            c = c.left\n        return c.val if c else None\n\n    def max_value(self):\n        c = self.root\n        while c and c.right:\n            c = c.right\n        return c.val if c else None\n',
    alt2Note: 'Inorder rekursif singkat dengan list concatenation',
    wrong: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        if not self.root:\n            self.root = TreeNode(val)\n            return\n        c = self.root\n        while True:\n            if val < c.val:\n                if not c.left:\n                    c.left = TreeNode(val)\n                    return\n                c = c.left\n            elif val > c.val:\n                if not c.right:\n                    c.right = TreeNode(val)\n                    return\n                c = c.right\n            else:\n                return\n\n    def inorder(self):\n        res = []\n        def pre(n):\n            if n:\n                res.append(n.val)\n                pre(n.left)\n                pre(n.right)\n        pre(self.root)\n        return res\n\n    def min_value(self):\n        return None\n\n    def max_value(self):\n        return None\n',
    wrongNote: 'Memakai urutan pre-order alih-alih in-order dan mengembalikan None untuk min/max',
  },
  'py-oop-11-03': {
    alt1: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val, self.left, self.right = val, left, right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        if not self.root:\n            self.root = TreeNode(val)\n            return\n        c = self.root\n        while True:\n            if val < c.val:\n                if not c.left:\n                    c.left = TreeNode(val)\n                    return\n                c = c.left\n            elif val > c.val:\n                if not c.right:\n                    c.right = TreeNode(val)\n                    return\n                c = c.right\n            else:\n                return\n\n    def search_with_steps(self, target):\n        def cari(node, langkah):\n            if node is None:\n                return False, langkah\n            langkah += 1\n            if target == node.val:\n                return True, langkah\n            return cari(node.left, langkah) if target < node.val else cari(node.right, langkah)\n        return cari(self.root, 0)\n',
    alt1Note: 'Pencarian rekursif membawa parameter langkah',
    alt2: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        p, c = None, self.root\n        while c:\n            p = c\n            if val < c.val:\n                c = c.left\n            elif val > c.val:\n                c = c.right\n            else:\n                return\n        if not p:\n            self.root = TreeNode(val)\n        elif val < p.val:\n            p.left = TreeNode(val)\n        else:\n            p.right = TreeNode(val)\n\n    def search_with_steps(self, target):\n        n, langkah = self.root, 0\n        while n is not None:\n            langkah += 1\n            if n.val == target:\n                return (True, langkah)\n            if target < n.val:\n                n = n.left\n            else:\n                n = n.right\n        return (False, langkah)\n',
    alt2Note: 'Memakai if/else eksplisit pada pemilihan cabang kiri/kanan',
    wrong: 'class TreeNode:\n    def __init__(self, val, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n\nclass BST:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        if not self.root:\n            self.root = TreeNode(val)\n            return\n        c = self.root\n        while True:\n            if val < c.val:\n                if not c.left:\n                    c.left = TreeNode(val)\n                    return\n                c = c.left\n            elif val > c.val:\n                if not c.right:\n                    c.right = TreeNode(val)\n                    return\n                c = c.right\n            else:\n                return\n\n    def search_with_steps(self, target):\n        if self.root is None:\n            return False, 0\n        stack, langkah = [self.root], 0\n        while stack:\n            n = stack.pop()\n            langkah += 1\n            if n.val == target:\n                return True, langkah\n            if n.right:\n                stack.append(n.right)\n            if n.left:\n                stack.append(n.left)\n        return False, langkah\n',
    wrongNote: 'Mengunjungi seluruh node dengan stack DFS penuh (15 langkah pada missing target, gagal batas <= 4)',
  },
  'py-oop-12-01': {
    alt1: 'class _Node:\n    def __init__(self, kunci=None, nilai=None):\n        self.kunci, self.nilai = kunci, nilai\n        self.prev = self.next = None\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self.kapasitas = kapasitas\n        self._peta = {}\n        self._head, self._tail = _Node(), _Node()\n        self._head.next, self._tail.prev = self._tail, self._head\n\n    @property\n    def kapasitas(self):\n        return self._kapasitas\n\n    @kapasitas.setter\n    def kapasitas(self, v):\n        if isinstance(v, bool) or not isinstance(v, int) or v < 1:\n            raise ValueError("Kapasitas invalid")\n        self._kapasitas = v\n\n    def _lepas(self, n):\n        n.prev.next, n.next.prev = n.next, n.prev\n\n    def _taruh_depan(self, n):\n        n.prev = self._head\n        n.next = self._head.next\n        self._head.next.prev = n\n        self._head.next = n\n\n    def get(self, kunci):\n        if kunci not in self._peta:\n            return None\n        n = self._peta[kunci]\n        self._lepas(n)\n        self._taruh_depan(n)\n        return n.nilai\n\n    def put(self, kunci, nilai):\n        if kunci in self._peta:\n            n = self._peta[kunci]\n            n.nilai = nilai\n            self._lepas(n)\n            self._taruh_depan(n)\n            return\n        if len(self._peta) >= self._kapasitas:\n            korban = self._tail.prev\n            self._lepas(korban)\n            self._peta.pop(korban.kunci)\n        baru = _Node(kunci, nilai)\n        self._peta[kunci] = baru\n        self._taruh_depan(baru)\n',
    alt1Note: 'Menggunakan setter @kapasitas.setter dan .pop() saat eviction',
    alt2: 'from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        if isinstance(kapasitas, bool) or not isinstance(kapasitas, int) or kapasitas < 1:\n            raise ValueError("Minimal 1")\n        self._kapasitas = kapasitas\n        self._od = OrderedDict()\n\n    @property\n    def kapasitas(self):\n        return self._kapasitas\n\n    def get(self, kunci):\n        if kunci not in self._od:\n            return None\n        self._od.move_to_end(kunci, last=False)\n        return self._od[kunci]\n\n    def put(self, kunci, nilai):\n        if kunci in self._od:\n            self._od[kunci] = nilai\n            self._od.move_to_end(kunci, last=False)\n            return\n        if len(self._od) == self._kapasitas:\n            self._od.popitem(last=True)\n        self._od[kunci] = nilai\n        self._od.move_to_end(kunci, last=False)\n',
    alt2Note: 'Memakai OrderedDict (internally doubly linked list + dict di stdlib)',
    wrong: 'class _Node:\n    def __init__(self, kunci=None, nilai=None):\n        self.kunci, self.nilai = kunci, nilai\n        self.prev = self.next = None\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        if kapasitas < 1:\n            raise ValueError("Minimal 1")\n        self._kapasitas = kapasitas\n        self._peta = {}\n        self._head, self._tail = _Node(), _Node()\n        self._head.next, self._tail.prev = self._tail, self._head\n\n    @property\n    def kapasitas(self):\n        return self._kapasitas\n\n    def _lepas(self, n):\n        n.prev.next, n.next.prev = n.next, n.prev\n\n    def _taruh_depan(self, n):\n        n.prev, n.next = self._head, self._head.next\n        self._head.next.prev = n\n        self._head.next = n\n\n    def get(self, kunci):\n        n = self._peta.get(kunci)\n        return n.nilai if n else None\n\n    def put(self, kunci, nilai):\n        if kunci in self._peta:\n            self._peta[kunci].nilai = nilai\n            return\n        if len(self._peta) == self._kapasitas:\n            lama = self._tail.prev\n            self._lepas(lama)\n            del self._peta[lama.kunci]\n        baru = _Node(kunci, nilai)\n        self._peta[kunci] = baru\n        self._taruh_depan(baru)\n',
    wrongNote: 'get() lupa memindahkan node hit ke depan sehingga perilaku menjadi FIFO, bukan LRU',
  },
  'py-oop-12-02': {
    alt1: 'class _Node:\n    def __init__(self, kunci=None, nilai=None):\n        self.kunci, self.nilai = kunci, nilai\n        self.prev = self.next = None\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self._kapasitas = kapasitas\n        self._peta = {}\n        self._head, self._tail = _Node(), _Node()\n        self._head.next, self._tail.prev = self._tail, self._head\n        self.hits = 0\n        self.misses = 0\n        self.langkah_terakhir = 0\n\n    def __len__(self):\n        return self._peta.__len__()\n\n    def hit_rate(self):\n        semua = self.hits + self.misses\n        return 0.0 if semua == 0 else round(self.hits / semua, 2)\n\n    def get(self, kunci):\n        if kunci not in self._peta:\n            self.misses += 1\n            self.langkah_terakhir = 1\n            return None\n        n = self._peta[kunci]\n        n.prev.next, n.next.prev = n.next, n.prev\n        n.prev, n.next = self._head, self._head.next\n        self._head.next.prev = n\n        self._head.next = n\n        self.hits += 1\n        self.langkah_terakhir = 3\n        return n.nilai\n\n    def put(self, kunci, nilai):\n        if kunci in self._peta:\n            n = self._peta[kunci]\n            n.nilai = nilai\n            n.prev.next, n.next.prev = n.next, n.prev\n            n.prev, n.next = self._head, self._head.next\n            self._head.next.prev = n\n            self._head.next = n\n            self.langkah_terakhir = 3\n            return\n        st = 2\n        if len(self._peta) == self._kapasitas:\n            k = self._tail.prev\n            k.prev.next, k.next.prev = k.next, k.prev\n            del self._peta[k.kunci]\n            st += 2\n        baru = _Node(kunci, nilai)\n        self._peta[kunci] = baru\n        baru.prev, baru.next = self._head, self._head.next\n        self._head.next.prev = baru\n        self._head.next = baru\n        self.langkah_terakhir = st\n',
    alt1Note: 'Manipulasi pointer inline di get/put dengan pelacakan langkah konstan',
    alt2: 'from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self._kapasitas = kapasitas\n        self._od = OrderedDict()\n        self.hits = 0\n        self.misses = 0\n        self.langkah_terakhir = 0\n\n    def __len__(self):\n        return len(self._od)\n\n    def hit_rate(self):\n        tot = self.hits + self.misses\n        return round(self.hits / tot, 2) if tot else 0.0\n\n    def get(self, kunci):\n        if kunci not in self._od:\n            self.misses += 1\n            self.langkah_terakhir = 1\n            return None\n        self._od.move_to_end(kunci, last=False)\n        self.hits += 1\n        self.langkah_terakhir = 2\n        return self._od[kunci]\n\n    def put(self, kunci, nilai):\n        if kunci in self._od:\n            self._od[kunci] = nilai\n            self._od.move_to_end(kunci, last=False)\n            self.langkah_terakhir = 2\n            return\n        langkah = 2\n        if len(self._od) >= self._kapasitas:\n            self._od.popitem(last=True)\n            langkah += 1\n        self._od[kunci] = nilai\n        self._od.move_to_end(kunci, last=False)\n        self.langkah_terakhir = langkah\n',
    alt2Note: 'Memakai OrderedDict dengan langkah konstan <= 3',
    wrong: 'class LRUCache:\n    def __init__(self, kapasitas):\n        self._kapasitas = kapasitas\n        self._peta = {}\n        self._urutan = []\n        self.hits = 0\n        self.misses = 0\n        self.langkah_terakhir = 0\n\n    def __len__(self):\n        return len(self._peta)\n\n    def hit_rate(self):\n        t = self.hits + self.misses\n        return round(self.hits / t, 2) if t else 0.0\n\n    def get(self, kunci):\n        if kunci not in self._peta:\n            self.misses += 1\n            self.langkah_terakhir = 1\n            return None\n        self.hits += 1\n        self.langkah_terakhir = len(self._urutan)\n        self._urutan.remove(kunci)\n        self._urutan.append(kunci)\n        return self._peta[kunci]\n\n    def put(self, kunci, nilai):\n        if kunci in self._peta:\n            self.langkah_terakhir = len(self._urutan)\n            self._urutan.remove(kunci)\n        elif len(self._peta) == self._kapasitas:\n            self.langkah_terakhir = len(self._urutan)\n            del self._peta[self._urutan.pop(0)]\n        else:\n            self.langkah_terakhir = 1\n        self._peta[kunci] = nilai\n        self._urutan.append(kunci)\n',
    wrongNote: 'Memakai list.remove() + list.pop(0) yang memakan O(n) langkah (gagal batas <= 5)',
  },
  'py-oop-12-03': {
    alt1: 'import csv\nimport json\nfrom collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self._kapasitas = kapasitas\n        self._od = OrderedDict()\n        self.hits = 0\n        self.misses = 0\n\n    def get(self, kunci):\n        if kunci not in self._od:\n            self.misses += 1\n            return None\n        self.hits += 1\n        self._od.move_to_end(kunci, last=False)\n        return self._od[kunci]\n\n    def put(self, kunci, nilai):\n        if kunci in self._od:\n            self._od[kunci] = nilai\n            self._od.move_to_end(kunci, last=False)\n            return\n        if len(self._od) >= self._kapasitas:\n            self._od.popitem(last=True)\n        self._od[kunci] = nilai\n        self._od.move_to_end(kunci, last=False)\n\nclass IndeksProdukCepat:\n    def __init__(self, csv_file, kapasitas_cache=3):\n        self._indeks = {}\n        self._cache = LRUCache(kapasitas_cache)\n        self._riwayat = []\n        seen = set()\n        with open(csv_file, encoding="utf-8", newline="") as f:\n            rd = csv.reader(f)\n            next(rd)\n            for col in rd:\n                if len(col) < 8:\n                    continue\n                tid = col[0].strip()\n                if not tid or tid in seen:\n                    continue\n                seen.add(tid)\n                try:\n                    q = int(col[5].strip())\n                    h = int(col[6].replace("Rp", "").replace(".", "").strip())\n                except ValueError:\n                    continue\n                if q > 0 and h > 0:\n                    p = col[3].strip().title()\n                    d = self._indeks.setdefault(p, {"total_unit": 0, "total_omzet": 0})\n                    d["total_unit"] += q\n                    d["total_omzet"] += q * h\n\n    def cari_produk(self, nama):\n        k = nama.strip().title()\n        self._riwayat.append(k)\n        val = self._cache.get(k)\n        if val is not None:\n            return val\n        val = self._indeks.get(k)\n        if val is not None:\n            self._cache.put(k, val)\n        return val\n\n    def undo_cari(self):\n        return self._riwayat.pop() if self._riwayat else None\n\n    def ekspor_laporan(self, json_keluar):\n        data = {"jumlah_produk": len(self._indeks), "hits": self._cache.hits, "misses": self._cache.misses, "isi_produk": self._indeks}\n        with open(json_keluar, "w", encoding="utf-8") as f:\n            f.write(json.dumps(data, indent=2))\n        return data\n',
    alt1Note: 'Pakai csv.reader, OrderedDict LRUCache, dan json.dumps()',
    alt2: 'import csv\nimport json\n\nclass _Node:\n    def __init__(self, k=None, v=None):\n        self.k, self.v = k, v\n        self.prev = self.next = None\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self._kap = kapasitas\n        self._m = {}\n        self._h, self._t = _Node(), _Node()\n        self._h.next, self._t.prev = self._t, self._h\n        self.hits = 0\n        self.misses = 0\n\n    def _rm(self, n):\n        n.prev.next, n.next.prev = n.next, n.prev\n\n    def _add(self, n):\n        n.prev, n.next = self._h, self._h.next\n        self._h.next.prev = n\n        self._h.next = n\n\n    def get(self, k):\n        if k not in self._m:\n            self.misses += 1\n            return None\n        n = self._m[k]\n        self._rm(n)\n        self._add(n)\n        self.hits += 1\n        return n.v\n\n    def put(self, k, v):\n        if k in self._m:\n            n = self._m[k]\n            n.v = v\n            self._rm(n)\n            self._add(n)\n            return\n        if len(self._m) == self._kap:\n            old = self._t.prev\n            self._rm(old)\n            del self._m[old.k]\n        n = _Node(k, v)\n        self._m[k] = n\n        self._add(n)\n\nclass IndeksProdukCepat:\n    def __init__(self, csv_file, kapasitas_cache=3):\n        self._indeks = {}\n        self._cache = LRUCache(kapasitas_cache)\n        self._riwayat = []\n        ids = []\n        with open(csv_file, "r", encoding="utf-8", newline="") as f:\n            for row in csv.DictReader(f):\n                tid = (row.get("transaksi_id") or "").strip()\n                if not tid or tid in ids:\n                    continue\n                ids.append(tid)\n                try:\n                    q = int((row.get("jumlah") or "").strip())\n                    h = int((row.get("harga_satuan") or "").replace("Rp", "").replace(".", "").replace(" ", ""))\n                except ValueError:\n                    continue\n                if q <= 0 or h <= 0:\n                    continue\n                p = (row.get("produk") or "").strip().title()\n                if p not in self._indeks:\n                    self._indeks[p] = {"total_unit": 0, "total_omzet": 0}\n                self._indeks[p]["total_unit"] += q\n                self._indeks[p]["total_omzet"] += q * h\n\n    def cari_produk(self, nama):\n        key = nama.strip().title()\n        self._riwayat.append(key)\n        cached = self._cache.get(key)\n        if cached:\n            return cached\n        found = self._indeks.get(key)\n        if found:\n            self._cache.put(key, found)\n        return found\n\n    def undo_cari(self):\n        if not self._riwayat:\n            return None\n        return self._riwayat.pop()\n\n    def ekspor_laporan(self, json_keluar):\n        out = dict(jumlah_produk=len(self._indeks), hits=self._cache.hits, misses=self._cache.misses, isi_produk=self._indeks)\n        with open(json_keluar, "w", encoding="utf-8") as f:\n            json.dump(out, f)\n        return out\n',
    alt2Note: 'Memakai sentinel _h/_t dengan nama field ringkas dan konstruktor dict()',
    wrong: 'import csv\nimport json\n\nclass LRUCache:\n    def __init__(self, kapasitas):\n        self._kap = kapasitas\n        self._m = {}\n        self.hits = 0\n        self.misses = 0\n\n    def get(self, k):\n        if k in self._m:\n            self.hits += 1\n            return self._m[k]\n        self.misses += 1\n        return None\n\n    def put(self, k, v):\n        self._m[k] = v\n\nclass IndeksProdukCepat:\n    def __init__(self, csv_file, kapasitas_cache=3):\n        self._indeks = {}\n        self._cache = LRUCache(kapasitas_cache)\n        self._riwayat = []\n        with open(csv_file, "r", encoding="utf-8", newline="") as f:\n            for row in csv.DictReader(f):\n                try:\n                    q = int((row.get("jumlah") or "").strip())\n                    h = int((row.get("harga_satuan") or "").replace("Rp", "").replace(".", "").strip())\n                except ValueError:\n                    continue\n                if q > 0 and h > 0:\n                    p = (row.get("produk") or "").strip().title()\n                    d = self._indeks.setdefault(p, {"total_unit": 0, "total_omzet": 0})\n                    d["total_unit"] += q\n                    d["total_omzet"] += q * h\n\n    def cari_produk(self, nama):\n        k = nama.strip().title()\n        self._riwayat.append(k)\n        res = self._cache.get(k)\n        if res is not None:\n            return res\n        res = self._indeks.get(k)\n        if res is not None:\n            self._cache.put(k, res)\n        return res\n\n    def undo_cari(self):\n        return self._riwayat.pop() if self._riwayat else None\n\n    def ekspor_laporan(self, json_keluar):\n        out = {"jumlah_produk": len(self._indeks), "hits": self._cache.hits, "misses": self._cache.misses, "isi_produk": self._indeks}\n        with open(json_keluar, "w", encoding="utf-8") as f:\n            json.dump(out, f)\n        return out\n',
    wrongNote: 'Lupa deduplikasi transaksi_id dan tidak ada eviction pada LRUCache',
  },

  // === ALGORITMA ===
  'py-algo-01-01': {
    alt1: 'def faktorial_aman(n):\n    if type(n) is not int or n < 0:\n        raise ValueError("Invalid")\n    if n == 0 or n == 1:\n        return 1\n    return n * faktorial_aman(n - 1)\n',
    alt1Note: 'Validasi type(n) is not int dan base case terpisah n == 0 or n == 1',
    alt2: 'def faktorial_aman(n):\n    if isinstance(n, bool) or not isinstance(n, int):\n        raise ValueError("Bukan int")\n    if n < 0:\n        raise ValueError("Negatif")\n    return 1 if n < 2 else n * faktorial_aman(n - 1)\n',
    alt2Note: 'Memisahkan cek tipe vs nilai negatif dengan ternary rekursif',
    wrong: 'def faktorial_aman(n):\n    if n <= 1:\n        return 1\n    return n * faktorial_aman(n - 1)\n',
    wrongNote: 'Tidak menolak input negatif (-1), bool (True), atau float (3.5) dengan ValueError',
  },
  'py-algo-01-02': {
    alt1: 'def jumlah_bersarang(data):\n    if not isinstance(data, list):\n        return data\n    return sum(jumlah_bersarang(x) for x in data)\n',
    alt1Note: 'Memakai sum() dengan generator rekursif',
    alt2: 'def jumlah_bersarang(data):\n    hasil = 0\n    for x in data:\n        hasil += jumlah_bersarang(x) if isinstance(x, list) else x\n    return hasil\n',
    alt2Note: 'Akumulator loop dengan ekspresi ternary',
    wrong: 'def jumlah_bersarang(data):\n    return sum(data)\n',
    wrongNote: 'Memakai sum() langsung tanpa rekursi (TypeError pada list bersarang)',
  },
  'py-algo-01-03': {
    alt1: 'def pangkat_terhitung(basis, eksponen):\n    if type(eksponen) is not int or eksponen < 0:\n        raise ValueError("Invalid")\n    if eksponen == 0:\n        return (1, 1)\n    sub, cnt = pangkat_terhitung(basis, eksponen - 1)\n    return (sub * basis, cnt + 1)\n',
    alt1Note: 'Memakai type(eksponen) is not int dan urutan perkalian dibalik',
    alt2: 'def pangkat_terhitung(basis, eksponen):\n    if isinstance(eksponen, bool) or not isinstance(eksponen, int) or eksponen < 0:\n        raise ValueError("Harus >= 0")\n    def jalan(e, langkah):\n        if e == 0:\n            return 1, langkah + 1\n        val, tot = jalan(e - 1, langkah + 1)\n        return basis * val, tot\n    return jalan(eksponen, 0)\n',
    alt2Note: 'Helper rekursif internal membawa counter langkah',
    wrong: 'def pangkat_terhitung(basis, eksponen):\n    if eksponen == 0:\n        return 1, 1\n    v, c = pangkat_terhitung(basis, eksponen - 1)\n    return basis * v, c\n',
    wrongNote: 'Lupa menambah counter panggilan +1 dan lupa menolak eksponen negatif (RecursionError)',
  },
  'py-algo-02-01': {
    alt1: 'def maks_divide_conquer(angka):\n    if len(angka) == 0:\n        raise ValueError("Kosong")\n    if len(angka) == 1:\n        return angka[0]\n    mid = len(angka) // 2\n    return max(maks_divide_conquer(angka[:mid]), maks_divide_conquer(angka[mid:]))\n',
    alt1Note: 'Menggabungkan hasil dua cabang dengan max()',
    alt2: 'def maks_divide_conquer(angka):\n    if not angka:\n        raise ValueError("Kosong")\n    def cari(lo, hi):\n        if lo == hi:\n            return angka[lo]\n        m = (lo + hi) // 2\n        a, b = cari(lo, m), cari(m + 1, hi)\n        return a if a >= b else b\n    return cari(0, len(angka) - 1)\n',
    alt2Note: 'Divide & Conquer berbasis indeks (lo, hi) tanpa slicing',
    wrong: 'def maks_divide_conquer(angka):\n    if len(angka) == 1:\n        return angka[0]\n    m = len(angka) // 2\n    return max(maks_divide_conquer(angka[:m]), maks_divide_conquer(angka[m:]))\n',
    wrongNote: 'Lupa menjaga list kosong [] (RecursionError atau tidak melempar ValueError)',
  },
  'py-algo-02-02': {
    alt1: 'def fib_memo_terhitung(n):\n    cache = {0: 0, 1: 1}\n    cnt = [0]\n    def f(k):\n        cnt[0] += 1\n        if k not in cache:\n            cache[k] = f(k - 1) + f(k - 2)\n        return cache[k]\n    return (f(n), cnt[0])\n',
    alt1Note: 'Memakai list mutabel cnt = [0] untuk counter panggilan',
    alt2: 'def fib_memo_terhitung(n):\n    memo = {0: 0, 1: 1}\n    panggilan = 0\n    def rek(k):\n        nonlocal panggilan\n        panggilan += 1\n        if k < 2 or k in memo:\n            return memo[k]\n        res = rek(k - 2) + rek(k - 1)\n        memo[k] = res\n        return res\n    return rek(n), panggilan\n',
    alt2Note: 'Membalik urutan cabang rek(k - 2) + rek(k - 1)',
    wrong: 'def fib_memo_terhitung(n):\n    cnt = 0\n    def f(k):\n        nonlocal cnt\n        cnt += 1\n        if k <= 1:\n            return k\n        return f(k - 1) + f(k - 2)\n    return f(n), cnt\n',
    wrongNote: 'Tanpa memoization (gagal batas <= 41 panggilan saat diuji n=20; short-circuit mencegah n=35 berjalan)',
  },
  'py-algo-02-03': {
    alt1: 'def jumlah_jalur_grid(baris, kolom):\n    cache = {}\n    stat = {"call": 0}\n    def f(r, c):\n        stat["call"] += 1\n        if r == 1 or c == 1:\n            return 1\n        if (r, c) in cache:\n            return cache[(r, c)]\n        cache[(r, c)] = f(r - 1, c) + f(r, c - 1)\n        return cache[(r, c)]\n    return f(baris, kolom), stat["call"]\n',
    alt1Note: 'Menyimpan counter panggilan di dictionary stat["call"]',
    alt2: 'def jumlah_jalur_grid(baris, kolom):\n    memo = {}\n    panggilan = 0\n    def jalan(r, c):\n        nonlocal panggilan\n        panggilan += 1\n        if r == 1 or c == 1:\n            return 1\n        kunci = (min(r, c), max(r, c))\n        if kunci not in memo:\n            memo[kunci] = jalan(r - 1, c) + jalan(r, c - 1)\n        return memo[kunci]\n    return jalan(baris, kolom), panggilan\n',
    alt2Note: 'Memanfaatkan simetri grid dengan kunci kanonik (min, max)',
    wrong: 'def jumlah_jalur_grid(baris, kolom):\n    cnt = 0\n    def f(r, c):\n        nonlocal cnt\n        cnt += 1\n        if r == 1 or c == 1:\n            return 1\n        return f(r - 1, c) + f(r, c - 1)\n    return f(baris, kolom), cnt\n',
    wrongNote: 'Tanpa memoization (gagal batas <= 108 panggilan saat grid 6x6; short-circuit mencegah 12x12 berjalan)',
  },
  'py-algo-03-01': {
    alt1: 'def binary_search_terhitung(data, target):\n    lo, hi = 0, len(data) - 1\n    step = 0\n    while lo <= hi:\n        mid = lo + (hi - lo) // 2\n        step += 1\n        v = data[mid]\n        if v < target:\n            lo = mid + 1\n        elif v > target:\n            hi = mid - 1\n        else:\n            return mid, step\n    return -1, step\n',
    alt1Note: 'Memakai lo + (hi - lo) // 2 dan urutan cabang <, >, ==',
    alt2: 'def binary_search_terhitung(data, target):\n    kiri, kanan, langkah = 0, len(data) - 1, 0\n    while kiri <= kanan:\n        tengah = (kiri + kanan) >> 1\n        langkah += 1\n        isi = data[tengah]\n        if isi == target:\n            return (tengah, langkah)\n        kiri, kanan = (tengah + 1, kanan) if isi < target else (kiri, tengah - 1)\n    return (-1, langkah)\n',
    alt2Note: 'Memakai bit-shift >> 1 dan pembaruan batas satu baris',
    wrong: 'def binary_search_terhitung(data, target):\n    langkah = 0\n    for i in range(len(data)):\n        langkah += 1\n        if data[i] == target:\n            return i, langkah\n    return -1, langkah\n',
    wrongNote: 'Linear search O(n) memicu 1024 akses pada N=1024 (melanggar batas <= 12)',
  },
  'py-algo-03-02': {
    alt1: 'def cari_batas_kiri(data, target):\n    lo, hi = 0, len(data) - 1\n    ketemu = -1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        val = data[mid]\n        if val >= target:\n            if val == target:\n                ketemu = mid\n            hi = mid - 1\n        else:\n            lo = mid + 1\n    return ketemu\n',
    alt1Note: 'Menggabungkan syarat >= target pada pemindahan batas kanan',
    alt2: 'def cari_batas_kiri(data, target):\n    kiri, kanan = 0, len(data) - 1\n    pos = -1\n    while kiri <= kanan:\n        m = (kiri + kanan) // 2\n        v = data[m]\n        if v == target:\n            pos = m\n            kanan = m - 1\n        elif v < target:\n            kiri = m + 1\n        else:\n            kanan = m - 1\n    return pos\n',
    alt2Note: 'Penamaan variabel lokal kiri/kanan dan pos',
    wrong: 'def cari_batas_kiri(data, target):\n    lo, hi = 0, len(data) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        val = data[mid]\n        if val == target:\n            return mid\n        elif val < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n',
    wrongNote: 'Langsung return mid saat cocok sehingga mengembalikan posisi tengah duplikat, bukan batas kiri',
  },
  'py-algo-03-03': {
    alt1: 'def hitung_kemunculan_terurut(data, target):\n    def kiri():\n        lo, hi, res = 0, len(data) - 1, -1\n        while lo <= hi:\n            m = (lo + hi) // 2\n            v = data[m]\n            if v == target:\n                res, hi = m, m - 1\n            elif v < target:\n                lo = m + 1\n            else:\n                hi = m - 1\n        return res\n    def kanan():\n        lo, hi, res = 0, len(data) - 1, -1\n        while lo <= hi:\n            m = (lo + hi) // 2\n            v = data[m]\n            if v == target:\n                res, lo = m, m + 1\n            elif v < target:\n                lo = m + 1\n            else:\n                hi = m - 1\n        return res\n    l = kiri()\n    return 0 if l == -1 else kanan() - l + 1\n',
    alt1Note: 'Memisahkan fungsi bantu kiri() dan kanan()',
    alt2: 'def hitung_kemunculan_terurut(data, target):\n    def lower_bound(t):\n        lo, hi = 0, len(data)\n        while lo < hi:\n            m = (lo + hi) // 2\n            if data[m] < t:\n                lo = m + 1\n            else:\n                hi = m\n        return lo\n    return lower_bound(target + 1) - lower_bound(target)\n',
    alt2Note: 'Memakai pola half-open interval lower_bound(target + 1) - lower_bound(target)',
    wrong: 'def hitung_kemunculan_terurut(data, target):\n    total = 0\n    for i in range(len(data)):\n        if data[i] == target:\n            total += 1\n    return total\n',
    wrongNote: 'Penghitungan linear O(n) melakukan 1000 akses (melanggar batas <= 25)',
  },
  'py-algo-03-04': {
    alt1: 'def binary_search_rekursif(data, target):\n    def cari(lo, hi):\n        if lo > hi:\n            return -1\n        m = lo + (hi - lo) // 2\n        val = data[m]\n        if val == target:\n            return m\n        return cari(lo, m - 1) if target < val else cari(m + 1, hi)\n    return cari(0, len(data) - 1)\n',
    alt1Note: 'Ekspresi kondisional satu baris untuk cabang kiri/kanan',
    alt2: 'def binary_search_rekursif(data, target):\n    def _helper(arr, x, lo, hi):\n        if lo > hi:\n            return -1\n        mid = (lo + hi) // 2\n        cur = arr[mid]\n        if cur == x:\n            return mid\n        elif cur > x:\n            return _helper(arr, x, lo, mid - 1)\n        else:\n            return _helper(arr, x, mid + 1, hi)\n    return _helper(data, target, 0, len(data) - 1)\n',
    alt2Note: 'Meneruskan data dan target eksplisit ke _helper',
    wrong: 'def binary_search_rekursif(data, target):\n    if not data:\n        return -1\n    mid = len(data) // 2\n    val = data[mid]\n    if val == target:\n        return mid\n    if val > target:\n        return binary_search_rekursif(data[:mid], target)\n    res = binary_search_rekursif(data[mid + 1:], target)\n    return -1 if res == -1 else mid + 1 + res\n',
    wrongNote: 'Memakai slicing data[:mid] / data[mid+1:] yang menyalin elemen pada _Pelacak sehingga akses > 12',
  },
  'py-algo-04-01': {
    alt1: 'def bubble_sort_terhitung(data):\n    arr = data.copy()\n    cmp_cnt, swp_cnt = 0, 0\n    batas = len(arr) - 1\n    while batas > 0:\n        tukar = False\n        for j in range(batas):\n            cmp_cnt += 1\n            if arr[j] > arr[j + 1]:\n                arr[j], arr[j + 1] = arr[j + 1], arr[j]\n                swp_cnt += 1\n                tukar = True\n        if not tukar:\n            break\n        batas -= 1\n    return arr, cmp_cnt, swp_cnt\n',
    alt1Note: 'Loop while batas menyusut dari n - 1 ke 1 dengan early stop',
    alt2: 'def bubble_sort_terhitung(data):\n    arr = [*data]\n    perbandingan = swap = 0\n    for pas in range(1, len(arr)):\n        bersih = True\n        for j in range(len(arr) - pas):\n            perbandingan += 1\n            if arr[j + 1] < arr[j]:\n                tmp = arr[j]\n                arr[j] = arr[j + 1]\n                arr[j + 1] = tmp\n                swap += 1\n                bersih = False\n        if bersih:\n            break\n    return (arr, perbandingan, swap)\n',
    alt2Note: 'Penukaran dengan variabel sementara dan range(1, len(arr))',
    wrong: 'def bubble_sort_terhitung(data):\n    arr = list(data)\n    cmp_cnt, swp_cnt = 0, 0\n    for i in range(len(arr)):\n        for j in range(len(arr) - 1 - i):\n            cmp_cnt += 1\n            if arr[j] > arr[j + 1]:\n                arr[j], arr[j + 1] = arr[j + 1], arr[j]\n                swp_cnt += 1\n    return arr, cmp_cnt, swp_cnt\n',
    wrongNote: 'Tanpa early exit sehingga data terurut 5 elemen melakukan 10 perbandingan bukan 4',
  },
  'py-algo-04-02': {
    alt1: 'def selection_sort_terhitung(data):\n    arr = data[:]\n    cmp_cnt, swp_cnt = 0, 0\n    for i in range(len(arr) - 1):\n        terkecil = i\n        for j in range(i + 1, len(arr)):\n            cmp_cnt += 1\n            if arr[j] < arr[terkecil]:\n                terkecil = j\n        if terkecil != i:\n            arr[i], arr[terkecil] = arr[terkecil], arr[i]\n            swp_cnt += 1\n    return arr, cmp_cnt, swp_cnt\n',
    alt1Note: 'Loop luar berjalan sampai len(arr) - 1 saja',
    alt2: 'def selection_sort_terhitung(data):\n    hasil = list(data)\n    cmp_cnt = swap = 0\n    for i in range(len(hasil)):\n        pos = i\n        for j in range(i + 1, len(hasil)):\n            cmp_cnt += 1\n            if hasil[pos] > hasil[j]:\n                pos = j\n        if pos != i:\n            hasil[pos], hasil[i] = hasil[i], hasil[pos]\n            swap += 1\n    return (hasil, cmp_cnt, swap)\n',
    alt2Note: 'Memakai salinan list(data) dan arah perbandingan hasil[pos] > hasil[j]',
    wrong: 'def selection_sort_terhitung(data):\n    arr = list(data)\n    cmp_cnt = swp = 0\n    for i in range(len(arr)):\n        for j in range(i + 1, len(arr)):\n            cmp_cnt += 1\n            if arr[j] < arr[i]:\n                arr[i], arr[j] = arr[j], arr[i]\n                swp += 1\n    return arr, cmp_cnt, swp\n',
    wrongNote: 'Langsung menukar setiap ketemu lebih kecil (swap > n-1) alih-alih menyimpan idx_min',
  },
  'py-algo-04-03': {
    alt1: 'def insertion_sort_terhitung(data):\n    arr = data[:]\n    perbandingan, geser = 0, 0\n    for i in range(1, len(arr)):\n        val = arr[i]\n        pos = i\n        while pos > 0:\n            perbandingan += 1\n            if arr[pos - 1] > val:\n                arr[pos] = arr[pos - 1]\n                geser += 1\n                pos -= 1\n            else:\n                break\n        arr[pos] = val\n    return arr, perbandingan, geser\n',
    alt1Note: 'Memakai indeks pos > 0 dan membandingkan arr[pos - 1] > val',
    alt2: 'def insertion_sort_terhitung(data):\n    arr = list(data)\n    cmp_cnt = shift_cnt = 0\n    for i in range(1, len(arr)):\n        j = i\n        while j > 0:\n            cmp_cnt += 1\n            if arr[j - 1] > arr[j]:\n                arr[j - 1], arr[j] = arr[j], arr[j - 1]\n                shift_cnt += 1\n                j -= 1\n            else:\n                break\n    return (arr, cmp_cnt, shift_cnt)\n',
    alt2Note: 'Menggeser dengan menukar elemen mundur j - 1',
    wrong: 'def insertion_sort_terhitung(data):\n    arr = list(data)\n    cmp_cnt, shift = 0, 0\n    for i in range(1, len(arr)):\n        for j in range(i, 0, -1):\n            cmp_cnt += 1\n            if arr[j - 1] > arr[j]:\n                arr[j - 1], arr[j] = arr[j], arr[j - 1]\n                shift += 1\n    return arr, cmp_cnt, shift\n',
    wrongNote: 'Lupa break ketika arr[j - 1] <= arr[j] sehingga melakukan 10 perbandingan pada data sudah terurut',
  },
  'py-algo-05-01': {
    alt1: 'def gabung_terurut(kiri, kanan):\n    i = j = langkah = 0\n    out = []\n    while i < len(kiri) and j < len(kanan):\n        langkah += 1\n        if kiri[i] <= kanan[j]:\n            out.append(kiri[i])\n            i += 1\n        else:\n            out.append(kanan[j])\n            j += 1\n    while i < len(kiri):\n        out.append(kiri[i])\n        i += 1\n    while j < len(kanan):\n        out.append(kanan[j])\n        j += 1\n    return out, langkah\n',
    alt1Note: 'Menyalin sisa elemen memakai loop while alih-alih .extend()',
    alt2: 'def gabung_terurut(kiri, kanan):\n    a, b = list(kiri), list(kanan)\n    i = j = c = 0\n    res = []\n    while i < len(a) and j < len(b):\n        c += 1\n        if a[i] > b[j]:\n            res.append(b[j])\n            j += 1\n        else:\n            res.append(a[i])\n            i += 1\n    return res + a[i:] + b[j:], c\n',
    alt2Note: 'Membalik kondisi perbandingan a[i] > b[j] dan menggabung sisa pakai +',
    wrong: 'def gabung_terurut(kiri, kanan):\n    return sorted(kiri + kanan), 0\n',
    wrongNote: 'Memakai sorted() bawaan dengan langkah=0 (melanggar batas perbandingan nyata)',
  },
  'py-algo-05-02': {
    alt1: 'def merge_sort_terhitung(data):\n    def sort_slice(arr):\n        if len(arr) <= 1:\n            return list(arr), 0\n        m = len(arr) // 2\n        l, cl = sort_slice(arr[:m])\n        r, cr = sort_slice(arr[m:])\n        i = j = cm = 0\n        out = []\n        while i < len(l) and j < len(r):\n            cm += 1\n            if l[i] <= r[j]:\n                out.append(l[i]); i += 1\n            else:\n                out.append(r[j]); j += 1\n        return out + l[i:] + r[j:], cl + cr + cm\n    return sort_slice(data)\n',
    alt1Note: 'Menggunakan helper internal sort_slice dengan slice concatenation',
    alt2: 'def merge_sort_terhitung(data):\n    if len(data) < 2:\n        return data[:], 0\n    mid = len(data) // 2\n    kiri, ck = merge_sort_terhitung(data[:mid])\n    kanan, cn = merge_sort_terhitung(data[mid:])\n    hasil, cg = [], 0\n    i = j = 0\n    while i < len(kiri) and j < len(kanan):\n        cg += 1\n        if kanan[j] < kiri[i]:\n            hasil.append(kanan[j])\n            j += 1\n        else:\n            hasil.append(kiri[i])\n            i += 1\n    hasil += kiri[i:] + kanan[j:]\n    return (hasil, ck + cn + cg)\n',
    alt2Note: 'Menguji kanan[j] < kiri[i] untuk menjaga stabilitas elemen sama',
    wrong: 'def merge_sort_terhitung(data):\n    arr = list(data)\n    cmp_cnt = 0\n    for i in range(len(arr)):\n        for j in range(i + 1, len(arr)):\n            cmp_cnt += 1\n            if arr[j] < arr[i]:\n                arr[i], arr[j] = arr[j], arr[i]\n    return arr, cmp_cnt\n',
    wrongNote: 'Pengurutan O(n^2) melakukan 780 perbandingan pada N=40 (gagal batas < 350 / < 2000)',
  },
  'py-algo-05-03': {
    alt1: 'def quick_sort_terhitung(data):\n    if len(data) <= 1:\n        return list(data), 0\n    mid = len(data) // 2\n    pivot = data[mid]\n    sisa = data[:mid] + data[mid + 1:]\n    kiri, kanan = [], []\n    cmp_cnt = 0\n    for x in sisa:\n        cmp_cnt += 1\n        if x <= pivot:\n            kiri.append(x)\n        else:\n            kanan.append(x)\n    lk, ck = quick_sort_terhitung(kiri)\n    rk, cr = quick_sort_terhitung(kanan)\n    return lk + [pivot] + rk, cmp_cnt + ck + cr\n',
    alt1Note: 'Partisi 2-arah (<= pivot vs > pivot) memakai elemen tengah',
    alt2: 'def quick_sort_terhitung(data):\n    arr = list(data)\n    counter = [0]\n    def qs(lo, hi):\n        if lo >= hi:\n            return\n        pivot = arr[(lo + hi) // 2]\n        i, j = lo, hi\n        while i <= j:\n            while arr[i] < pivot:\n                counter[0] += 1\n                i += 1\n            counter[0] += 1\n            while arr[j] > pivot:\n                counter[0] += 1\n                j -= 1\n            counter[0] += 1\n            if i <= j:\n                arr[i], arr[j] = arr[j], arr[i]\n                i += 1\n                j -= 1\n        if lo < j:\n            qs(lo, j)\n        if i < hi:\n            qs(i, hi)\n    qs(0, len(arr) - 1)\n    return arr, counter[0]\n',
    alt2Note: 'Hoare partition in-place pada salinan list dengan pivot tengah',
    wrong: 'def quick_sort_terhitung(data):\n    if len(data) <= 1:\n        return list(data), 0\n    pivot = data[0]\n    kiri, kanan = [], []\n    cmp_cnt = 0\n    for x in data[1:]:\n        cmp_cnt += 1\n        if x < pivot:\n            kiri.append(x)\n        else:\n            kanan.append(x)\n    lk, ck = quick_sort_terhitung(kiri)\n    rk, cr = quick_sort_terhitung(kanan)\n    return lk + [pivot] + rk, cmp_cnt + ck + cr\n',
    wrongNote: 'Memakai data[0] sebagai pivot sehingga list terurut memakan 780 perbandingan pada N=40 (O(n^2))',
  },
  'py-algo-06-01': {
    alt1: 'def cek_palindrom_bersih(teks):\n    l, r = 0, len(teks) - 1\n    langkah = 0\n    while l < r:\n        if not teks[l].isalnum():\n            l += 1\n            langkah += 1\n        elif not teks[r].isalnum():\n            r -= 1\n            langkah += 1\n        else:\n            langkah += 1\n            if teks[l].casefold() != teks[r].casefold():\n                return False, langkah\n            l += 1\n            r -= 1\n    return True, langkah\n',
    alt1Note: 'Memakai .casefold() dan if/elif/else tanpa continue',
    alt2: 'def cek_palindrom_bersih(teks):\n    left, right, step = 0, len(teks) - 1, 0\n    while left < right:\n        while left < right and not teks[left].isalnum():\n            left += 1\n            step += 1\n        while left < right and not teks[right].isalnum():\n            right -= 1\n            step += 1\n        if left < right:\n            step += 1\n            if teks[left].lower() != teks[right].lower():\n                return (False, step)\n            left += 1\n            right -= 1\n    return (True, step)\n',
    alt2Note: 'Loop while dalam untuk melewati karakter non-alfanumerik',
    wrong: 'def cek_palindrom_bersih(teks):\n    l, r, step = 0, len(teks) - 1, 0\n    while l < r:\n        step += 1\n        if teks[l].lower() != teks[r].lower():\n            return False, step\n        l += 1\n        r -= 1\n    return True, step\n',
    wrongNote: 'Lupa melewati spasi dan tanda baca sehingga gagal pada kalimat palindrom',
  },
  'py-algo-06-02': {
    alt1: 'def pasangan_terurut(data, target):\n    l, r = 0, len(data) - 1\n    while l < r:\n        s = data[l] + data[r]\n        if s == target:\n            return (data[l], data[r])\n        if s < target:\n            l += 1\n        else:\n            r -= 1\n    return None\n',
    alt1Note: 'Two pointers standar membaca data[l] + data[r] tiap iterasi (<= 2*N akses)',
    alt2: 'def pasangan_terurut(data, target):\n    if len(data) < 2:\n        return None\n    l, r = 0, len(data) - 1\n    vl, vr = data[l], data[r]\n    while l < r:\n        tot = vl + vr\n        if tot == target:\n            return (vl, vr)\n        if tot < target:\n            l += 1\n            vl = data[l]\n        else:\n            r -= 1\n            vr = data[r]\n    return None\n',
    alt2Note: 'Menyimpan nilai vl/vr dalam cache agar tiap elemen dibaca tepat 1 kali',
    wrong: 'def pasangan_terurut(data, target):\n    n = len(data)\n    for i in range(n):\n        for j in range(i + 1, n):\n            if data[i] + data[j] == target:\n                return (data[i], data[j])\n    return None\n',
    wrongNote: 'Nested loop O(n^2) melakukan > 1.200 akses pada N=50 (gagal batas akses)',
  },
  'py-algo-06-03': {
    alt1: 'def hapus_duplikat_terurut(nums):\n    if len(nums) == 0:\n        return (0, [])\n    tulis = 1\n    for baca in range(1, len(nums)):\n        if nums[baca] != nums[tulis - 1]:\n            nums[tulis] = nums[baca]\n            tulis += 1\n    return (tulis, nums[:tulis])\n',
    alt1Note: 'Pointer tulis mulai dari indeks 1 dan membandingkan dengan nums[tulis - 1]',
    alt2: 'def hapus_duplikat_terurut(nums):\n    if not nums:\n        return 0, []\n    slow = 0\n    fast = 1\n    while fast < len(nums):\n        if nums[fast] != nums[slow]:\n            slow += 1\n            nums[slow] = nums[fast]\n        fast += 1\n    return slow + 1, nums[:slow + 1]\n',
    alt2Note: 'Menggunakan loop while dengan increment eksplisit pada fast',
    wrong: 'def hapus_duplikat_terurut(nums):\n    unik = []\n    for x in nums:\n        if not unik or unik[-1] != x:\n            unik.append(x)\n    return len(unik), unik\n',
    wrongNote: 'Membuat list baru tanpa mengubah nums secara in-place',
  },
  'py-algo-07-01': {
    alt1: 'def maks_jumlah_jendela(data, k):\n    n = len(data)\n    if k <= 0 or k > n:\n        return None\n    jendela = sum(data[i] for i in range(k))\n    terbaik = jendela\n    for i in range(k, n):\n        jendela = jendela + data[i] - data[i - k]\n        terbaik = max(terbaik, jendela)\n    return terbaik\n',
    alt1Note: 'Memakai generator sum awal dan max(terbaik, jendela)',
    alt2: 'from collections import deque\n\ndef maks_jumlah_jendela(data, k):\n    if k <= 0 or k > len(data):\n        return None\n    q = deque()\n    cur = 0\n    best = None\n    for x in data:\n        q.append(x)\n        cur += x\n        if len(q) > k:\n            cur -= q.popleft()\n        if len(q) == k and (best is None or cur > best):\n            best = cur\n    return best\n',
    alt2Note: 'Sliding window satu lintasan berbasis deque',
    wrong: 'def maks_jumlah_jendela(data, k):\n    if k <= 0 or k > len(data):\n        return None\n    return max(sum(data[i:i + k]) for i in range(len(data) - k + 1))\n',
    wrongNote: 'Menghitung ulang sum(data[i:i+k]) di tiap posisi (O(n*k), gagal batas akses)',
  },
  'py-algo-07-02': {
    alt1: 'def subarray_terpendek_min(angka, target):\n    l = 0\n    s = 0\n    best = float("inf")\n    for r, v in enumerate(angka):\n        s += v\n        while s >= target:\n            best = min(best, r - l + 1)\n            s -= angka[l]\n            l += 1\n    return 0 if best == float("inf") else best\n',
    alt1Note: 'Memakai enumerate dan sentinel float("inf")',
    alt2: 'def subarray_terpendek_min(angka, target):\n    kiri = kanan = total = 0\n    n = len(angka)\n    hasil = n + 1\n    while kanan < n:\n        total += angka[kanan]\n        kanan += 1\n        while total >= target:\n            if kanan - kiri < hasil:\n                hasil = kanan - kiri\n            total -= angka[kiri]\n            kiri += 1\n    return 0 if hasil > n else hasil\n',
    alt2Note: 'Dynamic window berbasis loop while dengan kanan eksklusif',
    wrong: 'def subarray_terpendek_min(angka, target):\n    n = len(angka)\n    best = n + 1\n    for i in range(n):\n        total = 0\n        for j in range(i, n):\n            total += angka[j]\n            if total >= target:\n                best = min(best, j - i + 1)\n                break\n    return 0 if best > n else best\n',
    wrongNote: 'Nested loop O(n^2) memicu 1.275 akses pada N=50 (gagal batas <= 100)',
  },
  'py-algo-07-03': {
    alt1: 'def karakter_unik_terpanjang(teks):\n    terlihat = set()\n    l = 0\n    maks = 0\n    for r in range(len(teks)):\n        ch = teks[r]\n        while ch in terlihat:\n            terlihat.remove(teks[l])\n            l += 1\n        terlihat.add(ch)\n        maks = max(maks, r - l + 1)\n    return maks\n',
    alt1Note: 'Sliding window dengan set aktif dan loop while penyusut kiri',
    alt2: 'def karakter_unik_terpanjang(teks):\n    idx = {}\n    start = 0\n    best = 0\n    for pos, c in enumerate(teks):\n        if c in idx and idx[c] >= start:\n            start = idx[c] + 1\n        idx[c] = pos\n        best = max(best, pos - start + 1)\n    return best\n',
    alt2Note: 'Memakai enumerate(teks) dan kamus posisi terakhir',
    wrong: 'def karakter_unik_terpanjang(teks):\n    maks = 0\n    for i in range(len(teks)):\n        for j in range(i + 1, len(teks) + 1):\n            pot = teks[i:j]\n            if len(set(pot)) == len(pot):\n                maks = max(maks, len(pot))\n    return maks\n',
    wrongNote: 'Brute force slicing teks[i:j] pada nested loop melampaui batas akses _Pelacak',
  },
  'py-algo-08-01': {
    alt1: 'def tukar_koin_greedy(jumlah, pecahan):\n    res = {}\n    for k in sorted(pecahan, reverse=True):\n        if jumlah >= k:\n            n, jumlah = divmod(jumlah, k)\n            res[k] = n\n    return res\n',
    alt1Note: 'Menggunakan divmod(jumlah, k) saat jumlah >= k',
    alt2: 'def tukar_koin_greedy(jumlah, pecahan):\n    urut = sorted(pecahan)\n    urut.reverse()\n    out = {}\n    sisa = jumlah\n    for nominal in urut:\n        banyak = 0\n        while sisa >= nominal:\n            sisa -= nominal\n            banyak += 1\n        if banyak:\n            out[nominal] = banyak\n    return out\n',
    alt2Note: 'Mengurutkan salinan ascending lalu .reverse() dan pengurangan berulang',
    wrong: 'def tukar_koin_greedy(jumlah, pecahan):\n    hasil = {}\n    sisa = jumlah\n    for koin in pecahan:\n        keping = sisa // koin\n        if keping > 0:\n            hasil[koin] = keping\n            sisa %= koin\n    return hasil\n',
    wrongNote: 'Lupa mengurutkan pecahan dari terbesar ke terkecil sebelum greedy loop',
  },
  'py-algo-08-02': {
    alt1: 'def jadwalkan_aktivitas_maks(daftar_interval):\n    urut = sorted(daftar_interval, key=lambda x: (x[2], x[1]))\n    hasil = []\n    akhir = -float("inf")\n    for nama, mulai, selesai in urut:\n        if mulai >= akhir:\n            hasil.append(nama)\n            akhir = selesai\n    return hasil\n',
    alt1Note: 'Tie-breaker waktu mulai setelah waktu selesai dan sentinel -inf',
    alt2: 'def jadwalkan_aktivitas_maks(daftar_interval):\n    if not daftar_interval:\n        return []\n    urut = sorted(daftar_interval, key=lambda item: item[2])\n    dipilih = [urut[0][0]]\n    batas = urut[0][2]\n    for nama, mulai, selesai in urut[1:]:\n        if mulai >= batas:\n            dipilih.append(nama)\n            batas = selesai\n    return dipilih\n',
    alt2Note: 'Mengambil elemen pertama hasil urut selesai paling awal lalu iterasi sisanya',
    wrong: 'def jadwalkan_aktivitas_maks(daftar_interval):\n    terpilih = []\n    batas = None\n    for nama, mulai, selesai in sorted(daftar_interval, key=lambda x: x[1]):\n        if batas is None or mulai >= batas:\n            terpilih.append(nama)\n            batas = selesai\n    return terpilih\n',
    wrongNote: 'Mengurutkan berdasarkan waktu mulai x[1], bukan waktu selesai x[2]',
  },
  'py-algo-08-03': {
    alt1: 'def muat_kontainer_maks(daftar_paket, kapasitas):\n    muatan, berat_tot = [], 0\n    for kode, w in sorted(daftar_paket, key=lambda x: x[1]):\n        if berat_tot + w > kapasitas:\n            break\n        muatan.append(kode)\n        berat_tot += w\n    return {"paket": muatan, "total_berat": berat_tot}\n',
    alt1Note: 'Langsung break setelah daftar terurut menaik melebihi kapasitas',
    alt2: 'def muat_kontainer_maks(daftar_paket, kapasitas):\n    terpilih = []\n    sisa = kapasitas\n    for kode, berat in sorted(daftar_paket, key=lambda item: item[1]):\n        if berat <= sisa:\n            terpilih.append(kode)\n            sisa -= berat\n    return {"paket": terpilih, "total_berat": kapasitas - sisa}\n',
    alt2Note: 'Melacak sisa kapasitas dan menghitung total_berat = kapasitas - sisa',
    wrong: 'def muat_kontainer_maks(daftar_paket, kapasitas):\n    terpilih = []\n    total_berat = 0\n    for kode, berat in sorted(daftar_paket, key=lambda p: p[1], reverse=True):\n        if total_berat + berat <= kapasitas:\n            terpilih.append(kode)\n            total_berat += berat\n    return {"paket": terpilih, "total_berat": total_berat}\n',
    wrongNote: 'Mengurutkan paket dari paling berat (reverse=True) sehingga jumlah paket tidak maksimal',
  },
  'py-algo-09-01': {
    alt1: 'def buat_kombinasi_paket(items, ukuran):\n    if ukuran < 0 or ukuran > len(items):\n        return []\n    res = []\n    def bt(idx, path):\n        if len(path) == ukuran:\n            res.append(path[:])\n            return\n        for j in range(idx, len(items)):\n            path.append(items[j])\n            bt(j + 1, path)\n            path.pop()\n    bt(0, [])\n    return res\n',
    alt1Note: 'Menyalin kombinasi via path[:] dengan parameter path eksplisit',
    alt2: 'def buat_kombinasi_paket(items, ukuran):\n    if ukuran < 0 or ukuran > len(items):\n        return []\n    if ukuran == 0:\n        return [[]]\n    hasil = []\n    def pilih(i, cur):\n        if len(cur) == ukuran:\n            hasil.append(cur)\n            return\n        if i >= len(items):\n            return\n        pilih(i + 1, cur + [items[i]])\n        pilih(i + 1, cur)\n    pilih(0, [])\n    return hasil\n',
    alt2Note: 'Pola include/exclude rekursif membuat list baru cur + [items[i]]',
    wrong: 'def buat_kombinasi_paket(items, ukuran):\n    if ukuran < 0 or ukuran > len(items):\n        return []\n    hasil, jalur = [], []\n    def bt(mulai):\n        if len(jalur) == ukuran:\n            hasil.append(jalur)\n            return\n        for i in range(mulai, len(items)):\n            jalur.append(items[i])\n            bt(i + 1)\n            jalur.pop()\n    bt(0)\n    return hasil\n',
    wrongNote: 'Menulis hasil.append(jalur) tanpa menyalin list sehingga seluruh kombinasi menjadi []',
  },
  'py-algo-09-02': {
    alt1: 'def subset_jumlah_target(kandidat, target):\n    nums = sorted(kandidat)\n    out, path = [], []\n    def dfs(start, total):\n        if total == target:\n            out.append(path.copy())\n            return\n        for i in range(start, len(nums)):\n            if total + nums[i] > target:\n                break\n            if i > start and nums[i] == nums[i - 1]:\n                continue\n            path.append(nums[i])\n            dfs(i + 1, total + nums[i])\n            path.pop()\n    dfs(0, 0)\n    return out\n',
    alt1Note: 'Melacak total menaik dan menghentikan cabang saat total + nums[i] > target',
    alt2: 'def subset_jumlah_target(kandidat, target):\n    urut = sorted(kandidat)\n    hasil = []\n    def cari(idx, sisa, jalur):\n        if sisa == 0:\n            hasil.append(list(jalur))\n            return\n        terpakai = set()\n        for i in range(idx, len(urut)):\n            if urut[i] > sisa:\n                break\n            if urut[i] in terpakai:\n                continue\n            terpakai.add(urut[i])\n            jalur.append(urut[i])\n            cari(i + 1, sisa - urut[i], jalur)\n            jalur.pop()\n    cari(0, target, [])\n    return hasil\n',
    alt2Note: 'Menyaring duplikat tiap kedalaman menggunakan set lokal terpakai',
    wrong: 'def subset_jumlah_target(kandidat, target):\n    urut = sorted(kandidat)\n    hasil, jalur = [], []\n    def bt(mulai, sisa):\n        if sisa == 0:\n            hasil.append(list(jalur))\n            return\n        for i in range(mulai, len(urut)):\n            if urut[i] > sisa:\n                break\n            jalur.append(urut[i])\n            bt(i + 1, sisa - urut[i])\n            jalur.pop()\n    bt(0, target)\n    return hasil\n',
    wrongNote: 'Lupa melewati kandidat kembar di kedalaman sama sehingga menghasilkan kombinasi duplikat',
  },
  'py-algo-09-03': {
    alt1: 'def cari_jalur_labirin(grid):\n    if not grid or not grid[0]:\n        return None\n    r_tot, c_tot = len(grid), len(grid[0])\n    if grid[0][0] == 1 or grid[-1][-1] == 1:\n        return None\n    vis, path = set(), []\n    def dfs(r, c):\n        if r < 0 or r >= r_tot or c < 0 or c >= c_tot or grid[r][c] == 1 or (r, c) in vis:\n            return False\n        vis.add((r, c))\n        path.append((r, c))\n        if (r, c) == (r_tot - 1, c_tot - 1):\n            return True\n        for dr, dc in [(0, 1), (1, 0), (0, -1), (-1, 0)]:\n            if dfs(r + dr, c + dc):\n                return True\n        path.pop()\n        return False\n    return path if dfs(0, 0) else None\n',
    alt1Note: 'Urutan arah eksplorasi kanan-bawah-kiri-atas tetap valid',
    alt2: 'def cari_jalur_labirin(grid):\n    if not grid or not grid[0] or grid[0][0] == 1:\n        return None\n    m, n = len(grid), len(grid[0])\n    vis = {(0, 0)}\n    jalur = [(0, 0)]\n    def rec(r, c):\n        if (r, c) == (m - 1, n - 1):\n            return True\n        for nr, nc in ((r + 1, c), (r, c + 1), (r - 1, c), (r, c - 1)):\n            if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 0 and (nr, nc) not in vis:\n                vis.add((nr, nc))\n                jalur.append((nr, nc))\n                if rec(nr, nc):\n                    return True\n                jalur.pop()\n        return False\n    return jalur if rec(0, 0) else None\n',
    alt2Note: 'Memvalidasi tetangga sebelum melakukan pemanggilan rekursif',
    wrong: 'def cari_jalur_labirin(grid):\n    if not grid or not grid[0]:\n        return None\n    m, n = len(grid), len(grid[0])\n    vis, path = set(), []\n    def dfs(r, c):\n        if not (0 <= r < m and 0 <= c < n) or grid[r][c] == 1 or (r, c) in vis:\n            return False\n        vis.add((r, c))\n        path.append((r, c))\n        if (r, c) == (m - 1, n - 1):\n            return True\n        for dr, dc in [(1, 0), (0, 1), (-1, 0), (0, -1)]:\n            if dfs(r + dr, c + dc):\n                return True\n        return False\n    return path if dfs(0, 0) else None\n',
    wrongNote: 'Lupa path.pop() saat buntu sehingga sel buntu tertinggal di jalur hasil',
  },
  'py-algo-10-01': {
    alt1: 'def koin_minimum_dp(koin_list, target):\n    if target < 0:\n        return -1\n    dp = [float("inf")] * (target + 1)\n    dp[0] = 0\n    for k in koin_list:\n        if k <= 0:\n            continue\n        for x in range(k, target + 1):\n            dp[x] = min(dp[x], dp[x - k] + 1)\n    return -1 if dp[target] == float("inf") else int(dp[target])\n',
    alt1Note: 'Iterasi luar per koin lalu dalam per nominal x dengan sentinel float("inf")',
    alt2: 'def koin_minimum_dp(koin_list, target):\n    if target < 0:\n        return -1\n    dp = [-1] * (target + 1)\n    dp[0] = 0\n    for x in range(1, target + 1):\n        terbaik = None\n        for k in koin_list:\n            if k > 0 and x >= k and dp[x - k] != -1:\n                calon = dp[x - k] + 1\n                if terbaik is None or calon < terbaik:\n                    terbaik = calon\n        if terbaik is not None:\n            dp[x] = terbaik\n    return dp[target]\n',
    alt2Note: 'Menggunakan -1 sebagai penanda state belum terjangkau alih-alih inf',
    wrong: 'def koin_minimum_dp(koin_list, target):\n    if target < 0:\n        return -1\n    cnt = 0\n    sisa = target\n    for k in sorted(koin_list, reverse=True):\n        if k > 0:\n            cnt += sisa // k\n            sisa %= k\n    return cnt if sisa == 0 else -1\n',
    wrongNote: 'Pendekatan greedy gagal pada [1, 3, 4] target 6 (hasil 3 alih-alih 2)',
  },
  'py-algo-10-02': {
    alt1: 'def laba_maks_jeda_hari(keuntungan):\n    prev2, prev1 = 0, 0\n    for val in keuntungan:\n        prev2, prev1 = prev1, max(prev1, prev2 + val)\n    return prev1\n',
    alt1Note: 'Optimasi ruang O(1) menggunakan dua variabel prev2 dan prev1',
    alt2: 'def laba_maks_jeda_hari(keuntungan):\n    n = len(keuntungan)\n    if n == 0:\n        return 0\n    dp = [0] * (n + 1)\n    dp[1] = keuntungan[0]\n    for i in range(2, n + 1):\n        dp[i] = dp[i - 1] if dp[i - 1] > dp[i - 2] + keuntungan[i - 1] else dp[i - 2] + keuntungan[i - 1]\n    return dp[n]\n',
    alt2Note: 'Tabel dp ukuran n + 1 dengan basis dp[0] = 0',
    wrong: 'def laba_maks_jeda_hari(keuntungan):\n    return max(sum(keuntungan[0::2]), sum(keuntungan[1::2]))\n',
    wrongNote: 'Hanya membandingkan jumlah indeks genap vs ganjil sehingga gagal pada [5, 1, 1, 5] (6 vs 10)',
  },
  'py-algo-10-03': {
    alt1: 'def knapsack_kapasitas(daftar_item, kapasitas):\n    if kapasitas <= 0 or not daftar_item:\n        return 0\n    n = len(daftar_item)\n    dp = [[0] * (kapasitas + 1) for _ in range(n + 1)]\n    for i, (w, v) in enumerate(daftar_item, start=1):\n        for c in range(kapasitas + 1):\n            dp[i][c] = dp[i - 1][c]\n            if w > 0 and c >= w:\n                dp[i][c] = max(dp[i][c], dp[i - 1][c - w] + v)\n    return dp[n][kapasitas]\n',
    alt1Note: 'Tabulasi 2D penuh menghasilkan nilai optimal identik dengan DP 1D mundur',
    alt2: 'def knapsack_kapasitas(daftar_item, kapasitas):\n    if kapasitas <= 0:\n        return 0\n    dp = [0] * (kapasitas + 1)\n    for berat, nilai in daftar_item:\n        if 0 < berat <= kapasitas:\n            for cap in range(kapasitas, berat - 1, -1):\n                dp[cap] = max(dp[cap], dp[cap - berat] + nilai)\n    return dp[-1]\n',
    alt2Note: 'Memakai max() dan penyaringan 0 < berat <= kapasitas sebelum loop mundur',
    wrong: 'def knapsack_kapasitas(daftar_item, kapasitas):\n    dp = [0] * (kapasitas + 1)\n    for w, v in daftar_item:\n        for cap in range(w, kapasitas + 1):\n            dp[cap] = max(dp[cap], dp[cap - w] + v)\n    return dp[kapasitas]\n',
    wrongNote: 'Iterasi w maju (unbounded) memakai item (3, 40) dua kali pada kapasitas 6 -> 80 bukan 50',
  },
  'py-algo-11-01': {
    alt1: 'def bangun_graf(daftar_sisi, simpul_terisolasi=None):\n    adj = {}\n    if simpul_terisolasi is not None:\n        for s in simpul_terisolasi:\n            adj[s] = set()\n    for a, b in daftar_sisi:\n        adj.setdefault(a, set()).add(b)\n        adj.setdefault(b, set()).add(a)\n    return {k: sorted(v) for k, v in adj.items()}\n\ndef hitung_komponen(graf):\n    vis = set()\n    def dfs(u):\n        vis.add(u)\n        for v in graf.get(u, []):\n            if v not in vis:\n                dfs(v)\n    cnt = 0\n    for node in graf:\n        if node not in vis:\n            cnt += 1\n            dfs(node)\n    return cnt\n',
    alt1Note: 'DFS rekursif untuk menghitung komponen dan menyisipkan simpul terisolasi di awal',
    alt2: 'def bangun_graf(daftar_sisi, simpul_terisolasi=None):\n    g = {}\n    for u, v in daftar_sisi:\n        if u not in g:\n            g[u] = []\n        if v not in g:\n            g[v] = []\n        if v not in g[u]:\n            g[u].append(v)\n        if u not in g[v]:\n            g[v].append(u)\n    for s in (simpul_terisolasi or []):\n        g.setdefault(s, [])\n    for k in g:\n        g[k].sort()\n    return g\n\ndef hitung_komponen(graf):\n    seen = set()\n    komp = 0\n    for root in graf:\n        if root in seen:\n            continue\n        komp += 1\n        tumpukan = [root]\n        while tumpukan:\n            cur = tumpukan.pop()\n            if cur in seen:\n                continue\n            seen.add(cur)\n            for nxt in graf[cur]:\n                if nxt not in seen:\n                    tumpukan.append(nxt)\n    return komp\n',
    alt2Note: 'Membangun list langsung dengan pengecekan in dan stack DFS menandai seen saat pop',
    wrong: 'def bangun_graf(daftar_sisi, simpul_terisolasi=None):\n    g = {}\n    for u, v in daftar_sisi:\n        g.setdefault(u, []).append(v)\n        g.setdefault(v, []).append(u)\n    return {k: sorted(v) for k, v in g.items()}\n\ndef hitung_komponen(graf):\n    return len(graf)\n',
    wrongNote: 'Tidak menghapus tetangga duplikat, mengabaikan simpul_terisolasi, dan hitung_komponen tidak memakai DFS',
  },
  'py-algo-11-02': {
    alt1: 'from collections import deque\n\ndef bfs_jalur_terpendek(graf, asal, tujuan):\n    if asal not in graf or tujuan not in graf:\n        return (-1, [])\n    q = deque([[asal]])\n    visited = {asal}\n    while q:\n        jalur = q.popleft()\n        kini = jalur[-1]\n        if kini == tujuan:\n            return (len(jalur) - 1, jalur)\n        for tetangga in graf.get(kini, []):\n            if tetangga not in visited:\n                visited.add(tetangga)\n                q.append(jalur + [tetangga])\n    return (-1, [])\n',
    alt1Note: 'Menyimpan jalur utuh di dalam antrean deque alih-alih kamus parent',
    alt2: 'from collections import deque\n\ndef bfs_jalur_terpendek(graf, asal, tujuan):\n    if asal not in graf or tujuan not in graf:\n        return -1, []\n    if asal == tujuan:\n        return 0, [asal]\n    q = deque([(asal, 0)])\n    parent = {asal: None}\n    while q:\n        u, d = q.popleft()\n        for v in graf.get(u, []):\n            if v not in parent:\n                parent[v] = u\n                if v == tujuan:\n                    path = [v]\n                    while path[-1] != asal:\n                        path.append(parent[path[-1]])\n                    path.reverse()\n                    return d + 1, path\n                q.append((v, d + 1))\n    return -1, []\n',
    alt2Note: 'Menggunakan kamus parent sekaligus sebagai penanda visited',
    wrong: 'def bfs_jalur_terpendek(graf, asal, tujuan):\n    if asal not in graf or tujuan not in graf:\n        return -1, []\n    stack = [[asal]]\n    vis = {asal}\n    while stack:\n        jalur = stack.pop()\n        u = jalur[-1]\n        if u == tujuan:\n            return len(jalur) - 1, jalur\n        for v in graf[u]:\n            if v not in vis:\n                vis.add(v)\n                stack.append(jalur + [v])\n    return -1, []\n',
    wrongNote: 'Memakai stack.pop() (DFS) sehingga pada graf bercabang memilih jalur memutar > 1 hop',
  },
  'py-algo-11-03': {
    alt1: 'from collections import deque\n\ndef bfs_terhitung(graf, asal, tujuan):\n    if asal not in graf:\n        return (-1, 0)\n    q = deque([(asal, 0)])\n    vis = set()\n    cnt = 0\n    while q:\n        u, d = q.popleft()\n        if u in vis:\n            continue\n        vis.add(u)\n        cnt += 1\n        if u == tujuan:\n            return (d, cnt)\n        for v in graf.get(u, []):\n            if v not in vis:\n                q.append((v, d + 1))\n    return (-1, cnt)\n',
    alt1Note: 'Mengecek u in vis setelah popleft sebelum menaikkan counter kunjungan',
    alt2: 'from collections import deque\n\ndef bfs_terhitung(graf, asal, tujuan):\n    if asal not in graf:\n        return -1, 0\n    jarak = {asal: 0}\n    q = deque([asal])\n    kunjungan = 0\n    while q:\n        simpul = q.popleft()\n        kunjungan += 1\n        if simpul == tujuan:\n            return jarak[simpul], kunjungan\n        for nxt in graf.get(simpul, []):\n            if nxt not in jarak:\n                jarak[nxt] = jarak[simpul] + 1\n                q.append(nxt)\n    return -1, kunjungan\n',
    alt2Note: 'Menggunakan dict jarak[simpul] sebagai gabungan visited dan pelacak kedalaman',
    wrong: 'from collections import deque\n\ndef bfs_terhitung(graf, asal, tujuan):\n    if asal not in graf:\n        return -1, 0\n    q = deque([(asal, 0)])\n    kunjungan = 0\n    while q and kunjungan < 20:\n        u, d = q.popleft()\n        kunjungan += 1\n        if u == tujuan:\n            return d, kunjungan\n        for v in graf.get(u, []):\n            q.append((v, d + 1))\n    return -1, kunjungan\n',
    wrongNote: 'Tidak melacak visited sehingga mengulang kunjungan pada graf bersiklus (kunjungan 20 > 6)',
  },
  'py-algo-12-01': {
    alt1: 'import csv\nfrom datetime import datetime\n\ndef _ms(arr):\n    if len(arr) <= 1:\n        return arr[:]\n    m = len(arr) // 2\n    l, r = _ms(arr[:m]), _ms(arr[m:])\n    res, i, j = [], 0, 0\n    while i < len(l) and j < len(r):\n        if l[i]["tanggal"] <= r[j]["tanggal"]:\n            res.append(l[i]); i += 1\n        else:\n            res.append(r[j]); j += 1\n    return res + l[i:] + r[j:]\n\ndef muat_saham_terurut(csv_saham, ticker):\n    t_up = ticker.strip().upper()\n    seen, data = set(), []\n    with open(csv_saham, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            if not r or (r.get("ticker") or "").strip().upper() != t_up:\n                continue\n            raw_t = (r.get("tanggal") or "").strip()\n            dt = None\n            for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y"):\n                try:\n                    dt = datetime.strptime(raw_t, fmt).strftime("%Y-%m-%d")\n                    break\n                except ValueError:\n                    pass\n            if not dt:\n                continue\n            try:\n                float((r.get("harga_buka") or "").strip())\n                c = float((r.get("harga_tutup") or "").strip())\n                v = int((r.get("volume") or "").strip())\n            except ValueError:\n                continue\n            if (dt, t_up) not in seen:\n                seen.add((dt, t_up))\n                data.append({"tanggal": dt, "ticker": t_up, "harga_tutup": c, "volume": v})\n    return _ms(data)\n\ndef cari_saham_binary(daftar_terurut, target_tgl):\n    lo, hi, st = 0, len(daftar_terurut) - 1, 0\n    while lo <= hi:\n        st += 1\n        mid = (lo + hi) // 2\n        cur = daftar_terurut[mid]["tanggal"]\n        if cur == target_tgl:\n            return daftar_terurut[mid], st\n        lo, hi = (mid + 1, hi) if cur < target_tgl else (lo, mid - 1)\n    return None, st\n',
    alt1Note: 'Menormalkan tanggal dengan datetime.strptime dan Merge Sort terurut',
    alt2: 'import csv\n\ndef muat_saham_terurut(csv_saham, ticker):\n    def urut(lst):\n        if len(lst) <= 1:\n            return list(lst)\n        m = len(lst) // 2\n        a, b = urut(lst[:m]), urut(lst[m:])\n        out, ia, ib = [], 0, 0\n        while ia < len(a) and ib < len(b):\n            if a[ia]["tanggal"] < b[ib]["tanggal"]:\n                out.append(a[ia]); ia += 1\n            else:\n                out.append(b[ib]); ib += 1\n        return out + a[ia:] + b[ib:]\n    tick_u = ticker.strip().upper()\n    unik, out = set(), []\n    with open(csv_saham, encoding="utf-8", newline="") as f:\n        for row in csv.DictReader(f):\n            if not row:\n                continue\n            tk = (row.get("ticker") or "").strip().upper()\n            if tk != tick_u:\n                continue\n            t = (row.get("tanggal") or "").strip().replace("/", "-")\n            p = t.split("-")\n            if len(p) != 3:\n                continue\n            tgl = f"{p[2]}-{p[1]}-{p[0]}" if len(p[0]) == 2 else t\n            try:\n                float((row.get("harga_buka") or "").strip())\n                ht = float((row.get("harga_tutup") or "").strip())\n                vol = int((row.get("volume") or "").strip())\n            except ValueError:\n                continue\n            if (tgl, tk) not in unik:\n                unik.add((tgl, tk))\n                out.append({"tanggal": tgl, "ticker": tk, "harga_tutup": ht, "volume": vol})\n    return urut(out)\n\ndef cari_saham_binary(daftar_terurut, target_tgl):\n    def rec(lo, hi, cnt):\n        if lo > hi:\n            return None, cnt\n        m = (lo + hi) // 2\n        cnt += 1\n        if daftar_terurut[m]["tanggal"] == target_tgl:\n            return daftar_terurut[m], cnt\n        if daftar_terurut[m]["tanggal"] < target_tgl:\n            return rec(m + 1, hi, cnt)\n        return rec(lo, m - 1, cnt)\n    return rec(0, len(daftar_terurut) - 1, 0)\n',
    alt2Note: 'Binary Search rekursif berbasis indeks dan Merge Sort lokal',
    wrong: 'import csv\n\ndef muat_saham_terurut(csv_saham, ticker):\n    out = []\n    with open(csv_saham, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            if not r:\n                continue\n            if (r.get("ticker") or "").strip().upper() == ticker.strip().upper():\n                try:\n                    out.append({"tanggal": r["tanggal"].strip(), "ticker": ticker.strip().upper(), "harga_tutup": float(r["harga_tutup"]), "volume": int(r["volume"])})\n                except ValueError:\n                    continue\n    return out\n\ndef cari_saham_binary(daftar_terurut, target_tgl):\n    langkah = 0\n    for row in daftar_terurut:\n        langkah += 1\n        if row["tanggal"] == target_tgl:\n            return row, langkah\n    return None, langkah\n',
    wrongNote: 'Tidak menormalkan tanggal/duplikat/urut dan memakai linear scan (> 4 langkah)',
  },
  'py-algo-12-02': {
    alt1: 'def analisis_tren_saham(daftar_harga, k):\n    n = len(daftar_harga)\n    rata = None\n    if 0 < k <= n:\n        s = sum(daftar_harga[i] for i in range(k))\n        m = s\n        for i in range(k, n):\n            s += daftar_harga[i] - daftar_harga[i - k]\n            m = max(m, s)\n        rata = round(m / k, 2)\n    untung = 0.0\n    min_h = None\n    for i in range(n):\n        h = daftar_harga[i]\n        if min_h is None or h < min_h:\n            min_h = h\n        elif h - min_h > untung:\n            untung = h - min_h\n    return {"rata_tertinggi_k": rata, "profit_maks": round(untung, 2)}\n',
    alt1Note: 'Menghitung sliding window dan one-pass profit dengan dua loop O(n) terpisah',
    alt2: 'from collections import deque\n\ndef analisis_tren_saham(daftar_harga, k):\n    n = len(daftar_harga)\n    q = deque()\n    jendela_sum = 0.0\n    maks_sum = None\n    min_beli = None\n    maks_profit = 0.0\n    for h in daftar_harga:\n        if min_beli is None or h < min_beli:\n            min_beli = h\n        elif h - min_beli > maks_profit:\n            maks_profit = h - min_beli\n        if 0 < k <= n:\n            q.append(h)\n            jendela_sum += h\n            if len(q) > k:\n                jendela_sum -= q.popleft()\n            if len(q) == k and (maks_sum is None or jendela_sum > maks_sum):\n                maks_sum = jendela_sum\n    rata = round(maks_sum / k, 2) if maks_sum is not None else None\n    return {"rata_tertinggi_k": rata, "profit_maks": round(maks_profit, 2)}\n',
    alt2Note: 'Satu lintasan tunggal menggabungkan deque sliding window dan pelacakan min_beli',
    wrong: 'def analisis_tren_saham(daftar_harga, k):\n    n = len(daftar_harga)\n    rata = None if k <= 0 or k > n else round(max(sum(daftar_harga[i:i + k]) for i in range(n - k + 1)) / k, 2)\n    profit = 0.0\n    for i in range(n):\n        for j in range(i + 1, n):\n            profit = max(profit, daftar_harga[j] - daftar_harga[i])\n    return {"rata_tertinggi_k": rata, "profit_maks": round(profit, 2)}\n',
    wrongNote: 'Memakai O(n*k) sum slice dan O(n^2) nested loop sehingga melanggar batas akses _Pelacak',
  },
  'py-algo-12-03': {
    alt1: 'import csv\nimport json\nfrom collections import deque\n\ndef rekomendasi_rute_dan_paket(graf_kota, csv_penjualan, asal, anggaran_unit, json_keluar):\n    seen = set()\n    kota_tot, prod = {}, {}\n    with open(csv_penjualan, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            if not r:\n                continue\n            tid = (r.get("transaksi_id") or "").strip()\n            if not tid or tid in seen:\n                continue\n            seen.add(tid)\n            try:\n                q = int((r.get("jumlah") or "").strip())\n                h = int((r.get("harga_satuan") or "").replace("Rp", "").replace(".", "").replace(" ", ""))\n            except ValueError:\n                continue\n            if q <= 0 or h <= 0:\n                continue\n            k = (r.get("kota") or "").strip().title()\n            p = (r.get("produk") or "").strip().title()\n            kota_tot[k] = kota_tot.get(k, 0) + q * h\n            cur = prod.setdefault(p, [0, 0])\n            cur[0] += q\n            cur[1] += q * h\n    rute = {}\n    if asal in graf_kota:\n        q = deque([(asal, 0)])\n        vis = {asal}\n        while q:\n            u, d = q.popleft()\n            if u in kota_tot:\n                rute[u] = {"jarak_hop": d, "total_omzet": kota_tot[u]}\n            for v in graf_kota[u]:\n                if v not in vis:\n                    vis.add(v)\n                    q.append((v, d + 1))\n    barang = list(prod.items())\n    n = len(barang)\n    dp = [[0] * (anggaran_unit + 1) for _ in range(n + 1)]\n    for i in range(1, n + 1):\n        nama, (u, omz) = barang[i - 1]\n        for c in range(anggaran_unit + 1):\n            dp[i][c] = dp[i - 1][c]\n            if u <= c:\n                dp[i][c] = max(dp[i][c], dp[i - 1][c - u] + omz)\n    paket = []\n    c = anggaran_unit\n    for i in range(n, 0, -1):\n        if dp[i][c] != dp[i - 1][c]:\n            nama, (u, _) = barang[i - 1]\n            paket.append(nama)\n            c -= u\n    out = {"asal": asal, "rute_kota": rute, "paket_terpilih": paket, "omzet_paket": dp[n][anggaran_unit]}\n    with open(json_keluar, "w", encoding="utf-8") as f:\n        json.dump(out, f)\n    return out\n',
    alt1Note: 'Tabel DP 2D dengan backtracking rekonstruksi paket_terpilih',
    alt2: 'import csv\nimport json\nfrom collections import deque\n\ndef rekomendasi_rute_dan_paket(graf_kota, csv_penjualan, asal, anggaran_unit, json_keluar):\n    ids, kota_omz, produk_map = set(), {}, {}\n    with open(csv_penjualan, encoding="utf-8", newline="") as f:\n        rd = csv.reader(f)\n        next(rd)\n        for col in rd:\n            if len(col) < 8:\n                continue\n            tid = col[0].strip()\n            if not tid or tid in ids:\n                continue\n            ids.add(tid)\n            try:\n                q = int(col[5].strip())\n                h = int(col[6].replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if q > 0 and h > 0:\n                k = col[7].strip().title()\n                p = col[3].strip().title()\n                kota_omz[k] = kota_omz.get(k, 0) + q * h\n                d = produk_map.setdefault(p, [0, 0])\n                d[0] += q\n                d[1] += q * h\n    rute = {}\n    antrean = deque([(asal, 0)]) if asal in graf_kota else deque()\n    vis = {asal}\n    while antrean:\n        c, hop = antrean.popleft()\n        if c in kota_omz:\n            rute[c] = {"jarak_hop": hop, "total_omzet": kota_omz[c]}\n        for tet in graf_kota.get(c, []):\n            if tet not in vis:\n                vis.add(tet)\n                antrean.append((tet, hop + 1))\n    dp = [(0, []) for _ in range(anggaran_unit + 1)]\n    for nama, (u, omz) in produk_map.items():\n        for cap in range(anggaran_unit, u - 1, -1):\n            val = dp[cap - u][0] + omz\n            if val > dp[cap][0]:\n                dp[cap] = (val, dp[cap - u][1] + [nama])\n    res = {"asal": asal, "rute_kota": rute, "paket_terpilih": dp[anggaran_unit][1], "omzet_paket": dp[anggaran_unit][0]}\n    with open(json_keluar, "w", encoding="utf-8") as f:\n        f.write(json.dumps(res, indent=2))\n    return res\n',
    alt2Note: 'Memakai csv.reader dan menyimpan tuple (nilai, daftar_nama) di DP 1D',
    wrong: 'import csv\nimport json\nfrom collections import deque\n\ndef rekomendasi_rute_dan_paket(graf_kota, csv_penjualan, asal, anggaran_unit, json_keluar):\n    seen, kota_omz, produk_map = set(), {}, {}\n    with open(csv_penjualan, "r", encoding="utf-8", newline="") as f:\n        for r in csv.DictReader(f):\n            if not r:\n                continue\n            tid = (r.get("transaksi_id") or "").strip()\n            if not tid or tid in seen:\n                continue\n            seen.add(tid)\n            try:\n                q = int((r.get("jumlah") or "").strip())\n                h = int((r.get("harga_satuan") or "").replace("Rp", "").replace(".", "").strip())\n            except ValueError:\n                continue\n            if q > 0 and h > 0:\n                k = (r.get("kota") or "").strip().title()\n                p = (r.get("produk") or "").strip().title()\n                kota_omz[k] = kota_omz.get(k, 0) + q * h\n                d = produk_map.setdefault(p, [0, 0])\n                d[0] += q\n                d[1] += q * h\n    rute = {}\n    q = deque([(asal, 0)])\n    vis = {asal}\n    while q:\n        c, hop = q.popleft()\n        if c in kota_omz:\n            rute[c] = {"jarak_hop": hop, "total_omzet": kota_omz[c]}\n        for tet in graf_kota.get(c, []):\n            if tet not in vis:\n                vis.add(tet)\n                q.append((tet, hop + 1))\n    paket, tot, sisa = [], 0, anggaran_unit\n    for nama, (u, omz) in sorted(produk_map.items(), key=lambda x: x[1][1] / x[1][0], reverse=True):\n        if u <= sisa:\n            paket.append(nama)\n            sisa -= u\n            tot += omz\n    res = {"asal": asal, "rute_kota": rute, "paket_terpilih": paket, "omzet_paket": tot}\n    with open(json_keluar, "w", encoding="utf-8") as f:\n        json.dump(res, f)\n    return res\n',
    wrongNote: 'Memakai greedy rasio omzet/unit alih-alih DP 0/1 Knapsack (omzet 1.385.000 bukan 1.830.000 pada anggaran 15)',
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
  const courseDirs = (await readdir(contentRoot, { withFileTypes: true })).filter((d) => d.isDirectory());
  const exercises: Array<{ course: string; file: string; ex: ExerciseDefinition }> = [];

  for (const courseDir of courseDirs) {
    const course = courseDir.name;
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

  const datasets = await loadDatasetsFromDisk();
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
    const { displayResult, validation } = await evaluateExercise(
      async (request) => {
        if (course !== 'sql') {
          await resetPython();
          return executePython(pythonRuntime, { ...request, datasets });
        }
        return executeSql(db, request);
      },
      ex,
      code,
    );
    return { res: displayResult, val: validation };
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
