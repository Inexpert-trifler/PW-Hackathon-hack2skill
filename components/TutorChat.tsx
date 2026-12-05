"use client";

import { useState, useRef, useEffect } from "react";
import { SessionState, TutorRequestBody, TutorResponse, IterationRow } from "@/lib/types";
import ChatMessageComponent from "./ChatMessage";
import StatusBar from "./StatusBar";
import UnderstandingSummary from "./UnderstandingSummary";
import PracticeProblem from "./PracticeProblem";

const WELCOME_MESSAGE = `Welcome! I'm your Binary Search tutor. 👋

I won't just give you the answer — I'm here to help you discover it yourself.

Look at the practice problem on the right, then explain in your own words how Binary Search would locate the target element 31 in the array.

Walk me through your reasoning step by step!`;

function makeInitialSession(): SessionState {
  return {
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    isRunComplete: false,
    messages: [
      {
        role: "tutor",
        content: WELCOME_MESSAGE,
        timestamp: 0,
      },
    ],
  };
}

export default function TutorChat() {
  const [session, setSession] = useState<SessionState>(makeInitialSession);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isProDark, setIsProDark] = useState(false);
  const [solutionTableMap, setSolutionTableMap] = useState<Record<number, IterationRow[]>>({});
  const [revealedTraceRows, setRevealedTraceRows] = useState<IterationRow[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const toggleProDark = () => {
    const next = !isProDark;
    setIsProDark(next);
    document.documentElement.classList.toggle("pro-dark", next);
  };

  // Stamp welcome message timestamp on client only
  useEffect(() => {
    setSession((prev) => ({
      ...prev,
      messages: prev.messages.map((m, i) =>
        i === 0 ? { ...m, timestamp: Date.now() } : m
      ),
    }));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.messages, isLoading]);

  const handleStartNewRun = () => {
    const fresh = makeInitialSession();
    fresh.messages[0].timestamp = Date.now();
    setSession(fresh);
    setSolutionTableMap({});
    setRevealedTraceRows([]);
    setInput("");
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const submitMessage = async (messageText: string, showSolution = false) => {
    if (session.isRunComplete) return;
    if (!showSolution && (!messageText.trim() || isLoading)) return;

    const newTurnCount = session.turnCount + 1;

    const newMessages = showSolution
      ? [
          ...session.messages,
          { role: "tutor" as const, content: "_(You requested the solution)_", timestamp: Date.now() },
        ]
      : [
          ...session.messages,
          { role: "learner" as const, content: messageText.trim(), timestamp: Date.now() },
        ];

    setSession((prev) => ({ ...prev, turnCount: newTurnCount, messages: newMessages }));
    setInput("");
    setIsLoading(true);

    try {
      const requestBody: TutorRequestBody = {
        learnerMessage: messageText.trim(),
        turnCount: newTurnCount,
        hintCount: session.hintCount,
        clarificationUsed: session.clarificationUsed,
        conversationHistory: session.messages,
        lastMisconception: session.lastMisconception,
        showSolution,
      };

      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);

      const tutorResponse: TutorResponse = await res.json();

      const newHintCount = tutorResponse.action === "hint" ? session.hintCount + 1 : session.hintCount;
      const newClarificationUsed = tutorResponse.action === "clarify" ? true : session.clarificationUsed;
      const isRunComplete =
        tutorResponse.action === "summary" || tutorResponse.action === "solution" || showSolution;

      const tutorMsg = { role: "tutor" as const, content: tutorResponse.message, timestamp: Date.now() };

      const tutorMsgIndex = newMessages.length;
      if (tutorResponse.solution_table) {
        setSolutionTableMap((prev) => ({ ...prev, [tutorMsgIndex]: tutorResponse.solution_table! }));
        setRevealedTraceRows(tutorResponse.solution_table);
      }

      setSession((prev) => ({
        ...prev,
        turnCount: newTurnCount,
        hintCount: newHintCount,
        clarificationUsed: newClarificationUsed,
        isRunComplete,
        understanding_label: tutorResponse.understanding_label,
        next_step: tutorResponse.next_step,
        lastMisconception: tutorResponse.misconception,
        messages: [...newMessages, tutorMsg],
      }));
    } catch (err) {
      console.error("Error calling tutor API:", err);
      setSession((prev) => ({
        ...prev,
        messages: [
          ...newMessages,
          { role: "tutor", content: "⚠️ Something went wrong. Please try again.", timestamp: Date.now() },
        ],
        turnCount: newTurnCount,
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(input);
  };

  const handleShowSolution = () => submitMessage("", true);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage(input);
    }
  };

  const canSubmit = !session.isRunComplete && !isLoading && session.turnCount < 3 && input.trim().length > 0;

  const quickStarters = [
    "Initially low = 0, high = 8. First mid = 4 where a[4] = 23.",
    "Since 31 > 23, we set low = 5 and keep high = 8.",
    "Why do we discard the left half when a[mid] < target?",
  ];

  return (
    /* Full-viewport two-column Apple-inspired layout */
    <div
      className="flex h-screen overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: "var(--apple-bg)", color: "var(--apple-ink)" }}
    >

      {/* ── LEFT: Chat column ── */}
      <div
        className="flex flex-col flex-1 min-w-0"
        style={{ borderRight: "1px solid var(--apple-border)" }}
      >

        {/* Frosted glass Apple-style navigation header */}
        <header
          className="flex-shrink-0 px-6 py-3.5 apple-glass z-10"
          style={{ borderBottom: "1px solid var(--apple-border)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold tracking-tight"
                style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
              >
                AI
              </div>
              <h1
                className="text-[17px] font-semibold tracking-[-0.02em]"
                style={{ color: "var(--apple-ink)" }}
              >
                AI Learning Companion
              </h1>
              <span
                className="text-xs font-medium px-2.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: "var(--apple-surface)",
                  color: "var(--apple-ink)",
                  border: "1px solid var(--apple-border)",
                }}
              >
                Binary Search
              </span>
            </div>

            <div className="flex items-center gap-3">
              <p
                className="hidden md:block text-xs tracking-[-0.01em]"
                style={{ color: "var(--apple-ink-secondary)" }}
              >
                Teach, Don&apos;t Tell
              </p>
              <button
                type="button"
                onClick={toggleProDark}
                aria-pressed={isProDark}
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

        {/* Status bar — fixed height */}
        <div
          className="flex-shrink-0 px-6 py-2.5"
          style={{
            backgroundColor: "var(--apple-surface-elevated)",
            borderBottom: "1px solid var(--apple-border)",
          }}
        >
          <StatusBar
            turnCount={session.turnCount}
            hintCount={session.hintCount}
            clarificationUsed={session.clarificationUsed}
            isRunComplete={session.isRunComplete}
            onShowSolution={handleShowSolution}
          />
        </div>

        {/* Messages — scrollable, fills remaining space */}
        <div
          className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
          style={{ backgroundColor: "var(--apple-bg)" }}
        >
          {session.messages.map((msg, idx) => (
            <ChatMessageComponent
              key={idx}
              message={msg}
              solutionTable={solutionTableMap[idx]}
            />
          ))}

          {isLoading && (
            <div className="flex justify-start gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                style={{ backgroundColor: "var(--apple-ink)", color: "var(--apple-bg)" }}
              >
                AI
              </div>
              <div
                className="rounded-[20px] rounded-bl-md px-4 py-3.5"
                style={{
                  backgroundColor: "var(--apple-surface)",
                  border: "1px solid var(--apple-border)",
                }}
              >
                <div className="flex gap-1.5 items-center h-4">
                  <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Summary — shown above input when run is complete */}
        {session.isRunComplete && session.understanding_label && session.next_step && (
          <div
            className="flex-shrink-0 px-6 pb-5 pt-4"
            style={{
              backgroundColor: "var(--apple-surface-elevated)",
              borderTop: "1px solid var(--apple-border)",
            }}
          >
            <UnderstandingSummary
              label={session.understanding_label}
              explanation={session.messages[session.messages.length - 1]?.content ?? ""}
              nextStep={session.next_step}
              onStartNewRun={handleStartNewRun}
            />
          </div>
        )}

        {/* Input — fixed at bottom */}
        {!session.isRunComplete && (
          <div
            className="flex-shrink-0 px-6 py-3.5 space-y-2.5"
            style={{
              backgroundColor: "var(--apple-surface-elevated)",
              borderTop: "1px solid var(--apple-border)",
            }}
          >
            {/* Quick-start Socratic chips */}
            {session.turnCount < 3 && (
              <div className="flex flex-wrap gap-1.5">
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

            <form onSubmit={handleSubmit} className="flex gap-3 items-end">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  session.turnCount >= 3
                    ? "No more turns available."
                    : "Explain your reasoning… (Enter to send, Shift+Enter for new line)"
                }
                disabled={session.turnCount >= 3 || isLoading}
                rows={2}
                className="flex-1 rounded-2xl px-4 py-3 text-[15px] leading-snug resize-y outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                </svg>
              </button>
            </form>
            {session.turnCount >= 3 && (
              <p className="text-xs text-center mt-1" style={{ color: "var(--apple-ink-tertiary)" }}>
                Maximum turns reached.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── RIGHT: Practice problem sidebar ── */}
      <aside
        className="flex-shrink-0 w-80 xl:w-96 overflow-y-auto transition-colors duration-200"
        style={{ backgroundColor: "var(--apple-surface)" }}
      >
        <div className="p-5">
          <PracticeProblem
            revealedRows={revealedTraceRows}
            isComplete={session.isRunComplete}
          />
        </div>
      </aside>

    </div>
  );
}
