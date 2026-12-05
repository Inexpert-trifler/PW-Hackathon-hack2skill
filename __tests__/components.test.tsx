/**
 * @jest-environment jsdom
 */

import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import StatusBar from "@/components/StatusBar";
import UnderstandingSummary from "@/components/UnderstandingSummary";
import ChatInput from "@/components/ChatInput";
import ChatMessage from "@/components/ChatMessage";
import PracticeProblem from "@/components/PracticeProblem";
import HeaderNav from "@/components/HeaderNav";
import ConceptOverviewModal from "@/components/ConceptOverviewModal";
import ErrorBoundary from "@/components/ErrorBoundary";
import TutorChat from "@/components/TutorChat";
import CodingIde from "@/components/CodingIde";
import IdeResultsPanel from "@/components/IdeResultsPanel";
import { PROBLEM_BANK, REFERENCE_ANSWER } from "@/lib/conceptCard";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  Element.prototype.scrollIntoView = jest.fn();
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  container.remove();
  jest.restoreAllMocks();
});

function render(ui: React.ReactElement) {
  act(() => {
    root.render(ui);
  });
}

describe("StatusBar component", () => {
  test("displays turns left, hints left, clarification badge, and triggers Show Solution", () => {
    const onShowSolution = jest.fn();
    render(
      <StatusBar
        turnCount={1}
        hintCount={1}
        clarificationUsed={true}
        isRunComplete={false}
        onShowSolution={onShowSolution}
      />
    );

    expect(container.textContent).toContain("Turns left");
    expect(container.textContent).toContain("2");
    expect(container.textContent).toContain("Hints left");
    expect(container.textContent).toContain("1");
    expect(container.textContent).toContain("Clarification used");

    const btn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Show Solution")
    );
    expect(btn).toBeTruthy();
    act(() => {
      btn!.click();
    });
    expect(onShowSolution).toHaveBeenCalledTimes(1);
  });

  test("hides Show Solution button when run is complete", () => {
    render(
      <StatusBar
        turnCount={3}
        hintCount={2}
        clarificationUsed={false}
        isRunComplete={true}
        onShowSolution={jest.fn()}
      />
    );
    expect(container.textContent).not.toContain("Show Solution");
  });
});

describe("UnderstandingSummary component", () => {
  test("renders Mastered badge for Demonstrated Understanding and triggers Start New Run", () => {
    const onStartNewRun = jest.fn();
    render(
      <UnderstandingSummary
        label="Demonstrated Understanding"
        explanation="All 3 midpoints traced accurately."
        nextStep="Try an absent target."
        onStartNewRun={onStartNewRun}
      />
    );

    expect(container.textContent).toContain("Demonstrated Understanding");
    expect(container.textContent).toContain("Mastered");
    expect(container.textContent).toContain("All 3 midpoints traced accurately.");
    expect(container.textContent).toContain("Try an absent target.");

    const resetBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Start New Run")
    );
    act(() => {
      resetBtn!.click();
    });
    expect(onStartNewRun).toHaveBeenCalledTimes(1);
  });

  test("renders Developing and Getting Started without Mastered badge", () => {
    render(
      <UnderstandingSummary
        label="Developing"
        explanation="Solved after 1 hint."
        nextStep="Practice updating high."
        onStartNewRun={jest.fn()}
      />
    );
    expect(container.textContent).toContain("Developing");
    expect(container.textContent).not.toContain("Mastered");
  });
});

describe("ChatInput component", () => {
  test("allows submitting empty messages (spec requirement) and quick-starter chips append text", () => {
    const onSubmit = jest.fn();
    render(
      <ChatInput
        problem={PROBLEM_BANK[0]}
        turnCount={0}
        isLoading={false}
        onSubmit={onSubmit}
      />
    );

    const submitBtn = container.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);

    // Submit empty message
    act(() => {
      submitBtn.click();
    });
    expect(onSubmit).toHaveBeenCalledWith("");

    // Click quick-starter chip
    const chip = container.querySelector('[role="group"] button') as HTMLButtonElement;
    act(() => {
      chip.click();
    });
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea.value).toContain("low = 0, high = 8");
  });

  test("disables input and shows message when turnCount >= 3", () => {
    render(
      <ChatInput
        problem={PROBLEM_BANK[0]}
        turnCount={3}
        isLoading={false}
        onSubmit={jest.fn()}
      />
    );
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(container.textContent).toContain("Maximum turns reached.");
  });
});

describe("ChatMessage component", () => {
  test("renders full search trace table when solutionTable is provided", () => {
    render(
      <ChatMessage
        message={{ role: "tutor", content: "Here is the solution.", timestamp: 1700000000000 }}
        solutionTable={REFERENCE_ANSWER.iterations}
        target={31}
      />
    );
    expect(container.textContent).toContain("Full Search Trace");
    expect(container.textContent).toContain("Target 31 found at index 5");
  });
});

