import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import {
  CommandPalette,
  type CommandItem,
} from "../registry/uiora/blocks/command-palette/command-palette";
import { setReducedMotion } from "./test-utils";

const items: CommandItem[] = [
  { id: "new", label: "New project", group: "Create", description: "Start a workspace", shortcut: "N" },
  { id: "share", label: "Share project", group: "Team", keywords: ["member", "link"] },
  { id: "search", label: "Search everything", group: "Actions", keywords: ["find", "lookup"] },
];

describe("CommandPalette", () => {
  it("filters every query word and highlights results", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<CommandPalette items={items} />);
    const input = screen.getByRole("combobox", { name: "Command palette" });

    await user.type(input, "shpr");
    expect(screen.getByRole("option", { name: /Share project/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Search everything/ })).not.toBeInTheDocument();
    expect(document.querySelector("mark")).toHaveTextContent(/s/i);
  });

  it("runs the active command with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<CommandPalette items={items} onSelect={onSelect} autoFocus />);
    const input = screen.getByRole("combobox", { name: "Command palette" });

    await user.type(input, "project");
    await user.keyboard("{ArrowDown}{Enter}");

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "share" }));
    expect(input).toHaveValue("");
  });

  it("requests close after running a command when dismissal is available", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CommandPalette items={items} onClose={onClose} autoFocus />);

    await user.click(screen.getByRole("option", { name: /New project/ }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("clears first and closes second on Escape", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CommandPalette items={items} onClose={onClose} autoFocus />);
    const input = screen.getByRole("combobox", { name: "Command palette" });

    await user.type(input, "new");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(<CommandPalette items={items} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
