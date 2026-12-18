import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { SettingsPage } from "../registry/uiora/blocks/settings-page/settings-page";
import { setReducedMotion } from "./test-utils";

describe("SettingsPage", () => {
  it("exposes a labelled section navigation with roving tab focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<SettingsPage />);

    const nav = screen.getByRole("navigation", { name: "Settings sections" });
    const [profile, notifications, security, billing] = within(nav).getAllByRole(
      "button",
    );

    expect(profile).toHaveAttribute("tabindex", "0");
    expect(notifications).toHaveAttribute("tabindex", "-1");
    expect(profile).toHaveAttribute("aria-current", "page");

    profile.focus();
    await user.keyboard("{ArrowDown}");
    expect(notifications).toHaveFocus();
    expect(notifications).toHaveAttribute("aria-current", "page");

    await user.keyboard("{End}");
    expect(billing).toHaveFocus();

    await user.keyboard("{Home}");
    expect(profile).toHaveFocus();

    security.focus();
    await user.keyboard("{ArrowUp}");
    expect(notifications).toHaveFocus();

    expect(await axe(container)).toHaveNoViolations();
  });

  it("saves with Ctrl+S and announces the result", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<SettingsPage />);

    const name = screen.getByLabelText("Full name");
    await user.clear(name);
    await user.type(name, "Ada Lovelace");
    expect(screen.getByRole("status")).toHaveTextContent("1 unsaved change");

    await user.keyboard("{Control>}s{/Control}");
    expect(screen.getByRole("status")).toHaveTextContent("Saving changes");

    await waitFor(
      () => expect(screen.getByRole("status")).toHaveTextContent("Settings saved"),
      { timeout: 3000 },
    );
  });

  it("saves with Cmd+S on macOS", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<SettingsPage />);

    const name = screen.getByLabelText("Full name");
    await user.clear(name);
    await user.type(name, "Grace Hopper");

    await user.keyboard("{Meta>}s{/Meta}");
    expect(screen.getByRole("status")).toHaveTextContent("Saving changes");

    await waitFor(
      () => expect(screen.getByRole("status")).toHaveTextContent("Settings saved"),
      { timeout: 3000 },
    );
  });

  it("renders its first pane when reduced motion is requested", () => {
    setReducedMotion(true);
    render(<SettingsPage />);

    expect(screen.getByRole("heading", { name: "Profile" })).toBeInTheDocument();
  });
});
