import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { Select } from "../registry/uiora/select/select";
import { setReducedMotion } from "./test-utils";

const options = [
  { value: "lisbon", label: "Europe / Lisbon" },
  { value: "berlin", label: "Europe / Berlin" },
  { value: "tokyo", label: "Asia / Tokyo" },
];

describe("Select", () => {
  it("opens from the keyboard and moves through options with arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <Select
        label="Time zone"
        description="Used for dates and reminders."
        options={options}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Time zone" });
    trigger.focus();
    await user.keyboard("{Enter}");

    const listbox = await screen.findByRole("listbox");
    expect(listbox).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("berlin");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("closes with Escape without changing the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Region"
        defaultValue="lisbon"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Region" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger).toHaveTextContent("Europe / Lisbon");
  });
});
