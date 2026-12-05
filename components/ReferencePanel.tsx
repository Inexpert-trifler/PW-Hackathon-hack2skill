"use client";

import { memo, useState } from "react";

interface Props {
  displayTarget: number;
  arrayLength: number;
  stepCount: number;
}

/** Displays Target metric, Binary vs Linear speedup, and Checklist / Key Formulas tabs. */
const ReferencePanel = memo(function ReferencePanel({
  displayTarget,
  arrayLength,
  stepCount,
}: Props) {
  const [refTab, setRefTab] = useState<"checklist" | "formulas">("checklist");

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="apple-surface-card flex flex-col justify-between rounded-2xl px-3.5 py-2.5">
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

        <div className="apple-surface-card flex flex-col justify-between rounded-2xl px-3.5 py-2.5">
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
                {stepCount > 0 ? `${stepCount} steps` : "≤ 4 steps"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span style={{ color: "var(--apple-ink-secondary)" }}>Linear</span>
              <span style={{ color: "var(--apple-ink-secondary)" }}>up to {arrayLength}</span>
            </div>
          </div>
        </div>
      </div>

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
    </>
  );
});

export default ReferencePanel;
