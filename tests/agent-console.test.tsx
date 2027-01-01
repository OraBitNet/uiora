import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentConsole,
  type AgentConsoleStep,
} from "../registry/uiora/ai/agent-console/agent-console";
import { setReducedMotion } from "./test-utils";

const steps: AgentConsoleStep[] = [
  { id: "thought", type: "thought", text: "Check the latest refunds first." },
  {
    id: "refunds",
    type: "tool",
    name: "List refunds",
    source: "Stripe",
    state: "done",
    result: "412 refunds",
    input: "created >= 2026-12-14",
    output: "Dec 15  61\nDec 16  293",
  },
  {
    id: "answer",
    type: "answer",
    text: "Most refunds came from annual plans.",
  },
];

describe("agent console", () => {
  it("opens a tool result with the keyboard and exposes run actions", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onStop = vi.fn();
    const onRestart = vi.fn();
    const { rerender } = render(
      <AgentConsole
        title="Why did refunds spike?"
        steps={steps}
        status="running"
        tokens={45_269}
        cost={0.36}
        onStop={onStop}
      />,
    );

    const tool = screen.getByRole("button", { name: /Stripe: List refunds/ });
    tool.focus();
    await user.keyboard("{Enter}");
    expect(tool).toHaveAttribute("aria-expanded", "true");
    expect(within(document.body).getByText(/Dec 16/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledTimes(1);

    rerender(
      <AgentConsole
        title="Why did refunds spike?"
        steps={steps}
        status="done"
        onRestart={onRestart}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Run again" }));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it("has no axe violations with a mixed run", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentConsole
        title="Why did refunds spike?"
        steps={steps}
        status="done"
        tokens={48_212}
        cost={0.38}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("lights the edge only while the run is active", () => {
    setReducedMotion(true);
    const { container, rerender } = render(
      <AgentConsole
        title="Why did refunds spike?"
        steps={steps}
        status="running"
      />,
    );

    const canvas = container.querySelector("canvas");
    expect(canvas).toHaveAttribute("data-active", "true");
    expect(canvas).toHaveAttribute("aria-hidden", "true");

    rerender(
      <AgentConsole
        title="Why did refunds spike?"
        steps={steps}
        status="done"
      />,
    );
    expect(canvas).toHaveAttribute("data-active", "false");
  });
});

