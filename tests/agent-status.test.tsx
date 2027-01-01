import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { AgentStatus } from "../registry/uiora/ai/agent-status/agent-status";
import { setReducedMotion } from "./test-utils";

describe("agent status", () => {
  it("opens the run panel and supports pause", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onPause = vi.fn();
    render(
      <AgentStatus
        status="working"
        defaultExpanded
        onPause={onPause}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Agent run details" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Pause/ }));
    expect(onPause).toHaveBeenCalledOnce();
  });

  it("offers inline approval when the run needs input", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<AgentStatus status="needs-input" onApprove={onApprove} />);

    await user.click(screen.getByRole("button", { name: "Approve" }));
    expect(onApprove).toHaveBeenCalledOnce();
  });

  it("opens with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentStatus status="idle" />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("region", { name: "Agent run details" }),
    ).toBeVisible();
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentStatus status="working" defaultExpanded />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
