import { BinarySearchProblem } from "./types";
import { solveBinarySearch } from "./conceptCard";

export interface SandboxTestCase {
  name: string;
  arr: number[];
  target: number;
  expected: number;
}

export interface SandboxTestResult {
  name: string;
  input: string;
  expected: number;
  actual: string;
  passed: boolean;
  timeMs: number;
}

export interface SandboxOutcome {
  results: SandboxTestResult[];
  logs: string[];
  error?: string;
}

export const WORKER_TIMEOUT_MS = 1500;
export const MAX_CODE_CHARS = 8000;
export const MAX_CUSTOM_ARRAY_LENGTH = 20;

/** Builds the deterministic suite of test cases (PDF cases + active problem + optional custom input). */
export function buildBinarySearchTestCases(
  problem: BinarySearchProblem,
  customArrayText: string,
  customTargetText: string
): SandboxTestCase[] {
  const activeSolved = solveBinarySearch(problem.array, problem.target);
  const testCases: SandboxTestCase[] = [
    {
      name: `Active: ${problem.title}`,
      arr: problem.array,
      target: problem.target,
      expected: activeSolved.final_index,
    },
    { name: "First Element Boundary", arr: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
    { name: "Last Element Boundary", arr: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
    { name: "Target Absent (-1)", arr: [1, 4, 7, 10, 13], target: 6, expected: -1 },
    { name: "Empty Array ([])", arr: [], target: 9, expected: -1 },
    { name: "Single Element ([8])", arr: [8], target: 8, expected: 0 },
  ];

  const parsedCustomArr = customArrayText
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  const parsedCustomTarget = Number(customTargetText.trim());
  const isStrictlySorted = parsedCustomArr.every(
    (value, index) => index === 0 || value > parsedCustomArr[index - 1]
  );

  if (
    customArrayText.trim() &&
    parsedCustomArr.length > 0 &&
    parsedCustomArr.length <= MAX_CUSTOM_ARRAY_LENGTH &&
    isStrictlySorted &&
    Number.isFinite(parsedCustomTarget)
  ) {
    testCases.push({
      name: "Custom Test Case",
      arr: parsedCustomArr,
      target: parsedCustomTarget,
      expected: solveBinarySearch(parsedCustomArr, parsedCustomTarget).final_index,
    });
  }

  return testCases;
}

/**
 * Executes learner-submitted JavaScript inside an isolated Web Worker with
 * network/storage APIs disabled and a strict execution timeout.
 */
export function runInSandboxedWorker(
  code: string,
  testCases: SandboxTestCase[],
  onWorkerCreated?: (worker: Worker) => void
): Promise<SandboxOutcome> {
  if (code.length > MAX_CODE_CHARS) {
    return Promise.resolve({
      results: [],
      logs: [],
      error: `Code exceeds maximum length of ${MAX_CODE_CHARS} characters.`,
    });
  }

  return new Promise((resolve) => {
    const workerSource = `
      "use strict";
      const postResult = self.postMessage.bind(self);
      const blocked = () => { throw new Error("External APIs are disabled in sandbox"); };
      try { self.fetch = blocked; } catch {}
      try { self.XMLHttpRequest = blocked; } catch {}
      try { self.WebSocket = blocked; } catch {}
      try { self.importScripts = blocked; } catch {}
      try { self.indexedDB = undefined; } catch {}
      try { self.caches = undefined; } catch {}

      self.onmessage = function(e) {
        const { code, testCases } = e.data;
        const logs = [];
        const sandboxConsole = {
          log: function() {
            const parts = Array.prototype.slice.call(arguments).map(function(a) {
              try { return typeof a === "object" ? JSON.stringify(a) : String(a); }
              catch { return String(a); }
            });
            if (logs.length < 200) logs.push(parts.join(" "));
          }
        };

        try {
          const factory = new Function(
            "console",
            '"use strict";\\n' + code + '\\nif (typeof binarySearch !== "function") { throw new Error("Please define function binarySearch(arr, target)"); }\\nreturn binarySearch;'
          );
          const userFn = factory(sandboxConsole);
          const results = testCases.map(function(tc) {
            const t0 = performance.now();
            let actualVal;
            let passed = false;
            try {
              actualVal = userFn(tc.arr.slice(), tc.target);
              passed = actualVal === tc.expected;
            } catch (err) {
              actualVal = err && err.message ? err.message : "Runtime error";
              passed = false;
            }
            const t1 = performance.now();
            return {
              name: tc.name,
              input: "([" + tc.arr.join(", ") + "], " + tc.target + ")",
              expected: tc.expected,
              actual: String(actualVal),
              passed: passed,
              timeMs: Number((t1 - t0).toFixed(2))
            };
          });
          postResult({ results: results, logs: logs });
        } catch (err) {
          postResult({
            results: [],
            logs: logs,
            error: err && err.message ? err.message : "Syntax or runtime error"
          });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    onWorkerCreated?.(worker);

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve({
        results: [],
        logs: [],
        error: `Execution timed out (${WORKER_TIMEOUT_MS}ms) — check for an infinite loop.`,
      });
    }, WORKER_TIMEOUT_MS);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      cleanup();
      resolve(ev.data as SandboxOutcome);
    };

    worker.onerror = (ev) => {
      clearTimeout(timer);
      cleanup();
      resolve({
        results: [],
        logs: [],
        error: ev.message || "Worker execution error",
      });
    };

    worker.postMessage({ code, testCases });
  });
}
