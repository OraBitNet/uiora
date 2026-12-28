import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import {
  LiquidTabBar,
  liquidPanelId,
  liquidTabId,
  liquidTabTarget,
} from "../registry/uiora/liquid-tab-bar/liquid-tab-bar";
import { setReducedMotion } from "./test-utils";

const tabs = [
  { value: "home", label: "Home", icon: <span aria-hidden="true">H</span> },
  { value: "find", label: "Find", icon: <span aria-hidden="true">F</span>, badge: 4, badgeLabel: "4 updates" },
  { value: "profile", label: "Profile", icon: <span aria-hidden="true">P</span> },
];

function Harness() {
  const [value, setValue] = useState("home");
  return (
    <>
      <LiquidTabBar id="main" tabs={tabs} value={value} onValueChange={setValue} label="Main sections" />
      <div id={liquidPanelId("main", value)} role="tabpanel" aria-labelledby={liquidTabId("main", value)}>
        {value}
      </div>
    </>
  );
}

describe("LiquidTabBar", () => {
  it("moves selection and focus with the arrow keys and wraps at the ends", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<Harness />);
    const home = screen.getByRole("tab", { name: "Home" });
    home.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Find, 4 updates" })).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(screen.getByRole("tab", { name: "Find, 4 updates" })).toHaveFocus());
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Profile" })).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("main-panel-profile")).toHaveTextContent("profile");
  });

  it("has no accessibility violations and computes drag targets", async () => {
    setReducedMotion(true);
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    const rects = [
      { left: 0, width: 70 },
      { left: 74, width: 70 },
      { left: 148, width: 70 },
    ];
    expect(liquidTabTarget(0, 3, 8, 0.8, rects)).toBe(1);
    expect(liquidTabTarget(1, 3, -8, -0.8, rects)).toBe(0);
    expect(liquidTabTarget(0, 3, 24, 0.18, rects)).toBe(1);
    expect(liquidTabTarget(0, 3, 24, 0, rects)).toBe(0);
    expect(liquidTabTarget(0, 3, 95, 0.9, rects)).toBe(2);
    expect(liquidTabTarget(2, 3, 50, 1, rects)).toBe(2);
  });

  it("keeps the badge in the icon corner without widening its tab", () => {
    setReducedMotion(true);
    const { container } = render(<Harness />);
    const find = screen.getByRole("tab", { name: "Find, 4 updates" });
    expect(find).toHaveStyle({ width: "44px" });
    const badge = container.querySelector("[class*='badge'][data-value='4']");
    expect(badge).toHaveTextContent("4");
    expect(find).toHaveAccessibleName("Find, 4 updates");
  });

  it("selects the nearest tab after dragging the lens", async () => {
    setReducedMotion(true);
    const { container } = render(<Harness />);
    const home = screen.getByRole("tab", { name: "Home" });
    const lens = container.querySelector<HTMLElement>("[class*='lens']");
    expect(lens).not.toBeNull();
    const restClip = lens?.style.clipPath;
    fireEvent.pointerDown(home, { pointerId: 7, pointerType: "mouse", button: 0, clientX: 100 });
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    fireEvent.pointerMove(home, { pointerId: 7, pointerType: "mouse", clientX: 152 });
    await waitFor(() => expect(lens?.style.clipPath).not.toBe(restClip));
    expect(home.querySelector("[class*='icon']")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-value='4']")).toHaveLength(1);
    expect(screen.getByRole("tab", { name: "Find, 4 updates" })).toContainElement(container.querySelector("[data-value='4']"));
    fireEvent.pointerUp(home, { pointerId: 7, pointerType: "mouse", clientX: 152 });
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Find, 4 updates" })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );
  });

  it("returns a cancelled drag to its selected tab without an extra click", async () => {
    setReducedMotion(true);
    const { container } = render(<Harness />);
    const home = screen.getByRole("tab", { name: "Home" });
    const lens = container.querySelector<HTMLElement>("[class*='lens']");
    fireEvent.pointerDown(home, { pointerId: 2, button: 0, clientX: 20 });
    fireEvent.pointerMove(home, { pointerId: 2, clientX: 99 });
    expect(screen.getByRole("tablist")).toHaveAttribute("data-held");
    fireEvent.pointerCancel(home, { pointerId: 2 });
    expect(screen.getByRole("tablist")).not.toHaveAttribute("data-held");
    expect(home).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(lens?.style.clipPath).toMatch(/ 4px round 22px/));
    fireEvent.keyDown(home, { key: "End" });
    expect(screen.getByRole("tab", { name: "Profile" })).toHaveFocus();
  });

  it("keeps custom filled icons decorative and in sync with the interactive row", () => {
    setReducedMotion(true);
    const items = tabs.map((tab) => ({ ...tab, activeIcon: <span>{tab.label} filled</span> }));
    const { container } = render(<LiquidTabBar tabs={items} labels="none" />);
    const lens = container.querySelector<HTMLElement>("[class*='lens']");
    expect(screen.getAllByRole("tab")).toHaveLength(tabs.length);
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens).toContainElement(screen.getByText("Find filled"));
    expect(lens?.querySelectorAll("button")).toHaveLength(0);
    expect(container.querySelectorAll("[data-value='4']")).toHaveLength(1);
  });

  it("rolls changed badge digits in fixed places when a count carries", () => {
    setReducedMotion(false);
    const badgeTabs = (badge: number) => [
      tabs[0],
      { ...tabs[1], badge, badgeLabel: `${badge} updates` },
      tabs[2],
    ];
    const { container, rerender } = render(
      <LiquidTabBar tabs={badgeTabs(9)} defaultValue="home" label="Sections" />,
    );

    const units = container.querySelector("[data-value='9'] [class*='column']");
    rerender(<LiquidTabBar tabs={badgeTabs(10)} defaultValue="home" label="Sections" />);

    const badge = container.querySelector<HTMLElement>("[class*='badge'][data-value='10']");
    expect(badge).not.toBeNull();
    const wheels = badge?.querySelectorAll("[class*='column']");
    expect(wheels).toHaveLength(2);
    expect(wheels?.[1]).toBe(units);
    expect(wheels?.[0]?.querySelectorAll("[class*='glyph']")).toHaveLength(10);
    expect(badge?.querySelector("[class*='srOnly']")).toHaveTextContent("10");
    expect(screen.getByRole("tab", { name: "Find, 10 updates" })).toBeInTheDocument();
  });
});
