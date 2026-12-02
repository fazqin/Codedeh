import type { ValidationResult } from '../lib/validator';
import { visibleRows, type SqlRows } from '../lib/sql-results';

interface Props {
  sql: boolean;
  running: boolean;
  hasRun: boolean;
  output: string;
  rows: SqlRows | null;
  feedback?: ValidationResult | null;
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, (_, item) => (typeof item === 'bigint' ? `${item}n` : item), 2) ?? String(value);
  } catch {
    return String(value);
  }
}

function renderCell(value: unknown): string {
  return value === null ? 'NULL' : String(value);
}

/** Shared dark Terminal output panel for chapter exercises and playground. */
export default function TerminalPanel({ sql, running, hasRun, output, rows, feedback }: Props) {
  const visible = rows ? visibleRows(rows) : undefined;
  const totalRows = rows?.data.length ?? 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold tracking-wide text-slate-300 uppercase">
        <span>Terminal</span>
        {running && <span className="font-normal normal-case text-sky-300">Menjalankan kode…</span>}
      </div>

      <div aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-auto p-3 font-mono text-sm">
        {feedback && (
          <div
            role="status"
            className={
              feedback.passed
                ? 'rounded border border-emerald-700 bg-emerald-950/80 p-3 font-sans text-emerald-100'
                : 'rounded border border-amber-700 bg-amber-950/80 p-3 font-sans text-amber-100'
            }
          >
            <p className="font-semibold">{feedback.message}</p>
            {!feedback.passed && (
              <dl className="mt-2 grid gap-1 text-xs">
                <dt className="font-semibold text-amber-200">Diharapkan</dt>
                <dd>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-slate-950/70 p-2 font-mono text-slate-100">
                    {formatValue(feedback.expected)}
                  </pre>
                </dd>
                <dt className="font-semibold text-amber-200">Aktual</dt>
                <dd>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-slate-950/70 p-2 font-mono text-slate-100">
                    {formatValue(feedback.actual)}
                  </pre>
                </dd>
              </dl>
            )}
          </div>
        )}

        {sql && visible ? (
          <div>
            <table className="min-w-full text-left text-xs">
              <caption className="sr-only">Hasil query SQL</caption>
              <thead>
                <tr>
                  {visible.rows.columns.map((column) => (
                    <th key={column} scope="col" className="border-b border-slate-700 px-2 py-1.5 font-semibold text-slate-200">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.rows.data.length === 0 ? (
                  <tr>
                    <td colSpan={visible.rows.columns.length} className="px-2 py-2 text-slate-400 italic">
                      (0 baris)
                    </td>
                  </tr>
                ) : (
                  visible.rows.data.map((row, rowIndex) => (
                    <tr key={rowIndex} className="hover:bg-slate-900/60">
                      {row.map((value, columnIndex) => (
                        <td
                          key={columnIndex}
                          className={`border-b border-slate-800 px-2 py-1 ${value === null ? 'text-slate-500 italic' : 'text-slate-100'}`}
                        >
                          {renderCell(value)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {visible.truncated && (
              <p className="mt-2 font-sans text-xs text-slate-400">
                Menampilkan {visible.rows.data.length} dari {totalRows} baris.
              </p>
            )}
          </div>
        ) : !hasRun && !output && !feedback ? (
          <p className="font-sans text-sm text-slate-400">Klik Run untuk melihat hasil</p>
        ) : (
          <pre className="whitespace-pre-wrap break-words text-slate-100">{output}</pre>
        )}
      </div>
    </div>
  );
}
