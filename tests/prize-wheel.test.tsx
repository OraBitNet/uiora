import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrizeWheel } from "../registry/uiora/prize-wheel/prize-wheel";
import { setReducedMotion } from "./test-utils";

it("lands once on the host result and locks the hub", async () => {
  setReducedMotion(true);
  const result = vi.fn();
  const { container } = render(<PrizeWheel once onResult={result} pickWinner={() => 2} />);
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard("{Enter}");
  await waitFor(() => expect(result).toHaveBeenCalledWith(expect.objectContaining({ label: "20% off" }), 2));
  await user.keyboard("{Enter}");
  expect(result).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Claimed" })).toHaveAttribute("aria-disabled", "true");
  expect(await axe(container)).toHaveNoViolations();
});
