// All shared types for the AI Learning Companion

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type TutorAction =
  | "clarify"       // ask one neutral clarifying question (turn 1 only, once per run)
  | "hint"          // provide a progressive hint
  | "summary"       // learner got it right — show summary
  | "solution"      // reveal reference solution (turn 3 fail or Show Solution)
  | "redirect";     // off-topic / empty / injection attempt

export interface TutorResponse {
  action: TutorAction;
  message: string;                        // tutor's message to display
  misconception?: string;                 // what the learner got wrong (internal, used for next hint)
  understanding_label?: UnderstandingLabel;
  next_step?: string;
  is_correct: boolean;
  solution_table?: IterationRow[];        // filled only when action === "solution"
}

export interface IterationRow {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  array_mid: number;
  decision: string;
}

export type MessageRole = "learner" | "tutor";

export interface ChatMessage {
  role: MessageRole;
  content: string;
  timestamp: number;
}

// The full session state tracked in the React client
export interface SessionState {
  turnCount: number;         // 0–3
  hintCount: number;         // 0–2
  clarificationUsed: boolean;
  isRunComplete: boolean;
  understanding_label?: UnderstandingLabel;
  next_step?: string;
  messages: ChatMessage[];
  lastMisconception?: string;
}

export interface BinarySearchProblem {
  id: string;
  title: string;
  difficulty: "Standard" | "Edge Case" | "Target Absent" | "Custom";
  array: number[];
  target: number;
}

export interface TutorRequestBody {
  learnerMessage: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  conversationHistory: ChatMessage[];
  lastMisconception?: string;
  showSolution?: boolean;
  problem?: BinarySearchProblem;
}
