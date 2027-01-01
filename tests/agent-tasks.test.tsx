import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentTasks,
  type AgentTask,
} from "../registry/uiora/ai/agent-tasks/agent-tasks";
import { setReducedMotion } from "./test-utils";

const task: AgentTask = {
  id: "review-task",
  title: "Fix the checkout test",
  repo: "acme/web",
  branch: "agent/test-fix",
  model: "claude-sonnet",
  status: "review",
  startedAt: 10,
  finishedAt: 20,
  files: [{ path: "src/checkout.ts", additions: 3, deletions: 1 }],
  checks: [{ name: "Tests", status: "passed" }],
};

const repositories = [
  { name: "acme/web", branches: ["main"], defaultBranch: "main" },
];

describe("agent tasks", () => {
  it("opens task details and creates a pull request", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onCreatePullRequest = vi.fn(() => ({ number: 91 }));
    render(
      <AgentTasks
        tasks={[task]}
        repositories={repositories}
        onCreatePullRequest={onCreatePullRequest}
      />,
    );

    const toggle = screen.getByRole("button", {
      name: /Fix the checkout test.*Show details/,
    });
    const details = document.getElementById(
      toggle.getAttribute("aria-controls") ?? "",
    );
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(details).toHaveAttribute("inert");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(details).not.toHaveAttribute("inert");
    expect(screen.getByText("checkout.ts")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Create pull request" }),
    );
    expect(onCreatePullRequest).toHaveBeenCalledWith(task);
    expect(await screen.findByText("PR #91 open")).toBeVisible();
  });

  it("filters tasks and archives with undo", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onArchive = vi.fn();
    render(
      <AgentTasks
        tasks={[task]}
        repositories={repositories}
        onArchive={onArchive}
      />,
    );

    expect(screen.getByRole("button", { name: /Review 1/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await user.click(screen.getByRole("button", { name: /Archive/ }));
    expect(onArchive).toHaveBeenCalledWith(task);
    expect(await screen.findByRole("button", { name: "Undo" })).toBeVisible();
  });

  it("moves through filters with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentTasks tasks={[task]} repositories={repositories} />);
    const filter = screen.getByRole("button", { name: /Review 1/ });
    filter.focus();
    await user.keyboard("{Enter}");
    expect(filter).toHaveAttribute("aria-pressed", "true");
  });

  it("selects a repository from a radio menu", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <AgentTasks
        tasks={[task]}
        repositories={[
          {
            name: "acme/web",
            branches: ["main", "develop"],
            defaultBranch: "main",
          },
          {
            name: "acme/api",
            branches: ["main"],
            defaultBranch: "main",
          },
        ]}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Repository: acme/web" }),
    );
    await user.click(
      screen.getByRole("menuitemradio", { name: "acme/api" }),
    );

    expect(
      screen.getByRole("button", { name: "Repository: acme/api" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Branch: main" }),
    ).toBeVisible();
  });

  it("switches between composer menus with one click", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <AgentTasks
        tasks={[task]}
        repositories={[
          {
            name: "acme/web",
            branches: ["main", "develop"],
            defaultBranch: "main",
          },
        ]}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Repository: acme/web" }),
    );
    expect(
      screen.getByRole("menuitemradio", { name: "acme/web" }),
    ).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "Branch: main" }),
    );

    expect(
      await screen.findByRole("menuitemradio", { name: "develop" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("menuitemradio", { name: "acme/web" }),
    ).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentTasks tasks={[task]} repositories={repositories} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
