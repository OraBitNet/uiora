import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { LinkUnfurl } from "../registry/uiora/link-unfurl/link-unfurl";
import { setReducedMotion } from "./test-utils";

describe("LinkUnfurl", () => {
  it("resolves a pasted address, opens its preview and sends with Enter", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSend = vi.fn();
    const resolve = vi.fn(async (url: string) => ({
      url,
      site: "Studio journal",
      title: "A table guide for autumn",
      description: "Materials and makers worth keeping close.",
    }));
    render(
      <LinkUnfurl
        defaultValue=""
        samples={[]}
        autoPlay={false}
        label="Team message"
        resolve={resolve}
        onSend={onSend}
      />,
    );

    const editor = screen.getByRole("textbox", { name: "Team message" });
    editor.textContent = "Read https://studio.example/guide ";
    fireEvent.input(editor);
    await waitFor(() => expect(screen.getByText("A table guide for autumn")).toBeInTheDocument());
    expect(resolve).toHaveBeenCalledWith("https://studio.example/guide", expect.any(AbortSignal));

    editor.focus();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith({
        text: "Read https://studio.example/guide",
        previews: [
          expect.objectContaining({
            site: "Studio journal",
            title: "A table guide for autumn",
          }),
        ],
      }),
    );
  });

  it("keeps the composer accessible and lets a keyboard user collapse a preview", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const sample = {
      url: "https://notes.example/harbor",
      site: "Field notes",
      title: "A quiet house by the harbor",
      description: "A short field study.",
    };
    const { container } = render(
      <LinkUnfurl
        defaultValue=""
        samples={[sample]}
        autoPlay={false}
        label="Project room"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();

    await user.click(screen.getByRole("button", { name: /Field notes/ }));
    const collapse = await screen.findByRole("button", { name: /Collapse preview/ });
    expect(collapse.querySelector("svg.lucide-chevron-up")).toBeInTheDocument();
    expect(screen.queryByText("⌃")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send message" }).querySelector("svg.lucide-arrow-up"),
    ).toBeInTheDocument();
    collapse.focus();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /Collapse preview/ })).not.toBeInTheDocument(),
    );
  });

  it("keeps the inline link visible while its preview collapses", async () => {
    setReducedMotion(false);
    const user = userEvent.setup();
    const sample = {
      url: "https://notes.example/harbor",
      site: "Field notes",
      title: "A quiet house by the harbor",
      description: "A short field study.",
    };
    const { container } = render(
      <LinkUnfurl
        defaultValue=""
        samples={[sample]}
        autoPlay={false}
        label="Project room"
      />,
    );

    await user.click(screen.getByRole("button", { name: /Field notes/ }));
    const collapse = await screen.findByRole("button", { name: /Collapse preview/ });
    const card = screen.getByRole("article", { name: "Field notes link preview" });
    const chip = container.querySelector<HTMLElement>("[data-link-url]");
    expect(chip).not.toBeNull();
    if (!chip) return;
    const rect = {
      x: 0,
      y: 0,
      width: 200,
      height: 26,
      top: 0,
      right: 200,
      bottom: 26,
      left: 0,
      toJSON: () => ({}),
    } as DOMRect;
    vi.spyOn(card, "getBoundingClientRect").mockReturnValue(rect);
    vi.spyOn(chip, "getBoundingClientRect").mockReturnValue(rect);

    await user.click(collapse);

    expect(card).toHaveAttribute("data-collapsing", "true");
    expect(chip.style.opacity).toBe("");
    expect(chip).toHaveAttribute("aria-expanded", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-expanded", "true");
    expect(card).not.toHaveAttribute("data-collapsing");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await user.click(chip);
    await waitFor(() => expect(card).not.toBeInTheDocument());
    expect(chip).toHaveTextContent(sample.title);
  });
});
