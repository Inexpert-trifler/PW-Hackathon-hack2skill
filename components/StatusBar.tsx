"use client";

import { memo } from "react";

interface Props {
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  isRunComplete: boolean;
  onShowSolution: () => void;
}

/** Displays remaining turns, hints, clarification state, and Show Solution action. */
const StatusBar = memo(function StatusBar({
  turnCount,
  hintCount,
  clarificationUsed,
  isRunComplete,
  onShowSolution,
}: Props) {
  const turnsLeft = 3 - turnCount;
  const hintsLeft = 2 - hintCount;

  const turnColor =
    turnsLeft === 0
      ? "var(--apple-danger)"
      : turnsLeft === 1
      ? "var(--apple-warning)"
      : "var(--apple-ink)";

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 flex-wrap rounded-full px-4 py-1.5 text-xs transition-colors"
      style={{
        backgroundColor: "var(--apple-surface)",
        border: "1px solid var(--apple-border)",
      }}
    >
      <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Turns left
          </span>
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    i <= turnsLeft ? "var(--apple-blue)" : "var(--apple-border-strong)",
                }}
              />
            ))}
          </div>
          <span className="font-mono font-semibold tabular-nums" style={{ color: turnColor }}>
            {turnsLeft}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Hints left
          </span>
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    i <= hintsLeft ? "var(--apple-warning)" : "var(--apple-border-strong)",
                }}
              />
            ))}
          </div>
          <span className="font-mono font-semibold tabular-nums" style={{ color: "var(--apple-ink)" }}>
            {hintsLeft}
          </span>
        </div>

        {clarificationUsed && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: "var(--apple-bg)",
              color: "var(--apple-ink-secondary)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: "var(--apple-blue)" }}
              aria-hidden="true"
            />
            <span>Clarification used</span>
          </div>
        )}
      </div>

      {!isRunComplete && (
        <button
          type="button"
          onClick={onShowSolution}
          className="rounded-full px-3.5 py-1 font-medium transition-all duration-150 hover:opacity-80"
          style={{
            color: "var(--apple-blue-link)",
            border: "1px solid var(--apple-blue)",
          }}
        >
          Show Solution
        </button>
      )}
    </div>
  );
});

export default StatusBar;
