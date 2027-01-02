import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiCommand,
  type AiCommandAskContext,
  type AiCommandItem,
} from "../registry/uiora/ai/ai-command/ai-command";
import { setReducedMotion } from "./test-utils";

const items: AiCommandItem[] = [
  { id: "billing", label: "Billing page", group: "Pages", suggested: true },
  { id: "invite", label: "Invite people", group: "Actions", suggested: true },
];

describe("AI command", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AiCommand items={items} autoPlay={false} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("selects a command and switches into Ask AI with keyboard controls", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onAsk = vi.fn(
      async (
        _question: string,
        { append, setSources }: AiCommandAskContext,
      ) => {
        setSources([
          {
            id: "doc",
            title: "Billing overview",
            description: "How invoices are collected.",
          },
        ]);
        append("Invoices are collected daily.");
      },
    );
    render(
      <AiCommand
        items={items}
        autoPlay={false}
        onSelect={onSelect}
        onAsk={onAsk}
        suggestedQuestions={["How are invoices collected?"]}
      />,
    );
    const input = screen.getByRole("combobox");
    input.focus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith(items[1]);

    await user.keyboard("{Tab}{Enter}");
    expect(onAsk).toHaveBeenCalledWith(
      "How are invoices collected?",
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        append: expect.any(Function),
        setSources: expect.any(Function),
      }),
    );
    expect(
      (await screen.findAllByText("Invoices are collected daily.")).some(
        (node) => node.tagName === "P",
      ),
    ).toBe(true);
    expect(screen.getByText("Billing overview")).toBeVisible();
  });

  it("filters pages and exposes the active option to assistive technology", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AiCommand items={items} autoPlay={false} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "invite");
    const option = await screen.findByRole("option", { name: /Invite people/ });
    expect(option).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", option.id);
    await waitFor(() => expect(screen.queryByText("Billing page")).not.toBeInTheDocument());
  });

  it("offers Ask AI when search has no matches", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onAsk = vi.fn(
      async (
        _question: string,
        { append }: AiCommandAskContext,
      ) => {
        append("No matching page was found.");
      },
    );
    render(
      <AiCommand
        items={items}
        autoPlay={false}
        onAsk={onAsk}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.type(input, "missing");
    const askRow = await screen.findByRole("option", {
      name: /Ask “missing”/,
    });
    expect(askRow).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(onAsk).toHaveBeenCalledWith(
      "missing",
      expect.objectContaining({ append: expect.any(Function) }),
    );
    expect(
      await screen.findByText("No matching page was found."),
    ).toBeVisible();
  });

  it("runs a suggested action after an answer and confirms in place", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onAsk = vi.fn(
      async (
        _question: string,
        { append }: AiCommandAskContext,
      ) => {
        append("Invoices are collected daily.");
        return {
          actions: [
            {
              id: "task",
              label: "Create follow-up task",
              runningLabel: "Creating task",
              doneLabel: "Task created",
              run: async () => "Task created",
            },
          ],
        };
      },
    );
    render(
      <AiCommand
        items={items}
        autoPlay={false}
        onAsk={onAsk}
        onAction={onAction}
      />,
    );
    await user.type(screen.getByRole("combobox"), "invoices");
    await user.keyboard("{Enter}");
    const action = await screen.findByRole("option", {
      name: /Create follow-up task/,
    });
    expect(action).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("option", { name: /Task created/ }),
    ).toBeVisible();
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({ id: "task" }),
      "Task created",
    );
  });
});
