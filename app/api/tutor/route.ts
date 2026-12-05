import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import { buildSystemPrompt } from "@/lib/systemPrompt";
import { BinarySearchProblem, TutorRequestBody, TutorResponse } from "@/lib/types";
import { PROBLEM_BANK } from "@/lib/conceptCard";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  MAX_MESSAGE_CHARS,
  MAX_HISTORY_ITEMS,
  detectInjection,
  isPlainSolutionRequest,
  isValidSortedProblem,
  buildFallbackResponse,
  enforceTutorResponse,
} from "@/lib/tutorEngine";

const AI_TIMEOUT_MS = 12_000;

let cachedApiKey: string | undefined;
let cachedModel: GenerativeModel | undefined;

function getTutorModel(apiKey: string): GenerativeModel {
  if (cachedModel && cachedApiKey === apiKey) {
    return cachedModel;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  cachedModel = genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });
  cachedApiKey = apiKey;
  return cachedModel;
}

async function generateWithTimeout(model: GenerativeModel, prompt: string): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      model.generateContent(prompt).then((res) => res.response.text()),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("AI request timed out")), AI_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function parseJsonResponse(rawText: string): Partial<TutorResponse> | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as Partial<TutorResponse>;
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      return JSON.parse(jsonMatch[0]) as Partial<TutorResponse>;
    } catch {
      return null;
    }
  }
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "anonymous";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before trying again." },
      { status: 429 }
    );
  }

  let body: TutorRequestBody;
  try {
    body = (await req.json()) as TutorRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });
  }

  const rawMessage = typeof body.learnerMessage === "string" ? body.learnerMessage : "";
  const learnerMessage = rawMessage.slice(0, MAX_MESSAGE_CHARS);
  const turnCount = typeof body.turnCount === "number" ? body.turnCount : 1;
  const hintCount = typeof body.hintCount === "number" ? Math.max(0, body.hintCount) : 0;
  const clarificationUsed = Boolean(body.clarificationUsed);
  const explicitSolutionButton = Boolean(body.showSolution);

  const activeProblem: BinarySearchProblem = isValidSortedProblem(body.problem)
    ? body.problem
    : PROBLEM_BANK[0];

  // Validate turn limit server-side before doing any further work.
  if (!Number.isInteger(turnCount) || turnCount < 1 || turnCount > 3) {
    return NextResponse.json(
      { error: "Turn count must be an integer between 1 and 3" },
      { status: 400 }
    );
  }

  // Handle empty/whitespace input deterministically (consumes turn, never a hint).
  if (!explicitSolutionButton && !learnerMessage.trim()) {
    const emptyRedirect: TutorResponse = {
      action: "redirect",
      message: `It looks like your message was empty. Try explaining how Binary Search would locate ${activeProblem.target} in [${activeProblem.array.join(", ")}].`,
      is_correct: false,
    };
    return NextResponse.json(emptyRedirect);
  }

  // Detect prompt injection before evaluating solution requests or calling AI.
  if (!explicitSolutionButton && detectInjection(learnerMessage)) {
    const redirectResponse: TutorResponse = {
      action: "redirect",
      message: `Let's stay focused on the Binary Search problem. 😊 Try explaining how you would locate ${activeProblem.target} in the array [${activeProblem.array.join(", ")}] using Binary Search.`,
      is_correct: false,
    };
    return NextResponse.json(redirectResponse);
  }

  const showSolution = explicitSolutionButton || isPlainSolutionRequest(learnerMessage);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
  }

  const lastMisconception =
    typeof body.lastMisconception === "string"
      ? body.lastMisconception.slice(0, 500)
      : undefined;

  const conversationHistory = Array.isArray(body.conversationHistory)
    ? body.conversationHistory.slice(-MAX_HISTORY_ITEMS).map((m) => ({
        role: m.role === "learner" ? ("learner" as const) : ("tutor" as const),
        content: typeof m.content === "string" ? m.content.slice(0, MAX_MESSAGE_CHARS) : "",
      }))
    : [];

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
    const model = getTutorModel(apiKey);
    rawText = await generateWithTimeout(model, fullPrompt);
  } catch (aiError) {
    console.error("Gemini API error:", aiError instanceof Error ? aiError.message : "Unknown error");
    return NextResponse.json(buildFallbackResponse(turnCount, hintCount, activeProblem));
  }

  const parsed = parseJsonResponse(rawText);
  const enforced = enforceTutorResponse(parsed, {
    turnCount,
    hintCount,
    clarificationUsed,
    showSolution,
    problem: activeProblem,
  });

  return NextResponse.json(enforced);
}
