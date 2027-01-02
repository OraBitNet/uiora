import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  AiFeatureLaunch,
  type LaunchStep,
} from "../registry/uiora/ai/ai-feature-launch/ai-feature-launch";
import { setReducedMotion } from "./test-utils";

const steps: LaunchStep[] = [
  {
    id: "one",
    title: "First step",
    description: "The first description.",
    benefits: [],
    demo: <span>Demo one</span>,
  },
  {
    id: "two",
    title: "Second step",
    description: "The second description.",
    benefits: [],
    demo: <span>Demo two</span>,
  },
];

describe("AI feature launch", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <AiFeatureLaunch steps={steps} autoPlay={false} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("moves by keyboard and reports step changes", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    render(
      <AiFeatureLaunch
        steps={steps}
        stepDuration={1000}
        onStepChange={onStepChange}
      />,
    );
    const first = screen.getByRole("button", {
      name: "Step 1 of 2: First step",
    });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole("heading", { name: "Second step" })).toBeVisible();
  });

  it("saves the workspace switch and keeps the admin note honest", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onEnabledChange = vi.fn(async () => undefined);
    const { rerender } = render(
      <AiFeatureLaunch
        steps={steps}
        autoPlay={false}
        onEnabledChange={onEnabledChange}
      />,
    );
    const toggle = screen.getByRole("switch", {
      name: "Enable for my workspace",
    });
    await user.click(toggle);
    expect(onEnabledChange).toHaveBeenCalledWith(true, expect.any(AbortSignal));
    expect(await screen.findByText(/On for all 48 members/)).toBeVisible();

    rerender(
      <AiFeatureLaunch
        steps={steps}
        autoPlay={false}
        canManage={false}
      />,
    );
    expect(screen.getByRole("switch")).toBeDisabled();
    expect(
      screen.getByText("Only workspace admins can change this setting."),
    ).toBeVisible();
  });

  it("cancels an in-flight save and restores the previous switch value", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onEnabledChange = vi.fn(
      (_next: boolean, signal: AbortSignal) =>
        new Promise<void>((_resolve, reject) => {
          signal.addEventListener(
            "abort",
            () => reject(new DOMException("Aborted", "AbortError")),
            { once: true },
          );
        }),
    );
    render(
      <AiFeatureLaunch
        steps={steps}
        autoPlay={false}
        onEnabledChange={onEnabledChange}
      />,
    );

    const toggle = screen.getByRole("switch", {
      name: "Enable for my workspace",
    });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Saving for 48 members")).toBeVisible();
    const signal = onEnabledChange.mock.calls[0]?.[1] as AbortSignal;

    await user.click(toggle);
    expect(signal.aborted).toBe(true);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByText("Admins only. Turns on AI for all 48 members."),
    ).toBeVisible();
  });
});
