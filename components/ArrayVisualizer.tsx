"use client";

import { memo, useMemo } from "react";
import { IterationRow } from "@/lib/types";

interface Props {
  array: number[];
  displayTarget: number;
  activeRows: IterationRow[];
  revealedRows: IterationRow[];
  currentStep: IterationRow | null;
  foundRow: IterationRow | undefined;
  clampedStep: number;
  isPlaying: boolean;
  mode: "guided" | "sandbox";
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

/** Animated array display with L/M/H pointers, search range bar, and step player. */
const ArrayVisualizer = memo(function ArrayVisualizer({
  array,
  displayTarget,
  activeRows,
  revealedRows,
  currentStep,
  foundRow,
  clampedStep,
  isPlaying,
  mode,
  onPrev,
  onTogglePlay,
  onNext,
}: Props) {
  const inspectedSet = useMemo(
    () => new Set(revealedRows.map((r) => r.mid)),
    [revealedRows]
  );

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Sorted array (0–{array.length - 1})
          </p>
          {currentStep && (
            <span
              className="text-[11px] font-mono tabular-nums"
              style={{ color: "var(--apple-blue-link)" }}
            >
              Iter {currentStep.iteration}/{activeRows.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5" role="list" aria-label="Sorted array elements">
          {array.map((val, idx) => {
            const isMid = currentStep ? currentStep.mid === idx : false;
            const isFound = isMid && currentStep?.array_mid === displayTarget;
            const isLow = currentStep ? currentStep.low === idx : false;
            const isHigh = currentStep ? currentStep.high === idx : false;
            const isOutOfRange = currentStep
              ? idx < currentStep.low || idx > currentStep.high
              : false;
            const wasInspected = !currentStep && inspectedSet.has(idx);

            return (
              <div key={idx} role="listitem" className="flex flex-col items-center gap-1">
                <div
                  className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 min-w-[2.4rem] transition-all duration-300 tabular-nums ${
                    isOutOfRange ? "opacity-45 scale-95" : "opacity-100"
                  } ${isMid && !isFound ? "animate-glow-pulse scale-105" : ""} ${
                    isFound ? "scale-105" : ""
                  }`}
                  style={{
                    backgroundColor: isFound
                      ? "#1d7a34"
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
                          ? "rgba(255,255,255,0.9)"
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
                    <span
                      className="px-1 rounded"
                      style={{
                        backgroundColor: "rgba(154, 91, 0, 0.14)",
                        color: "var(--apple-warning)",
                      }}
                    >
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
                    <span
                      className="px-1 rounded"
                      style={{
                        backgroundColor: "rgba(137, 68, 171, 0.14)",
                        color: "var(--apple-ink)",
                      }}
                    >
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
                  backgroundColor:
                    foundRow && currentStep.array_mid === displayTarget
                      ? "var(--apple-success)"
                      : "var(--apple-blue)",
                }}
              />
            </div>
            <div
              className="flex justify-between text-[10px] font-mono"
              style={{ color: "var(--apple-ink-tertiary)" }}
            >
              <span>low = {currentStep.low}</span>
              <span>window: {currentStep.high - currentStep.low + 1} items</span>
              <span>high = {currentStep.high}</span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Stepper Controls */}
      {activeRows.length > 0 && (
        <div
          className="rounded-2xl p-3 space-y-2"
          style={{
            backgroundColor: "var(--apple-surface)",
            border: "1px solid var(--apple-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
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
                type="button"
                onClick={onTogglePlay}
                className="px-3 py-1 rounded-full text-xs font-semibold text-white transition-all"
                style={{ backgroundColor: "var(--apple-blue)" }}
              >
                {isPlaying ? "Pause" : clampedStep >= activeRows.length - 1 ? "Replay" : "Play"}
              </button>
              <button
                type="button"
                onClick={onNext}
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
            <span
              className="text-[11px] font-mono tabular-nums"
              style={{ color: "var(--apple-ink-secondary)" }}
            >
              {foundRow ? `Found @ ${foundRow.mid}` : mode === "sandbox" ? "Not found" : ""}
            </span>
          </div>

          {currentStep && (
            <p className="text-xs font-medium leading-snug" style={{ color: "var(--apple-ink)" }}>
              <span className="font-mono" style={{ color: "var(--apple-blue-link)" }}>
                a[{currentStep.mid}] = {currentStep.array_mid}
              </span>{" "}
              · {currentStep.decision}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

export default ArrayVisualizer;
