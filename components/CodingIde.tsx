"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { BinarySearchProblem } from "@/lib/types";
import {
  MAX_CODE_CHARS,
  SandboxTestResult,
  buildBinarySearchTestCases,
  runInSandboxedWorker,
} from "@/lib/codeSandbox";
import IdeResultsPanel from "./IdeResultsPanel";

interface Props {
  problem: BinarySearchProblem;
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

/** Sandboxed JavaScript Coding IDE with isolated Web Worker test runner and console. */
export default function CodingIde({ problem }: Props) {
  const [code, setCode] = useState<string>(SKELETON_CODE);
  const [results, setResults] = useState<SandboxTestResult[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [customArray, setCustomArray] = useState<string>("1, 4, 9, 15, 22, 30");
  const [customTarget, setCustomTarget] = useState<string>("15");
  const [hasRun, setHasRun] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeWorkerRef = useRef<Worker | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeWorkerRef.current?.terminate();
    };
  }, []);

  // Single-string line gutter avoids allocating dozens of React <div> nodes per keystroke.
  const lineGutterText = useMemo(() => {
    let lines = 1;
    for (let i = 0; i < code.length; i++) {
      if (code.charCodeAt(i) === 10) lines++;
    }
    return Array.from({ length: lines }, (_, i) => i + 1).join("\n");
  }, [code]);

  const runTests = useCallback(async () => {
    activeWorkerRef.current?.terminate();
    setIsRunning(true);
    setErrorMsg(null);

    const testCases = buildBinarySearchTestCases(problem, customArray, customTarget);
    const outcome = await runInSandboxedWorker(code, testCases, (worker) => {
      activeWorkerRef.current = worker;
    });

    if (!isMountedRef.current) return;

    activeWorkerRef.current = null;
    setResults(outcome.results);
    setLogs(outcome.logs);
    setErrorMsg(outcome.error ?? null);
    setHasRun(true);
    setIsRunning(false);
  }, [code, customArray, customTarget, problem]);

  const handleReset = useCallback(() => {
    setCode(SKELETON_CODE);
    setHasRun(false);
    setResults([]);
    setLogs([]);
    setErrorMsg(null);
  }, []);

  const handleLoadSolution = useCallback(() => {
    setCode(STARTER_CODE);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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
    },
    [code, runTests]
  );

  return (
    <main id="main-content" className="flex-1 flex flex-col lg:flex-row overflow-hidden animate-fade-in">
      <div
        className="flex-1 flex flex-col min-w-0"
        style={{ borderRight: "1px solid var(--apple-border)" }}
      >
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
              onClick={handleReset}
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
              onClick={handleLoadSolution}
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

        <div className="flex-1 flex overflow-hidden bg-[#1d1d1f] text-[#f5f5f7]">
          <pre
            aria-hidden="true"
            className="select-none py-4 px-3 text-right font-mono text-xs leading-6 text-[#8e8e93] bg-[#161618] border-r border-white/10 overflow-hidden m-0"
          >
            {lineGutterText}
          </pre>

          <label htmlFor="ide-code-editor" className="sr-only">
            Binary Search JavaScript implementation editor
          </label>
          <textarea
            id="ide-code-editor"
            ref={textareaRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            maxLength={MAX_CODE_CHARS}
            className="flex-1 w-full h-full p-4 font-mono text-[13px] leading-6 bg-transparent text-[#f5f5f7] resize-none outline-none overflow-auto"
          />
        </div>
      </div>

      <IdeResultsPanel
        hasRun={hasRun}
        errorMsg={errorMsg}
        results={results}
        logs={logs}
        customArray={customArray}
        customTarget={customTarget}
        onChangeCustomArray={setCustomArray}
        onChangeCustomTarget={setCustomTarget}
      />
    </main>
  );
}
