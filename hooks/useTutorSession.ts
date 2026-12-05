"use client";

import { useReducer, useCallback, useRef, useEffect } from "react";
import {
  BinarySearchProblem,
  ChatMessage,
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
    messages: [{ role: "tutor", content: makeWelcomeMessage(problem), timestamp }],
  };
}

interface TutorHookState {
  activeProblem: BinarySearchProblem;
  session: SessionState;
  isLoading: boolean;
  solutionTableMap: Record<number, IterationRow[]>;
  revealedTraceRows: IterationRow[];
}

type TutorAction =
  | { type: "SWITCH_PROBLEM"; problem: BinarySearchProblem; timestamp: number }
  | { type: "START_TURN"; turnCount: number; learnerMessage: ChatMessage }
  | { type: "COMPLETE_TURN"; response: TutorResponse; tutorMessageIndex: number; timestamp: number }
  | { type: "ERROR_TURN"; timestamp: number }
  | { type: "ABORT_LOADING" };

function tutorReducer(state: TutorHookState, action: TutorAction): TutorHookState {
  switch (action.type) {
    case "SWITCH_PROBLEM":
      return {
        activeProblem: action.problem,
        session: makeInitialSession(action.problem, action.timestamp),
        isLoading: false,
        solutionTableMap: {},
        revealedTraceRows: [],
      };
    case "START_TURN":
      return {
        ...state,
        isLoading: true,
        session: {
          ...state.session,
          turnCount: action.turnCount,
          messages: [...state.session.messages, action.learnerMessage],
        },
      };
    case "COMPLETE_TURN": {
      const { response, tutorMessageIndex, timestamp } = action;
      const newHintCount =
        response.action === "hint" ? state.session.hintCount + 1 : state.session.hintCount;
      const newClarificationUsed =
        response.action === "clarify" ? true : state.session.clarificationUsed;
      const isRunComplete =
        response.action === "summary" || response.action === "solution";

      const nextSolutionTableMap = response.solution_table
        ? { ...state.solutionTableMap, [tutorMessageIndex]: response.solution_table }
        : state.solutionTableMap;

      return {
        ...state,
        isLoading: false,
        solutionTableMap: nextSolutionTableMap,
        revealedTraceRows: response.solution_table ?? state.revealedTraceRows,
        session: {
          ...state.session,
          hintCount: newHintCount,
          clarificationUsed: newClarificationUsed,
          isRunComplete,
          understanding_label: response.understanding_label,
          next_step: response.next_step,
          lastMisconception: response.misconception,
          messages: [
            ...state.session.messages,
            { role: "tutor", content: response.message, timestamp },
          ],
        },
      };
    }
    case "ERROR_TURN":
      return {
        ...state,
        isLoading: false,
        session: {
          ...state.session,
          messages: [
            ...state.session.messages,
            {
              role: "tutor",
              content: "⚠️ Something went wrong. Please try again.",
              timestamp: action.timestamp,
            },
          ],
        },
      };
    case "ABORT_LOADING":
      return { ...state, isLoading: false };
    default:
      return state;
  }
}

/** Custom hook encapsulating Socratic tutoring session state and API orchestration. */
export function useTutorSession() {
  const [state, dispatch] = useReducer(tutorReducer, undefined, () => ({
    activeProblem: PROBLEM_BANK[0],
    session: makeInitialSession(PROBLEM_BANK[0], 0),
    isLoading: false,
    solutionTableMap: {},
    revealedTraceRows: [],
  }));

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const switchProblem = useCallback((nextProblem: BinarySearchProblem) => {
    abortRef.current?.abort();
    dispatch({ type: "SWITCH_PROBLEM", problem: nextProblem, timestamp: Date.now() });
  }, []);

  const handleStartNewRun = useCallback(() => {
    switchProblem(stateRef.current.activeProblem);
  }, [switchProblem]);

  const handleRandomProblem = useCallback(() => {
    switchProblem(generateRandomProblem());
  }, [switchProblem]);

  const submitMessage = useCallback(async (messageText: string, showSolution = false) => {
    const current = stateRef.current;
    if (current.session.isRunComplete || current.isLoading || current.session.turnCount >= 3) {
      return;
    }

    const newTurnCount = current.session.turnCount + 1;
    const trimmed = messageText.trim();
    const learnerDisplay = showSolution
      ? "_(You requested the solution)_"
      : trimmed || "_(Empty response submitted)_";

    const learnerMsg: ChatMessage = {
      role: showSolution ? "tutor" : "learner",
      content: learnerDisplay,
      timestamp: Date.now(),
    };

    const historySnapshot = current.session.messages;
    const tutorMessageIndex = historySnapshot.length + 1;

    dispatch({ type: "START_TURN", turnCount: newTurnCount, learnerMessage: learnerMsg });

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const requestBody: TutorRequestBody = {
        learnerMessage: trimmed,
        turnCount: newTurnCount,
        hintCount: current.session.hintCount,
        clarificationUsed: current.session.clarificationUsed,
        conversationHistory: historySnapshot,
        lastMisconception: current.session.lastMisconception,
        showSolution,
        problem: current.activeProblem,
      };

      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);

      const tutorResponse: TutorResponse = await res.json();
      dispatch({
        type: "COMPLETE_TURN",
        response: tutorResponse,
        tutorMessageIndex,
        timestamp: Date.now(),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        dispatch({ type: "ABORT_LOADING" });
        return;
      }
      dispatch({ type: "ERROR_TURN", timestamp: Date.now() });
    }
  }, []);

  return {
    activeProblem: state.activeProblem,
    session: state.session,
    isLoading: state.isLoading,
    solutionTableMap: state.solutionTableMap,
    revealedTraceRows: state.revealedTraceRows,
    switchProblem,
    handleStartNewRun,
    handleRandomProblem,
    submitMessage,
  };
}
