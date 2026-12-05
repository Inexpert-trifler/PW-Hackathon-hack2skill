"use client";

import { useEffect, useRef } from "react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

/** Accessible modal displaying Binary Search halving and O(log n) vs O(n) diagrams. */
export default function ConceptOverviewModal({ isOpen, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="visual-guide-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-fade-in"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="apple-card w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-[28px] p-6 sm:p-8 space-y-6 animate-pop-in shadow-2xl"
        style={{ color: "var(--apple-ink)" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-widest mb-1"
              style={{ color: "var(--apple-blue-link)" }}
            >
              Visual Concept Guide
            </p>
            <h2
              id="visual-guide-title"
              className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em]"
            >
              How Binary Search Cuts Work in Half.
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close visual guide"
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-opacity hover:opacity-75"
            style={{
              backgroundColor: "var(--apple-surface)",
              color: "var(--apple-ink)",
              border: "1px solid var(--apple-border)",
            }}
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="rounded-2xl p-5 space-y-3"
            style={{
              backgroundColor: "var(--apple-surface)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Search Space Halving</span>
              <span className="text-[11px] font-mono" style={{ color: "var(--apple-blue-link)" }}>
                n → n/2 → n/4
              </span>
            </div>
            <svg viewBox="0 0 280 140" className="w-full h-36" aria-hidden="true">
              <rect x="10" y="10" width="260" height="26" rx="8" fill="var(--apple-blue)" opacity="0.18" />
              <rect x="130" y="10" width="20" height="26" rx="6" fill="var(--apple-blue)" />
              <text x="140" y="27" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">
                mid
              </text>
              <text x="20" y="27" fontSize="10" fill="var(--apple-ink-secondary)" fontFamily="monospace">
                Step 1: 9 items
              </text>

              <path d="M140 38 L140 50" stroke="var(--apple-ink-tertiary)" strokeWidth="1.5" strokeDasharray="3 2" />

              <rect x="146" y="52" width="124" height="26" rx="8" fill="var(--apple-blue)" opacity="0.25" />
              <rect x="196" y="52" width="22" height="26" rx="6" fill="var(--apple-blue)" />
              <text x="207" y="69" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">
                mid
              </text>
              <text x="16" y="69" fontSize="10" fill="var(--apple-ink-secondary)" fontFamily="monospace">
                Step 2: 4 items
              </text>

              <path d="M207 80 L207 92" stroke="var(--apple-ink-tertiary)" strokeWidth="1.5" strokeDasharray="3 2" />

              <rect x="146" y="94" width="46" height="26" rx="8" fill="#1d7a34" />
              <text x="169" y="111" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">
                Found!
              </text>
              <text x="16" y="111" fontSize="10" fill="var(--apple-ink-secondary)" fontFamily="monospace">
                Step 3: 1 item
              </text>
            </svg>
          </div>

          <div
            className="rounded-2xl p-5 space-y-3"
            style={{
              backgroundColor: "#1d1d1f",
              color: "#f5f5f7",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Time Complexity</span>
              <span className="text-[11px] font-mono text-[#30d158]">
                O(log n) vs O(n)
              </span>
            </div>
            <svg viewBox="0 0 280 140" className="w-full h-36" aria-hidden="true">
              <line x1="28" y1="115" x2="265" y2="115" stroke="#424245" strokeWidth="1.5" />
              <line x1="28" y1="15" x2="28" y2="115" stroke="#424245" strokeWidth="1.5" />

              <line x1="28" y1="115" x2="250" y2="20" stroke="#ff6961" strokeWidth="2.5" strokeLinecap="round" />
              <text x="195" y="34" fontSize="10" fill="#ff6961" fontFamily="monospace" fontWeight="600">
                Linear O(n)
              </text>

              <path
                d="M 28 115 Q 60 90, 255 82"
                fill="none"
                stroke="#30d158"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text x="172" y="74" fontSize="10" fill="#30d158" fontFamily="monospace" fontWeight="600">
                Binary O(log n)
              </text>

              <text x="145" y="132" textAnchor="middle" fontSize="9" fill="#a1a1a6" fontFamily="monospace">
                Array Size (n) →
              </text>
            </svg>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              step: "01",
              title: "Pick Middle",
              desc: "Compute mid = floor((low + high) / 2) to inspect the center element.",
            },
            {
              step: "02",
              title: "Compare",
              desc: "If a[mid] equals target, you're done! Otherwise check < or >.",
            },
            {
              step: "03",
              title: "Halve Range",
              desc: "Move low = mid + 1 (right half) or high = mid - 1 (left half).",
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl p-4 space-y-1.5"
              style={{
                backgroundColor: "var(--apple-surface)",
                border: "1px solid var(--apple-border)",
              }}
            >
              <span className="text-[11px] font-mono font-bold" style={{ color: "var(--apple-blue-link)" }}>
                {card.step}
              </span>
              <h3 className="text-sm font-semibold">{card.title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--apple-ink-secondary)" }}>
                {card.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:opacity-90"
            style={{ backgroundColor: "var(--apple-blue)" }}
          >
            Back to Practice
          </button>
        </div>
      </div>
    </div>
  );
}
