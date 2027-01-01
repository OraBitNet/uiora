import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import {
  AgentOrchestrator,
  type OrchestratorEvent,
  type OrchestratorResult,
  type OrchestratorRunContext,
  type OrchestratorSubtask,
  type OrchestratorWorker,
} from "../registry/uiora/ai/agent-orchestrator/agent-orchestrator";
import { setReducedMotion } from "./test-utils";

const subtask: OrchestratorSubtask = {
  id: "pricing",
  title: "Compare pricing",
  instruction: "Compare seat pricing with three competitors",
  workerId: "claude",
};

const worker: OrchestratorWorker = {
  id: "claude",
  name: "Claude Sonnet 5.5",
};

async function* scriptedRun(
  context: OrchestratorRunContext,
): AsyncGenerator<OrchestratorEvent> {
  void context;
  yield { type: "plan", subtask };
  yield { type: "dispatch", subtaskId: subtask.id };
  yield {
    type: "tool",
    subtaskId: subtask.id,
    tool: "web search",
    target: "competitor.example",
  };
  yield { type: "toolResult", subtaskId: subtask.id, result: "4 sources" };
  yield {
    type: "output",
    subtaskId: subtask.id,
    delta: "The competitor charges two dollars less per seat.",
  };
  yield {
    type: "usage",
    subtaskId: subtask.id,
    tokens: 1_200,
    cost: 0.012,
  };
  yield {
    type: "result",
    subtaskId: subtask.id,
    text: "The competitor charges two dollars less per seat.",
  };
  yield { type: "summary", delta: "Keep the current Team price. " };
  yield { type: "summary", delta: "Add a five-seat free tier." };
  yield { type: "done" };
}

describe("agent orchestrator", () => {
  it("runs events, opens a lane transcript and reports the completed result", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onComplete = vi.fn<(result: OrchestratorResult) => void>();
    const onConcurrencyChange = vi.fn();
    const { container } = render(
      <AgentOrchestrator
        goal="Compare pricing"
        plan={[subtask]}
        workers={[worker]}
        run={scriptedRun}
        autoStart={false}
        defaultConcurrency={2}
        onConcurrencyChange={onConcurrencyChange}
        onComplete={onComplete}
      />,
    );

    expect(
      screen.queryByText("Compare seat pricing with three competitors"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Unplanned subtask, Claude Sonnet 5\.5\. Waiting/,
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Run" }));
    await waitFor(() =>
      expect(screen.getByText("Keep the current Team price. Add a five-seat free tier.")).toBeInTheDocument(),
    );
    expect(screen.getByText("Done")).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        tokens: 1_200,
        lanes: [
          expect.objectContaining({
            subtask,
            worker,
            status: "returned",
          }),
        ],
      }),
    );

    const transcript = container.querySelector(
      "#orchestrator-transcript-pricing",
    );
    expect(transcript).toHaveAttribute("inert");
    expect(transcript).toHaveAttribute("aria-hidden", "true");

    const lane = screen.getByRole("button", {
      name: /Compare pricing, Claude Sonnet 5.5\. Returned/,
    });
    await user.click(lane);
    await waitFor(() => expect(lane).toHaveAttribute("aria-expanded", "true"));
    expect(transcript).not.toHaveAttribute("inert");
    expect(transcript).not.toHaveAttribute("aria-hidden");
    const toolRow = screen.getByText(/Web search/);
    expect(toolRow).toHaveTextContent("competitor.example");
    expect(screen.getByText("4 sources")).toBeInTheDocument();
    expect(
      screen.getAllByText("The competitor charges two dollars less per seat.").length,
    ).toBeGreaterThan(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("changes concurrency with arrow keys and exposes the control as a group", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onConcurrencyChange = vi.fn();
    render(
      <AgentOrchestrator
        plan={[subtask]}
        workers={[worker]}
        run={scriptedRun}
        autoStart={false}
        defaultConcurrency={2}
        onConcurrencyChange={onConcurrencyChange}
      />,
    );

    const group = screen.getByRole("group", { name: "Concurrency limit" });
    const current = group.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    expect(current).toHaveTextContent("2");
    current?.focus();
    await user.keyboard("{ArrowRight}");
    expect(onConcurrencyChange).toHaveBeenCalledWith(3);
    expect(
      screen.getByRole("button", { name: "3", pressed: true }),
    ).toHaveFocus();
  });

  it("keeps every opened lane transcript expanded", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const secondSubtask: OrchestratorSubtask = {
      id: "limits",
      title: "Compare limits",
      instruction: "Compare member and guest limits",
      workerId: "haiku",
    };
    const secondWorker: OrchestratorWorker = {
      id: "haiku",
      name: "Claude Haiku 5.5",
    };
    async function* twoLaneRun(): AsyncGenerator<OrchestratorEvent> {
      yield { type: "plan", subtask };
      yield { type: "plan", subtask: secondSubtask };
      yield { type: "dispatch", subtaskId: subtask.id };
      yield { type: "dispatch", subtaskId: secondSubtask.id };
      yield { type: "result", subtaskId: subtask.id, text: "First result." };
      yield {
        type: "result",
        subtaskId: secondSubtask.id,
        text: "Second result.",
      };
      yield { type: "done" };
    }

    render(
      <AgentOrchestrator
        goal="Compare plans"
        plan={[subtask, secondSubtask]}
        workers={[worker, secondWorker]}
        run={twoLaneRun}
        autoStart={false}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Run" }));
    const firstLane = await screen.findByRole("button", {
      name: /Compare pricing, Claude Sonnet 5.5\. Returned/,
    });
    const secondLane = screen.getByRole("button", {
      name: /Compare limits, Claude Haiku 5.5\. Returned/,
    });

    await user.click(firstLane);
    await user.click(secondLane);

    expect(firstLane).toHaveAttribute("aria-expanded", "true");
    expect(secondLane).toHaveAttribute("aria-expanded", "true");
  });
});

