import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiInlineEdit,
  type EditorDocument,
} from "../registry/uiora/ai/ai-inline-edit/ai-inline-edit";
import { setReducedMotion } from "./test-utils";

function selectText(node: Element, start: number, end: number) {
  const text = node.firstChild;
  if (!text) throw new Error("Paragraph text is missing");
  const range = document.createRange();
  range.setStart(text, start);
  range.setEnd(text, end);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

describe("AI inline edit", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(<AiInlineEdit />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("opens the sentence prompt from the selection bubble and restores focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <AiInlineEdit
        defaultDocument={{
          title: "Plan",
          paragraphs: ["First sentence. Second sentence."],
        }}
      />,
    );

    const paragraph = screen.getByRole("textbox", { name: "Paragraph 1" });
    paragraph.focus();
    selectText(paragraph, 0, 14);
    fireEvent.mouseUp(paragraph);

    const edit = await screen.findByRole("button", { name: "Ask AI" });
    await user.click(edit);

    expect(
      await screen.findByRole("combobox", {
        name: "Ask AI to edit the selection",
      }),
    ).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", {
          name: "Ask AI to edit the selection",
        }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Paragraph 1" })).toHaveFocus(),
    );
  });

  it("rewrites a selection, reviews the diff and applies it", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const document: EditorDocument = {
      title: "Plan",
      paragraphs: ["We are just writing this very long update."],
    };
    const onRequestEdit = vi.fn(async () => "This update is concise.");
    const onChange = vi.fn();
    render(
      <AiInlineEdit
        defaultDocument={document}
        onRequestEdit={onRequestEdit}
        onChange={onChange}
      />,
    );
    const paragraph = screen.getByRole("textbox", { name: "Paragraph 1" });
    (paragraph as HTMLElement).focus();
    selectText(paragraph, 0, document.paragraphs[0].length);
    fireEvent.keyDown(paragraph, { key: "k", ctrlKey: true });

    expect(
      await screen.findByRole("combobox", {
        name: "Ask AI to edit the selection",
      }),
    ).toBeVisible();
    await user.click(screen.getByRole("option", { name: /Shorten/ }));
    await waitFor(() => expect(onRequestEdit).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Accept all" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Accept all" }));

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Paragraph 1" })).toHaveTextContent(
        "This update is concise.",
      ),
    );
    expect(onChange).toHaveBeenLastCalledWith({
      title: "Plan",
      paragraphs: ["This update is concise."],
    });
    expect(screen.getByRole("button", { name: "Undo AI edit" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Paragraph 1" })).toHaveTextContent(
        document.paragraphs[0],
      ),
    );
    expect(screen.getByRole("button", { name: "Redo AI edit" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Redo AI edit" }));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Paragraph 1" })).toHaveTextContent(
        "This update is concise.",
      ),
    );
  });

  it("accepts ghost text with Tab", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSuggest = vi.fn(async () => "We will review it on Monday.");
    render(
      <AiInlineEdit
        defaultDocument={{ title: "Plan", paragraphs: ["The team agreed on Friday."] }}
        onSuggest={onSuggest}
      />,
    );
    const paragraph = screen.getByRole("textbox", { name: "Paragraph 1" });
    paragraph.focus();
    await user.type(paragraph, " ");
    await waitFor(() => expect(onSuggest).toHaveBeenCalled(), { timeout: 1500 });
    await waitFor(() =>
      expect(window.getSelection()?.rangeCount).toBeGreaterThan(0),
    );
    fireEvent.keyDown(paragraph, { key: "Tab" });
    await waitFor(() =>
      expect(paragraph).toHaveTextContent(
        "The team agreed on Friday. We will review it on Monday.",
      ),
    );
  });
});
