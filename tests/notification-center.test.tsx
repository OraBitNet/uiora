import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { NotificationCenter } from "../registry/uiora/blocks/notification-center/notification-center";
import { setReducedMotion } from "./test-utils";

const notifications = [
  { id: "1", title: "Deploy finished", description: "Atlas web is live.", time: "2m", read: false, tone: "success" as const },
  { id: "2", title: "Maya mentioned you", description: "Review the launch checklist.", time: "1h", read: true, actor: { name: "Maya Chen", photo: "" } },
];

describe("NotificationCenter", () => {
  it("opens the panel and switches between all and unread", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<NotificationCenter notifications={notifications} />);

    await user.click(screen.getByRole("button", { name: /Notifications, 1 unread/ }));
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    expect(within(panel).getByText("Deploy finished")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Unread" }));
    await waitFor(() => {
      expect(within(panel).queryByText("Maya mentioned you")).not.toBeInTheDocument();
    });
    expect(within(panel).getByText("Deploy finished")).toBeInTheDocument();
  });

  it("marks a row read and reports the change", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onReadChange = vi.fn();
    render(<NotificationCenter notifications={notifications} onReadChange={onReadChange} />);

    await user.click(screen.getByRole("button", { name: /Notifications, 1 unread/ }));
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    await user.click(within(panel).getByRole("button", { name: /Deploy finished/ }));
    await user.click(within(panel).getByRole("button", { name: "Mark read" }));

    expect(onReadChange).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }), true);
    expect(within(panel).getByText("You’re all caught up")).toBeInTheDocument();
  });

  it("opens and closes from the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<NotificationCenter notifications={notifications} />);

    const trigger = screen.getByRole("button", { name: /Notifications, 1 unread/ });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: "Notifications" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Notifications" })).not.toBeInTheDocument();
    });
  });

  it("dismisses a row and clears read notifications", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<NotificationCenter notifications={notifications} onDismiss={onDismiss} />);

    await user.click(screen.getByRole("button", { name: /Notifications, 1 unread/ }));
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    await user.click(within(panel).getByRole("button", { name: /Deploy finished/ }));
    await user.click(within(panel).getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));

    await user.click(within(panel).getByRole("button", { name: "Clear read" }));
    expect(onDismiss).toHaveBeenCalledWith(expect.objectContaining({ id: "2" }));
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<NotificationCenter notifications={notifications} />);
    await user.click(screen.getByRole("button", { name: /Notifications/ }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
