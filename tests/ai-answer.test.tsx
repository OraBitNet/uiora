import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiAnswer,
  type AnswerBlock,
  type AnswerSource,
} from "../registry/uiora/ai/ai-answer/ai-answer";
import { setReducedMotion } from "./test-utils";

const answer: AnswerBlock[] = [
  {
    type: "paragraph",
    text: "Use a staged rollout with a fallback. [1]",
  },
  {
    type: "list",
    ordered: true,
    items: ["Register a backup.", "Verify recovery."],
  },
];

const sources: AnswerSource[] = [
  {
    id: "source",
    title: "Rollout guide",
    site: "Product Guide",
    domain: "guide.example",
    url: "https://guide.example/rollout",
  },
];

describe("AI answer", () => {
  it("reveals reasoning and highlights a citation source", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <AiAnswer
        question="How should we roll this out?"
        answer={answer}
        sources={sources}
        reasoning="The main constraint is recovery."
      />,
    );

    await user.click(screen.getByRole("button", { name: "Reasoning" }));
    expect(screen.getByText("The main constraint is recovery.")).toBeVisible();
    await user.hover(
      screen.getByRole("link", {
        name: "Source 1: Rollout guide, Product Guide",
      }),
    );
    expect(screen.getByText("Use a staged rollout with a fallback.")).toBeVisible();
  });

  it("shares through the supplied callback", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onShare = vi.fn(() => "https://example.test/answer");
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(
      <AiAnswer
        question="How?"
        answer={answer}
        sources={sources}
        onShare={onShare}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Copy share link" }),
    );
    expect(onShare).toHaveBeenCalled();
  });

  it("copies with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(
      <AiAnswer
        question="How?"
        answer={answer}
        sources={sources}
      />,
    );
    const copy = screen.getByRole("button", { name: "Copy answer" });
    copy.focus();
    await user.keyboard("{Enter}");
    expect(writeText).toHaveBeenCalled();
  });

  it("opens source cards and records a focused feedback reason", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onFeedback = vi.fn();
    render(
      <AiAnswer
        question="How?"
        answer={answer}
        sources={sources}
        onFeedback={onFeedback}
      />,
    );

    await user.click(screen.getByRole("button", { name: "1 source" }));
    expect(
      screen.getAllByRole("link", {
        name: "Source 1: Rollout guide, Product Guide",
      }),
    ).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Bad response" }));
    expect(
      await screen.findByRole("dialog", { name: "What went wrong?" }),
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Missing a source" }),
    );
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        value: "down",
        reason: "Missing a source",
      }),
    );
  });

  it("opens the model submenu with keyboard-compatible controls", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <AiAnswer question="How?" answer={answer} sources={sources} />,
    );

    await user.click(screen.getByRole("button", { name: "Regenerate" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Switch model" }),
    );
    expect(
      await screen.findByRole("menuitemradio", {
        name: /Claude Opus 5\.5/,
      }),
    ).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("menuitemradio", {
        name: /Claude Opus 5\.5/,
      }),
    ).not.toBeInTheDocument();
  });

  it("starts a supplied response stream for the initial question", async () => {
    setReducedMotion(true);
    const respond = vi.fn(async function* () {
      yield { type: "sources" as const, sources };
      yield { type: "text" as const, text: "Streamed answer. [1]" };
      yield { type: "done" as const, tokens: 12, seconds: 1 };
    });
    render(
      <AiAnswer
        question="What is the policy?"
        respond={respond}
        sources={sources}
      />,
    );

    expect(await screen.findByText("Streamed answer.")).toBeVisible();
    expect(respond).toHaveBeenCalledWith(
      expect.objectContaining({
        question: "What is the policy?",
        mode: "answer",
      }),
    );
  });

  it("keeps regenerated versions and pages back to the previous answer", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    let calls = 0;
    const respond = vi.fn(async function* () {
      calls += 1;
      yield {
        type: "text" as const,
        text: calls === 1 ? "First answer." : "Second answer.",
      };
      yield { type: "done" as const, tokens: 8, seconds: 1 };
    });
    render(
      <AiAnswer
        question="Which version is this?"
        sources={sources}
        respond={respond}
      />,
    );

    expect(await screen.findByText("First answer.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Regenerate" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Try again" }),
    );
    expect(await screen.findByText("Second answer.")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Previous version" }),
    );
    expect(await screen.findByText("First answer.")).toBeVisible();
  });

  it("keeps the error state and retry action when no answer arrived", async () => {
    setReducedMotion(true);
    const respond = vi.fn(async function* () {
      yield {
        type: "reasoning" as const,
        text: "Checking the current policy.",
      };
      throw new Error("The model is busy. Try again in a moment.");
    });
    render(
      <AiAnswer
        question="What is the policy?"
        respond={respond}
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The model is busy. Try again in a moment.",
    );
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });

  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AiAnswer
        question="How?"
        answer={answer}
        sources={sources}
        reasoning="Short reasoning."
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
