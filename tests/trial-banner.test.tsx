import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TrialBanner } from "../registry/uiora/trial-banner/trial-banner";

it("adds a payment method in place and switches to the upgraded card", async () => {
  const onAddPayment = vi.fn().mockResolvedValue(undefined);
  const onManageBilling = vi.fn();
  const { container } = render(
    <TrialBanner
      variant="card"
      onAddPayment={onAddPayment}
      onManageBilling={onManageBilling}
    />,
  );
  const user = userEvent.setup();

  expect(screen.getByRole("region", { name: "Pro trial" })).toHaveTextContent(
    "Pro trial · 9 days left",
  );
  expect(screen.getByText("Add a card to keep")).toBeInTheDocument();
  expect(screen.getByText("Single sign-on with Okta")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Add card" }));

  expect(onAddPayment).toHaveBeenCalledTimes(1);
  expect(onAddPayment.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  expect(await screen.findByText("You're all set on Pro")).toBeInTheDocument();
  expect(screen.getByText("Staying on Pro")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Manage billing" }));
  expect(onManageBilling).toHaveBeenCalledTimes(1);
  expect(await axe(container)).toHaveNoViolations();
});

it("announces a failed checkout without losing the retry path", async () => {
  const onAddPayment = vi
    .fn()
    .mockRejectedValueOnce(new Error("Card declined"))
    .mockResolvedValueOnce(undefined);
  render(<TrialBanner variant="card" onAddPayment={onAddPayment} />);
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Add card" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Card declined");
  await user.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("You're all set on Pro")).toBeInTheDocument();
  expect(onAddPayment).toHaveBeenCalledTimes(2);
});

it("snoozes into the pill, moves focus there and reopens the card", async () => {
  const onSnooze = vi.fn();
  const { container } = render(
    <TrialBanner daysLeft={2} onSnooze={onSnooze} />,
  );
  const user = userEvent.setup();

  expect(screen.getByText("Your Pro trial ends in 2 days")).toBeInTheDocument();
  expect(
    screen.getByText("On Thursday you lose Okta SSO and 12 seats."),
  ).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Snooze" }));
  expect(
    screen.getByRole("menuitem", { name: "Remind me tomorrow" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("menuitem", { name: "Remind me in 3 days" }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("menuitem", { name: "Remind me tomorrow" }));

  expect(onSnooze).toHaveBeenCalledWith(
    expect.objectContaining({ option: "tomorrow", until: expect.any(Date) }),
  );
  const pill = screen.getByRole("button", { name: "Pro trial: 2 days left" });
  await waitFor(() => expect(pill).toHaveFocus());
  expect(screen.queryByText("Your Pro trial ends in 2 days")).not.toBeInTheDocument();

  await user.click(pill);
  expect(await screen.findByRole("region", { name: "Pro trial" })).toHaveTextContent(
    "Your Pro trial ends in 2 days",
  );
  await waitFor(() => expect(screen.getByRole("button", { name: "Add card" })).toHaveFocus());
  expect(await axe(container)).toHaveNoViolations();
});

it("shows a simulated note in place when no plans handler is provided", async () => {
  render(<TrialBanner daysLeft={9} />);
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Compare plans" }));

  expect(screen.getByRole("region", { name: "Pro trial" })).toHaveTextContent(
    "Plans would open here. Simulated.",
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "Plans would open here. Simulated.",
  );
});
