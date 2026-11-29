import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { exportProgress, importProgress } from '../lib/progress';

export default function ProgressTools() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function download() {
    setError('');
    try {
      const data = await exportProgress();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'codingdeh-progress.json';
      link.click();
      URL.revokeObjectURL(url);
      setMessage('Progres diekspor.');
    } catch (value) { setError(value instanceof Error ? value.message : String(value)); }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try { await importProgress(file); setMessage('Progres diimpor. Muat ulang halaman untuk melihat perubahan.'); }
    catch (value) { setError(value instanceof Error ? value.message : 'File progres tidak valid.'); }
    event.target.value = '';
  }

  return <section className="space-y-2 rounded border border-slate-200 p-4">
    <h2 className="font-semibold">Progres</h2>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={download} className="rounded border border-slate-400 px-3 py-2">Export JSON</button>
      <label className="cursor-pointer rounded border border-slate-400 px-3 py-2">Import JSON<input type="file" accept="application/json,.json" onChange={upload} className="sr-only" /></label>
    </div>
    {message && <p role="status" className="text-green-700">{message}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </section>;
}
