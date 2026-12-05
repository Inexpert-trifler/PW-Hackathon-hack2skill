"use client";

import { useState, useEffect, useMemo } from "react";
import { PROBLEM_BANK, solveBinarySearch } from "@/lib/conceptCard";
import { BinarySearchProblem, IterationRow } from "@/lib/types";

interface Props {
  problem: BinarySearchProblem;
  revealedRows?: IterationRow[];
  isComplete?: boolean;
  onSelectProblem: (problem: BinarySearchProblem) => void;
  onRandomProblem: () => void;
  onOpenIde?: () => void;
}

export default function PracticeProblem({
  problem,
  revealedRows = [],
  isComplete = false,
  onSelectProblem,
  onRandomProblem,
  onOpenIde,
}: Props) {
  const array = problem.array;
  const [mode, setMode] = useState<"guided" | "sandbox">("guided");
  const [refTab, setRefTab] = useState<"checklist" | "formulas">("checklist");
  const [sandboxTarget, setSandboxTarget] = useState<number>(problem.target);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Sync sandbox target when active problem changes
  useEffect(() => {
    const syncTimer = setTimeout(() => {
      setSandboxTarget(problem.target);
      setStepIdx(0);
      setIsPlaying(false);
    }, 0);
    return () => clearTimeout(syncTimer);
  }, [problem.id, problem.target]);

  const sandboxRows = useMemo(
    () => solveBinarySearch(array, sandboxTarget).iterations,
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

  const displayTarget = mode === "sandbox" ? sandboxTarget : problem.target;
  const foundRow = activeRows.find((r) => r.array_mid === displayTarget);

  const sandboxPresets = useMemo(() => {
    const missing = array[Math.floor(array.length / 2)] + 1;
    return [
      { label: `${problem.target} (Active)`, val: problem.target },
      { label: `${array[0]} (First)`, val: array[0] },
      { label: `${array[array.length - 1]} (Last)`, val: array[array.length - 1] },
      { label: `${missing} (Missing)`, val: missing },
    ];
  }, [array, problem.target]);

  return (
    <div
      className="rounded-[20px] p-4 space-y-3.5 sticky top-3 transition-colors duration-200"
      style={{
        backgroundColor: "var(--apple-bg)",
        border: "1px solid var(--apple-border)",
        boxShadow: "0 4px 24px rgba(0, 0, 0, 0.05)",
      }}
    >
      {/* Header + Apple Segmented Control */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--apple-blue)" }}
            >
              {mode === "guided" ? problem.title : "Live Visualizer"}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-ink-secondary)",
                border: "1px solid var(--apple-border)",
              }}
            >
              {problem.difficulty}
            </span>
            {isComplete && mode === "guided" && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#30d158]/15 text-[#1d7a34]">
                Done
              </span>
            )}
          </div>
        </div>

        {/* Question Switcher */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {PROBLEM_BANK.map((item, idx) => {
            const isActive = item.id === problem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProblem(item)}
                title={item.title}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-all"
                style={{
                  backgroundColor: isActive ? "var(--apple-ink)" : "var(--apple-surface)",
                  color: isActive ? "var(--apple-bg)" : "var(--apple-ink-secondary)",
                  border: "1px solid var(--apple-border)",
                }}
              >
                Q{idx + 1}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onRandomProblem}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-all hover:opacity-80"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-blue-link)",
              border: "1px solid var(--apple-border)",
            }}
          >
            ↻ Random
          </button>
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
            {sandboxPresets.map((preset) => {
              const active = sandboxTarget === preset.val;
              return (
                <button
                  key={preset.label}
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
            Sorted array (0–{array.length - 1})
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
                  className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 min-w-[2.4rem] transition-all duration-300 tabular-nums ${
                    isOutOfRange ? "opacity-25 scale-90" : "opacity-100"
                  } ${isMid && !isFound ? "animate-glow-pulse scale-105" : ""} ${
                    isFound ? "scale-105" : ""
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

        {/* Active Search Window Bar */}
        {currentStep && (
          <div className="mt-2 space-y-1">
            <div
              className="relative h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--apple-surface)" }}
            >
              <div
                className="absolute top-0 bottom-0 rounded-full transition-all duration-300"
                style={{
                  left: `${(currentStep.low / array.length) * 100}%`,
                  width: `${((currentStep.high - currentStep.low + 1) / array.length) * 100}%`,
                  backgroundColor: foundRow && currentStep.array_mid === displayTarget ? "#30d158" : "var(--apple-blue)",
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono" style={{ color: "var(--apple-ink-tertiary)" }}>
              <span>low = {currentStep.low}</span>
              <span>window: {currentStep.high - currentStep.low + 1} items</span>
              <span>high = {currentStep.high}</span>
            </div>
          </div>
        )}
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
              <span style={{ color: "var(--apple-ink-secondary)" }}>up to {array.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Reference Tabs: Checklist | Formulas */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setRefTab("checklist")}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full transition-all"
              style={{
                backgroundColor: refTab === "checklist" ? "var(--apple-surface)" : "transparent",
                color: refTab === "checklist" ? "var(--apple-ink)" : "var(--apple-ink-secondary)",
              }}
            >
              Checklist
            </button>
            <button
              type="button"
              onClick={() => setRefTab("formulas")}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full transition-all"
              style={{
                backgroundColor: refTab === "formulas" ? "var(--apple-surface)" : "transparent",
                color: refTab === "formulas" ? "var(--apple-ink)" : "var(--apple-ink-secondary)",
              }}
            >
              Key Formulas
            </button>
          </div>
        </div>

        {refTab === "checklist" ? (
          <ol
            className="text-[11px] space-y-1 list-decimal list-inside leading-relaxed"
            style={{ color: "var(--apple-ink-secondary)" }}
          >
            <li>
              Initial <code style={{ color: "var(--apple-blue-link)" }}>low</code> &amp;{" "}
              <code style={{ color: "var(--apple-blue-link)" }}>high</code>
            </li>
            <li>
              <code style={{ color: "var(--apple-blue-link)" }}>mid</code> &amp;{" "}
              <code style={{ color: "var(--apple-blue-link)" }}>array[mid]</code> per step
            </li>
            <li>
              How <code style={{ color: "var(--apple-blue-link)" }}>low</code> /{" "}
              <code style={{ color: "var(--apple-blue-link)" }}>high</code> updates
            </li>
            <li>Final result &amp; total elements inspected</li>
          </ol>
        ) : (
          <div className="bg-[#1d1d1f] text-[#f5f5f7] rounded-2xl p-3.5 space-y-1 border border-white/10">
            <code className="block text-[11px] text-[#30d158]">mid = floor((low + high) / 2)</code>
            <code className="block text-[11px] text-[#ffd60a]">if a[mid] &lt; target → low = mid + 1</code>
            <code className="block text-[11px] text-[#ff453a]">if a[mid] &gt; target → high = mid - 1</code>
            <code className="block text-[11px] text-[#64d2ff]">stop when low &gt; high</code>
          </div>
        )}
      </div>

      {onOpenIde && (
        <button
          type="button"
          onClick={onOpenIde}
          className="w-full py-2 px-4 rounded-full text-xs font-semibold text-white transition-all hover:opacity-90 active:scale-[0.99]"
          style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
        >
          &lt;/&gt; Open Code &amp; Test IDE →
        </button>
      )}
    </div>
  );
}
