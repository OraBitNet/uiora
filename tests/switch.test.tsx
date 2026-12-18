import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "../registry/uiora/switch/switch";
import { setReducedMotion } from "./test-utils";

describe("Switch", () => {
  it("exposes a switch role, checked state, and accessible name", async () => {
    setReducedMotion(true);
    const { container } = render(<Switch label="Notifications" />);

    const control = screen.getByRole("switch", { name: "Notifications" });
    expect(control).toHaveAttribute("aria-checked", "false");

    await userEvent.click(control);
    expect(control).toHaveAttribute("aria-checked", "true");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("toggles with the Space key", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Weekly digest"
        onCheckedChange={onCheckedChange}
      />,
    );

    const control = screen.getByRole("switch", { name: "Weekly digest" });
    control.focus();
    await user.keyboard(" ");

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(control).toHaveAttribute("aria-checked", "true");
  });
});
