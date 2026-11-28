// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { copyFileSync, mkdirSync } from 'node:fs';

const pyodideAssets = {
  name: 'pyodide-assets',
  buildStart() {
    mkdirSync('public/pyodide', { recursive: true });
    for (const file of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
      copyFileSync(`node_modules/pyodide/${file}`, `public/pyodide/${file}`);
    }
  },
};

export default defineConfig({
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss(), pyodideAssets],
    optimizeDeps: {
      exclude: ['pyodide'],
      include: ['codemirror', '@codemirror/lang-python'],
    },
  },
});
