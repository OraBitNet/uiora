import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { OtpInput } from "../registry/uiora/blocks/otp-input/otp-input";

function Example() {
  const [value, setValue] = useState("482");
  return <OtpInput label="Code" value={value} onChange={setValue} autoFocus />;
}

it("overwrites prefilled slots and preserves neighbours during correction", async () => {
  const user = userEvent.setup();
  render(<Example />);
  const slots = screen.getAllByRole<HTMLInputElement>("textbox");
  const digits = () => slots.map(slot => slot.value);
  await user.keyboard("482567");
  expect(digits()).toEqual(["4", "8", "2", "5", "6", "7"]);
  await user.click(screen.getByRole("textbox", { name: /digit 2 of 6/i }));
  await user.keyboard("{Delete}");
  expect(digits()).toEqual(["4", "", "2", "5", "6", "7"]);
  await user.keyboard("x9");
  expect(digits()).toEqual(["4", "9", "2", "5", "6", "7"]);
  expect(slots[2]).toHaveFocus();
  await user.paste("1-2345");
  expect(digits()).toEqual(["4", "9", "1", "2", "3", "4"]);
});
