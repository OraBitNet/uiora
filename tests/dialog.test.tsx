import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "../registry/uiora/dialog/dialog";
import { setReducedMotion } from "./test-utils";

describe("Dialog", () => {
  it("names the dialog from its title and returns focus on Escape", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open profile settings</DialogTrigger>
        <DialogContent
          title="Edit profile"
          description="Update how teammates see you."
        >
          <p>Profile fields</p>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </Dialog>,
    );

    const trigger = screen.getByRole("button", { name: "Open profile settings" });
    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
    expect(dialog).toHaveAccessibleDescription(
      "Update how teammates see you.",
    );
    expect(await axe(dialog)).toHaveNoViolations();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("keeps Tab focus inside the dialog", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent title="Keyboard check">
          <button type="button">First action</button>
          <button type="button">Second action</button>
        </DialogContent>
      </Dialog>,
    );

    await user.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog", { name: "Keyboard check" });

    for (let index = 0; index < 6; index += 1) {
      await user.tab();
      expect(screen.getByRole("dialog", { name: "Keyboard check" })).toContainElement(
        document.activeElement as HTMLElement,
      );
    }
  });
});
