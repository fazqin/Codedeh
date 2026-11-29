import { lastRows, normalizeSqlResult, type SqlQueryResult } from '../sql-results';
import type { RunRequest, RunResult } from './types';

export interface SqlDatabase {
  exec(sql: string): Promise<unknown>;
  query(sql: string): Promise<SqlQueryResult>;
}

export const RESET_SCHEMA = 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;';

export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let start = 0;
  let quote = '';
  let blockCommentDepth = 0;

  for (let index = 0; index < sql.length; index += 1) {
    const character = sql[index];
    const next = sql[index + 1];
    if (blockCommentDepth > 0) {
      if (character === '/' && next === '*') { blockCommentDepth += 1; index += 1; }
      else if (character === '*' && next === '/') { blockCommentDepth -= 1; index += 1; }
      continue;
    }
    if (quote) {
      if (quote === "'" && character === "'" && next === "'") index += 1;
      else if (sql.startsWith(quote, index)) { index += quote.length - 1; quote = ''; }
      continue;
    }
    if (character === '-' && next === '-') {
      index = sql.indexOf('\n', index + 2);
      if (index === -1) break;
      continue;
    }
    if (character === '/' && next === '*') { blockCommentDepth = 1; index += 1; continue; }
    if (character === "'" || character === '"') { quote = character; continue; }
    if (character === '$') {
      const dollarQuote = sql.slice(index).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/u)?.[0];
      if (dollarQuote) { quote = dollarQuote; index += dollarQuote.length - 1; continue; }
    }
    if (character === ';') {
      const statement = sql.slice(start, index).trim();
      if (statement) statements.push(statement);
      start = index + 1;
    }
  }
  const statement = sql.slice(start).trim();
  if (statement) statements.push(statement);
  return statements;
}

export async function executeSql(db: SqlDatabase, req: RunRequest): Promise<RunResult> {
  try {
    await db.exec(RESET_SCHEMA);
    if (req.setupSql?.trim()) await db.exec(req.setupSql);

    const results = [];
    for (const statement of splitSqlStatements(req.code)) {
      const result = await db.query(statement);
      results.push(normalizeSqlResult(result));
    }
    return { ok: true, rows: lastRows(results) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

