"use client";

import { UnderstandingLabel } from "@/lib/types";

interface Props {
  label: UnderstandingLabel;
  explanation: string;
  nextStep: string;
  onStartNewRun: () => void;
}

const LABEL_CONFIG: Record<
  UnderstandingLabel,
  { color: string; bg: string; border: string; icon: string; desc: string }
> = {
  "Demonstrated Understanding": {
    color: "text-[#1d7a34]",
    bg: "bg-[#eefaf0]",
    border: "border-[#bce8c5]",
    icon: "🎯",
    desc: "You solved it without any hints.",
  },
  Developing: {
    color: "text-[#9a5b00]",
    bg: "bg-[#fff8eb]",
    border: "border-[#f5d79b]",
    icon: "📈",
    desc: "You got there with some guidance.",
  },
  "Getting Started": {
    color: "text-[#c92a2a]",
    bg: "bg-[#fff0f0]",
    border: "border-[#f5bcbc]",
    icon: "🌱",
    desc: "Review the worked solution and try again.",
  },
};

export default function UnderstandingSummary({
  label,
  explanation,
  nextStep,
  onStartNewRun,
}: Props) {
  const config = LABEL_CONFIG[label];

  return (
    <div className="space-y-3 animate-pop-in relative">
      {/* Celebration particles for Demonstrated Understanding */}
      {label === "Demonstrated Understanding" && (
        <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center overflow-visible" aria-hidden="true">
          {[
            { tx: "-65px", ty: "-38px", color: "#30d158" },
            { tx: "-28px", ty: "-48px", color: "#0071e3" },
            { tx: "24px", ty: "-50px", color: "#ffd60a" },
            { tx: "62px", ty: "-36px", color: "#bf5af2" },
            { tx: "-45px", ty: "-22px", color: "#ff9f0a" },
            { tx: "48px", ty: "-24px", color: "#64d2ff" },
          ].map((p, i) => (
            <span
              key={i}
              className="confetti-dot absolute w-2 h-2 rounded-full"
              style={
                {
                  backgroundColor: p.color,
                  "--tx": p.tx,
                  "--ty": p.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Understanding label */}
      <div className={`rounded-2xl border ${config.border} ${config.bg} p-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">{config.icon}</span>
            <div>
              <p className="text-[11px] font-semibold text-[#6e6e73] uppercase tracking-widest mb-0.5">
                Understanding Level
              </p>
              <p className={`text-base font-semibold tracking-[-0.01em] ${config.color}`}>{label}</p>
              <p className="text-xs text-[#424245] mt-0.5">{config.desc}</p>
            </div>
          </div>
          {label === "Demonstrated Understanding" && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#30d158] text-white">
              Mastered
            </span>
          )}
        </div>
      </div>

      {/* Evidence explanation */}
      <div
        className="rounded-2xl p-4"
        style={{
          backgroundColor: "var(--apple-bg)",
          border: "1px solid var(--apple-border)",
        }}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-widest mb-1.5"
          style={{ color: "var(--apple-ink-secondary)" }}
        >
          Why this label
        </p>
        <p className="text-sm leading-relaxed" style={{ color: "var(--apple-ink)" }}>
          {explanation}
        </p>
      </div>

      {/* Next step recommendation */}
      <div
        className="rounded-2xl p-4"
        style={{
          backgroundColor: "var(--apple-surface)",
          border: "1px solid var(--apple-border)",
        }}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-widest mb-1.5"
          style={{ color: "var(--apple-blue)" }}
        >
          Recommended Next Step
        </p>
        <p className="text-sm leading-relaxed" style={{ color: "var(--apple-ink)" }}>
          {nextStep}
        </p>
      </div>

      {/* Start New Run */}
      <button
        onClick={onStartNewRun}
        className="w-full active:scale-[0.99] text-white font-medium py-3 px-6 rounded-full transition-all duration-150"
        style={{ backgroundColor: "var(--apple-blue)" }}
      >
        Start New Run
      </button>
    </div>
  );
}
