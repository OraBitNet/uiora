import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AgentCursor,
  type AgentEdit,
  type DocBlock,
} from "../registry/uiora/ai/agent-cursor/agent-cursor";
import { setReducedMotion } from "./test-utils";

const blocks: DocBlock[] = [
  { id: "title", type: "title", text: "Billing launch" },
  { id: "body", type: "paragraph", text: "Teams recieve a bill after launch." },
];

const edits: AgentEdit[] = [
  { type: "fix", blockId: "body", from: "recieve", to: "receive" },
];

describe("agent cursor", () => {
  it("plays edits, accepts them, and announces the result", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onAccept = vi.fn();
    render(
      <AgentCursor
        blocks={blocks}
        edits={edits}
        autoPlay={false}
        loop={false}
        onAccept={onAccept}
      />,
    );

    const run = screen.getByRole("button", { name: "Ask agent" });
    await user.tab();
    expect(run).toHaveFocus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(onAccept).toHaveBeenCalledWith([
      { id: "title", type: "title", text: "Billing launch" },
      { id: "body", type: "paragraph", text: "Teams receive a bill after launch." },
    ]);
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Changes accepted"),
    );
  });

  it("undoes the run and reports a rejected request", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onUndo = vi.fn();
    const { rerender } = render(
      <AgentCursor
        blocks={blocks}
        edits={edits}
        autoPlay={false}
        loop={false}
        onUndo={onUndo}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Ask agent" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalled();

    rerender(
      <AgentCursor
        blocks={blocks}
        run={async () => {
          throw new Error("The agent could not reply.");
        }}
        autoPlay={false}
        loop={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Run again" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("The agent could not reply."));
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AgentCursor blocks={blocks} autoPlay={false} loop={false} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

