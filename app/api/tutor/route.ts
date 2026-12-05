import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import { TUTOR_SYSTEM_INSTRUCTION, buildTurnContext } from "@/lib/systemPrompt";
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
const MAX_BODY_BYTES = 65_536;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

let cachedApiKey: string | undefined;
let cachedModel: GenerativeModel | undefined;

function getTutorModel(apiKey: string): GenerativeModel {
  if (cachedModel && cachedApiKey === apiKey) {
    return cachedModel;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  cachedModel = genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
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
    const start = rawText.indexOf("{");
    const end = rawText.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(rawText.slice(start, end + 1)) as Partial<TutorResponse>;
    } catch {
      return null;
    }
  }
}

function jsonResponse(payload: unknown, status = 200): NextResponse {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "anonymous";

  if (!checkRateLimit(clientIp)) {
    return jsonResponse(
      { error: "Too many requests. Please wait a moment before trying again." },
      429
    );
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Request payload too large" }, 413);
  }

  let body: TutorRequestBody;
  try {
    body = (await req.json()) as TutorRequestBody;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body" }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonResponse({ error: "Request body must be a JSON object" }, 400);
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

  if (!Number.isInteger(turnCount) || turnCount < 1 || turnCount > 3) {
    return jsonResponse({ error: "Turn count must be an integer between 1 and 3" }, 400);
  }

  if (!explicitSolutionButton && !learnerMessage.trim()) {
    return jsonResponse({
      action: "redirect",
      message: `It looks like your message was empty. Try explaining how Binary Search would locate ${activeProblem.target} in [${activeProblem.array.join(", ")}].`,
      is_correct: false,
    } satisfies TutorResponse);
  }

  if (!explicitSolutionButton && detectInjection(learnerMessage)) {
    return jsonResponse({
      action: "redirect",
      message: `Let's stay focused on the Binary Search problem. 😊 Try explaining how you would locate ${activeProblem.target} in the array [${activeProblem.array.join(", ")}] using Binary Search.`,
      is_correct: false,
    } satisfies TutorResponse);
  }

  const showSolution = explicitSolutionButton || isPlainSolutionRequest(learnerMessage);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return jsonResponse(buildFallbackResponse(turnCount, hintCount, activeProblem));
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

  const turnContext = buildTurnContext(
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

  const turnPrompt = showSolution
    ? `${turnContext}\n\n## CONVERSATION HISTORY\n${historyText || "(none)"}\n\n## INSTRUCTION\nThe learner has explicitly requested to see the solution. Reveal the full worked solution now. Set action to "solution".`
    : `${turnContext}\n\n## CONVERSATION HISTORY\n${historyText || "(none)"}\n\n## LEARNER'S CURRENT MESSAGE (Turn ${turnCount})\n${learnerMessage}\n\n## YOUR TASK\nEvaluate the learner's message according to all rules and respond with valid JSON only.`;

  let rawText = "";
  try {
    const model = getTutorModel(apiKey);
    rawText = await generateWithTimeout(model, turnPrompt);
  } catch (aiError) {
    console.error("Gemini API error:", aiError instanceof Error ? aiError.message : "Unknown error");
    return jsonResponse(buildFallbackResponse(turnCount, hintCount, activeProblem));
  }

  const parsed = parseJsonResponse(rawText);
  const enforced = enforceTutorResponse(parsed, {
    turnCount,
    hintCount,
    clarificationUsed,
    showSolution,
    problem: activeProblem,
  });

  return jsonResponse(enforced);
}
