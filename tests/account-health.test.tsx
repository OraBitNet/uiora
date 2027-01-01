import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AccountHealth,
  type AccountHealthPeriod,
} from "../registry/uiora/ai/account-health/account-health";
import { setReducedMotion } from "./test-utils";

const account = {
  name: "Linear",
  plan: "Enterprise",
  arr: "$184,000 ARR",
  termStart: "2025-12-13T00:00:00Z",
  renewalDate: "2026-12-13T00:00:00Z",
};

const periods: AccountHealthPeriod[] = [
  {
    id: "30d",
    label: "30d",
    spanLabel: "in 30 days",
    score: 62,
    previousScore: 71,
    signals: [
      {
        id: "usage",
        label: "Product usage",
        detail: "Analytics down 18%",
        value: "61%",
        status: "risk",
        trend: [72, 68, 64, 61],
      },
    ],
    summary: "Analytics usage fell while critical export issues remain open.",
    action: {
      label: "Schedule QBR",
      title: "Schedule a QBR with Linear",
      reason: "Usage dropped 18% in Analytics",
      doneLabel: "Invite drafted",
    },
  },
  {
    id: "90d",
    label: "90d",
    spanLabel: "in 90 days",
    score: 67,
    previousScore: 64,
    signals: [
      {
        id: "usage",
        label: "Product usage",
        detail: "Recovered after August",
        value: "67%",
        status: "watch",
        trend: [61, 63, 65, 67],
      },
    ],
    summary: "Usage recovered, but export reliability still needs attention.",
    action: {
      label: "Review plan",
      title: "Review the renewal plan with Linear",
      reason: "Two risk signals improved",
    },
  },
];

describe("account health", () => {
  it("switches periods from the keyboard and runs the recommended action", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    const onAction = vi.fn(async () => undefined);
    render(
      <AccountHealth
        account={account}
        periods={periods}
        period="30d"
        asOf="2026-10-27T12:00:00Z"
        onPeriodChange={onPeriodChange}
        onAction={onAction}
      />,
    );

    const first = screen.getByRole("button", { name: "30d" });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(onPeriodChange).toHaveBeenCalledWith("90d");
    expect(screen.getByRole("button", { name: "90d" })).toHaveFocus();

    await waitFor(() => {
      const summary = periods[0]?.summary ?? "";
      expect(
        screen
          .getAllByText(summary)
          .some((node) => !node.closest('[aria-hidden="true"]')),
      ).toBe(true);
    });
    await user.click(screen.getByRole("button", { name: "Schedule QBR" }));
    await waitFor(() => expect(onAction).toHaveBeenCalledTimes(1));
    expect((await screen.findAllByText("Invite drafted")).length).toBeGreaterThan(0);
  });

  it("has no axe violations in the default state", async () => {
    setReducedMotion(true);
    const { container } = render(<AccountHealth />);
    await waitFor(() => {
      expect(
        screen
          .getAllByText(/Analytics usage fell 18%/)
          .some((node) => !node.closest('[aria-hidden="true"]')),
      ).toBe(true);
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});

