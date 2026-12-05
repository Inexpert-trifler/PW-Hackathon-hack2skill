import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { buildSystemPrompt } from "@/lib/systemPrompt";
import { TutorRequestBody, TutorResponse } from "@/lib/types";
import { REFERENCE_ANSWER } from "@/lib/conceptCard";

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

function buildFallbackResponse(turnCount: number, hintCount: number): TutorResponse {
  // Rule-based fallback when AI is unavailable
  if (turnCount >= 3 || hintCount >= 2) {
    return {
      action: "solution",
      message:
        "⚠️ AI tutor is temporarily unavailable. Here is the reference solution.\n\n" +
        "Starting with low = 0, high = 8:\n" +
        "• Iteration 1: mid = 4, array[4] = 23. Since 31 > 23, set low = 5.\n" +
        "• Iteration 2: mid = 6, array[6] = 38. Since 31 < 38, set high = 5.\n" +
        "• Iteration 3: mid = 5, array[5] = 31. Target found at index 5.\n" +
        "3 middle elements inspected.",
      is_correct: false,
      understanding_label: "Getting Started",
      next_step: "Review how low and high are updated after each comparison, then trace a search where the target is absent.",
      solution_table: REFERENCE_ANSWER.iterations,
    };
  }
  return {
    action: "hint",
    message:
      "⚠️ AI tutor is temporarily unavailable. Here is a hint: start with low = 0 and high = 8. What is mid = floor((low + high) / 2)?",
    is_correct: false,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body: TutorRequestBody = await req.json();
    const {
      learnerMessage,
      turnCount,
      hintCount,
      clarificationUsed,
      conversationHistory,
      lastMisconception,
      showSolution,
    } = body;

    // Validate turn limit server-side
    if (turnCount > 3) {
      return NextResponse.json(
        { error: "Maximum turns reached" },
        { status: 400 }
      );
    }

    // Detect injection attempts before calling AI
    if (!showSolution && detectInjection(learnerMessage)) {
      const redirectResponse: TutorResponse = {
        action: "redirect",
        message:
          "Let's stay focused on the Binary Search problem. 😊 Try explaining how you would locate 31 in the array [3, 8, 12, 17, 23, 31, 38, 42, 56] using Binary Search.",
        is_correct: false,
      };
      return NextResponse.json(redirectResponse);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY not set");
      return NextResponse.json(buildFallbackResponse(turnCount, hintCount));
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
      showSolution
    );

    // Build conversation history for context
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
      console.error("Gemini API error:", aiError);
      return NextResponse.json(buildFallbackResponse(turnCount, hintCount));
    }

    // Parse the JSON response
    let parsed: TutorResponse;
    try {
      // Strip any accidental markdown code fences
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      parsed = JSON.parse(cleaned);
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Raw:", rawText);
      // Attempt to extract JSON from the response
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]);
        } catch {
          return NextResponse.json(buildFallbackResponse(turnCount, hintCount));
        }
      } else {
        return NextResponse.json(buildFallbackResponse(turnCount, hintCount));
      }
    }

    // Server-side enforcement: prevent AI from exceeding hint limit
    if (parsed.action === "hint" && hintCount >= 2) {
      parsed.action = "solution";
      parsed.understanding_label = "Getting Started";
      parsed.solution_table = REFERENCE_ANSWER.iterations;
    }

    // Server-side enforcement: prevent AI from using clarify after it was already used
    if (parsed.action === "clarify" && clarificationUsed) {
      parsed.action = "hint";
    }

    // Attach solution table when revealing solution
    if (parsed.action === "solution" && !parsed.solution_table) {
      parsed.solution_table = REFERENCE_ANSWER.iterations;
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Tutor API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
