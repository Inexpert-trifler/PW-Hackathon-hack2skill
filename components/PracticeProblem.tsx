"use client";

import { useState, useEffect, useMemo } from "react";
import { PRACTICE_PROBLEM } from "@/lib/conceptCard";
import { IterationRow } from "@/lib/types";

interface Props {
  revealedRows?: IterationRow[];
  isComplete?: boolean;
}

function computeBinarySearchTrace(arr: number[], target: number): IterationRow[] {
  const rows: IterationRow[] = [];
  let low = 0;
  let high = arr.length - 1;
  let iter = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];
    let decision = "";
    if (val === target) {
      decision = `Found target ${target} at index ${mid}`;
      rows.push({ iteration: iter, low, high, mid, array_mid: val, decision });
      break;
    } else if (val < target) {
      decision = `${val} < ${target} → low = ${mid + 1}`;
      rows.push({ iteration: iter, low, high, mid, array_mid: val, decision });
      low = mid + 1;
    } else {
      decision = `${val} > ${target} → high = ${mid - 1}`;
      rows.push({ iteration: iter, low, high, mid, array_mid: val, decision });
      high = mid - 1;
    }
    iter++;
  }
  return rows;
}

export default function PracticeProblem({ revealedRows = [], isComplete = false }: Props) {
  const array = PRACTICE_PROBLEM.array;
  const [mode, setMode] = useState<"guided" | "sandbox">("guided");
  const [sandboxTarget, setSandboxTarget] = useState<number>(31);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const sandboxRows = useMemo(
    () => computeBinarySearchTrace(array, sandboxTarget),
    [array, sandboxTarget]
  );

  const activeRows = mode === "sandbox" ? sandboxRows : revealedRows;
  const clampedStep = activeRows.length > 0 ? Math.min(stepIdx, activeRows.length - 1) : 0;
  const currentStep = activeRows.length > 0 ? activeRows[clampedStep] : null;

  // Auto-play timer for stepping through iterations
  useEffect(() => {
    if (!isPlaying || activeRows.length === 0) return;
    if (clampedStep >= activeRows.length - 1) {
      const stopTimer = setTimeout(() => setIsPlaying(false), 0);
      return () => clearTimeout(stopTimer);
    }
    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, activeRows.length - 1));
    }, 1100);
    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, activeRows.length]);

  const handleModeChange = (nextMode: "guided" | "sandbox") => {
    setIsPlaying(false);
    setStepIdx(0);
    setMode(nextMode);
  };

  const handlePreset = (targetVal: number) => {
    setIsPlaying(false);
    setStepIdx(0);
    setSandboxTarget(targetVal);
  };

  const displayTarget = mode === "sandbox" ? sandboxTarget : PRACTICE_PROBLEM.target;
  const foundRow = activeRows.find((r) => r.array_mid === displayTarget);

  return (
    <div
      className="rounded-[20px] p-5 space-y-5 sticky top-4 transition-colors duration-200"
      style={{
        backgroundColor: "var(--apple-bg)",
        border: "1px solid var(--apple-border)",
        boxShadow: "0 4px 24px rgba(0, 0, 0, 0.05)",
      }}
    >
      {/* Header + Apple Segmented Control */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--apple-blue)" }}
          >
            {mode === "guided" ? "Practice Problem" : "Live Visualizer"}
          </h2>
          {isComplete && mode === "guided" && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#30d158]/15 text-[#1d7a34]">
              Completed
            </span>
          )}
        </div>

        {/* Segmented Control */}
        <div
          role="tablist"
          aria-label="Problem mode"
          className="grid grid-cols-2 p-1 rounded-full text-xs font-medium"
          style={{
            backgroundColor: "var(--apple-surface)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <button
            role="tab"
            aria-selected={mode === "guided"}
            onClick={() => handleModeChange("guided")}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "guided" ? "shadow-xs font-semibold" : "opacity-70 hover:opacity-100"
            }`}
            style={{
              backgroundColor: mode === "guided" ? "var(--apple-bg)" : "transparent",
              color: "var(--apple-ink)",
            }}
          >
            Guided
          </button>
          <button
            role="tab"
            aria-selected={mode === "sandbox"}
            onClick={() => handleModeChange("sandbox")}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "sandbox" ? "shadow-xs font-semibold" : "opacity-70 hover:opacity-100"
            }`}
            style={{
              backgroundColor: mode === "sandbox" ? "var(--apple-bg)" : "transparent",
              color: "var(--apple-ink)",
            }}
          >
            Live Sandbox
          </button>
        </div>

        <p className="text-[14px] font-medium tracking-[-0.01em]" style={{ color: "var(--apple-ink)" }}>
          {mode === "guided"
            ? "Explain how Binary Search locates the target."
            : "Step through Binary Search with live low, mid & high pointers."}
        </p>
      </div>

      {/* Sandbox target presets */}
      {mode === "sandbox" && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "31 (Found)", val: 31 },
              { label: "3 (First)", val: 3 },
              { label: "56 (Last)", val: 56 },
              { label: "25 (Missing)", val: 25 },
            ].map((preset) => {
              const active = sandboxTarget === preset.val;
              return (
                <button
                  key={preset.val}
                  onClick={() => handlePreset(preset.val)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-all"
                  style={{
                    backgroundColor: active ? "var(--apple-blue)" : "var(--apple-surface)",
                    color: active ? "#ffffff" : "var(--apple-ink)",
                    border: "1px solid var(--apple-border)",
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Array display with live L / M / H pointers & discarded dimming */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Sorted array (0–8)
          </p>
          {currentStep && (
            <span className="text-[11px] font-mono tabular-nums" style={{ color: "var(--apple-blue)" }}>
              Iter {currentStep.iteration}/{activeRows.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {array.map((val, idx) => {
            const isMid = currentStep ? currentStep.mid === idx : false;
            const isFound = isMid && currentStep?.array_mid === displayTarget;
            const isLow = currentStep ? currentStep.low === idx : false;
            const isHigh = currentStep ? currentStep.high === idx : false;
            const isOutOfRange = currentStep
              ? idx < currentStep.low || idx > currentStep.high
              : false;
            const wasInspected =
              !currentStep && revealedRows.some((r) => r.mid === idx);

            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <div
                  className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 min-w-[2.5rem] transition-all duration-300 tabular-nums ${
                    isOutOfRange ? "opacity-30 scale-95" : "opacity-100"
                  }`}
                  style={{
                    backgroundColor: isFound
                      ? "#30d158"
                      : isMid || wasInspected
                      ? "var(--apple-blue)"
                      : "var(--apple-surface)",
                    color: isFound || isMid || wasInspected ? "#ffffff" : "var(--apple-ink)",
                    border:
                      isLow || isHigh
                        ? "1.5px solid var(--apple-blue)"
                        : "1px solid var(--apple-border)",
                  }}
                >
                  <span
                    className="text-[10px] font-mono"
                    style={{
                      color:
                        isFound || isMid || wasInspected
                          ? "rgba(255,255,255,0.85)"
                          : "var(--apple-ink-tertiary)",
                    }}
                  >
                    {idx}
                  </span>
                  <span className="text-sm font-mono font-semibold">{val}</span>
                </div>

                {/* Live pointer badges */}
                <div className="h-4 flex items-center gap-0.5 text-[9px] font-mono font-bold">
                  {isLow && (
                    <span className="px-1 rounded bg-[#ff9f0a]/20 text-[#b25000] dark:text-[#ffd60a]">
                      L
                    </span>
                  )}
                  {isMid && (
                    <span
                      className="px-1 rounded text-white"
                      style={{ backgroundColor: isFound ? "#1d7a34" : "var(--apple-blue)" }}
                    >
                      M
                    </span>
                  )}
                  {isHigh && (
                    <span className="px-1 rounded bg-[#bf5af2]/20 text-[#8944ab] dark:text-[#da8fff]">
                      H
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Stepper Controls (active in Sandbox or when Guided rows are revealed) */}
      {activeRows.length > 0 && (
        <div
          className="rounded-2xl p-3 space-y-2.5"
          style={{
            backgroundColor: "var(--apple-surface)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                disabled={clampedStep === 0}
                className="px-2.5 py-1 rounded-full text-xs font-medium disabled:opacity-35 transition-opacity"
                style={{
                  backgroundColor: "var(--apple-bg)",
                  color: "var(--apple-ink)",
                  border: "1px solid var(--apple-border)",
                }}
              >
                Prev
              </button>
              <button
                onClick={() => {
                  if (clampedStep >= activeRows.length - 1) setStepIdx(0);
                  setIsPlaying((p) => !p);
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold text-white transition-all"
                style={{ backgroundColor: "var(--apple-blue)" }}
              >
                {isPlaying ? "Pause" : clampedStep >= activeRows.length - 1 ? "Replay" : "Play"}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.min(activeRows.length - 1, p + 1));
                }}
                disabled={clampedStep >= activeRows.length - 1}
                className="px-2.5 py-1 rounded-full text-xs font-medium disabled:opacity-35 transition-opacity"
                style={{
                  backgroundColor: "var(--apple-bg)",
                  color: "var(--apple-ink)",
                  border: "1px solid var(--apple-border)",
                }}
              >
                Next
              </button>
            </div>
            <span className="text-[11px] font-mono tabular-nums" style={{ color: "var(--apple-ink-secondary)" }}>
              {foundRow ? `Found @ ${foundRow.mid}` : mode === "sandbox" ? "Not found" : ""}
            </span>
          </div>

          {currentStep && (
            <p className="text-xs font-medium leading-snug" style={{ color: "var(--apple-ink)" }}>
              <span className="font-mono" style={{ color: "var(--apple-blue)" }}>
                a[{currentStep.mid}] = {currentStep.array_mid}
              </span>{" "}
              · {currentStep.decision}
            </p>
          )}
        </div>
      )}

      {/* Target + Efficiency Comparison */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className="flex flex-col justify-between rounded-2xl px-3.5 py-2.5"
          style={{
            backgroundColor: "var(--apple-surface)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            Target
          </span>
          <span
            className="text-2xl font-bold font-mono tabular-nums"
            style={{ color: "var(--apple-blue)" }}
          >
            {displayTarget}
          </span>
        </div>

        <div
          className="flex flex-col justify-between rounded-2xl px-3.5 py-2.5"
          style={{
            backgroundColor: "var(--apple-surface)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            Speedup
          </span>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span style={{ color: "var(--apple-ink)" }}>Binary</span>
              <span className="font-semibold text-[#1d7a34] dark:text-[#30d158]">
                {activeRows.length > 0 ? `${activeRows.length} steps` : "≤ 4 steps"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span style={{ color: "var(--apple-ink-secondary)" }}>Linear</span>
              <span style={{ color: "var(--apple-ink-secondary)" }}>up to 9</span>
            </div>
          </div>
        </div>
      </div>

      {/* Required response items (Guided mode) */}
      {mode === "guided" && (
        <div>
          <p
            className="text-[11px] font-semibold mb-2 uppercase tracking-wider"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            Your answer should include
          </p>
          <ol
            className="text-xs space-y-1.5 list-decimal list-inside leading-relaxed"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            <li>
              Initial values of{" "}
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                low
              </code>{" "}
              and{" "}
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                high
              </code>
            </li>
            <li>
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                mid
              </code>{" "}
              index and{" "}
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                array[mid]
              </code>{" "}
              in every iteration
            </li>
            <li>
              How{" "}
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                low
              </code>{" "}
              or{" "}
              <code className="px-1 py-0.5 rounded" style={{ color: "var(--apple-blue-link)", backgroundColor: "var(--apple-surface)" }}>
                high
              </code>{" "}
              changes after each comparison
            </li>
            <li>Final index where target is found</li>
            <li>Number of middle elements inspected</li>
          </ol>
        </div>
      )}

      {/* Key formulas — Apple Pro-style dark contrast tile */}
      <div className="bg-[#1d1d1f] text-[#f5f5f7] rounded-2xl p-4 space-y-1.5 border border-white/10">
        <p className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider mb-1.5">
          Key formulas
        </p>
        <code className="block text-xs text-[#30d158]">mid = floor((low + high) / 2)</code>
        <code className="block text-xs text-[#ffd60a]">if a[mid] &lt; target → low = mid + 1</code>
        <code className="block text-xs text-[#ff453a]">if a[mid] &gt; target → high = mid - 1</code>
        <code className="block text-xs text-[#64d2ff]">stop when low &gt; high</code>
      </div>
    </div>
  );
}
