"use client";

import { memo, useState, useEffect, useMemo, useCallback } from "react";
import { PROBLEM_BANK, solveBinarySearch } from "@/lib/conceptCard";
import { BinarySearchProblem, IterationRow } from "@/lib/types";
import ArrayVisualizer from "./ArrayVisualizer";
import ReferencePanel from "./ReferencePanel";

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
    <div className="apple-card rounded-[20px] p-4 space-y-3.5 md:sticky md:top-3 transition-colors duration-200 shadow-[0_4px_24px_rgba(0,0,0,0.05)]">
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
              className="apple-surface-card text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ color: "var(--apple-ink-secondary)" }}
            >
              {problem.difficulty}
            </span>
            {isComplete && mode === "guided" && (
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: "rgba(48, 209, 88, 0.18)", color: "var(--apple-success)" }}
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
                className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-all border border-black/[0.08]"
                style={{
                  backgroundColor: isActive ? "var(--apple-ink)" : "var(--apple-surface)",
                  color: isActive ? "var(--apple-bg)" : "var(--apple-ink-secondary)",
                }}
              >
                Q{idx + 1}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onRandomProblem}
            className="apple-btn-pill text-[11px] font-medium px-2.5 py-1 rounded-full transition-all hover:opacity-80"
            style={{ color: "var(--apple-blue-link)" }}
          >
            ↻ Random
          </button>
        </div>

        {/* Segmented Control */}
        <div
          role="tablist"
          aria-label="Problem mode"
          className="apple-surface-card grid grid-cols-2 p-1 rounded-full text-xs font-medium"
        >
          <button
            type="button"
            role="tab"
            id="tab-mode-guided"
            aria-selected={mode === "guided"}
            aria-controls="panel-problem-visualizer"
            tabIndex={mode === "guided" ? 0 : -1}
            onClick={() => handleModeChange("guided")}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "End") {
                e.preventDefault();
                handleModeChange("sandbox");
                document.getElementById("tab-mode-sandbox")?.focus();
              }
            }}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "guided" ? "shadow-xs font-semibold" : "opacity-85 hover:opacity-100"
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
            id="tab-mode-sandbox"
            aria-selected={mode === "sandbox"}
            aria-controls="panel-problem-visualizer"
            tabIndex={mode === "sandbox" ? 0 : -1}
            onClick={() => handleModeChange("sandbox")}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "Home") {
                e.preventDefault();
                handleModeChange("guided");
                document.getElementById("tab-mode-guided")?.focus();
              }
            }}
            className={`py-1.5 rounded-full transition-all duration-150 ${
              mode === "sandbox" ? "shadow-xs font-semibold" : "opacity-85 hover:opacity-100"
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

      <div
        id="panel-problem-visualizer"
        role="tabpanel"
        aria-labelledby={mode === "guided" ? "tab-mode-guided" : "tab-mode-sandbox"}
        className="space-y-3.5"
      >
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
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-full transition-all ${
                    active ? "apple-btn-primary" : "apple-btn-pill"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}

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
      </div>

      <ReferencePanel
        displayTarget={displayTarget}
        arrayLength={array.length}
        stepCount={activeRows.length}
      />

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
