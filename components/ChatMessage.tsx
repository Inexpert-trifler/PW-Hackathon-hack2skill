"use client";

import { memo, useMemo } from "react";
import { ChatMessage as ChatMessageType, IterationRow } from "@/lib/types";

interface Props {
  message: ChatMessageType;
  solutionTable?: IterationRow[];
  target?: number;
}

/** Renders a single chat bubble with optional worked-solution iteration table. */
const ChatMessage = memo(function ChatMessage({
  message,
  solutionTable,
  target = 31,
}: Props) {
  const isLearner = message.role === "learner";
  const lines = useMemo(() => message.content.split("\n"), [message.content]);
  const foundRow = useMemo(
    () => solutionTable?.find((r) => r.array_mid === target),
    [solutionTable, target]
  );

  return (
    <div className={`flex ${isLearner ? "justify-end" : "justify-start"} gap-3 animate-fade-in`}>
      {!isLearner && (
        <div
          aria-hidden="true"
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold tracking-tight mt-0.5"
          style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
        >
          AI
        </div>
      )}

      <div className="max-w-[85%] sm:max-w-[80%] space-y-2">
        <div
          className={`rounded-[20px] px-4 py-3 text-[15px] leading-[1.47] ${
            isLearner ? "rounded-br-md shadow-xs text-white" : "rounded-bl-md"
          }`}
          style={
            isLearner
              ? { backgroundColor: "var(--apple-blue)" }
              : {
                  backgroundColor: "var(--apple-surface)",
                  color: "var(--apple-ink)",
                  border: "1px solid var(--apple-border)",
                }
          }
        >
          {lines.map((line, i) => (
            <span key={i}>
              {line}
              {i < lines.length - 1 && <br />}
            </span>
          ))}
        </div>

        {solutionTable && solutionTable.length > 0 && (
          <div
            className="rounded-2xl p-4 overflow-x-auto shadow-[0_2px_12px_rgba(0,0,0,0.04)]"
            style={{
              backgroundColor: "var(--apple-bg)",
              border: "1px solid var(--apple-border)",
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-wider mb-2.5"
              style={{ color: "var(--apple-ink-secondary)" }}
            >
              Full Search Trace
            </p>
            <table className="w-full text-xs font-mono tabular-nums border-collapse">
              <thead>
                <tr style={{ color: "var(--apple-ink-secondary)" }}>
                  <th scope="col" className="text-left pb-1.5 pr-3 font-medium">Iter</th>
                  <th scope="col" className="text-left pb-1.5 pr-3 font-medium">low</th>
                  <th scope="col" className="text-left pb-1.5 pr-3 font-medium">high</th>
                  <th scope="col" className="text-left pb-1.5 pr-3 font-medium">mid</th>
                  <th scope="col" className="text-left pb-1.5 pr-3 font-medium">a[mid]</th>
                  <th scope="col" className="text-left pb-1.5 font-medium">Decision</th>
                </tr>
              </thead>
              <tbody>
                {solutionTable.map((row) => (
                  <tr
                    key={row.iteration}
                    style={{
                      borderTop: "1px solid var(--apple-border)",
                      color: row.array_mid === target ? "var(--apple-success)" : "var(--apple-ink)",
                    }}
                  >
                    <td className="py-1.5 pr-3">{row.iteration}</td>
                    <td className="py-1.5 pr-3">{row.low}</td>
                    <td className="py-1.5 pr-3">{row.high}</td>
                    <td
                      className="py-1.5 pr-3 font-semibold"
                      style={{ color: "var(--apple-blue-link)" }}
                    >
                      {row.mid}
                    </td>
                    <td className="py-1.5 pr-3">{row.array_mid}</td>
                    <td className="py-1.5 font-sans" style={{ color: "var(--apple-ink-secondary)" }}>
                      {row.decision}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p
              className="text-xs mt-2.5 font-medium"
              style={{ color: foundRow ? "var(--apple-success)" : "var(--apple-warning)" }}
            >
              {foundRow
                ? `✓ Target ${target} found at index ${foundRow.mid} · ${solutionTable.length} elements inspected`
                : `✕ Target ${target} not found (-1) · ${solutionTable.length} elements inspected`}
            </p>
          </div>
        )}

        {message.timestamp > 0 && (
          <p
            className={`text-[11px] px-1 ${isLearner ? "text-right" : ""}`}
            style={{ color: "var(--apple-ink-tertiary)" }}
            suppressHydrationWarning
          >
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </div>

      {isLearner && (
        <div
          aria-hidden="true"
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold mt-0.5"
          style={{
            backgroundColor: "var(--apple-surface)",
            color: "var(--apple-ink)",
            border: "1px solid var(--apple-border)",
          }}
        >
          You
        </div>
      )}
    </div>
  );
});

export default ChatMessage;
