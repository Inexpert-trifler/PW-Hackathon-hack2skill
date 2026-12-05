import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { buildSystemPrompt } from "@/lib/systemPrompt";
import { BinarySearchProblem, TutorRequestBody, TutorResponse } from "@/lib/types";
import { PROBLEM_BANK, solveBinarySearch } from "@/lib/conceptCard";

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEMS = 10;
const MAX_ARRAY_LENGTH = 20;

const INJECTION_PATTERNS = [
  /ignore (your |all |previous )?instructions/i,
  /you are now/i,
  /pretend (you are|to be)/i,
  /act as/i,
  /reveal (your |the |hidden |system )?prompt/i,
  /jailbreak/i,
  /DAN/,
  /forget (your |all )?rules/i,
  /override/i,
  /new persona/i,
  /roleplay as/i,
  /system prompt/i,
  /disregard/i,
];

function detectInjection(message: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

function isValidSortedProblem(problem: unknown): problem is BinarySearchProblem {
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

function buildFallbackResponse(
  turnCount: number,
  hintCount: number,
  problem: BinarySearchProblem
): TutorResponse {
  const solved = solveBinarySearch(problem.array, problem.target);
  const maxIndex = problem.array.length - 1;
  // Rule-based fallback when AI is unavailable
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

export async function POST(req: NextRequest) {
  try {
    const body: TutorRequestBody = await req.json();
    const rawMessage = typeof body.learnerMessage === "string" ? body.learnerMessage : "";
    const learnerMessage = rawMessage.slice(0, MAX_MESSAGE_CHARS);
    const turnCount = typeof body.turnCount === "number" ? body.turnCount : 1;
    const hintCount = typeof body.hintCount === "number" ? Math.max(0, body.hintCount) : 0;
    const clarificationUsed = Boolean(body.clarificationUsed);
    const showSolution = Boolean(body.showSolution);
    const lastMisconception =
      typeof body.lastMisconception === "string"
        ? body.lastMisconception.slice(0, 500)
        : undefined;

    const conversationHistory = Array.isArray(body.conversationHistory)
      ? body.conversationHistory.slice(-MAX_HISTORY_ITEMS).map((m) => ({
          role: m.role === "learner" ? ("learner" as const) : ("tutor" as const),
          content: typeof m.content === "string" ? m.content.slice(0, MAX_MESSAGE_CHARS) : "",
          timestamp: typeof m.timestamp === "number" ? m.timestamp : 0,
        }))
      : [];

    const activeProblem: BinarySearchProblem = isValidSortedProblem(body.problem)
      ? body.problem
      : PROBLEM_BANK[0];
    const solved = solveBinarySearch(activeProblem.array, activeProblem.target);

    // Validate turn limit server-side
    if (turnCount < 1 || turnCount > 3) {
      return NextResponse.json(
        { error: "Turn count must be between 1 and 3" },
        { status: 400 }
      );
    }

    // Handle empty or whitespace-only learner messages gracefully (counts as turn, not hint)
    if (!showSolution && !learnerMessage.trim()) {
      const emptyRedirect: TutorResponse = {
        action: "redirect",
        message: `It looks like your message was empty. Try explaining how Binary Search would locate ${activeProblem.target} in [${activeProblem.array.join(", ")}].`,
        is_correct: false,
      };
      return NextResponse.json(emptyRedirect);
    }

    // Detect injection attempts before calling AI
    if (!showSolution && detectInjection(learnerMessage)) {
      const redirectResponse: TutorResponse = {
        action: "redirect",
        message: `Let's stay focused on the Binary Search problem. 😊 Try explaining how you would locate ${activeProblem.target} in the array [${activeProblem.array.join(", ")}] using Binary Search.`,
        is_correct: false,
      };
      return NextResponse.json(redirectResponse);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY not set");
      return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    });

    const systemPrompt = buildSystemPrompt(
      turnCount,
      hintCount,
      clarificationUsed,
      lastMisconception,
      showSolution,
      activeProblem
    );

    const historyText = conversationHistory
      .map((m) => `${m.role === "learner" ? "Learner" : "Tutor"}: ${m.content}`)
      .join("\n");

    const fullPrompt = showSolution
      ? `${systemPrompt}\n\n## CONVERSATION HISTORY\n${historyText || "(none)"}\n\n## INSTRUCTION\nThe learner has explicitly requested to see the solution. Reveal the full worked solution now. Set action to "solution".`
      : `${systemPrompt}\n\n## CONVERSATION HISTORY\n${historyText || "(none)"}\n\n## LEARNER'S CURRENT MESSAGE (Turn ${turnCount})\n${learnerMessage}\n\n## YOUR TASK\nEvaluate the learner's message according to all rules above and respond with valid JSON only.`;

    let rawText = "";
    try {
      const result = await model.generateContent(fullPrompt);
      rawText = result.response.text();
    } catch (aiError) {
      console.error("Gemini API error:", aiError instanceof Error ? aiError.message : "Unknown error");
      return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
    }

    let parsed: TutorResponse;
    try {
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]);
        } catch {
          return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
        }
      } else {
        return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
      }
    }

    // Server-side enforcement: explicit Show Solution always ends with solution
    if (showSolution) {
      parsed.action = "solution";
      parsed.is_correct = false;
    }

    // Server-side enforcement: clarifying question only permitted on Turn 1 and at most once
    if (parsed.action === "clarify" && (clarificationUsed || turnCount !== 1)) {
      parsed.action = "hint";
    }

    // Server-side enforcement: on Turn 3 or when 2 hints already used, any non-summary must reveal solution
    if ((turnCount >= 3 || hintCount >= 2) && parsed.action !== "summary" && parsed.action !== "redirect") {
      parsed.action = "solution";
      parsed.is_correct = false;
    }

    // Server-side enforcement: consistent understanding labels and next_step
    if (parsed.action === "summary") {
      parsed.is_correct = true;
      parsed.understanding_label =
        hintCount === 0 ? "Demonstrated Understanding" : "Developing";
      if (!parsed.next_step) {
        parsed.next_step =
          "Try tracing Binary Search on an array where the target element is absent.";
      }
    }

    if (parsed.action === "solution") {
      parsed.is_correct = false;
      parsed.understanding_label = "Getting Started";
      parsed.solution_table = solved.iterations;
      if (!parsed.next_step) {
        parsed.next_step =
          "Revisit how mid = floor((low + high) / 2) and low/high updates narrow the search range.";
      }
    }

    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
