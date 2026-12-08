"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PythonClient } from "@/lib/pyodide";
import type {
  PythonGradeResult,
  PythonRunResult,
  RunResult,
  RuntimeStatus,
  TestCase,
} from "@/lib/pyodide";

export type { RunResult, TestResult, RuntimeStatus } from "@/lib/pyodide";

/**
 * React binding for the Pyodide engine. All execution state lives in
 * `PythonClient`; this hook only mirrors the runtime status.
 */
export function usePythonRunner() {
  const clientRef = useRef<PythonClient | null>(null);
  const [status, setStatus] = useState<RuntimeStatus>("loading");
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const getClient = useCallback(() => {
    if (!clientRef.current) {
      clientRef.current = new PythonClient({
        onStatus: (next, error) => {
          setStatus(next);
          setRuntimeError(error);
        },
      });
    }
    return clientRef.current;
  }, []);

  useEffect(() => {
    const client = getClient();
    client.boot();
    return () => {
      client.dispose();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [getClient]);

  const run = useCallback(
    (code: string, tests: TestCase[] = [], functionName = ""): Promise<RunResult> =>
      getClient().runTests(code, tests, functionName),
    [getClient],
  );

  const runPython = useCallback(
    (code: string): Promise<PythonRunResult> => getClient().runPython(code),
    [getClient],
  );

  const gradePython = useCallback(
    (code: string, testCode: string): Promise<PythonGradeResult> =>
      getClient().gradePython(code, testCode),
    [getClient],
  );

  const retry = useCallback(() => getClient().retry(), [getClient]);

  return { run, runPython, gradePython, status, retry, runtimeError };
}
