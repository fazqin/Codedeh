import { useEffect, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import { PythonRunner } from '../lib/runners';

const EXAMPLE = 'nama = input("Siapa namamu? ")\nprint(f"Halo, {nama}!")\n';
const INFINITE = 'while True:\n    pass\n';

export default function Playground() {
  const [code, setCode] = useState(EXAMPLE);
  const [stdin, setStdin] = useState('Dunia');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);
  const [needsRestart, setNeedsRestart] = useState(false);
  const runner = useRef<PythonRunner | null>(null);

  useEffect(() => () => runner.current?.stop(), []);

  async function run() {
    runner.current ??= new PythonRunner();
    setRunning(true);
    setOutput(needsRestart ? 'Memulai ulang runtime…' : 'Menjalankan kode…');
    setNeedsRestart(false);
    const result = await runner.current.run({ code, stdin, timeoutMs: 10_000 });
    setOutput(result.ok ? (result.stdout || '(tidak ada output)') : (result.error ?? 'Terjadi kesalahan.'));
    setNeedsRestart(Boolean(result.timedOut));
    setRunning(false);
  }

  function stop() {
    runner.current?.stop();
    setNeedsRestart(true);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block font-semibold">Kode Python</label>
        <CodeEditor value={code} onChange={setCode} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={run} disabled={running} className="rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">Run</button>
        <button type="button" onClick={stop} disabled={!running} className="rounded border border-slate-400 px-4 py-2 font-semibold disabled:opacity-50">Stop</button>
        <button type="button" onClick={() => setCode(EXAMPLE)} disabled={running} className="rounded border border-slate-400 px-4 py-2 disabled:opacity-50">Contoh input</button>
        <button type="button" onClick={() => setCode(INFINITE)} disabled={running} className="rounded border border-slate-400 px-4 py-2 disabled:opacity-50">Contoh timeout</button>
      </div>
      <div>
        <label htmlFor="stdin" className="mb-1 block font-semibold">Input (satu baris per input)</label>
        <textarea id="stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} className="w-full rounded border border-slate-300 p-2 font-mono" />
      </div>
      <div>
        <h2 className="mb-1 font-semibold">Output</h2>
        <pre aria-live="polite" className="min-h-20 overflow-auto whitespace-pre-wrap rounded bg-slate-900 p-3 text-slate-100">{output}</pre>
      </div>
    </div>
  );
}
