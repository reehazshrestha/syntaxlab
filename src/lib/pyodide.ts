/* Client-side Python execution engine.
 *
 * Wraps `public/pyodide-worker.js` so components never touch the worker
 * protocol. Every call has a 5 second guard: an infinite loop cannot be
 * interrupted inside Pyodide, so the worker is terminated and a fresh one is
 * created on the next call.
 */

export type TestResult = {
  passed: boolean;
  got: unknown;
  expected: unknown;
  error: string | null;
};

/** Structured test run (lesson challenges). */
export type RunResult = {
  ok: boolean;
  stdout: string;
  error: string | null;
  tests: TestResult[];
};

export type PythonRunResult = {
  stdout: string;
  stderr: string | null;
};

export type PythonGradeResult = {
  passed: boolean;
  stdout: string;
  error: string | null;
};

export type RuntimeStatus = "loading" | "ready" | "error";

export type TestCase = { args: unknown[]; expected: unknown };

type StatusHandler = (status: RuntimeStatus, error: string | null) => void;
type Pending = (result: unknown) => void;

export const RUN_TIMEOUT_MS = 5000;
export const BOOT_TIMEOUT_MS = 45_000;

const RUN_TIMEOUT_MESSAGE = `Execution stopped after ${RUN_TIMEOUT_MS / 1000}s. Check for an infinite loop.`;
const BOOT_TIMEOUT_MESSAGE =
  "The Python runtime took too long to load. Check your connection, then retry.";

type WorkerReply =
  | { type: "ready" }
  | { type: "load-error"; error: string }
  | { type: "result"; id: number; result: unknown };

export class PythonClient {
  private worker: Worker | null = null;
  private ready = false;
  private pending = new Map<number, Pending>();
  private seq = 0;
  private disposed = false;
  private onStatus?: StatusHandler;

  constructor(options: { onStatus?: StatusHandler } = {}) {
    this.onStatus = options.onStatus;
  }

  /** Start downloading Pyodide before the first run. */
  boot() {
    if (this.disposed) return;
    this.ensureWorker();
  }

  /** Execute only the student's code and capture stdout/stderr. */
  async runPython(code: string): Promise<PythonRunResult> {
    const result = (await this.exec({ type: "run", code })) as {
      stdout?: string;
      error?: string | null;
    } | null;

    if (!result) {
      return { stdout: "", stderr: this.lastFailure ?? RUN_TIMEOUT_MESSAGE };
    }

    return { stdout: result.stdout ?? "", stderr: result.error ?? null };
  }

  /** Run `code` followed by `testCode` (assert-style tests) in one namespace. */
  async gradePython(code: string, testCode: string): Promise<PythonGradeResult> {
    const result = (await this.exec({ type: "grade", code, testCode })) as {
      passed?: boolean;
      stdout?: string;
      error?: string | null;
    } | null;

    if (!result) {
      return { passed: false, stdout: "", error: this.lastFailure ?? RUN_TIMEOUT_MESSAGE };
    }

    return {
      passed: Boolean(result.passed),
      stdout: result.stdout ?? "",
      error: result.error ?? null,
    };
  }

  /** Run the challenge's structured tests (args/expected) against a function. */
  async runTests(
    code: string,
    tests: TestCase[] = [],
    functionName = "",
  ): Promise<RunResult> {
    const result = (await this.exec({
      type: "run",
      code,
      tests,
      functionName,
    })) as RunResult | null;

    if (!result) {
      return {
        ok: false,
        stdout: "",
        error: this.lastFailure ?? RUN_TIMEOUT_MESSAGE,
        tests: [],
      };
    }

    return {
      ok: Boolean(result.ok),
      stdout: result.stdout ?? "",
      error: result.error ?? null,
      tests: result.tests ?? [],
    };
  }

  /** Tear down the worker and boot a clean runtime. */
  retry() {
    if (this.disposed) return;
    this.recycle(null);
    this.onStatus?.("loading", null);
    this.ensureWorker();
  }

  dispose() {
    this.disposed = true;
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.failPending("Python runtime stopped.");
    this.pending.clear();
  }

  private lastFailure: string | null = null;

  private ensureWorker(): Worker {
    if (this.disposed) throw new Error("Python runtime disposed");

    if (!this.worker) {
      const worker = new Worker("/pyodide-worker.js");
      this.worker = worker;
      this.ready = false;
      worker.onmessage = (event: MessageEvent) => this.handleMessage(worker, event);
      worker.onerror = (event) => {
        this.recycle(
          event.message || "The Python worker crashed. Retry the runtime or reload the page.",
        );
      };
      worker.postMessage({ type: "init" });
    }

    return this.worker;
  }

  private handleMessage(worker: Worker, event: MessageEvent) {
    if (this.worker !== worker) return;
    const data = event.data as WorkerReply;

    if (data.type === "ready") {
      this.ready = true;
      this.lastFailure = null;
      this.onStatus?.("ready", null);
      return;
    }

    if (data.type === "load-error") {
      this.recycle(
        "Python runtime failed to load. Check the network and retry.",
      );
      return;
    }

    if (data.type === "result") {
      const resolve = this.pending.get(data.id);
      if (resolve) {
        this.pending.delete(data.id);
        resolve(data.result);
      }
    }
  }

  /** Kill the current worker, optionally report an error, and drop pending work. */
  private recycle(message: string | null) {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;

    if (message) {
      this.lastFailure = message;
      this.onStatus?.("error", message);
      this.failPending(message);
    }
  }

  private failPending(message: string) {
    for (const resolve of this.pending.values()) resolve(null);
    this.pending.clear();
    this.lastFailure = message;
  }

  private exec(message: Record<string, unknown>): Promise<unknown> {
    return new Promise((resolve) => {
      let worker: Worker;
      try {
        worker = this.ensureWorker();
      } catch {
        resolve(null);
        return;
      }

      const needsBoot = !this.ready;
      const id = ++this.seq;
      const failure = needsBoot ? BOOT_TIMEOUT_MESSAGE : RUN_TIMEOUT_MESSAGE;

      const timer = setTimeout(() => {
        if (this.worker === worker) {
          this.pending.delete(id);
          this.recycle(failure);
        }
        resolve(null);
      }, needsBoot ? BOOT_TIMEOUT_MS : RUN_TIMEOUT_MS);

      this.pending.set(id, (result) => {
        clearTimeout(timer);
        resolve(result);
      });

      worker.postMessage({ ...message, id });
    });
  }
}