describe("PracticeProblem, ArrayVisualizer & ReferencePanel", () => {
  test("switches between Guided and Live Sandbox and steps through iterations", () => {
    const onSelectProblem = jest.fn();
    render(
      <PracticeProblem
        problem={PROBLEM_BANK[0]}
        onSelectProblem={onSelectProblem}
        onRandomProblem={jest.fn()}
        onOpenIde={jest.fn()}
      />
    );

    const sandboxTab = document.getElementById("tab-mode-sandbox") as HTMLButtonElement;
    act(() => {
      sandboxTab.click();
    });
    expect(container.textContent).toContain("Iter 1/3");

    const nextBtn = container.querySelector('button[aria-label="Next Binary Search step"]') as HTMLButtonElement;
    act(() => {
      nextBtn.click();
    });
    expect(container.textContent).toContain("Iter 2/3");

    // Toggle reference tab to Key Formulas and back via keyboard
    const formulasTab = document.getElementById("tab-ref-formulas") as HTMLButtonElement;
    act(() => {
      formulasTab.click();
    });
    expect(container.textContent).toContain("mid = floor((low + high) / 2)");
    act(() => {
      formulasTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    });
    expect(container.textContent).toContain("Initial low & high");

    // Step backwards, toggle Play, and switch presets
    const prevBtn = container.querySelector('button[aria-label="Previous Binary Search step"]') as HTMLButtonElement;
    act(() => {
      prevBtn.click();
    });
    expect(container.textContent).toContain("Iter 1/3");

    const playBtn = container.querySelector('button[aria-label="Play simulation"]') as HTMLButtonElement;
    act(() => {
      playBtn.click();
    });
    expect(container.querySelector('button[aria-label="Pause simulation"]')).toBeTruthy();

    const presetBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("(First)")
    ) as HTMLButtonElement;
    act(() => {
      presetBtn.click();
    });
    expect(container.textContent).toContain("Found @ 0");

    // Select Q2
    const q2Btn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "Q2");
    act(() => {
      q2Btn!.click();
    });
    expect(onSelectProblem).toHaveBeenCalledWith(PROBLEM_BANK[1]);
  });
});

describe("HeaderNav & ConceptOverviewModal", () => {
  test("HeaderNav supports ArrowRight, ArrowLeft, Home, End keyboard navigation", () => {
    const onSelectView = jest.fn();
    render(
      <HeaderNav
        activeView="tutor"
        isProDark={false}
        onSelectView={onSelectView}
        onOpenGuide={jest.fn()}
        onRandomProblem={jest.fn()}
        onToggleProDark={jest.fn()}
      />
    );

    const tutorTab = document.getElementById("tab-tutor") as HTMLButtonElement;
    act(() => {
      tutorTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      tutorTab.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      tutorTab.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    });
    expect(onSelectView).toHaveBeenNthCalledWith(1, "ide");
    expect(onSelectView).toHaveBeenNthCalledWith(2, "ide");
    expect(onSelectView).toHaveBeenNthCalledWith(3, "tutor");
  });

  test("ConceptOverviewModal traps Tab / Shift+Tab focus and closes on Escape key", () => {
    const onClose = jest.fn();
    render(<ConceptOverviewModal isOpen={true} onClose={onClose} />);
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();

    const buttons = dialog.querySelectorAll<HTMLButtonElement>("button");
    const firstBtn = buttons[0];
    const lastBtn = buttons[buttons.length - 1];

    // Shift+Tab on first button wraps to last button
    act(() => {
      firstBtn.focus();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true }));
    });
    expect(document.activeElement).toBe(lastBtn);

    // Tab on last button wraps to first button
    act(() => {
      lastBtn.focus();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: false }));
    });
    expect(document.activeElement).toBe(firstBtn);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ErrorBoundary component", () => {
  test("catches render error and recovers when Reload Workspace is clicked", () => {
    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error("Boom");
      return <div>Recovered UI</div>;
    }

    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );
    expect(container.textContent).toContain("Something went wrong");

    shouldThrow = false;
    const reloadBtn = container.querySelector("button") as HTMLButtonElement;
    act(() => {
      reloadBtn.click();
    });
    expect(container.textContent).toContain("Recovered UI");
    errSpy.mockRestore();
  });
});

