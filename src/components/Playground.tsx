import { useEffect, useMemo, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import TerminalPanel from './TerminalPanel';
import PixelIcon from './PixelIcon';
import SwordScrollPane from './SwordScrollPane';
import { Badge } from '@/components/ui/8bit/badge';
import { Button } from '@/components/ui/8bit/button';
import { Card, CardContent } from '@/components/ui/8bit/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/8bit/tabs';
import { PythonRunner, SqlRunner } from '../lib/runners';
import type { SqlRows } from '../lib/sql-results';
import { DATASET_LIST } from '../lib/datasets';
import {
  PLAYGROUND_PRESETS,
  PYTHON_STARTER,
  SQL_PLAYGROUND_SETUP,
  SQL_STARTER,
  type PlaygroundLanguage,
  type PlaygroundPreset,
} from '../lib/playground-presets';

/** Two-panel interactive Python and SQL playground with dark pixel theme. */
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
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--pixel-bg)] text-[var(--pixel-text)]">
      {/* Mobile tabs (< 1024px) */}
      <div className="shrink-0 border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-3 py-2.5 lg:hidden">
        <Tabs
          value={mobileTab}
          onValueChange={(value) => setMobileTab(value as 'guide' | 'code')}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="guide" className="gap-1.5 text-sm">
              <PixelIcon name="book" className="size-4" />
              <span>Panduan & Contoh</span>
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1.5 text-sm">
              <PixelIcon name="code" className="size-4" />
              <span>Kode</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main two-column workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-x-clip lg:grid-cols-2">
        {/* LEFT PANEL */}
        <SwordScrollPane
          ariaLabel="Panduan dan Contoh Playground"
          visibleOnMobile={mobileTab === 'guide'}
          resetKey={language}
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[var(--pixel-border)] pb-4">
              <div className="space-y-2">
                <div className="px-1.5">
                  <Badge
                    variant="secondary"
                    className="border-[var(--pixel-border)] bg-[var(--pixel-surface)] text-[var(--pixel-info)] uppercase"
                  >
                    Ruang Eksperimen
                  </Badge>
                </div>
                <h1 className="font-pixel-display text-base leading-relaxed text-[var(--pixel-text)] sm:text-lg">
                  {language === 'python' ? 'Python Playground' : 'SQL Playground'}
                </h1>
              </div>

              <div className="flex items-center gap-3 px-1.5" role="group" aria-label="Pilih bahasa">
                <Button
                  type="button"
                  size="sm"
                  variant={language === 'python' ? 'default' : 'secondary'}
                  aria-pressed={language === 'python'}
                  onClick={() => switchLanguage('python')}
                >
                  Python
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={language === 'sql' ? 'default' : 'secondary'}
                  aria-pressed={language === 'sql'}
                  onClick={() => switchLanguage('sql')}
                >
                  SQL
                </Button>
              </div>
            </div>

            <div className="px-1.5">
              <Card font="normal" className="bg-[var(--pixel-surface)]">
                <CardContent className="space-y-1.5 p-4 text-sm leading-relaxed text-[var(--pixel-text-secondary)]">
                  <h2 className="font-pixel-ui text-sm font-semibold text-[var(--pixel-accent-soft)] uppercase">
                    Cara pakai
                  </h2>
                  <p>
                    Tulis kode langsung di editor sebelah kanan, atau klik salah satu contoh siap pakai di bawah ini.
                    {language === 'python'
                      ? ' Jika kodemu memakai input(), isi baris masukan terlebih dahulu di kotak stdin di bawah editor.'
                      : ' Mode SQL sudah menyiapkan tabel contoh bernama mahasiswa yang dapat langsung di-query.'}{' '}
                    Klik <strong className="text-[var(--pixel-text)]">Run</strong> untuk menjalankan kode dan melihat hasilnya di{' '}
                    <strong className="text-[var(--pixel-text)]">Terminal</strong>. Klik{' '}
                    <strong className="text-[var(--pixel-text)]">Stop</strong> kapan saja bila kode berjalan terlalu lama (batas otomatis 10 detik).
                  </p>
                </CardContent>
              </Card>
            </div>

            {language === 'python' && (
              <div className="px-1.5">
                <Card font="normal" className="bg-[var(--pixel-surface)]">
                  <CardContent className="space-y-1.5 p-3.5 text-xs text-[var(--pixel-text-secondary)]">
                    <p className="font-pixel-ui text-sm font-semibold text-[var(--pixel-text)]">
                      Dataset CSV tersedia (baca-saja via{' '}
                      <code className="border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] px-1.5 py-0.5 font-mono text-[var(--pixel-accent-soft)]">
                        open(...)
                      </code>
                      ):
                    </p>
                    <ul className="space-y-1 font-mono text-[11px] text-[var(--pixel-muted)]">
                      {DATASET_LIST.map((item) => (
                        <li key={item.filename}>
                          <span className="text-[var(--pixel-accent-soft)]">{item.filename}</span> — {item.columns}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            )}

            {language === 'sql' && (
              <div className="px-1.5">
                <Card font="normal" className="bg-[var(--pixel-surface)]">
                  <CardContent className="space-y-1 p-3.5 text-xs text-[var(--pixel-text-secondary)]">
                    <p className="font-pixel-ui text-sm font-semibold text-[var(--pixel-text)]">
                      Tabel contoh bawaan:{' '}
                      <code className="border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] px-1.5 py-0.5 font-mono text-[var(--pixel-accent-soft)]">
                        mahasiswa
                      </code>
                    </p>
                    <p className="font-mono text-[var(--pixel-muted)]">
                      mahasiswa_id (INTEGER), nama (TEXT), jurusan (TEXT), nilai_akhir (INTEGER), status (TEXT)
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="font-pixel-ui text-sm font-semibold tracking-wide text-[var(--pixel-text)] uppercase">
                Contoh siap pakai (klik untuk memuat)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="stone-btn stone-btn-plate p-3.5 text-left"
                  >
                    <p className="font-pixel-ui text-sm font-semibold text-[var(--pixel-accent-soft)]">
                      {preset.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--pixel-text-secondary)]">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SwordScrollPane>

        {/* RIGHT PANEL */}
        <section
          aria-label="Editor dan Terminal Playground"
          className={`min-h-0 flex-col gap-3 bg-[var(--pixel-bg)] p-4 lg:flex lg:pl-8 ${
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
            <div className="shrink-0 border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-2.5">
              <label
                htmlFor="playground-stdin"
                className="font-pixel-ui mb-1.5 block text-xs font-semibold tracking-wide text-[var(--pixel-info)] uppercase"
              >
                Masukan stdin untuk input() (satu baris per pemanggilan)
              </label>
              <textarea
                id="playground-stdin"
                value={stdin}
                onChange={(event) => setStdin(event.target.value)}
                rows={2}
                className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-editor)] px-2.5 py-1.5 font-mono text-sm text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-info)]"
              />
            </div>
          )}

          {/* Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center gap-3.5 px-1.5 py-1">
            <Button type="button" variant="rune" size="sm" onClick={run} disabled={running}>
              <PixelIcon name="run" className="size-4" />
              <span>Run</span>
            </Button>
            {running && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={stop}
              >
                <PixelIcon name="stop" className="size-4" />
                <span>Stop</span>
              </Button>
            )}
            <Button type="button" variant="secondary" size="sm" onClick={resetEditor} disabled={running}>
              <PixelIcon name="reset" className="size-4" />
              <span>Reset</span>
            </Button>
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
