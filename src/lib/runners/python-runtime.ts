import { encodeUtf8Base64 } from '../datasets';
import type { RunRequest, RunResult } from './types';

export interface PythonRuntime {
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
  setStdin(options: { stdin: () => string | null | undefined }): void;
  runPythonAsync(code: string): Promise<unknown>;
  getGlobal?: (name: string) => unknown;
  getGlobalRepr?: (name: string) => string | undefined;
}

const RUNTIME_PREPARE_CODE = `
def __codingdeh_prepare():
    import builtins, os, tempfile
    orig_input = getattr(builtins, "__codingdeh_orig_input", builtins.input)
    builtins.__codingdeh_orig_input = orig_input
    def _silent_prompt_input(prompt=""):
        try:
            return orig_input("")
        except EOFError:
            raise EOFError("Masukan simulasi latihan habis.") from None
    builtins.input = _silent_prompt_input
    prev_cwd = os.getcwd()
    run_dir = tempfile.mkdtemp(prefix="codingdeh_")
    os.chdir(run_dir)
    builtins.__codingdeh_run_state = (prev_cwd, run_dir)
__codingdeh_prepare()
del __codingdeh_prepare
`.trim();

function buildDatasetWriteCode(datasets: Record<string, string>): string {
  const payloadB64 = encodeUtf8Base64(JSON.stringify(datasets));
  return `
def __codingdeh_load_datasets():
    import base64, json, os
    files = json.loads(base64.b64decode("${payloadB64}").decode("utf-8"))
    for name, content in files.items():
        safe_name = os.path.basename(name)
        if not safe_name:
            continue
        with open(safe_name, "w", encoding="utf-8", newline="") as handle:
            handle.write(content)
        os.chmod(safe_name, 0o444)
__codingdeh_load_datasets()
del __codingdeh_load_datasets
`.trim();
}

const RUNTIME_CLEANUP_CODE = `
def __codingdeh_cleanup():
    import builtins, os, shutil
    state = getattr(builtins, "__codingdeh_run_state", None)
    if state:
        prev_cwd, run_dir = state
        try:
            os.chdir(prev_cwd)
        finally:
            for root, dirs, files in os.walk(run_dir, topdown=False):
                for fname in files:
                    try:
                        os.chmod(os.path.join(root, fname), 0o644)
                    except OSError:
                        pass
                for dname in dirs:
                    try:
                        os.chmod(os.path.join(root, dname), 0o755)
                    except OSError:
                        pass
            shutil.rmtree(run_dir, ignore_errors=True)
        delattr(builtins, "__codingdeh_run_state")
__codingdeh_cleanup()
del __codingdeh_cleanup
`.trim();

export function runtimeLoadError(error: unknown): RunResult {
  return {
    ok: false,
    error: `Gagal memuat runtime Python: ${error instanceof Error ? error.message : String(error)}`,
  };
}

function customResult(value: unknown): { passed: boolean; message?: string } {
  if (Array.isArray(value) && typeof value[0] === 'boolean') {
    return { passed: value[0], message: typeof value[1] === 'string' ? value[1] : undefined };
  }
  if (value && typeof value === 'object' && Symbol.iterator in value) {
    const items = Array.from(value as Iterable<unknown>);
    if (typeof items[0] === 'boolean') {
      return { passed: items[0], message: typeof items[1] === 'string' ? items[1] : undefined };
    }
  }
  return { passed: value === true };
}

export async function executePython(runtime: PythonRuntime, req: RunRequest): Promise<RunResult> {
  try {
    const output: string[] = [];
    const input = req.stdin ? req.stdin.replace(/\r\n/g, '\n').split('\n') : [];
    let inputIndex = 0;

    runtime.setStdout({ batched: (text) => output.push(text) });
    runtime.setStderr({ batched: (text) => output.push(text) });
    runtime.setStdin({
      stdin: () => (inputIndex < input.length ? input[inputIndex++] : null),
    });

    await runtime.runPythonAsync(RUNTIME_PREPARE_CODE);
    if (req.datasets && Object.keys(req.datasets).length > 0) {
      await runtime.runPythonAsync(buildDatasetWriteCode(req.datasets));
    }
    await runtime.runPythonAsync(req.code);
    const result: RunResult = { ok: true, stdout: output.join('\n') };

    if (req.inspectVars) {
      result.vars = Object.fromEntries(
        req.inspectVars.map((name) => [name, runtime.getGlobal?.(name)]),
      );
      result.varsRepr = Object.fromEntries(
        req.inspectVars.flatMap((name) => {
          const value = runtime.getGlobalRepr?.(name);
          return value === undefined ? [] : [[name, value]];
        }),
      );
    }

    if (req.customCheck) {
      await runtime.runPythonAsync(`__codingdeh_check_value = (${req.customCheck})`);
      result.custom = customResult(runtime.getGlobal?.('__codingdeh_check_value'));
    }

    return result;
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    try {
      await runtime.runPythonAsync(RUNTIME_CLEANUP_CODE);
    } catch {
      // Ignore cleanup errors on mocked or aborted runtimes.
    }
  }
}
