"use client";

import { memo, useMemo } from "react";
import { SandboxTestResult } from "@/lib/codeSandbox";

interface Props {
  hasRun: boolean;
  errorMsg: string | null;
  results: SandboxTestResult[];
  logs: string[];
  customArray: string;
  customTarget: string;
  onChangeCustomArray: (val: string) => void;
  onChangeCustomTarget: (val: string) => void;
}

/** Displays Coding IDE test suite summary, custom inputs, case results, and console logs. */
const IdeResultsPanel = memo(function IdeResultsPanel({
  hasRun,
  errorMsg,
  results,
  logs,
  customArray,
  customTarget,
  onChangeCustomArray,
  onChangeCustomTarget,
}: Props) {
  const passedCount = useMemo(() => results.filter((r) => r.passed).length, [results]);

  return (
    <aside
      aria-label="Test runner and console output"
      className="w-full lg:w-[420px] xl:w-[460px] flex flex-col overflow-y-auto p-4 space-y-4"
      style={{ backgroundColor: "var(--apple-surface)" }}
    >
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl p-4 flex items-center justify-between"
        style={{
          backgroundColor: "var(--apple-bg)",
          border: "1px solid var(--apple-border)",
        }}
      >
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--apple-blue-link)" }}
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
            className="text-xs font-semibold px-3 py-1 rounded-full animate-pop-in"
            style={{
              backgroundColor:
                passedCount === results.length ? "#16652b" : "rgba(138, 75, 0, 0.16)",
              color: passedCount === results.length ? "#ffffff" : "var(--apple-warning)",
            }}
          >
            {passedCount === results.length ? "All Passed ✓" : "Needs Fix"}
          </span>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl p-3.5 text-xs font-mono"
          style={{
            backgroundColor: "rgba(201, 42, 42, 0.12)",
            border: "1px solid rgba(201, 42, 42, 0.35)",
            color: "var(--apple-danger)",
          }}
        >
          {errorMsg}
        </div>
      )}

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
          <label htmlFor="custom-array-input" className="sr-only">
            Custom sorted array comma-separated
          </label>
          <input
            id="custom-array-input"
            type="text"
            value={customArray}
            onChange={(e) => onChangeCustomArray(e.target.value)}
            placeholder="Sorted array"
            className="col-span-2 rounded-xl px-3 py-1.5 text-xs font-mono outline-none"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-ink)",
              border: "1px solid var(--apple-border)",
            }}
          />
          <label htmlFor="custom-target-input" className="sr-only">
            Custom target value
          </label>
          <input
            id="custom-target-input"
            type="text"
            value={customTarget}
            onChange={(e) => onChangeCustomTarget(e.target.value)}
            placeholder="Target"
            className="rounded-xl px-3 py-1.5 text-xs font-mono outline-none"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-ink)",
              border: "1px solid var(--apple-border)",
            }}
          />
        </div>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r, i) => (
            <div
              key={i}
              className="rounded-2xl p-3.5 space-y-1 animate-fade-in"
              style={{
                backgroundColor: "var(--apple-bg)",
                border: `1px solid ${r.passed ? "rgba(29, 122, 52, 0.35)" : "rgba(201, 42, 42, 0.35)"}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{r.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono" style={{ color: "var(--apple-ink-tertiary)" }}>
                    {r.timeMs}ms
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: r.passed ? "rgba(48, 209, 88, 0.2)" : "rgba(255, 69, 58, 0.2)",
                      color: r.passed ? "var(--apple-success)" : "var(--apple-danger)",
                    }}
                  >
                    {r.passed ? "PASS" : "FAIL"}
                  </span>
                </div>
              </div>
              <p className="text-[11px] font-mono truncate" style={{ color: "var(--apple-ink-secondary)" }}>
                Input: {r.input}
              </p>
              <p className="text-[11px] font-mono">
                Expected:{" "}
                <span className="font-semibold" style={{ color: "var(--apple-success)" }}>
                  {r.expected}
                </span>{" "}
                · Got:{" "}
                <span
                  className="font-semibold"
                  style={{ color: r.passed ? "var(--apple-success)" : "var(--apple-danger)" }}
                >
                  {r.actual}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[#1d1d1f] text-[#f5f5f7] rounded-2xl p-4 space-y-2 border border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#a1a1a6] uppercase tracking-wider">
            Console Output
          </span>
          <span className="text-[10px] font-mono text-[#8e8e93]">{logs.length} lines</span>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs font-mono text-[#a1a1a6]">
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
    </aside>
  );
});

export default IdeResultsPanel;
