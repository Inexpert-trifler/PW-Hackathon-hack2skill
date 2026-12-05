"use client";

import { memo, useMemo, useRef, useState } from "react";
import { BinarySearchProblem } from "@/lib/types";

interface Props {
  problem: BinarySearchProblem;
  turnCount: number;
  isLoading: boolean;
  onSubmit: (text: string) => void;
}

/** Accessible chat composer with dynamic Socratic quick-start prompt chips. */
const ChatInput = memo(function ChatInput({
  problem,
  turnCount,
  isLoading,
  onSubmit,
}: Props) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const quickStarters = useMemo(() => {
    const maxIdx = problem.array.length - 1;
    const firstMid = Math.floor(maxIdx / 2);
    return [
      `Initially low = 0, high = ${maxIdx}. First mid = ${firstMid} where a[${firstMid}] = ${problem.array[firstMid]}.`,
      `Comparing target ${problem.target} with a[${firstMid}] (${problem.array[firstMid]}).`,
      `Why do we halve the search range after each comparison?`,
    ];
  }, [problem.array, problem.target]);

  const canSubmit = !isLoading && turnCount < 3;

  const send = () => {
    if (!canSubmit) return;
    onSubmit(input);
    setInput("");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div
      className="flex-shrink-0 px-4 sm:px-6 py-3 space-y-2"
      style={{
        backgroundColor: "var(--apple-surface-elevated)",
        borderTop: "1px solid var(--apple-border)",
      }}
    >
      {/* Quick-start Socratic chips */}
      {turnCount < 3 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Starter reasoning phrases">
          {quickStarters.map((starter, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setInput((prev) => (prev ? `${prev} ${starter}` : starter));
                textareaRef.current?.focus();
              }}
              className="text-[11px] font-medium px-3 py-1 rounded-full transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--apple-surface)",
                color: "var(--apple-blue-link)",
                border: "1px solid var(--apple-border)",
              }}
            >
              + {starter}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="flex gap-3 items-end">
        <label htmlFor="learner-reasoning-input" className="sr-only">
          Explain your Binary Search reasoning
        </label>
        <textarea
          id="learner-reasoning-input"
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={2000}
          placeholder={
            turnCount >= 3
              ? "No more turns available."
              : "Explain your reasoning… (Enter to send, Shift+Enter for new line)"
          }
          disabled={turnCount >= 3 || isLoading}
          rows={2}
          className="flex-1 rounded-2xl px-4 py-2.5 text-[15px] leading-snug resize-y outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--apple-bg)",
            color: "var(--apple-ink)",
            border: "1px solid var(--apple-border-strong)",
          }}
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex-shrink-0 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium p-3.5 rounded-full transition-all duration-150"
          style={{ backgroundColor: "var(--apple-blue)" }}
          aria-label="Send message"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-5 h-5"
            aria-hidden="true"
          >
            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
          </svg>
        </button>
      </form>
      {turnCount >= 3 && (
        <p className="text-xs text-center mt-1" style={{ color: "var(--apple-ink-tertiary)" }}>
          Maximum turns reached.
        </p>
      )}
    </div>
  );
});

export default ChatInput;
