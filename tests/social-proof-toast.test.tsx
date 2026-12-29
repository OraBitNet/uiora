import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { SocialProofToast } from "../registry/uiora/social-proof-toast/social-proof-toast";

it("pauses on focus and moves focus to the next dismissal control", async () => {
  const dismiss = vi.fn();
  const { container } = render(<SocialProofToast prefill={2} paused onDismiss={dismiss} />);
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("region")).toHaveAttribute("data-expanded", "true");
  await user.keyboard("{Escape}");
  expect(dismiss).toHaveBeenCalledWith(expect.objectContaining({ id: "linear" }));
  expect(screen.getByRole("button", { name: /Sofia/ })).toHaveFocus();
  await waitFor(() => expect(screen.getAllByRole("button")).toHaveLength(1));
  expect(await axe(container)).toHaveNoViolations();
});
