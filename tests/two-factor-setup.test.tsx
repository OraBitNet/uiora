import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TwoFactorSetup } from "../registry/uiora/blocks/two-factor-setup/two-factor-setup";

it("keeps a correction in its own slot and verifies the completed code once", async () => {
  const user = userEvent.setup();
  const verify = vi.fn().mockResolvedValue(true);
  render(<TwoFactorSetup verifyCode={verify} />);
  await user.click(screen.getByRole("button", { name: "Continue" }));
  const slots = await screen.findAllByRole<HTMLInputElement>("textbox");
  await user.keyboard("48256");
  await user.click(screen.getByRole("textbox", { name: /digit 2 of 6/i }));
  await user.keyboard("{Backspace}9");
  expect(slots.map(slot => slot.value)).toEqual(["4", "9", "2", "5", "6", ""]);
  expect(verify).not.toHaveBeenCalled();
  await user.click(screen.getByRole("textbox", { name: /digit 6 of 6/i }));
  await user.keyboard("7");
  expect(verify).toHaveBeenCalledTimes(1);
  expect(verify.mock.calls[0]?.[0]).toBe("492567");
});

it("reports a denied clipboard write and lets the user retry", async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("Denied")).mockResolvedValue(undefined);
  render(<TwoFactorSetup />);
  const copy = screen.getByRole("button", { name: "Copy setup key" });
  await user.click(copy);
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't copy");
  await user.click(copy);
  await waitFor(() => expect(copy).toHaveAccessibleName("Copied"));
  expect(screen.queryByRole("alert")).toBeNull();
});

it("keeps focus and blocks edits while verification is pending", async () => {
  const user = userEvent.setup();
  let finishVerification: (ok: boolean) => void = () => {};
  const verify = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        finishVerification = resolve;
      }),
  );
  render(<TwoFactorSetup verifyCode={verify} />);
  await user.click(screen.getByRole("button", { name: "Continue" }));
  const slots = await screen.findAllByRole<HTMLInputElement>("textbox");
  await user.keyboard("123456");

  const activeSlot = slots[5];
  expect(verify).toHaveBeenCalledTimes(1);
  expect(activeSlot).toHaveFocus();
  expect(activeSlot).toHaveAttribute("aria-disabled", "true");
  expect(activeSlot).toHaveAttribute("readonly");

  await user.keyboard("9{Backspace}{ArrowLeft}");
  expect(slots.map(slot => slot.value)).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(activeSlot).toHaveFocus();

  const copyEvent = createEvent.keyDown(activeSlot, { key: "c", ctrlKey: true });
  fireEvent(activeSlot, copyEvent);
  expect(copyEvent.defaultPrevented).toBe(false);

  const back = screen.getByRole("button", { name: "Back" });
  expect(back).toHaveAttribute("aria-disabled", "true");
  await user.click(back);
  expect(screen.getByText("Enter the 6-digit code")).toBeInTheDocument();
  expect(verify).toHaveBeenCalledTimes(1);

  await act(async () => finishVerification(true));
  expect(await screen.findByText("Save your backup codes")).toBeInTheDocument();
});
