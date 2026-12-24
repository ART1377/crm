import { spawn } from 'node:child_process';
import path from 'node:path';

export interface PdfCommandOptions {
  signal?: AbortSignal | undefined;
  timeoutMs: number;
  timeoutMessage: string;
  env?: NodeJS.ProcessEnv;
}

export function runPdfCommand(
  executable: string,
  args: string[],
  options: PdfCommandOptions
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const { signal, timeoutMs, timeoutMessage, env } = options;
    if (signal?.aborted) {
      reject(new DOMException('عملیات لغو شد.', 'AbortError'));
      return;
    }

    const child = spawn(executable, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...env },
    });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const cleanup = () => {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abortHandler);
    };
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve({ stdout, stderr });
    };
    const abortHandler = () => {
      child.kill('SIGKILL');
      finish(new DOMException('عملیات لغو شد.', 'AbortError'));
    };
    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      finish(new Error(timeoutMessage));
    }, timeoutMs);

    signal?.addEventListener('abort', abortHandler, { once: true });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.once('error', (error: NodeJS.ErrnoException) => finish(error));
    child.once('close', (code) => {
      if (code === 0) finish();
      else {
        finish(
          new Error(
            stderr.trim() ||
              `فرایند ${path.basename(executable)} با کد ` + `${code ?? 'نامشخص'} متوقف شد.`
          )
        );
      }
    });
  });
}
