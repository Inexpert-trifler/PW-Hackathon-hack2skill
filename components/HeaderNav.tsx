"use client";

import { memo } from "react";

interface Props {
  activeView: "tutor" | "ide";
  isProDark: boolean;
  onSelectView: (view: "tutor" | "ide") => void;
  onOpenGuide: () => void;
  onRandomProblem: () => void;
  onToggleProDark: () => void;
}

/** Frosted-glass Apple-style global navigation bar. */
const HeaderNav = memo(function HeaderNav({
  activeView,
  isProDark,
  onSelectView,
  onOpenGuide,
  onRandomProblem,
  onToggleProDark,
}: Props) {
  return (
    <header
      className="flex-shrink-0 px-4 sm:px-6 py-2.5 apple-glass z-10"
      style={{ borderBottom: "1px solid var(--apple-border)" }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold tracking-tight"
            style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
          >
            AI
          </div>
          <h1
            className="text-[16px] sm:text-[17px] font-semibold tracking-[-0.02em]"
            style={{ color: "var(--apple-ink)" }}
          >
            AI Learning Companion
          </h1>

          {/* Top-level View Switcher: Socratic Tutor | Code IDE */}
          <div
            role="tablist"
            aria-label="Workspace view"
            className="flex p-0.5 rounded-full text-xs font-medium ml-1 sm:ml-2"
            style={{
              backgroundColor: "var(--apple-surface)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <button
              type="button"
              role="tab"
              id="tab-tutor"
              aria-selected={activeView === "tutor"}
              onClick={() => onSelectView("tutor")}
              className={`px-3 py-1 rounded-full transition-all ${
                activeView === "tutor" ? "shadow-xs font-semibold" : "opacity-80 hover:opacity-100"
              }`}
              style={{
                backgroundColor: activeView === "tutor" ? "var(--apple-bg)" : "transparent",
                color: "var(--apple-ink)",
              }}
            >
              💬 Tutor
            </button>
            <button
              type="button"
              role="tab"
              id="tab-ide"
              aria-selected={activeView === "ide"}
              onClick={() => onSelectView("ide")}
              className={`px-3 py-1 rounded-full transition-all ${
                activeView === "ide" ? "shadow-xs font-semibold" : "opacity-80 hover:opacity-100"
              }`}
              style={{
                backgroundColor: activeView === "ide" ? "var(--apple-bg)" : "transparent",
                color: "var(--apple-ink)",
              }}
            >
              &lt;/&gt; Code IDE
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full transition-all hover:opacity-80"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-blue-link)",
              border: "1px solid var(--apple-border)",
            }}
          >
            ✦ Visual Guide
          </button>
          <button
            type="button"
            onClick={onRandomProblem}
            className="flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full transition-all hover:opacity-90"
            style={{
              backgroundColor: "var(--apple-blue)",
              color: "#ffffff",
            }}
          >
            ↻ New Question
          </button>
          <button
            type="button"
            onClick={onToggleProDark}
            aria-pressed={isProDark}
            aria-label={isProDark ? "Switch to Light mode" : "Switch to Pro Dark mode"}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full transition-all"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-ink)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <span>{isProDark ? "☀ Light" : "☾ Pro Dark"}</span>
          </button>
        </div>
      </div>
    </header>
  );
});

export default HeaderNav;
