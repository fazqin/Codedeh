export interface RunRequest {
  code: string;
  stdin?: string;
  setupSql?: string;
  timeoutMs: number;
}

export interface RunResult {
  ok: boolean;
  stdout?: string;
  rows?: { columns: string[]; data: unknown[][] };
  error?: string;
  vars?: Record<string, unknown>;
  timedOut?: boolean;
}

export interface Runner {
  run(req: RunRequest): Promise<RunResult>;
  stop(): void;
}
