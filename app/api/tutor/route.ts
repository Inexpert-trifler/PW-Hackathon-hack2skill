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

interface ValidatedTutorRequest {
  learnerMessage: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  explicitSolutionButton: boolean;
  activeProblem: BinarySearchProblem;
  lastMisconception?: string;
  historyText: string;
}

function getTutorModel(apiKey: string): GenerativeModel {
  if (cachedModel && cachedApiKey === apiKey) return cachedModel;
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

function jsonResponse(payload: unknown, status = 200): NextResponse {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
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

async function parseAndValidateRequest(
  req: NextRequest
): Promise<{ ok: true; data: ValidatedTutorRequest } | { ok: false; response: NextResponse }> {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ error: "Request payload too large" }, 413) };
  }

  let body: TutorRequestBody;
  try {
    body = (await req.json()) as TutorRequestBody;
  } catch {
    return { ok: false, response: jsonResponse({ error: "Invalid JSON request body" }, 400) };
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      response: jsonResponse({ error: "Request body must be a JSON object" }, 400),
    };
  }

  const turnCount = typeof body.turnCount === "number" ? body.turnCount : 1;
  if (!Number.isInteger(turnCount) || turnCount < 1 || turnCount > 3) {
    return {
      ok: false,
      response: jsonResponse({ error: "Turn count must be an integer between 1 and 3" }, 400),
    };
  }

  const learnerMessage =
    typeof body.learnerMessage === "string" ? body.learnerMessage.slice(0, MAX_MESSAGE_CHARS) : "";
  const history = Array.isArray(body.conversationHistory)
    ? body.conversationHistory
        .filter(
          (m) =>
            m &&
            typeof m === "object" &&
            (m.role === "learner" || m.role === "tutor") &&
            typeof m.content === "string"
        )
        .slice(-MAX_HISTORY_ITEMS)
    : [];
  const historyText = history
    .map((m) => {
      const role = m.role === "learner" ? "Learner" : "Tutor";
      const content = typeof m.content === "string" ? m.content.slice(0, MAX_MESSAGE_CHARS) : "";
      return `${role}: ${content}`;
    })
    .join("\n");

  return {
    ok: true,
    data: {
      learnerMessage,
      turnCount,
      hintCount:
        typeof body.hintCount === "number" && Number.isFinite(body.hintCount)
          ? Math.min(2, Math.max(0, Math.floor(body.hintCount)))
          : 0,
      clarificationUsed: Boolean(body.clarificationUsed),
      explicitSolutionButton: Boolean(body.showSolution),
      activeProblem: isValidSortedProblem(body.problem) ? body.problem : PROBLEM_BANK[0],
      lastMisconception:
        typeof body.lastMisconception === "string"
          ? body.lastMisconception.trim().slice(0, 500)
          : undefined,
      historyText,
    },
  };
}

function buildTurnPrompt(reqData: ValidatedTutorRequest, showSolution: boolean): string {
  const turnContext = buildTurnContext(
    reqData.turnCount,
    reqData.hintCount,
    reqData.clarificationUsed,
    reqData.lastMisconception,
    showSolution,
    reqData.activeProblem
  );
  const historySection = `## CONVERSATION HISTORY\n${reqData.historyText || "(none)"}`;

  if (showSolution) {
    return `${turnContext}\n\n${historySection}\n\n## INSTRUCTION\nThe learner has explicitly requested to see the solution. Reveal the full worked solution now. Set action to "solution".`;
  }

  return `${turnContext}\n\n${historySection}\n\n## LEARNER'S CURRENT MESSAGE (Turn ${reqData.turnCount})\n${reqData.learnerMessage}\n\n## YOUR TASK\nEvaluate the learner's message according to all rules and respond with valid JSON only.`;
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

  const validated = await parseAndValidateRequest(req);
  if (!validated.ok) return validated.response;

  const { data } = validated;
  const { learnerMessage, turnCount, hintCount, clarificationUsed, explicitSolutionButton, activeProblem } = data;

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

  try {
    const model = getTutorModel(apiKey);
    const rawText = await generateWithTimeout(model, buildTurnPrompt(data, showSolution));
    const parsed = parseJsonResponse(rawText);
    const enforced = enforceTutorResponse(parsed, {
      turnCount,
      hintCount,
      clarificationUsed,
      showSolution,
      problem: activeProblem,
    });
    return jsonResponse(enforced);
  } catch (aiError) {
    console.error("Gemini API error:", aiError instanceof Error ? aiError.message : "Unknown error");
    return jsonResponse(buildFallbackResponse(turnCount, hintCount, activeProblem));
  }
}
