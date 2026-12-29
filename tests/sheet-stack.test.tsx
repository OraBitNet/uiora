import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { axe } from "vitest-axe";
import { SheetStack, Sheet, SheetTrigger } from "../registry/uiora/sheet-stack/sheet-stack";

it("pops just the top level, returning focus at each depth", async () => {
  const user = userEvent.setup();
  const { container } = render(
    <SheetStack contained>
      <SheetTrigger sheet="one">Open</SheetTrigger>
      <Sheet id="one" title="Settings">
        <SheetTrigger sheet="two">Profile</SheetTrigger>
      </Sheet>
      <Sheet id="two" title="Edit">
        <input aria-label="Name" />
      </Sheet>
    </SheetStack>,
  );
  const start = screen.getByRole("button", { name: "Open" });
  await user.tab();
  await user.keyboard("{Enter}");
  const next = await screen.findByRole("button", { name: "Profile" });
  await user.click(next);
  await waitFor(() => expect(screen.getByRole("dialog", { name: "Edit" })).toHaveFocus());
  await user.keyboard("{Escape}");
  await waitFor(() => expect(next).toHaveFocus());
  await user.keyboard("{Escape}");
  await waitFor(() => expect(start).toHaveFocus());
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await axe(container)).toHaveNoViolations();
});
