import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { SlideToConfirm } from "../registry/uiora/slide-to-confirm/slide-to-confirm";

it("guards incomplete holds, handles rejection and prevents duplicate confirmations", async () => {
  const confirm = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
  const { container } = render(<SlideToConfirm onConfirm={confirm} hint={false} />);
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard("{Enter}{ArrowRight}");
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "10");
  await user.keyboard("{End}");
  expect(screen.getByRole("status")).toHaveTextContent(/retry/);
  await user.keyboard("{End}{End}");
  expect(screen.getByRole("status")).toHaveTextContent("Paid");
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(await axe(container)).toHaveNoViolations();
});
