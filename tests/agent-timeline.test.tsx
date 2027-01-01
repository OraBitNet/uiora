import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentTimeline,
  type AgentTimelineRun,
} from "../registry/uiora/ai/agent-timeline/agent-timeline";
import { setReducedMotion } from "./test-utils";

const run: AgentTimelineRun = {
  title: "Checkout trace",
  duration: 4,
  agents: [
    { id: "lead", name: "Lead", model: "Claude Opus" },
    { id: "web", name: "Researcher", model: "Gemini 4" },
  ],
  spans: [
    {
      id: "plan",
      agentId: "lead",
      kind: "thinking",
      start: 0,
      end: 1,
      label: "Plan the work",
    },
    {
      id: "search",
      agentId: "web",
      kind: "tool",
      tool: "Web search",
      start: 1,
      end: 3,
      label: "Search status",
    },
  ],
  handoffs: [{ from: "lead", to: "web", at: 1 }],
};

describe("agent timeline", () => {
  it("shows span details and pins a span", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSpanSelect = vi.fn();
    render(<AgentTimeline run={run} autoPlay={false} onSpanSelect={onSpanSelect} />);

    const span = screen.getByRole("button", { name: /Search status/ });
    await user.click(span);
    expect(onSpanSelect).toHaveBeenCalledWith(run.spans[1]);
    expect(screen.getByText("Web search")).toBeVisible();
  });

  it("moves the timeline with the scrubber", async () => {
    setReducedMotion(true);
    const { container } = render(<AgentTimeline run={run} autoPlay={false} />);
    const range = screen.getByRole("slider", { name: "Timeline position" });
    expect(range).toHaveAttribute("aria-valuenow", "4");
    expect(container.textContent).toContain("2 agents");
  });

  it("scrubs with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentTimeline run={run} autoPlay={false} />);
    const range = screen.getByRole("slider", { name: "Timeline position" });
    range.focus();
    await user.keyboard("{ArrowLeft}");
    expect(range).toHaveAttribute("aria-valuenow", "3.5");
  });

  it("moves between agent rows with the arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentTimeline run={run} autoPlay={false} />);
    const plan = screen.getByRole("button", { name: /Plan the work/ });
    const search = screen.getByRole("button", { name: /Search status/ });
    plan.focus();
    await user.keyboard("{ArrowDown}");
    expect(search).toHaveFocus();
    expect(plan).toHaveAttribute("tabindex", "-1");
    expect(search).toHaveAttribute("tabindex", "0");
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentTimeline run={run} autoPlay={false} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
