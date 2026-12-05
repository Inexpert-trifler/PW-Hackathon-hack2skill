"use client";

interface Props {
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  isRunComplete: boolean;
  onShowSolution: () => void;
}

export default function StatusBar({
  turnCount,
  hintCount,
  clarificationUsed,
  isRunComplete,
  onShowSolution,
}: Props) {
  const turnsLeft = 3 - turnCount;
  const hintsLeft = 2 - hintCount;

  return (
    <div
      className="flex items-center justify-between gap-4 rounded-full px-4 py-2 text-xs transition-colors"
      style={{
        backgroundColor: "var(--apple-surface)",
        border: "1px solid var(--apple-border)",
      }}
    >
      {/* Counters */}
      <div className="flex items-center gap-5">
        {/* Turns */}
        <div className="flex items-center gap-2">
          <span className="font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Turns left
          </span>
          <div className="flex gap-1">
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
          <span
            className={`font-mono font-semibold tabular-nums ${
              turnsLeft === 0
                ? "text-[#ff453a]"
                : turnsLeft === 1
                ? "text-[#ff9f0a]"
                : ""
            }`}
            style={turnsLeft > 1 ? { color: "var(--apple-ink)" } : undefined}
          >
            {turnsLeft}
          </span>
        </div>

        {/* Hints */}
        <div className="flex items-center gap-2">
          <span className="font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            Hints left
          </span>
          <div className="flex gap-1">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    i <= hintsLeft ? "#ff9f0a" : "var(--apple-border-strong)",
                }}
              />
            ))}
          </div>
          <span className="font-mono font-semibold tabular-nums" style={{ color: "var(--apple-ink)" }}>
            {hintsLeft}
          </span>
        </div>

        {/* Clarification used */}
        {clarificationUsed && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: "var(--apple-bg)",
              color: "var(--apple-ink-secondary)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--apple-blue)" }} />
            <span>Clarification used</span>
          </div>
        )}
      </div>

      {/* Show Solution pill button */}
      {!isRunComplete && (
        <button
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
}
