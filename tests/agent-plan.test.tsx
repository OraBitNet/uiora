import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentPlan,
  type AgentPlanStep,
} from "../registry/uiora/ai/agent-plan/agent-plan";
import { setReducedMotion } from "./test-utils";

const steps: AgentPlanStep[] = [
  { id: "one", title: "Map public API routes", state: "pending" },
  { id: "two", title: "Add a sliding window limiter", state: "pending" },
  { id: "three", title: "Store counts in Redis", state: "pending" },
];

describe("agent plan", () => {
  it("renames, moves, adds, and approves a draft plan", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onApprove = vi.fn();
    render(
      <AgentPlan
        steps={steps}
        status="draft"
        onChange={onChange}
        onApprove={onApprove}
      />,
    );

    const first = screen.getByRole("textbox", { name: "Step 1" });
    await user.click(first);
    await user.keyboard("{Control>}a{/Control}Temporary title{Escape}");
    expect(first).toHaveFocus();
    expect(first).toHaveValue("Map public API routes");
    await user.keyboard("{Control>}a{/Control}Inspect API routes{Enter}");
    expect(onChange).toHaveBeenLastCalledWith([
      { ...steps[0], title: "Inspect API routes" },
      steps[1],
      steps[2],
    ]);

    const grip = screen.getByRole("button", { name: "Move step 1: Map public API routes" });
    grip.focus();
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith([
      steps[1],
      steps[0],
      steps[2],
    ]);
    expect(grip).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Approve plan" }));
    expect(onApprove).toHaveBeenCalledWith(
      steps.map((step) => ({ ...step, state: "pending" })),
    );
  });

  it("retries and skips a failed step in controlled mode", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onStepAction = vi.fn();
    const failed: AgentPlanStep[] = [
      {
        id: "tests",
        title: "Test bursts and resets",
        state: "failed",
        substeps: ["Created rate-limit.test.ts", "Ran 12 tests"],
        error: "The reset window test failed.",
      },
      { id: "docs", title: "Update the API reference", state: "pending" },
    ];
    render(
      <AgentPlan
        steps={failed}
        status="running"
        onStepAction={onStepAction}
      />,
    );
    expect(screen.getByText("Step 1 failed")).toBeInTheDocument();
    expect(screen.getByText("Ran 12 tests")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onStepAction).toHaveBeenCalledWith({ type: "retry", step: failed[0] });
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(onStepAction).toHaveBeenCalledWith({ type: "skip", step: failed[0] });
  });

  it("counts the current step as progress while running", () => {
    setReducedMotion(true);
    render(
      <AgentPlan
        status="running"
        steps={[
          { id: "one", title: "Map public API routes", state: "done", duration: 21 },
          { id: "two", title: "Add a sliding window limiter", state: "active" },
          { id: "three", title: "Store counts in Redis", state: "pending" },
        ]}
      />,
    );

    expect(screen.getByText("2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Plan progress" })).toHaveAttribute(
      "aria-valuenow",
      "2",
    );
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(<AgentPlan steps={steps} status="draft" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

