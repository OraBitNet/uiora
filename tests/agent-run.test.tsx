import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentRun,
  type AgentRunState,
} from "../registry/uiora/ai/agent-run/agent-run";
import { setReducedMotion } from "./test-utils";

const waiting: AgentRunState = {
  status: "waiting",
  steps: [
    {
      id: "write",
      verb: "Waiting for approval",
      status: "waiting",
      change: {
        id: "change",
        files: [
          {
            path: "src/example.ts",
            additions: 1,
            deletions: 1,
            lines: [
              { kind: "remove", content: "old()" },
              { kind: "add", content: "next()" },
            ],
          },
        ],
      },
    },
  ],
};

const workingWithTool: AgentRunState = {
  status: "working",
  steps: [
    {
      id: "read",
      mark: "read",
      verb: "Reading",
      target: "src/example.ts",
      doneVerb: "Read",
      status: "done",
      durationMs: 700,
      tool: {
        name: "Read file",
        input: "src/example.ts",
        output: "24 lines",
      },
    },
  ],
};

const waitingWithTwoFiles: AgentRunState = {
  status: "waiting",
  steps: [
    {
      id: "write",
      verb: "Review",
      target: "changes to 2 files",
      status: "waiting",
      change: {
        id: "change",
        files: [
          {
            path: "src/example.ts",
            additions: 1,
            deletions: 1,
            lines: [{ kind: "add", content: "next()" }],
          },
          {
            path: "src/second.ts",
            additions: 1,
            deletions: 0,
            lines: [{ kind: "add", content: "second()" }],
          },
        ],
      },
    },
  ],
};

const done: AgentRunState = {
  status: "done",
  steps: [
    {
      id: "plan",
      verb: "Planning",
      doneVerb: "Planned",
      status: "done",
      durationMs: 1000,
    },
    {
      id: "tests",
      verb: "Running tests",
      doneVerb: "Ran tests",
      status: "done",
      durationMs: 2000,
    },
  ],
  result: {
    summary: "The change is ready.",
    files: [{ path: "src/example.ts", additions: 2, deletions: 1 }],
    tests: { passed: 4, total: 4 },
    checks: [{ name: "Type check", status: "passed", detail: "No errors" }],
  },
};

describe("agent run", () => {
  it("approves the proposed change", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<AgentRun task="Update the API" run={waiting} onApprove={onApprove} />);

    await user.click(screen.getByRole("button", { name: "Approve" }));
    expect(onApprove).toHaveBeenCalledWith(waiting.steps[0]?.change);
  });

  it("collapses the approved diff as the run continues", async () => {
    setReducedMotion(true);
    const original = waiting.steps[0];
    if (!original?.change) throw new Error("Waiting fixture has no change.");
    const approved: AgentRunState = {
      status: "working",
      steps: [
        {
          ...original,
          status: "done",
          doneVerb: "Approved",
        },
        {
          id: "apply",
          verb: "Applying the change",
          status: "active",
        },
      ],
    };
    const { rerender } = render(
      <AgentRun task="Update the API" run={waiting} />,
    );
    const step = screen.getByRole("button", {
      name: "Waiting for approval",
    });
    expect(step).toHaveAttribute("aria-expanded", "true");

    rerender(<AgentRun task="Update the API" run={approved} />);
    await waitFor(() =>
      expect(step).toHaveAttribute("aria-expanded", "false"),
    );
  });

  it("collects a rejection note", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onReject = vi.fn();
    render(<AgentRun task="Update the API" run={waiting} onReject={onReject} />);

    await user.click(screen.getByRole("button", { name: "Reject" }));
    await user.type(
      screen.getByRole("textbox", { name: "What should change?" }),
      "Keep the old export.",
    );
    await user.click(screen.getByRole("button", { name: "Send back" }));
    expect(onReject).toHaveBeenCalledWith(
      waiting.steps[0]?.change,
      "Keep the old export.",
    );
  });

  it("expands a tool call in place", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentRun task="Read the file" run={workingWithTool} />);

    const step = screen.getByRole("button", { name: /Read src\/example\.ts/ });
    await user.click(step);
    expect(step).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Input")).toBeVisible();
    expect(
      screen.getByText("src/example.ts", { selector: "code" }),
    ).toBeVisible();
    expect(screen.getByText("24 lines")).toBeVisible();
  });

  it("moves between changed files with arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentRun task="Review files" run={waitingWithTwoFiles} />);

    const first = screen.getByRole("tab", { name: "src/example.ts" });
    const second = screen.getByRole("tab", { name: "src/second.ts" });
    await user.click(first);
    await user.keyboard("{ArrowRight}");

    expect(second).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveAttribute("aria-selected", "false");
  });

  it("cancels a rejection note with Escape and restores focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentRun task="Update the API" run={waiting} />);

    const reject = screen.getByRole("button", { name: "Reject" });
    await user.click(reject);
    const input = screen.getByRole("textbox", { name: "What should change?" });
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "What should change?" }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reject" })).toHaveFocus(),
    );
  });

  it("folds completed steps and can reveal their history", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentRun task="Finished run" run={done} />);

    const fold = screen.getByRole("button", { name: /2 steps/ });
    expect(screen.queryByRole("list", { name: "Steps" })).not.toBeInTheDocument();
    await user.click(fold);
    expect(fold).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("list", { name: "Steps" })).toBeVisible();
  });

  it("announces that the preview pull request is simulated", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentRun task="Finished run" run={done} />);

    await user.click(screen.getByRole("button", { name: "Open pull request" }));
    expect(
      await screen.findByText(/Preview only: pull request #482 was simulated/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "PR #482 opened" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("has no axe violations while waiting", async () => {
    setReducedMotion(true);
    const { container } = render(<AgentRun task="Update the API" run={waiting} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
