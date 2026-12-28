import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { OrbitLogos } from "../registry/uiora/orbit-logos/orbit-logos";
import { setReducedMotion } from "./test-utils";

const mark = <span aria-hidden="true">L</span>;

const logos = [
  {
    id: "ledger",
    name: "Ledger",
    icon: mark,
    category: "Payments",
    description: "Starts trials and bills usage",
    connected: true,
  },
  {
    id: "cloud",
    name: "Cloudline",
    icon: mark,
    category: "Dev",
    description: "Adds preview links to deployments",
  },
  {
    id: "notes",
    name: "Notes",
    icon: mark,
    category: "Dev",
    description: "Publishes release notes",
  },
];

describe("OrbitLogos", () => {
  it("opens, steps through, connects, and returns focus with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSelect = vi.fn();
    let finishConnect: () => void = () => {};
    const onConnect = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishConnect = resolve;
        }),
    );
    const { container } = render(
      <OrbitLogos logos={logos} onSelect={onSelect} onConnect={onConnect} label="Connected apps" />,
    );
    expect(screen.getByText("Choose an integration.")).toBeInTheDocument();

    const ledger = screen.getByRole("button", { name: /Ledger, Payments, connected/i });
    ledger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("region", { name: "Connected apps details" })).toBeInTheDocument();
    expect(onSelect).toHaveBeenLastCalledWith(logos[0], 0);

    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("heading", { name: "Cloudline" })).toBeInTheDocument());
    expect(onSelect).toHaveBeenLastCalledWith(logos[1], 1);

    await user.click(screen.getByRole("button", { name: "Connect" }));
    expect(screen.getByRole("button", { name: "Connecting" })).toHaveAttribute("aria-disabled", "true");
    finishConnect();
    await waitFor(() => expect(screen.getByText("Connected")).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Connected" })).not.toBeInTheDocument();
    expect(onConnect).toHaveBeenCalledWith(logos[1], 1);
    expect(await axe(container)).toHaveNoViolations();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("heading", { name: "Cloudline" })).not.toBeInTheDocument();
    expect(screen.getByText("Choose an integration.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cloudline, Dev, connected/i })).toHaveFocus();
  });

  it("filters categories and keeps one logo in the roving tab order", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<OrbitLogos logos={logos} />);
    await user.click(screen.getByRole("button", { name: "Dev" }));
    expect(screen.getByRole("button", { name: "Payments" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cloudline, Dev, not connected/i })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: /Ledger, Payments, connected/i })).toHaveAttribute("tabindex", "-1");
  });
});
