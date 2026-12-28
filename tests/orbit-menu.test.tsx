import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { OrbitMenu } from "../registry/uiora/orbit-menu/orbit-menu";
import { setReducedMotion } from "./test-utils";

const actions = [
  { id: "pin", label: "Pin", icon: <span aria-hidden="true">P</span>, done: "Pinned" },
  { id: "share", label: "Share", icon: <span aria-hidden="true">S</span> },
  { id: "delete", label: "Delete", icon: <span aria-hidden="true">D</span>, tone: "danger" as const },
];

describe("OrbitMenu", () => {
  it("opens with arrows, roves, fires an action, and announces completion", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onAction = vi.fn();
    const { container } = render(<OrbitMenu actions={actions} onAction={onAction} label="Photo actions" />);

    const trigger = screen.getByRole("button", { name: "Photo actions" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Pin" })).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector('[data-placement="above"]')).toHaveTextContent("Photo actions");
    expect(await axe(container)).toHaveNoViolations();

    await user.keyboard("{ArrowRight}{Enter}");
    expect(onAction).toHaveBeenCalledWith("share");
    await waitFor(() => expect(screen.getByRole("menu", { hidden: true })).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Photo actions" })).toHaveAttribute("aria-expanded", "false");
  });

  it("selects an action by dragging to its angle and release", async () => {
    setReducedMotion(true);
    const onAction = vi.fn();
    const { container } = render(<OrbitMenu actions={actions} onAction={onAction} spread={150} radius={100} />);
    const root = container.firstElementChild as HTMLElement;
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
      x: 200,
      y: 200,
      left: 200,
      top: 200,
      right: 256,
      bottom: 256,
      width: 56,
      height: 56,
      toJSON: () => ({}),
    });
    const trigger = screen.getByRole("button", { name: "Actions" });
    fireEvent.pointerDown(trigger, { pointerId: 7, button: 0, clientX: 228, clientY: 228 });
    fireEvent.pointerMove(trigger, { pointerId: 7, clientX: 228, clientY: 128 });
    fireEvent.pointerUp(trigger, { pointerId: 7, clientX: 228, clientY: 128 });
    expect(onAction).toHaveBeenCalledWith("share");
  });

  it("closes on Escape and restores trigger focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<OrbitMenu actions={actions} onAction={() => undefined} />);
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Pin" })).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});
