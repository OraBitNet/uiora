import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiInsightCard,
  type Insight,
  type InsightMetric,
} from "../registry/uiora/ai/ai-insight-card/ai-insight-card";
import { setReducedMotion } from "./test-utils";

const metric: InsightMetric = {
  label: "Monthly revenue",
  period: "This month",
  value: 1200,
  previous: 1000,
  series: [900, 1000, 1200],
  points: ["May", "June", "July"],
  format: (value) => `$${value}`,
};

describe("AI insight card", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AiInsightCard autoPlay={false} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("explains a metric, reveals drivers and answers a follow-up", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onExplain = vi.fn();
    const explain = vi.fn(async ({ followUp }: { followUp?: { id: string } }) => ({
      segments: followUp
        ? [{ text: "Expansion moved the total.", driver: "seats" }]
        : [{ text: "More teams renewed.", driver: "renewals" }],
      drivers: [
        {
          id: followUp ? "seats" : "renewals",
          label: followUp ? "Expansion" : "Renewals",
          delta: 200,
          point: 2,
        },
      ],
    }));
    render(
      <AiInsightCard
        metric={metric}
        autoPlay={false}
        explain={explain}
        onExplain={onExplain}
        followUps={[{ id: "plans", label: "Break down by plan" }]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Explain" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("More teams renewed."),
    );
    expect(screen.getByText("Renewals")).toBeVisible();
    expect(onExplain).toHaveBeenCalledWith(undefined);

    await user.click(screen.getByRole("button", { name: /Break down by plan/ }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Expansion moved the total.",
      ),
    );
    expect(explain).toHaveBeenLastCalledWith(
      expect.objectContaining({
        followUp: expect.objectContaining({ id: "plans" }),
      }),
    );
  });

  it("lets a keyboard reader inspect chart values", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<AiInsightCard metric={metric} autoPlay={false} />);
    const chart = screen.getByRole("group", { name: /Revenue trend/ });
    chart.focus();
    await user.keyboard("{ArrowRight}");
    expect(
      await screen.findByText("May", { selector: "small" }),
    ).toBeVisible();
    await user.keyboard("{End}");
    expect(
      await screen.findByText("July", { selector: "small" }),
    ).toBeVisible();
    expect(screen.getByText("$1200", { selector: "strong" })).toBeVisible();
  });

  it("uses Stop while an answer is pending and Hide when it settles", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const explain = vi.fn(
      () =>
        new Promise<Insight>((resolve) => {
          window.setTimeout(
            () =>
              resolve({
                segments: [
                  {
                    text: "A short explanation that settles after the pending state.",
                    driver: "renewals",
                  },
                ],
                drivers: [
                  {
                    id: "renewals",
                    label: "Renewals",
                    delta: 200,
                    point: 2,
                  },
                ],
              }),
            300,
          );
        }),
    );
    render(
      <AiInsightCard
        metric={metric}
        autoPlay={false}
        explain={explain}
        followUps={[{ id: "plan", label: "Break down by plan" }]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Explain" }));
    const stop = await screen.findByRole("button", { name: "Stop" });
    expect(stop).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Break down by plan" }),
    ).toBeDisabled();

    const hide = await screen.findByRole(
      "button",
      { name: "Hide" },
      { timeout: 3000 },
    );
    expect(hide).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("button", { name: "Break down by plan" }),
    ).toBeEnabled();
  });
});
