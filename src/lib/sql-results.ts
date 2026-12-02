export interface SqlRows {
  columns: string[];
  data: unknown[][];
}

export interface SqlQueryResult {
  rows?: Array<Record<string, unknown>>;
  fields?: Array<{ name: string }>;
  columns?: string[];
}

function normalizeCell(value: unknown): unknown {
  if (!(value instanceof Date)) return value;
  return Number.isNaN(value.getTime()) ? value : value.toISOString().slice(0, 10);
}

export function normalizeSqlResult(result: SqlQueryResult): SqlRows | undefined {
  const rows = result.rows ?? [];
  const columns = result.fields?.map(({ name }) => name) ?? result.columns ?? (rows[0] ? Object.keys(rows[0]) : []);
  if (columns.length === 0) return undefined;
  return {
    columns,
    data: rows.map((row) => columns.map((column) => normalizeCell(row[column]))),
  };
}

export function lastRows(results: Array<SqlRows | undefined>): SqlRows | undefined {
  return [...results].reverse().find(Boolean);
}

export const MAX_VISIBLE_ROWS = 200;

export function visibleRows(rows: SqlRows): { rows: SqlRows; truncated: boolean } {
  const truncated = rows.data.length > MAX_VISIBLE_ROWS;
  return {
    rows: truncated ? { ...rows, data: rows.data.slice(0, MAX_VISIBLE_ROWS) } : rows,
    truncated,
  };
}
