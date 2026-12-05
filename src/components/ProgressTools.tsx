import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { exportProgress, importProgress } from '../lib/progress';

interface Props {
  compact?: boolean;
}

export default function ProgressTools({ compact = false }: Props) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function download() {
    setError('');
    try {
      const data = await exportProgress();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'codehollow-progress.json';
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

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={download}
            className="stone-btn stone-btn-compact font-pixel-ui px-2.5 py-1.5 text-center text-xs font-semibold"
          >
            Export JSON
          </button>
          <label className="stone-btn stone-btn-compact font-pixel-ui inline-flex cursor-pointer items-center justify-center px-2.5 py-1.5 text-center text-xs font-semibold">
            Import JSON
            <input type="file" accept="application/json,.json" onChange={upload} className="sr-only" />
          </label>
        </div>
        {message && <p role="status" className="text-xs text-[var(--pixel-success)]">{message}</p>}
        {error && <p role="alert" className="text-xs text-[var(--pixel-error)]">{error}</p>}
      </div>
    );
  }

  return <section className="space-y-3 rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5 text-[var(--pixel-text)]">
    <h2 className="font-pixel-ui text-lg font-semibold">Progres</h2>
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={download} className="stone-btn stone-btn-compact font-pixel-ui px-3.5 py-2 text-sm font-semibold">Export JSON</button>
      <label className="stone-btn stone-btn-compact font-pixel-ui inline-flex cursor-pointer items-center px-3.5 py-2 text-sm font-semibold">Import JSON<input type="file" accept="application/json,.json" onChange={upload} className="sr-only" /></label>
    </div>
    {message && <p role="status" className="text-sm text-[var(--pixel-success)]">{message}</p>}
    {error && <p role="alert" className="text-sm text-[var(--pixel-error)]">{error}</p>}
  </section>;
}
