"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useTutorSession } from "@/hooks/useTutorSession";
import HeaderNav from "./HeaderNav";
import HeroBanner from "./HeroBanner";
import ChatMessageComponent from "./ChatMessage";
import ChatInput from "./ChatInput";
import StatusBar from "./StatusBar";
import UnderstandingSummary from "./UnderstandingSummary";
import PracticeProblem from "./PracticeProblem";

const CodingIde = dynamic(() => import("./CodingIde"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center text-sm" style={{ color: "var(--apple-ink-secondary)" }}>
      Loading Code IDE…
    </div>
  ),
});

const ConceptOverviewModal = dynamic(() => import("./ConceptOverviewModal"), {
  ssr: false,
});

/** Top-level AI Learning Companion orchestrator with Tutor & Code IDE views. */
export default function TutorChat() {
  const {
    activeProblem,
    session,
    isLoading,
    solutionTableMap,
    revealedTraceRows,
    switchProblem,
    handleStartNewRun,
    handleRandomProblem,
    submitMessage,
  } = useTutorSession();

  const [isProDark, setIsProDark] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeView, setActiveView] = useState<"tutor" | "ide">("tutor");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const toggleProDark = useCallback(() => {
    setIsProDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("pro-dark", next);
      return next;
    });
  }, []);

  const handleOpenGuide = useCallback(() => setIsGuideOpen(true), []);
  const handleCloseGuide = useCallback(() => setIsGuideOpen(false), []);
  const handleOpenIde = useCallback(() => setActiveView("ide"), []);
  const handleShowSolution = useCallback(() => submitMessage("", true), [submitMessage]);
  const handleSendText = useCallback((text: string) => submitMessage(text, false), [submitMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.messages, isLoading]);

  return (
    <div
      className="flex flex-col h-screen overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: "var(--apple-bg)", color: "var(--apple-ink)" }}
    >
      <div
        aria-hidden={isGuideOpen || undefined}
        inert={isGuideOpen || undefined}
        className="flex flex-col flex-1 min-h-0 overflow-hidden"
      >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-1.5 focus:rounded-full focus:text-xs focus:font-semibold"
        style={{ backgroundColor: "var(--apple-blue)", color: "#ffffff" }}
      >
        Skip to main content
      </a>

      <HeaderNav
        activeView={activeView}
        isProDark={isProDark}
        onSelectView={setActiveView}
        onOpenGuide={handleOpenGuide}
        onRandomProblem={handleRandomProblem}
        onToggleProDark={toggleProDark}
      />

      {activeView === "ide" ? (
        <div
          id="panel-ide"
          role="tabpanel"
          aria-labelledby="tab-ide"
          className="flex-1 flex min-h-0 overflow-hidden"
        >
          <CodingIde problem={activeProblem} />
        </div>
      ) : (
        <div
          id="panel-tutor"
          role="tabpanel"
          aria-labelledby="tab-tutor"
          className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden"
        >
          <main
            id="main-content"
            aria-label="Tutoring conversation"
            className="flex flex-col flex-1 min-w-0 min-h-0"
            style={{ borderRight: "1px solid var(--apple-border)" }}
          >
            <div
              className="flex-shrink-0 px-4 sm:px-6 py-2"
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

            <div
              role="log"
              aria-live="polite"
              aria-label="Tutor chat messages"
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4"
              style={{ backgroundColor: "var(--apple-bg)" }}
            >
              {session.turnCount === 0 && !session.isRunComplete && (
                <HeroBanner
                  problem={activeProblem}
                  onOpenIde={handleOpenIde}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {session.messages.map((msg, idx) => (
                <ChatMessageComponent
                  key={idx}
                  message={msg}
                  solutionTable={solutionTableMap[idx]}
                  target={activeProblem.target}
                />
              ))}

              {isLoading && (
                <div role="status" aria-label="Tutor is evaluating your response" className="flex justify-start gap-3">
                  <div
                    aria-hidden="true"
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
                    <div className="flex gap-1.5 items-center h-4" aria-hidden="true">
                      <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-2 h-2 bg-[#86868b] rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {session.isRunComplete && session.understanding_label && session.next_step && (
              <div
                className="flex-shrink-0 px-4 sm:px-6 pb-4 pt-3 max-h-[48vh] overflow-y-auto"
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

            {!session.isRunComplete && (
              <ChatInput
                problem={activeProblem}
                turnCount={session.turnCount}
                isLoading={isLoading}
                onSubmit={handleSendText}
              />
            )}
          </main>

          <aside
            aria-label="Practice problem and Binary Search visualizer"
            className="flex-shrink-0 w-full md:w-[350px] xl:w-[410px] max-h-[38vh] md:max-h-none overflow-y-auto transition-colors duration-200"
            style={{
              backgroundColor: "var(--apple-surface)",
              borderTop: "1px solid var(--apple-border)",
            }}
          >
            <div className="p-4">
              <PracticeProblem
                key={activeProblem.id}
                problem={activeProblem}
                revealedRows={revealedTraceRows}
                isComplete={session.isRunComplete}
                onSelectProblem={switchProblem}
                onRandomProblem={handleRandomProblem}
                onOpenIde={handleOpenIde}
              />
            </div>
          </aside>
        </div>
      )}
      </div>

      {isGuideOpen && (
        <ConceptOverviewModal isOpen={isGuideOpen} onClose={handleCloseGuide} />
      )}
    </div>
  );
}
