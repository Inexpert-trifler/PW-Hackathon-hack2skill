"use client";

import { memo } from "react";
import { BinarySearchProblem } from "@/lib/types";

interface Props {
  problem: BinarySearchProblem;
  onOpenIde: () => void;
  onOpenGuide: () => void;
}

/** Turn-0 hero showcase card with quick links to the Coding IDE and Visual Guide. */
const HeroBanner = memo(function HeroBanner({ problem, onOpenIde, onOpenGuide }: Props) {
  return (
    <div
      className="rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4 animate-pop-in"
      style={{
        background:
          "linear-gradient(135deg, rgba(0, 113, 227, 0.09) 0%, rgba(48, 209, 88, 0.07) 100%)",
        border: "1px solid var(--apple-border)",
      }}
    >
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full"
            style={{ backgroundColor: "var(--apple-blue)", color: "#ffffff" }}
          >
            {problem.difficulty}
          </span>
          <span className="text-xs font-medium" style={{ color: "var(--apple-ink-secondary)" }}>
            {problem.title}
          </span>
        </div>
        <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em]">
          Find{" "}
          <span className="font-mono" style={{ color: "var(--apple-blue-link)" }}>
            {problem.target}
          </span>{" "}
          in {problem.array.length} sorted elements
        </h2>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenIde}
            className="text-xs font-semibold px-3.5 py-1.5 rounded-full text-white transition-all hover:opacity-90 active:scale-[0.98]"
            style={{ backgroundColor: "var(--apple-blue)" }}
          >
            &lt;/&gt; Open Code IDE
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="text-xs font-medium px-3 py-1.5 rounded-full transition-all hover:opacity-80"
            style={{
              backgroundColor: "var(--apple-bg)",
              color: "var(--apple-blue-link)",
              border: "1px solid var(--apple-border)",
            }}
          >
            ✦ Visual Guide &amp; Complexity Graph
          </button>
        </div>
      </div>

      {/* Floating SVG Binary Search Scope Graphic */}
      <svg
        viewBox="0 0 88 64"
        className="w-20 h-14 flex-shrink-0 hidden sm:block animate-float-slow"
        aria-hidden="true"
      >
        <rect x="4" y="18" width="80" height="28" rx="9" fill="var(--apple-blue)" opacity="0.16" />
        <rect x="33" y="12" width="22" height="40" rx="8" fill="var(--apple-blue)" />
        <text
          x="44"
          y="36"
          textAnchor="middle"
          fontSize="11"
          fill="#ffffff"
          fontWeight="700"
          fontFamily="monospace"
        >
          mid
        </text>
      </svg>
    </div>
  );
});

export default HeroBanner;
