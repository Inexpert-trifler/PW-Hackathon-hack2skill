"use client";

import { memo, useState, useEffect, useMemo, useCallback } from "react";
import { PROBLEM_BANK, solveBinarySearch } from "@/lib/conceptCard";
import { BinarySearchProblem, IterationRow } from "@/lib/types";
import ArrayVisualizer from "./ArrayVisualizer";

interface Props {
  problem: BinarySearchProblem;
  revealedRows?: IterationRow[];
  isComplete?: boolean;
  onSelectProblem: (problem: BinarySearchProblem) => void;
  onRandomProblem: () => void;
  onOpenIde?: () => void;
}

const EMPTY_ROWS: IterationRow[] = [];

/** Practice problem sidebar with problem switcher, live visualizer, and reference tabs. */
const PracticeProblem = memo(function PracticeProblem({
  problem,
  revealedRows = EMPTY_ROWS,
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

  const sandboxRows = useMemo(
    () => (mode === "sandbox" ? solveBinarySearch(array, sandboxTarget).iterations : EMPTY_ROWS),
    [mode, array, sandboxTarget]
  );

  const activeRows = mode === "sandbox" ? sandboxRows : revealedRows;
  const clampedStep = activeRows.length > 0 ? Math.min(stepIdx, activeRows.length - 1) : 0;
  const currentStep = activeRows.length > 0 ? activeRows[clampedStep] : null;

  // Auto-play interval that stops cleanly upon reaching the final step.
  useEffect(() => {
    if (!isPlaying || activeRows.length === 0) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= activeRows.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1050);
    return () => clearInterval(timer);
  }, [isPlaying, activeRows.length]);

  const handleModeChange = useCallback((nextMode: "guided" | "sandbox") => {
    setIsPlaying(false);
    setStepIdx(0);
    setMode(nextMode);
  }, []);

  const handlePreset = useCallback((targetVal: number) => {
    setIsPlaying(false);
    setStepIdx(0);
    setSandboxTarget(targetVal);
  }, []);

  const handlePrev = useCallback(() => {
    setIsPlaying(false);
    setStepIdx((p) => Math.max(0, p - 1));
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && clampedStep >= activeRows.length - 1) {
        setStepIdx(0);
      }
      return !prev;
    });
  }, [clampedStep, activeRows.length]);

  const handleNext = useCallback(() => {
    setIsPlaying(false);
    setStepIdx((p) => Math.min(activeRows.length - 1, p + 1));
  }, [activeRows.length]);

  const displayTarget = mode === "sandbox" ? sandboxTarget : problem.target;
  const foundRow = useMemo(
    () => activeRows.find((r) => r.array_mid === displayTarget),
    [activeRows, displayTarget]
  );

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
      className="rounded-[20px] p-4 space-y-3.5 md:sticky md:top-3 transition-colors duration-200"
      style={{
        backgroundColor: "var(--apple-bg)",
        border: "1px solid var(--apple-border)",
        boxShadow: "0 4px 24px rgba(0, 0, 0, 0.05)",
      }}
    >
      {/* Header + Problem Switcher + Mode Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--apple-blue-link)" }}
          >
            {mode === "guided" ? problem.title : "Live Visualizer"}
          </h2>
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
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: "rgba(48, 209, 88, 0.18)",
                  color: "var(--apple-success)",
                }}
              >
                Done
              </span>
            )}
          </div>
        </div>

        {/* Question Switcher */}
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Select question">
          {PROBLEM_BANK.map((item, idx) => {
            const isActive = item.id === problem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProblem(item)}
                title={item.title}
                aria-pressed={isActive}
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
            type="button"
            role="tab"
            aria-selected={mode === "guided"}
            onClick={() => handleModeChange("guided")}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "guided" ? "shadow-xs font-semibold" : "opacity-80 hover:opacity-100"
            }`}
            style={{
              backgroundColor: mode === "guided" ? "var(--apple-bg)" : "transparent",
              color: "var(--apple-ink)",
            }}
          >
            Guided
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "sandbox"}
            onClick={() => handleModeChange("sandbox")}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "sandbox" ? "shadow-xs font-semibold" : "opacity-80 hover:opacity-100"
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
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sandbox target presets">
          {sandboxPresets.map((preset) => {
            const active = sandboxTarget === preset.val;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePreset(preset.val)}
                aria-pressed={active}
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
      )}

      {/* Array visualizer & stepper */}
      <ArrayVisualizer
        array={array}
        displayTarget={displayTarget}
        activeRows={activeRows}
        revealedRows={revealedRows}
        currentStep={currentStep}
        foundRow={foundRow}
        clampedStep={clampedStep}
        isPlaying={isPlaying}
        mode={mode}
        onPrev={handlePrev}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
      />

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
            style={{ color: "var(--apple-blue-link)" }}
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
              <span className="font-semibold" style={{ color: "var(--apple-success)" }}>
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
        <div className="flex gap-1" role="tablist" aria-label="Reference details">
          <button
            type="button"
            role="tab"
            aria-selected={refTab === "checklist"}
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
            role="tab"
            aria-selected={refTab === "formulas"}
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
            <code className="block text-[11px] text-[#ff6961]">if a[mid] &gt; target → high = mid - 1</code>
            <code className="block text-[11px] text-[#64d2ff]">stop when low &gt; high</code>
          </div>
        )}
      </div>

      {onOpenIde && (
        <button
          type="button"
          onClick={onOpenIde}
          className="w-full py-2 px-4 rounded-full text-xs font-semibold transition-all hover:opacity-90 active:scale-[0.99]"
          style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
        >
          &lt;/&gt; Open Code &amp; Test IDE →
        </button>
      )}
    </div>
  );
});

export default PracticeProblem;
