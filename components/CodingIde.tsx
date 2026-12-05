"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { BinarySearchProblem } from "@/lib/types";
import { solveBinarySearch } from "@/lib/conceptCard";

interface Props {
  problem: BinarySearchProblem;
}

interface TestCase {
  name: string;
  arr: number[];
  target: number;
  expected: number;
}

interface TestResult {
  name: string;
  input: string;
  expected: number;
  actual: string;
  passed: boolean;
  timeMs: number;
}

const STARTER_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    // Log mid to inspect each iteration in Console:
    // console.log("low:", low, "high:", high, "mid:", mid, "val:", arr[mid]);

    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}`;

const SKELETON_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  // Write your Binary Search loop here
  while (low <= high) {
    
  }

  return -1;
}`;

const WORKER_TIMEOUT_MS = 1500;

function runInSandboxedWorker(
  code: string,
  testCases: TestCase[]
): Promise<{ results: TestResult[]; logs: string[]; error?: string }> {
  return new Promise((resolve) => {
    const workerSource = `
      "use strict";
      // Restrict network and worker import capabilities inside sandbox
      const blocked = () => { throw new Error("Network/external access is disabled in sandbox"); };
      try { self.fetch = blocked; } catch {}
      try { self.XMLHttpRequest = blocked; } catch {}
      try { self.WebSocket = blocked; } catch {}
      try { self.importScripts = blocked; } catch {}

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
          self.postMessage({ results: results, logs: logs });
        } catch (err) {
          self.postMessage({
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

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        results: [],
        logs: [],
        error: `Execution timed out (${WORKER_TIMEOUT_MS}ms) — check for an infinite loop.`,
      });
    }, WORKER_TIMEOUT_MS);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(ev.data);
    };

    worker.onerror = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        results: [],
        logs: [],
        error: ev.message || "Worker execution error",
      });
    };

    worker.postMessage({ code, testCases });
  });
}

export default function CodingIde({ problem }: Props) {
  const [code, setCode] = useState<string>(SKELETON_CODE);
  const [results, setResults] = useState<TestResult[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [customArray, setCustomArray] = useState<string>("1, 4, 9, 15, 22, 30");
  const [customTarget, setCustomTarget] = useState<string>("15");
  const [hasRun, setHasRun] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const lineCount = useMemo(() => code.split("\n").length, [code]);

  const activeSolved = useMemo(
    () => solveBinarySearch(problem.array, problem.target),
    [problem.array, problem.target]
  );

  const runTests = async () => {
    setIsRunning(true);
    setErrorMsg(null);

    const parsedCustomArr = customArray
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
    const parsedCustomTarget = Number(customTarget.trim());

    const testCases: TestCase[] = [
      {
        name: `Active: ${problem.title}`,
        arr: problem.array,
        target: problem.target,
        expected: activeSolved.final_index,
      },
      {
        name: "First Element Boundary",
        arr: [2, 5, 9, 14, 18, 21, 27],
        target: 2,
        expected: 0,
      },
      {
        name: "Last Element Boundary",
        arr: [2, 5, 9, 14, 18, 21, 27],
        target: 27,
        expected: 6,
      },
      {
        name: "Target Absent (-1)",
        arr: [1, 4, 7, 10, 13],
        target: 6,
        expected: -1,
      },
      {
        name: "Empty Array ([])",
        arr: [],
        target: 9,
        expected: -1,
      },
      {
        name: "Single Element ([8])",
        arr: [8],
        target: 8,
        expected: 0,
      },
    ];

    if (parsedCustomArr.length > 0 && !Number.isNaN(parsedCustomTarget)) {
      const customExpected = solveBinarySearch(parsedCustomArr, parsedCustomTarget).final_index;
      testCases.push({
        name: "Custom Test Case",
        arr: parsedCustomArr,
        target: parsedCustomTarget,
        expected: customExpected,
      });
    }

    const outcome = await runInSandboxedWorker(code, testCases);
    if (!isMountedRef.current) return;

    setResults(outcome.results);
    setLogs(outcome.logs);
    setErrorMsg(outcome.error ?? null);
    setHasRun(true);
    setIsRunning(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = code.substring(0, start) + "  " + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      runTests();
    }
  };

  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden animate-fade-in">
      {/* ── LEFT: Code Editor Pane ── */}
      <div
        className="flex-1 flex flex-col min-w-0"
        style={{ borderRight: "1px solid var(--apple-border)" }}
      >
        {/* Editor Toolbar */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-2.5 flex-wrap"
          style={{
            backgroundColor: "var(--apple-surface-elevated)",
            borderBottom: "1px solid var(--apple-border)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-[#1d1d1f] text-[#f5f5f7]">
              binarySearch.js
            </span>
            <span
              className="text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-ink-secondary)",
                border: "1px solid var(--apple-border)",
              }}
            >
              Isolated Worker Sandbox
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCode(SKELETON_CODE);
                setHasRun(false);
                setResults([]);
                setLogs([]);
                setErrorMsg(null);
              }}
              className="text-xs font-medium px-3 py-1.5 rounded-full transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-ink-secondary)",
                border: "1px solid var(--apple-border)",
              }}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setCode(STARTER_CODE)}
              className="text-xs font-medium px-3 py-1.5 rounded-full transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-blue-link)",
                border: "1px solid var(--apple-border)",
              }}
            >
              Load Solution
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={runTests}
              className="text-xs font-semibold px-4 py-1.5 rounded-full text-white transition-all active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: "#1d7a34" }}
            >
              {isRunning ? "Running..." : "▶ Run Tests (⌘↵)"}
            </button>
          </div>
        </div>

        {/* Code Area with Line Numbers */}
        <div className="flex-1 flex overflow-hidden bg-[#1d1d1f] text-[#f5f5f7]">
          <div
            aria-hidden="true"
            className="select-none py-4 px-3 text-right font-mono text-xs leading-6 text-[#6e6e73] bg-[#161618] border-r border-white/10 overflow-hidden"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            aria-label="JavaScript code editor"
            className="flex-1 w-full h-full p-4 font-mono text-[13px] leading-6 bg-transparent text-[#f5f5f7] resize-none outline-none overflow-auto"
          />
        </div>
      </div>

      {/* ── RIGHT: Test Runner & Console ── */}
      <div
        className="w-full lg:w-[420px] xl:w-[460px] flex flex-col overflow-y-auto p-4 space-y-4"
        style={{ backgroundColor: "var(--apple-surface)" }}
      >
        {/* Summary Header */}
        <div
          className="rounded-2xl p-4 flex items-center justify-between"
          style={{
            backgroundColor: "var(--apple-bg)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--apple-blue)" }}
            >
              Test Suite
            </p>
            <p className="text-sm font-semibold mt-0.5">
              {!hasRun
                ? "Ready to run 6+ test cases"
                : errorMsg
                ? "Execution Stopped"
                : `${passedCount} / ${results.length} Tests Passed`}
            </p>
          </div>
          {hasRun && !errorMsg && (
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                passedCount === results.length
                  ? "bg-[#30d158] text-white animate-pop-in"
                  : "bg-[#ff9f0a]/20 text-[#b25000]"
              }`}
            >
              {passedCount === results.length ? "All Passed ✓" : "Needs Fix"}
            </span>
          )}
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="rounded-2xl p-3.5 bg-[#ff453a]/15 border border-[#ff453a]/40 text-xs font-mono text-[#ff453a]">
            {errorMsg}
          </div>
        )}

        {/* Custom Test Case Input */}
        <div
          className="rounded-2xl p-4 space-y-2.5"
          style={{
            backgroundColor: "var(--apple-bg)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <p
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            Custom Test Input
          </p>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={customArray}
              onChange={(e) => setCustomArray(e.target.value)}
              placeholder="Sorted array"
              aria-label="Custom sorted array"
              className="col-span-2 rounded-xl px-3 py-1.5 text-xs font-mono outline-none"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-ink)",
                border: "1px solid var(--apple-border)",
              }}
            />
            <input
              type="text"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
              placeholder="Target"
              aria-label="Custom target"
              className="rounded-xl px-3 py-1.5 text-xs font-mono outline-none"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-ink)",
                border: "1px solid var(--apple-border)",
              }}
            />
          </div>
        </div>

        {/* Test Results List */}
        {results.length > 0 && (
          <div className="space-y-2">
            {results.map((r, i) => (
              <div
                key={i}
                className="rounded-2xl p-3.5 space-y-1 animate-fade-in"
                style={{
                  backgroundColor: "var(--apple-bg)",
                  border: `1px solid ${r.passed ? "rgba(48, 209, 88, 0.35)" : "rgba(255, 69, 58, 0.35)"}`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{r.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono" style={{ color: "var(--apple-ink-tertiary)" }}>
                      {r.timeMs}ms
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.passed ? "bg-[#30d158]/20 text-[#1d7a34]" : "bg-[#ff453a]/20 text-[#ff453a]"
                      }`}
                    >
                      {r.passed ? "PASS" : "FAIL"}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] font-mono truncate" style={{ color: "var(--apple-ink-secondary)" }}>
                  Input: {r.input}
                </p>
                <p className="text-[11px] font-mono">
                  Expected: <span className="text-[#30d158] font-semibold">{r.expected}</span> · Got:{" "}
                  <span className={r.passed ? "text-[#30d158] font-semibold" : "text-[#ff453a] font-semibold"}>
                    {r.actual}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Console Output */}
        <div className="bg-[#1d1d1f] text-[#f5f5f7] rounded-2xl p-4 space-y-2 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider">
              Console Output
            </span>
            <span className="text-[10px] font-mono text-[#6e6e73]">{logs.length} lines</span>
          </div>
          {logs.length === 0 ? (
            <p className="text-xs font-mono text-[#6e6e73]">
              Use console.log(...) in your code to inspect iterations.
            </p>
          ) : (
            <div className="max-h-36 overflow-y-auto space-y-1 font-mono text-xs text-[#64d2ff]">
              {logs.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
