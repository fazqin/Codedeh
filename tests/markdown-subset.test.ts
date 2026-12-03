import { describe, expect, it } from 'vitest';
import { parseInlineTokens, parseMarkdownSubset } from '../src/lib/markdown-subset';

describe('markdown-subset parser', () => {
  it('mem-parse inline code dan tebal tanpa HTML mentah', () => {
    expect(parseInlineTokens('Pakai `math.ceil(2.1)` untuk **hasil** <aman>.')).toEqual([
      { type: 'text', value: 'Pakai ' },
      { type: 'code', value: 'math.ceil(2.1)' },
      { type: 'text', value: ' untuk ' },
      { type: 'strong', value: 'hasil' },
      { type: 'text', value: ' <aman>.' },
    ]);
  });

  it('mem-parse paragraf, blok kode berpagar, dan daftar bernomor', () => {
    const md = [
      'Cetak sapaan dari `nama`.',
      '',
      '**Contoh serupa:**',
      '```python',
      'kota = input()',
      'print(f"Asal: {kota}")',
      '```',
      '',
      '**Langkah:**',
      '1. Baca masukan ke `nama`.',
      '2. Cetak dengan `f-string`.',
    ].join('\n');

    expect(parseMarkdownSubset(md)).toEqual([
      {
        type: 'paragraph',
        inlines: [
          { type: 'text', value: 'Cetak sapaan dari ' },
          { type: 'code', value: 'nama' },
          { type: 'text', value: '.' },
        ],
      },
      {
        type: 'paragraph',
        inlines: [{ type: 'strong', value: 'Contoh serupa:' }],
      },
      {
        type: 'code',
        lang: 'python',
        content: 'kota = input()\nprint(f"Asal: {kota}")',
      },
      {
        type: 'paragraph',
        inlines: [{ type: 'strong', value: 'Langkah:' }],
      },
      {
        type: 'ordered-list',
        items: [
          [
            { type: 'text', value: 'Baca masukan ke ' },
            { type: 'code', value: 'nama' },
            { type: 'text', value: '.' },
          ],
          [
            { type: 'text', value: 'Cetak dengan ' },
            { type: 'code', value: 'f-string' },
            { type: 'text', value: '.' },
          ],
        ],
      },
    ]);
  });

  it('memperlakukan tag mirip skrip sebagai teks biasa dan aman pada blok kode tak tertutup', () => {
    const blocks = parseMarkdownSubset('<script>alert(1)</script>\n\n```python\nx = 1');
    expect(blocks).toEqual([
      { type: 'paragraph', inlines: [{ type: 'text', value: '<script>alert(1)</script>' }] },
      { type: 'code', lang: 'python', content: 'x = 1' },
    ]);
  });
});
