"use client";

import { useState, useCallback, useRef } from "react";
import {
  BinarySearchProblem,
  IterationRow,
  SessionState,
  TutorRequestBody,
  TutorResponse,
} from "@/lib/types";
import { PROBLEM_BANK, generateRandomProblem } from "@/lib/conceptCard";

function makeWelcomeMessage(problem: BinarySearchProblem): string {
  return `Welcome! I'm your Binary Search tutor. 👋

I won't just give you the answer — I'm here to help you discover it yourself.

Look at the practice problem (${problem.title}), then explain in your own words how Binary Search would locate the target element ${problem.target} in the array [${problem.array.join(", ")}].

Walk me through your reasoning step by step!`;
}

function makeInitialSession(problem: BinarySearchProblem, timestamp = 0): SessionState {
  return {
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    isRunComplete: false,
    messages: [
      {
        role: "tutor",
        content: makeWelcomeMessage(problem),
        timestamp,
      },
    ],
  };
}

/** Custom hook encapsulating Socratic tutoring session state and API orchestration. */
export function useTutorSession() {
  const [activeProblem, setActiveProblem] = useState<BinarySearchProblem>(PROBLEM_BANK[0]);
  const [session, setSession] = useState<SessionState>(() => makeInitialSession(PROBLEM_BANK[0], 0));
  const [isLoading, setIsLoading] = useState(false);
  const [solutionTableMap, setSolutionTableMap] = useState<Record<number, IterationRow[]>>({});
  const [revealedTraceRows, setRevealedTraceRows] = useState<IterationRow[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const switchProblem = useCallback((nextProblem: BinarySearchProblem) => {
    abortRef.current?.abort();
    setActiveProblem(nextProblem);
    setSession(makeInitialSession(nextProblem, Date.now()));
    setSolutionTableMap({});
    setRevealedTraceRows([]);
    setIsLoading(false);
  }, []);

  const handleStartNewRun = useCallback(() => {
    switchProblem(activeProblem);
  }, [activeProblem, switchProblem]);

  const handleRandomProblem = useCallback(() => {
    switchProblem(generateRandomProblem());
  }, [switchProblem]);

  const submitMessage = useCallback(
    async (messageText: string, showSolution = false) => {
      if (session.isRunComplete || isLoading || session.turnCount >= 3) return;

      const newTurnCount = session.turnCount + 1;
      const trimmed = messageText.trim();
      const learnerDisplay = showSolution
        ? "_(You requested the solution)_"
        : trimmed || "_(Empty response submitted)_";

      const newMessages = [
        ...session.messages,
        {
          role: showSolution ? ("tutor" as const) : ("learner" as const),
          content: learnerDisplay,
          timestamp: Date.now(),
        },
      ];

      setSession((prev) => ({ ...prev, turnCount: newTurnCount, messages: newMessages }));
      setIsLoading(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const requestBody: TutorRequestBody = {
          learnerMessage: trimmed,
          turnCount: newTurnCount,
          hintCount: session.hintCount,
          clarificationUsed: session.clarificationUsed,
          conversationHistory: session.messages,
          lastMisconception: session.lastMisconception,
          showSolution,
          problem: activeProblem,
        };

        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!res.ok) throw new Error(`API error: ${res.status}`);

        const tutorResponse: TutorResponse = await res.json();

        const newHintCount =
          tutorResponse.action === "hint" ? session.hintCount + 1 : session.hintCount;
        const newClarificationUsed =
          tutorResponse.action === "clarify" ? true : session.clarificationUsed;
        const isRunComplete =
          tutorResponse.action === "summary" ||
          tutorResponse.action === "solution" ||
          showSolution;

        const tutorMsg = {
          role: "tutor" as const,
          content: tutorResponse.message,
          timestamp: Date.now(),
        };

        const tutorMsgIndex = newMessages.length;
        if (tutorResponse.solution_table) {
          setSolutionTableMap((prev) => ({
            ...prev,
            [tutorMsgIndex]: tutorResponse.solution_table!,
          }));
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
        if (err instanceof DOMException && err.name === "AbortError") return;
        setSession((prev) => ({
          ...prev,
          messages: [
            ...newMessages,
            {
              role: "tutor",
              content: "⚠️ Something went wrong. Please try again.",
              timestamp: Date.now(),
            },
          ],
          turnCount: newTurnCount,
        }));
      } finally {
        setIsLoading(false);
      }
    },
    [activeProblem, isLoading, session]
  );

  return {
    activeProblem,
    session,
    isLoading,
    solutionTableMap,
    revealedTraceRows,
    switchProblem,
    handleStartNewRun,
    handleRandomProblem,
    submitMessage,
  };
}
