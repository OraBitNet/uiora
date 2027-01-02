import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiComposer,
  type ComposerMessage,
} from "../registry/uiora/ai/ai-composer/ai-composer";
import { setReducedMotion } from "./test-utils";

describe("AI composer", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(<AiComposer />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("tokenizes commands and sends the resolved message", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSend = vi.fn(async function* (
      _message: ComposerMessage,
    ): AsyncGenerator<string> {
      yield "Reply ready.";
    });
    render(<AiComposer onSend={onSend} />);
    const field = screen.getByRole("textbox", { name: "Message" });
    await user.type(field, "/sum");
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("/summarize");
    await user.type(field, " this thread");
    await user.keyboard("{Enter}");

    await waitFor(() => expect(onSend).toHaveBeenCalled());
    expect(onSend.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        text: "/summarize this thread",
        tokens: [
          expect.objectContaining({
            type: "command",
            id: "summarize",
          }),
        ],
      }),
    );
    expect(await screen.findByText("Reply ready.")).toBeVisible();
  });

  it("returns to the empty stage from the new chat control", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSend = vi.fn(async function* (): AsyncGenerator<string> {
      yield "Reply ready.";
    });
    render(<AiComposer onSend={onSend} />);
    await user.type(screen.getByRole("textbox", { name: "Message" }), "Hello");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Reply ready.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Start a new chat" }));
    expect(screen.queryByText("Reply ready.")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How can I help?" })).toBeVisible();
  });

  it("turns a long paste into an attachment and shows upload state", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const upload = vi.fn(async (_file: File, { onProgress }: { onProgress: (value: number) => void }) => {
      onProgress(1);
      return { name: "notes.txt" };
    });
    render(<AiComposer upload={upload} />);
    const field = screen.getByRole("textbox", { name: "Message" });
    field.focus();
    await user.paste("x".repeat(900));
    expect(await screen.findByText("Pasted text")).toBeVisible();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    if (input) {
      const file = new File(["note"], "notes.txt", { type: "text/plain" });
      await user.upload(input, file);
      await waitFor(() => expect(upload).toHaveBeenCalled());
      expect(await screen.findByText("notes.txt")).toBeVisible();
    }
  });
});
