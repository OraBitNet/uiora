import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { AgentApprovals } from "../registry/uiora/ai/agent-approvals/agent-approvals";
import { setReducedMotion } from "./test-utils";

describe("agent approvals", () => {
  it("approves with the keyboard after an argument edit", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onDecision = vi.fn();
    render(<AgentApprovals onDecision={onDecision} />);

    await user.click(screen.getByRole("heading", { name: "Approvals" }));
    await user.click(screen.getByRole("button", { name: "Project, northwind-web. Edit" }));
    const field = screen.getByRole("textbox", { name: "Edit Project" });
    await user.clear(field);
    await user.type(field, "northwind-api{Enter}");
    await user.keyboard("a");

    await waitFor(() =>
      expect(onDecision).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: "req-deploy-web",
          outcome: "approved",
          edited: true,
          args: expect.objectContaining({ project: "northwind-api" }),
        }),
      ),
    );
  });

  it("places the caret in the clicked value instead of selecting everything", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentApprovals />);

    await user.click(screen.getByRole("button", { name: "Project, northwind-web. Edit" }));
    const field = screen.getByRole("textbox", {
      name: "Edit Project",
    }) as HTMLInputElement;

    expect(field.selectionStart).toBe(field.value.length);
    expect(field.selectionEnd).toBe(field.value.length);
  });

  it("supports explicit save and cancel actions while editing", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AgentApprovals />);

    const project = screen.getByRole("button", {
      name: "Project, northwind-web. Edit",
    });
    await user.click(project);

    expect(screen.getByRole("button", { name: "Save Project" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancel editing Project" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel editing Project" }));
    expect(screen.queryByRole("textbox", { name: "Edit Project" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Project, northwind-web. Edit" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Project, northwind-web. Edit" }));
    const field = screen.getByRole("textbox", { name: "Edit Project" });
    await user.clear(field);
    await user.type(field, "northwind-api");
    await user.click(screen.getByRole("button", { name: "Save Project" }));

    expect(
      screen.getByRole("button", { name: "Project, northwind-api. Edit" }),
    ).toBeInTheDocument();
  });

  it("shows a failed delivery with retry and deny controls", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onDecision = vi.fn(async () => {
      throw new Error("The agent is offline.");
    });
    render(<AgentApprovals onDecision={onDecision} />);

    await user.click(screen.getByRole("button", { name: /Approve/ }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("The agent is offline."),
    );
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(onDecision).toHaveBeenCalledTimes(2));
  });

  it("exposes the standing rules and has no axe violations", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<AgentApprovals />);

    await user.click(screen.getByRole("button", { name: /Rules, 2 active/ }));
    expect(screen.getByText("Always allowed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove rule for vercel.preview" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("marks requests covered by a new rule and reports them as allowed", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onDecision = vi.fn(
      (decision: { outcome: string }) =>
        decision.outcome === "allowed" ? new Promise(() => undefined) : undefined,
    );
    render(<AgentApprovals onDecision={onDecision} />);

    await user.click(screen.getByRole("button", { name: /Always allow/ }));
    await user.click(screen.getByRole("menuitem", { name: /For Deploy agent/ }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: /Deploy agent, Publish northwind-docs, allowed by rule/,
        }),
      ).toBeInTheDocument(),
    );
    expect(onDecision).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: "req-publish-docs",
        outcome: "allowed",
      }),
    );
  });

  it("expands the resolved log with outcomes and reviewers", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<AgentApprovals />);

    await user.click(screen.getByRole("button", { name: /Resolved/ }));

    expect(screen.getByText("Search competitor pricing pages")).toBeInTheDocument();
    expect(screen.getAllByText(/by Emma Collins/).length).toBeGreaterThan(0);
    expect(container.querySelector("time[datetime]")).not.toBeNull();
  });
});

