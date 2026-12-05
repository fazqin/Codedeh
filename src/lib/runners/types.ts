export interface RunRequest {
  code: string;
  stdin?: string;
  setupSql?: string;
  datasets?: Record<string, string>;
  timeoutMs: number;
  inspectVars?: string[];
  customCheck?: string;
}

export interface RunResult {
  ok: boolean;
  stdout?: string;
  rows?: { columns: string[]; data: unknown[][] };
  error?: string;
  vars?: Record<string, unknown>;
  varsRepr?: Record<string, string>;
  custom?: { passed: boolean; message?: string };
  timedOut?: boolean;
}

export interface Runner {
  run(req: RunRequest): Promise<RunResult>;
  stop(): void;
}
