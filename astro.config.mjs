// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { copyFileSync, mkdirSync } from 'node:fs';

/** @param {string} source @param {string} target @param {string[]} files */

function copyAssets(source, target, files) {
  mkdirSync(target, { recursive: true });
  for (const file of files) copyFileSync(`${source}/${file}`, `${target}/${file}`);
}

const runtimeAssets = {
  name: 'runtime-assets',
  buildStart() {
    copyAssets('node_modules/pyodide', 'public/pyodide', ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']);
  },
};

const pglite = '@electric-sql/pglite';

export default defineConfig({
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss(), runtimeAssets],
    optimizeDeps: {
      exclude: ['pyodide', pglite],
      include: ['codemirror', '@codemirror/lang-python', '@codemirror/lang-sql'],
    },
  },
});
