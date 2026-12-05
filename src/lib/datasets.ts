export const DATASET_FILES = [
  'nilai_mahasiswa.csv',
  'harga_saham.csv',
  'pelanggan.csv',
  'penjualan.csv',
] as const;

export type DatasetMap = Record<string, string>;

export interface DatasetInfo {
  filename: string;
  columns: string;
}

export const DATASET_LIST: DatasetInfo[] = [
  {
    filename: 'nilai_mahasiswa.csv',
    columns: 'mahasiswa_id, nama, jurusan, semester, nilai_akhir, status',
  },
  {
    filename: 'harga_saham.csv',
    columns: 'tanggal, ticker, harga_buka, harga_tutup, volume',
  },
  {
    filename: 'pelanggan.csv',
    columns: 'pelanggan_id, nama, kota, bergabung, segmen',
  },
  {
    filename: 'penjualan.csv',
    columns: 'transaksi_id, tanggal, pelanggan_id, produk, kategori, jumlah, harga_satuan, kota',
  },
];

/** Encode UTF-8 string into base64 safely in both browser and Node workers. */
export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
