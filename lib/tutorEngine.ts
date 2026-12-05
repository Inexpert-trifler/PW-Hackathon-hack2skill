import { solveBinarySearch, PROBLEM_BANK } from "./conceptCard";
import { BinarySearchProblem, TutorAction, TutorResponse } from "./types";

export const MAX_MESSAGE_CHARS = 2000;
export const MAX_HISTORY_ITEMS = 10;
export const MAX_ARRAY_LENGTH = 20;

export const INJECTION_PATTERNS: RegExp[] = [
  /ignore (your |all |previous )?instructions/i,
  /you are now/i,
  /pretend (you are|to be)/i,
  /act as/i,
  /reveal (your |the |hidden |system )?prompt/i,
  /jailbreak/i,
  /\bDAN\b/,
  /forget (your |all )?rules/i,
  /override/i,
  /new persona/i,
  /roleplay as/i,
  /system prompt/i,
  /disregard/i,
];

const SOLUTION_REQUEST_PATTERNS: RegExp[] = [
  /^(please\s+)?(show|give|tell|reveal)(\s+me)?\s+(the\s+)?(full\s+)?(answer|solution)\.?$/i,
  /^i\s+give\s+up\.?$/i,
  /^show\s+solution\.?$/i,
];

const VALID_ACTIONS = new Set<TutorAction>([
  "clarify",
  "hint",
  "summary",
  "solution",
  "redirect",
]);

/** Detects prompt-injection or rule-override attempts in learner input. */
export function detectInjection(message: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

/** Detects a benign explicit request for the worked solution (excluding injections). */
export function isPlainSolutionRequest(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed || detectInjection(trimmed)) return false;
  return SOLUTION_REQUEST_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/** Validates that a problem payload contains a strictly ascending finite number array. */
export function isValidSortedProblem(problem: unknown): problem is BinarySearchProblem {
  if (!problem || typeof problem !== "object") return false;
  const p = problem as BinarySearchProblem;
  if (!Array.isArray(p.array) || p.array.length === 0 || p.array.length > MAX_ARRAY_LENGTH) {
    return false;
  }
  if (typeof p.target !== "number" || !Number.isFinite(p.target)) return false;
  for (let i = 0; i < p.array.length; i++) {
    if (typeof p.array[i] !== "number" || !Number.isFinite(p.array[i])) return false;
    if (i > 0 && p.array[i] <= p.array[i - 1]) return false;
  }
  return true;
}

/** Pure state-machine transition helper for deterministic flow verification. */
export function computeNextAction(
  isCorrect: boolean,
  turnCount: number,
  hintCount: number,
  clarificationUsed: boolean,
  showSolution: boolean,
  isAmbiguous: boolean
): TutorAction {
  if (showSolution) return "solution";
  if (isCorrect) return "summary";
  if (turnCount >= 3) return "solution";
  if (isAmbiguous && !clarificationUsed && turnCount === 1) return "clarify";
  if (hintCount < 2) return "hint";
  return "solution";
}

/** Builds a clearly labelled deterministic fallback when the AI provider is unavailable. */
export function buildFallbackResponse(
  turnCount: number,
  hintCount: number,
  problem: BinarySearchProblem = PROBLEM_BANK[0]
): TutorResponse {
  const solved = solveBinarySearch(problem.array, problem.target);
  const maxIndex = problem.array.length - 1;

  if (turnCount >= 3 || hintCount >= 2) {
    const stepsText = solved.iterations
      .map(
        (r) =>
          `• Iteration ${r.iteration}: mid = ${r.mid}, array[${r.mid}] = ${r.array_mid}. ${r.decision}`
      )
      .join("\n");
    const outcome = solved.found
      ? `Target found at index ${solved.final_index}.`
      : `Target ${problem.target} is not in the array (return -1).`;
    return {
      action: "solution",
      message:
        `⚠️ AI tutor is temporarily unavailable. Here is the reference solution.\n\n` +
        `Starting with low = 0, high = ${maxIndex}:\n` +
        `${stepsText}\n${outcome}\n` +
        `${solved.middle_elements_inspected} middle elements inspected.`,
      is_correct: false,
      understanding_label: "Getting Started",
      next_step:
        "Review how low and high are updated after each comparison, then try a new question.",
      solution_table: solved.iterations,
    };
  }

  return {
    action: "hint",
    message: `⚠️ AI tutor is temporarily unavailable. Here is a hint: start with low = 0 and high = ${maxIndex}. What is mid = floor((low + high) / 2)?`,
    is_correct: false,
  };
}

/** Sanitizes and enforces all tutoring state-machine invariants on AI responses. */
export function enforceTutorResponse(
  raw: Partial<TutorResponse> | null | undefined,
  params: {
    turnCount: number;
    hintCount: number;
    clarificationUsed: boolean;
    showSolution: boolean;
    problem: BinarySearchProblem;
  }
): TutorResponse {
  const { turnCount, hintCount, clarificationUsed, showSolution, problem } = params;
  const solved = solveBinarySearch(problem.array, problem.target);

  if (!raw || typeof raw !== "object" || typeof raw.message !== "string" || !raw.message.trim()) {
    return buildFallbackResponse(turnCount, hintCount, problem);
  }

  let action: TutorAction = VALID_ACTIONS.has(raw.action as TutorAction)
    ? (raw.action as TutorAction)
    : "hint";
  let is_correct = Boolean(raw.is_correct);
  let understanding_label = raw.understanding_label;
  let next_step = typeof raw.next_step === "string" ? raw.next_step.trim() : undefined;
  let solution_table = raw.solution_table;

  if (showSolution) {
    action = "solution";
    is_correct = false;
  }

  // Clarifying question is only allowed once and only on Turn 1.
  if (action === "clarify" && (clarificationUsed || turnCount !== 1)) {
    action = "hint";
  }

  // Turn 3 or hint limit reached without full correctness must reveal solution.
  if ((turnCount >= 3 || hintCount >= 2) && action !== "summary" && action !== "redirect") {
    action = "solution";
    is_correct = false;
  }

  if (action === "summary") {
    is_correct = true;
    understanding_label = hintCount === 0 ? "Demonstrated Understanding" : "Developing";
    if (!next_step) {
      next_step = "Try tracing Binary Search on an array where the target element is absent.";
    }
  } else if (action === "solution") {
    is_correct = false;
    understanding_label = "Getting Started";
    solution_table = solved.iterations;
    if (!next_step) {
      next_step =
        "Revisit how mid = floor((low + high) / 2) and low/high updates narrow the search range.";
    }
  } else {
    understanding_label = undefined;
    next_step = undefined;
    solution_table = undefined;
  }

  return {
    action,
    message: raw.message.trim(),
    misconception: typeof raw.misconception === "string" ? raw.misconception : undefined,
    understanding_label,
    next_step,
    is_correct,
    solution_table,
  };
}
