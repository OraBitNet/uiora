import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ReferralCard, referralShareUrl } from "../registry/uiora/referral-card/referral-card";

it("deduplicates addresses, preserves a failed batch and retries", async () => {
  const send = vi.fn().mockRejectedValueOnce(new Error("Retry later")).mockResolvedValueOnce(undefined);
  const { container } = render(<ReferralCard referrals={[]} onInvite={send} />);
  const user = userEvent.setup();
  const field = screen.getByRole("textbox");
  await user.click(field);
  await user.paste("A@b.co, a@b.co c@d.co");
  await user.keyboard("{Enter}");
  expect(await screen.findByText("Retry later")).toBeInTheDocument();
  expect(send.mock.calls[0][0]).toEqual(["a@b.co", "c@d.co"]);
  await user.keyboard("{Enter}");
  expect(await screen.findAllByText("Invited")).toHaveLength(3);
  expect(referralShareUrl("email", "https://example.com/a?b=1", "Join us")).toContain("Join%20us");
  expect(await axe(container)).toHaveNoViolations();
});