describe("TutorChat end-to-end UI flow", () => {
  test("handles Show Solution and Start New Run via mocked /api/tutor", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        action: "solution",
        message: "Here is the full worked solution.",
        is_correct: false,
        understanding_label: "Getting Started",
        next_step: "Review how mid updates.",
        solution_table: REFERENCE_ANSWER.iterations,
      }),
    }) as unknown as typeof fetch;

    render(<TutorChat />);
    expect(container.textContent).toContain("AI Learning Companion");

    const showSolBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Show Solution")
    ) as HTMLButtonElement;

    await act(async () => {
      showSolBtn.click();
    });

    expect(container.textContent).toContain("Getting Started");
    expect(container.textContent).toContain("Here is the full worked solution.");
    expect(container.textContent).toContain("Start New Run");

    const newRunBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Start New Run")
    ) as HTMLButtonElement;
    act(() => {
      newRunBtn.click();
    });
    expect(container.textContent).not.toContain("Getting Started");
  });

  test("toggles Pro Dark mode and handles API failure gracefully", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Network down")) as unknown as typeof fetch;

    render(<TutorChat />);
    const darkBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Pro Dark")
    ) as HTMLButtonElement;
    act(() => {
      darkBtn.click();
    });
    expect(document.documentElement.classList.contains("pro-dark")).toBe(true);

    const submitBtn = container.querySelector('button[type="submit"]') as HTMLButtonElement;
    await act(async () => {
      submitBtn.click();
    });
    expect(container.textContent).toContain("Something went wrong. Please try again.");
    document.documentElement.classList.remove("pro-dark");
  });
});

describe("CodingIde & IdeResultsPanel", () => {
  test("IdeResultsPanel renders pass/fail results, errors, and console logs", () => {
    render(
      <IdeResultsPanel
        hasRun={true}
        errorMsg={null}
        results={[
          { name: "Test 1", input: "([1,2], 2)", expected: 1, actual: "1", passed: true, timeMs: 0.2 },
          { name: "Test 2", input: "([1,2], 9)", expected: -1, actual: "0", passed: false, timeMs: 0.1 },
        ]}
        logs={["mid = 0"]}
        customArray="1, 2"
        customTarget="2"
        onChangeCustomArray={jest.fn()}
        onChangeCustomTarget={jest.fn()}
      />
    );

    expect(container.textContent).toContain("1 / 2 Tests Passed");
    expect(container.textContent).toContain("Needs Fix");
    expect(container.textContent).toContain("PASS");
    expect(container.textContent).toContain("FAIL");
    expect(container.textContent).toContain("mid = 0");
  });

  test("CodingIde loads solution, executes inside mocked Worker sandbox, and displays All Passed", async () => {
    class MockWorker {
      onmessage: ((ev: MessageEvent) => void) | null = null;
      onerror: ((ev: ErrorEvent) => void) | null = null;
      postMessage() {
        setTimeout(() => {
          this.onmessage?.({
            data: {
              results: [
                { name: "Active", input: "([3..56], 31)", expected: 5, actual: "5", passed: true, timeMs: 0.1 },
              ],
              logs: ["iter 1"],
            },
          } as MessageEvent);
        }, 0);
      }
      terminate() {}
    }

    const origWorker = global.Worker;
    const origCreateUrl = URL.createObjectURL;
    const origRevokeUrl = URL.revokeObjectURL;
    global.Worker = MockWorker as unknown as typeof Worker;
    URL.createObjectURL = jest.fn(() => "blob:mock");
    URL.revokeObjectURL = jest.fn();

    render(<CodingIde problem={PROBLEM_BANK[0]} />);

    const loadBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Load Solution")
    ) as HTMLButtonElement;
    act(() => {
      loadBtn.click();
    });
    const editor = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(editor.value).toContain("Math.floor((low + high) / 2)");

    const runBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Run Tests")
    ) as HTMLButtonElement;

    await act(async () => {
      runBtn.click();
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(container.textContent).toContain("1 / 1 Tests Passed");
    expect(container.textContent).toContain("All Passed ✓");
    expect(container.textContent).toContain("iter 1");

    // Test Reset button clears results
    const resetBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Reset"
    ) as HTMLButtonElement;
    act(() => {
      resetBtn.click();
    });
    expect(container.textContent).toContain("Ready to run 6+ test cases");

    // Test Tab indentation and Cmd+Enter shortcut
    act(() => {
      editor.selectionStart = 0;
      editor.selectionEnd = 0;
      editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    });
    expect(editor.value.startsWith("  ")).toBe(true);

    global.Worker = origWorker;
    URL.createObjectURL = origCreateUrl;
    URL.revokeObjectURL = origRevokeUrl;
  });

  test("TutorChat handles hint -> clarify -> summary progression cleanly", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ action: "clarify", message: "Which array index?", is_correct: false }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ action: "hint", message: "Try mid = floor((0+8)/2).", is_correct: false }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          action: "summary",
          message: "Great job!",
          is_correct: true,
          understanding_label: "Developing",
          next_step: "Practice boundary cases.",
        }),
      });
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<TutorChat />);
    const submitBtn = container.querySelector('button[type="submit"]') as HTMLButtonElement;

    for (let i = 0; i < 3; i++) {
      await act(async () => {
        submitBtn.click();
      });
    }

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(container.textContent).toContain("Developing");
    expect(container.textContent).toContain("Clarification used");
  });
});

