"use client";

import { memo, useCallback } from "react";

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
  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
        e.preventDefault();
        const nextView = e.key === "Home" ? "tutor" : e.key === "End" ? "ide" : activeView === "tutor" ? "ide" : "tutor";
        onSelectView(nextView);
        document.getElementById(nextView === "tutor" ? "tab-tutor" : "tab-ide")?.focus();
      }
    },
    [activeView, onSelectView]
  );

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
            className="apple-surface-card flex p-0.5 rounded-full text-xs font-medium ml-1 sm:ml-2"
          >
            <button
              type="button"
              role="tab"
              id="tab-tutor"
              aria-selected={activeView === "tutor"}
              aria-controls="panel-tutor"
              tabIndex={activeView === "tutor" ? 0 : -1}
              onClick={() => onSelectView("tutor")}
              onKeyDown={handleTabKeyDown}
              className={`px-3 py-1 rounded-full transition-all ${
                activeView === "tutor" ? "shadow-xs font-semibold" : "opacity-85 hover:opacity-100"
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
              aria-controls="panel-ide"
              tabIndex={activeView === "ide" ? 0 : -1}
              onClick={() => onSelectView("ide")}
              onKeyDown={handleTabKeyDown}
              className={`px-3 py-1 rounded-full transition-all ${
                activeView === "ide" ? "shadow-xs font-semibold" : "opacity-85 hover:opacity-100"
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
            className="apple-btn-pill flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full transition-all hover:opacity-80"
            style={{ color: "var(--apple-blue-link)" }}
          >
            ✦ Visual Guide
          </button>
          <button
            type="button"
            onClick={onRandomProblem}
            className="apple-btn-primary flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full transition-all hover:opacity-90"
          >
            ↻ New Question
          </button>
          <button
            type="button"
            onClick={onToggleProDark}
            aria-pressed={isProDark}
            aria-label={isProDark ? "Switch to Light mode" : "Switch to Pro Dark mode"}
            className="apple-btn-pill flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full transition-all"
          >
            <span>{isProDark ? "☀ Light" : "☾ Pro Dark"}</span>
          </button>
        </div>
      </div>
    </header>
  );
});

export default HeaderNav;
