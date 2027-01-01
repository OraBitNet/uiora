import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentRoutines,
  type Routine,
} from "../registry/uiora/ai/agent-routines/agent-routines";
import { setReducedMotion } from "./test-utils";

const routine: Routine = {
  id: "digest",
  name: "Daily digest",
  instruction: "Summarize changes and send the result.",
  schedule: { frequency: "daily", time: "09:00" },
  sources: ["github"],
  destination: "updates",
  model: "claude-sonnet",
  enabled: true,
  history: [],
  report:
    "Daily digest\n- Two changes shipped.\nPosted to #updates.",
};

describe("agent routines", () => {
  it("runs and toggles a routine", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onRun = vi.fn();
    const onToggle = vi.fn();
    render(
      <AgentRoutines
        routines={[routine]}
        now={new Date("2027-01-04T08:00:00")}
        onRun={onRun}
        onToggle={onToggle}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Run Daily digest now" }),
    );
    expect(onRun).toHaveBeenCalledWith(routine);
    await user.click(
      screen.getByRole("switch", {
        name: "Run Daily digest on schedule",
      }),
    );
    expect(onToggle).toHaveBeenCalledWith("digest", false);
  });

  it("opens the report and schedule editor", () => {
    setReducedMotion(true);
    render(<AgentRoutines routines={[routine]} defaultOpenId="digest" />);

    expect(
      screen.getByRole("heading", { name: "Latest run" }),
    ).toBeVisible();
    expect(screen.getByText("Two changes shipped.")).toBeVisible();
    expect(
      screen.getByRole("group", { name: "Frequency" }),
    ).toBeVisible();
    expect(screen.getByText("0 9 * * *")).toBeVisible();
  });

  it("toggles a routine with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<AgentRoutines routines={[routine]} onToggle={onToggle} />);
    const toggle = screen.getByRole("switch", {
      name: "Run Daily digest on schedule",
    });
    toggle.focus();
    await user.keyboard(" ");
    expect(onToggle).toHaveBeenCalledWith("digest", false);
  });

  it("creates a routine from a sentence", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<AgentRoutines routines={[]} onSave={onSave} />);

    await user.click(
      screen.getByRole("button", { name: "New routine" }),
    );
    await user.type(
      screen.getByRole("textbox", {
        name: "Describe the routine",
      }),
      "Every Friday at 16:00, summarize merged PRs to #eng",
    );
    await user.click(
      screen.getByRole("button", { name: "Add routine" }),
    );

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Merged PR digest",
        schedule: {
          frequency: "weekly",
          time: "16:00",
          day: 5,
        },
        sources: ["github"],
        destination: "#eng",
      }),
      { created: true },
    );
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentRoutines routines={[routine]} defaultOpenId="digest" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
