import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiChat,
  type ChatStreamEvent,
} from "../registry/uiora/ai/ai-chat/ai-chat";
import { AiMarkdown } from "../registry/uiora/lib/ai-stream";
import { setReducedMotion } from "./test-utils";

describe("AI chat", () => {
  it("keeps an incomplete list marker as paragraph text", () => {
    render(<AiMarkdown text={"Intro\n\n- "} />);
    expect(screen.getByText("-")).toBeVisible();
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(<AiChat respond={async function* () {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("streams reasoning, tools, sources and text into a turn", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onMessagesChange = vi.fn();
    const respond = vi.fn(async function* (): AsyncGenerator<ChatStreamEvent> {
      yield { type: "reasoning", delta: "Checking the workspace." };
      yield { type: "reasoning-end", seconds: 1 };
      yield {
        type: "tool",
        tool: { id: "search", name: "Search", status: "done", summary: "1 source" },
      };
      yield {
        type: "sources",
        sources: [
          {
            id: "s",
            title: "Rollout guide",
            domain: "guide.example",
            url: "https://guide.example/rollout",
          },
        ],
      };
      yield { type: "text", delta: "Use a staged rollout. [1]" };
    });
    render(<AiChat respond={respond} onMessagesChange={onMessagesChange} />);
    const field = screen.getByRole("textbox", { name: "Ask anything" });
    await user.type(field, "How should we launch?");
    await user.keyboard("{Enter}");

    expect(await screen.findByText("Use a staged rollout.")).toBeVisible();
    expect(respond).toHaveBeenCalledWith(
      [expect.objectContaining({ role: "user", content: "How should we launch?" })],
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByText("1 source")).toBeVisible();
    expect(
      await screen.findByRole("link", { name: /Source 1: Rollout guide/ }),
    ).toBeVisible();
    await waitFor(() => expect(onMessagesChange).toHaveBeenCalled());
  });

  it("opens chat and model menus with keyboard focus return", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<AiChat respond={async function* () {}} />);

    const chats = screen.getByRole("button", {
      name: /Chats, current: New conversation/,
    });
    await user.click(chats);
    expect(
      screen.getByRole("menuitem", { name: "New chat" }),
    ).toBeVisible();
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(chats).toHaveFocus();

    const model = screen.getByRole("button", { name: "Model: Atlas Pro" });
    await user.click(model);
    expect(
      screen.getByRole("menuitemradio", { name: "Atlas Pro, Balanced" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{Escape}");
    expect(model).toHaveFocus();
  });

  it("closes menus when another part of the chat is pressed", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AiChat respond={async function* () {}} />);
    const field = screen.getByRole("textbox", { name: "Ask anything" });

    await user.click(
      screen.getByRole("button", {
        name: /Chats, current: New conversation/,
      }),
    );
    expect(
      screen.getByRole("menuitem", { name: "New chat" }),
    ).toBeVisible();
    await user.click(field);
    await waitFor(() =>
      expect(
        screen.queryByRole("menu", { name: "Chats" }),
      ).not.toBeInTheDocument(),
    );

    await user.click(
      screen.getByRole("button", { name: "Model: Atlas Pro" }),
    );
    expect(
      screen.getByRole("menuitemradio", {
        name: "Atlas Fast, Quick answers",
      }),
    ).toBeVisible();
    await user.click(field);
    await waitFor(() =>
      expect(
        screen.queryByRole("menu", { name: "Model" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("stops an active reply and keeps the partial answer reviewable", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    const respond = vi.fn(async function* (
      _messages: unknown,
      options: { signal: AbortSignal },
    ): AsyncGenerator<ChatStreamEvent> {
      signal = options.signal;
      yield { type: "text", delta: "Partial answer." };
      await new Promise<void>((_resolve, reject) => {
        options.signal.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
      });
    });
    render(<AiChat respond={respond} />);
    const field = screen.getByRole("textbox", { name: "Ask anything" });
    await user.type(field, "Keep going");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Partial answer.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Stop reply" }));
    expect(signal?.aborted).toBe(true);
    expect(await screen.findByText("Stopped")).toBeVisible();
  });
});
