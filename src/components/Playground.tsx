import { useEffect, useMemo, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import TerminalPanel from './TerminalPanel';
import { PythonRunner, SqlRunner } from '../lib/runners';
import type { SqlRows } from '../lib/sql-results';
import {
  PLAYGROUND_PRESETS,
  PYTHON_STARTER,
  SQL_PLAYGROUND_SETUP,
  SQL_STARTER,
  type PlaygroundLanguage,
  type PlaygroundPreset,
} from '../lib/playground-presets';

/** Two-panel interactive Python and SQL playground. */
export default function Playground() {
  const [language, setLanguage] = useState<PlaygroundLanguage>('python');
  const [mobileTab, setMobileTab] = useState<'guide' | 'code'>('guide');
  const [codeByLang, setCodeByLang] = useState<Record<PlaygroundLanguage, string>>({
    python: PYTHON_STARTER,
    sql: SQL_STARTER,
  });
  const [stdin, setStdin] = useState('Rani\n85');
  const [output, setOutput] = useState('');
  const [rows, setRows] = useState<SqlRows | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [running, setRunning] = useState(false);
  const [needsRestart, setNeedsRestart] = useState(false);

  const pythonRunner = useRef<PythonRunner | null>(null);
  const sqlRunner = useRef<SqlRunner | null>(null);

  useEffect(() => {
    return () => {
      pythonRunner.current?.stop();
      sqlRunner.current?.stop();
    };
  }, []);

  const presets = useMemo(
    () => PLAYGROUND_PRESETS.filter((item) => item.language === language),
    [language],
  );

  function switchLanguage(next: PlaygroundLanguage): void {
    if (running) stop();
    setLanguage(next);
    setOutput('');
    setRows(null);
    setHasRun(false);
  }

  function loadPreset(preset: PlaygroundPreset): void {
    if (running) stop();
    setCodeByLang((prev) => ({ ...prev, [preset.language]: preset.code }));
    if (preset.stdin !== undefined) setStdin(preset.stdin);
    setOutput('');
    setRows(null);
    setHasRun(false);
    setMobileTab('code');
  }

  function resetEditor(): void {
    if (running) stop();
    setCodeByLang((prev) => ({
      ...prev,
      [language]: language === 'python' ? PYTHON_STARTER : SQL_STARTER,
    }));
    setOutput('');
    setRows(null);
    setHasRun(false);
  }

  async function run(): Promise<void> {
    setRunning(true);
    setHasRun(true);
    setRows(null);
    setOutput(
      language === 'python' && needsRestart
        ? 'Memulai ulang runtime…'
        : 'Menjalankan kode…',
    );
    if (language === 'python') setNeedsRestart(false);

    if (language === 'python') {
      pythonRunner.current ??= new PythonRunner();
      const result = await pythonRunner.current.run({
        code: codeByLang.python,
        stdin,
        timeoutMs: 10_000,
      });
      setOutput(
        result.ok
          ? result.stdout || '(tidak ada output)'
          : (result.error ?? 'Terjadi kesalahan.'),
      );
      setNeedsRestart(Boolean(result.timedOut));
    } else {
      sqlRunner.current ??= new SqlRunner();
      const result = await sqlRunner.current.run({
        code: codeByLang.sql,
        setupSql: SQL_PLAYGROUND_SETUP,
        timeoutMs: 10_000,
      });
      setRows(result.rows ?? null);
      setOutput(result.ok ? '' : (result.error ?? 'Terjadi kesalahan.'));
    }
    setRunning(false);
  }

  function stop(): void {
    if (language === 'python') {
      pythonRunner.current?.stop();
      setNeedsRestart(true);
    } else {
      sqlRunner.current?.stop();
    }
    setRunning(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      {/* Mobile tabs (< 1024px) */}
      <div className="flex shrink-0 border-b border-slate-200 bg-slate-50 px-3 pt-2 lg:hidden" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'guide'}
          onClick={() => setMobileTab('guide')}
          className={`rounded-t border-b-2 px-4 py-2 text-sm font-semibold ${
            mobileTab === 'guide'
              ? 'border-blue-700 bg-white text-blue-700'
              : 'border-transparent text-slate-600'
          }`}
        >
          Panduan & Contoh
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'code'}
          onClick={() => setMobileTab('code')}
          className={`rounded-t border-b-2 px-4 py-2 text-sm font-semibold ${
            mobileTab === 'code'
              ? 'border-blue-700 bg-white text-blue-700'
              : 'border-transparent text-slate-600'
          }`}
        >
          Kode
        </button>
      </div>

      {/* Main two-column workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* LEFT PANEL */}
        <section
          aria-label="Panduan dan Contoh Playground"
          className={`min-h-0 overflow-y-auto border-slate-200 p-5 lg:block lg:border-r lg:p-6 ${
            mobileTab === 'guide' ? 'block' : 'hidden'
          }`}
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-blue-700 uppercase">
                  Ruang Eksperimen
                </p>
                <h1 className="text-xl font-bold text-slate-900">
                  {language === 'python' ? 'Python Playground' : 'SQL Playground'}
                </h1>
              </div>

              <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-sm">
                <button
                  type="button"
                  onClick={() => switchLanguage('python')}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    language === 'python'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Python
                </button>
                <button
                  type="button"
                  onClick={() => switchLanguage('sql')}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    language === 'sql'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  SQL
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800">
              <h2 className="mb-1.5 text-sm font-semibold text-slate-900">Cara pakai</h2>
              <p>
                Tulis kode langsung di editor sebelah kanan, atau klik salah satu contoh siap pakai di bawah ini.
                {language === 'python'
                  ? ' Jika kodemu memakai input(), isi baris masukan terlebih dahulu di kotak stdin di bawah editor.'
                  : ' Mode SQL sudah menyiapkan tabel contoh bernama mahasiswa yang dapat langsung di-query.'}{' '}
                Klik <strong>Run</strong> untuk menjalankan kode dan melihat hasilnya di <strong>Terminal</strong>.
                Klik <strong>Stop</strong> kapan saja bila kode berjalan terlalu lama (batas otomatis 10 detik).
              </p>
            </div>

            {language === 'sql' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">Tabel contoh bawaan: <code>mahasiswa</code></p>
                <p className="mt-1 font-mono text-slate-600">
                  mahasiswa_id (INTEGER), nama (TEXT), jurusan (TEXT), nilai_akhir (INTEGER), status (TEXT)
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900">Contoh siap pakai (klik untuk memuat)</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <p className="font-mono text-sm font-semibold text-blue-700">{preset.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{preset.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL */}
        <section
          aria-label="Editor dan Terminal Playground"
          className={`min-h-0 flex-col gap-3 bg-slate-50 p-4 lg:flex ${
            mobileTab === 'code' ? 'flex' : 'hidden'
          }`}
        >
          <div className="min-h-0 flex-1">
            <CodeEditor
              value={codeByLang[language]}
              onChange={(next) => setCodeByLang((prev) => ({ ...prev, [language]: next }))}
              ariaLabel={language === 'python' ? 'Editor kode Python' : 'Editor query SQL'}
              language={language}
              fillHeight
            />
          </div>

          {language === 'python' && (
            <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-2.5">
              <label htmlFor="playground-stdin" className="mb-1 block text-xs font-semibold text-slate-700">
                Masukan stdin untuk input() (satu baris per pemanggilan)
              </label>
              <textarea
                id="playground-stdin"
                value={stdin}
                onChange={(event) => setStdin(event.target.value)}
                rows={2}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-sm text-slate-900"
              />
            </div>
          )}

          {/* Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="rounded bg-blue-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Run
            </button>
            {running && (
              <button
                type="button"
                onClick={stop}
                className="rounded border border-red-700 bg-white px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={resetEditor}
              disabled={running}
              className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Reset
            </button>
          </div>

          {/* Terminal */}
          <div className="flex h-52 shrink-0 flex-col lg:h-60">
            <TerminalPanel
              sql={language === 'sql'}
              running={running}
              hasRun={hasRun}
              output={output}
              rows={rows}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
