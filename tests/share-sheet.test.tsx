import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ShareSheet } from "../registry/uiora/share-sheet/share-sheet";

it("handles access, retry, completion and focus restoration", async () => {
  const send = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
  const access = ["Team", "Link"].map((label) => ({ label, value: label, description: "Read" }));
  const people = [{ id: "1", name: "Emma Reed" }];
  const { container } = render(
    <ShareSheet title="Plan" link="https://example.com" people={people} access={access} onSend={send} />,
  );
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Share" });
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: /Team/ }));
  await user.keyboard("{ArrowDown}{Enter}");
  await user.click(screen.getByRole("button", { name: "Emma Reed" }));
  await user.click(screen.getByRole("button", { name: /Send to/ }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(send).toHaveBeenCalledWith({ people, access: "Link" });
  await user.click(screen.getByRole("button", { name: /Send to/ }));
  expect(await screen.findByRole("button", { name: "Done" })).toHaveFocus();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(await axe(container)).toHaveNoViolations();
});
