import PixelIcon from './PixelIcon';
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

/** Shared dark pixel Terminal output panel for chapter exercises and playground. */
export default function TerminalPanel({ sql, running, hasRun, output, rows, feedback }: Props) {
  const visible = rows ? visibleRows(rows) : undefined;
  const totalRows = rows?.data.length ?? 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] text-[var(--pixel-text)]">
      <div className="flex shrink-0 items-center justify-between border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-3 py-1.5">
        <span className="font-pixel-ui flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--pixel-text-secondary)] uppercase">
          <PixelIcon name="terminal" className="size-4 text-[var(--pixel-accent-soft)]" />
          <span>Terminal</span>
        </span>
        {running && (
          <span className="font-pixel-ui text-xs font-medium text-[var(--pixel-info)]">
            Menjalankan kode…
          </span>
        )}
      </div>

      <div aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-auto p-3 font-mono text-sm">
        {feedback && (
          <div
            role="status"
            className={
              feedback.passed
                ? 'border-2 border-[var(--pixel-success)] bg-[var(--pixel-success-surface)] p-3 font-sans text-[var(--pixel-success-text)]'
                : 'border-2 border-[var(--pixel-error)] bg-[var(--pixel-error-surface)] p-3 font-sans text-[var(--pixel-error-text)]'
            }
          >
            <div className="flex items-start gap-2">
              <PixelIcon
                name={feedback.passed ? 'check' : 'alert'}
                className={`mt-0.5 size-4 ${
                  feedback.passed ? 'text-[var(--pixel-success)]' : 'text-[var(--pixel-error)]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`font-pixel-ui text-xs font-bold tracking-wide uppercase ${
                    feedback.passed ? 'text-[var(--pixel-success)]' : 'text-[var(--pixel-error)]'
                  }`}
                >
                  {feedback.passed ? 'BENAR' : 'SALAH'}
                </p>
                <p className="mt-0.5 font-semibold text-[var(--pixel-text)]">{feedback.message}</p>
              </div>
            </div>
            {!feedback.passed && (
              <dl className="mt-2.5 grid gap-1.5 text-xs">
                <dt className="font-pixel-ui font-semibold tracking-wide text-[var(--pixel-accent-soft)] uppercase">
                  Diharapkan
                </dt>
                <dd>
                  <pre className="overflow-x-auto whitespace-pre-wrap border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-2 font-mono text-[var(--pixel-text)]">
                    {formatValue(feedback.expected)}
                  </pre>
                </dd>
                <dt className="font-pixel-ui font-semibold tracking-wide text-[var(--pixel-accent-soft)] uppercase">
                  Aktual
                </dt>
                <dd>
                  <pre className="overflow-x-auto whitespace-pre-wrap border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-2 font-mono text-[var(--pixel-text)]">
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
                <tr className="bg-[var(--pixel-surface)]">
                  {visible.rows.columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="border-b-2 border-[var(--pixel-border)] px-2.5 py-1.5 font-semibold text-[var(--pixel-accent-soft)]"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.rows.data.length === 0 ? (
                  <tr>
                    <td colSpan={visible.rows.columns.length} className="px-2.5 py-2 text-[var(--pixel-muted)] italic">
                      (0 baris)
                    </td>
                  </tr>
                ) : (
                  visible.rows.data.map((row, rowIndex) => (
                    <tr key={rowIndex} className="hover:bg-[var(--pixel-surface)]/60">
                      {row.map((value, columnIndex) => (
                        <td
                          key={columnIndex}
                          className={`border-b border-[var(--pixel-border)] px-2.5 py-1.5 ${
                            value === null ? 'text-[var(--pixel-muted)] italic' : 'text-[var(--pixel-text)]'
                          }`}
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
              <p className="mt-2 font-sans text-xs text-[var(--pixel-muted)]">
                Menampilkan {visible.rows.data.length} dari {totalRows} baris.
              </p>
            )}
          </div>
        ) : !hasRun && !output && !feedback ? (
          <p className="font-sans text-sm text-[var(--pixel-muted)]">Klik Run untuk melihat hasil</p>
        ) : (
          <pre className="whitespace-pre-wrap break-words text-[var(--pixel-text)]">{output}</pre>
        )}
      </div>
    </div>
  );
}
