import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TimeDial, type TimeDialCity } from "../registry/uiora/time-dial/time-dial";

const cities: TimeDialCity[] = [
  { id: "new-york", name: "New York", code: "NYC", offset: -240 },
  { id: "san-francisco", name: "San Francisco", code: "SFO", offset: -420 },
  { id: "london", name: "London", code: "LON", offset: 60 },
  { id: "tokyo", name: "Tokyo", code: "TYO", offset: 540 },
];

it("steps in quarter hours and announces the destination", async () => {
  const onValueChange = vi.fn();
  const { container } = render(
    <TimeDial
      cities={cities}
      defaultValue={1260}
      onValueChange={onValueChange}
      label="Call time"
      workingHours={[540, 1080]}
    />,
  );
  const dial = screen.getByRole("slider", { name: "Call time" });

  expect(dial).toHaveAttribute("aria-valuetext", "5:00 PM, Monday, New York");
  await userEvent.setup().tab();
  expect(dial).toHaveFocus();
  await userEvent.keyboard("{PageUp}");

  await waitFor(() => {
    expect(onValueChange).toHaveBeenLastCalledWith(1320);
    expect(dial).toHaveAttribute("aria-valuetext", "6:00 PM, Monday, New York");
  });
  expect(screen.getByRole("status")).toHaveTextContent("San Francisco 3:00 PM");
  expect(await axe(container)).toHaveNoViolations();
});

it("chooses a new home city from the list", async () => {
  const onHomeChange = vi.fn();
  render(
    <TimeDial
      cities={cities}
      defaultValue={1260}
      defaultHomeId="new-york"
      onHomeChange={onHomeChange}
      label="Call time"
    />,
  );
  const city = screen.getByRole("button", { name: /San Francisco/ });

  await userEvent.setup().click(city);

  expect(onHomeChange).toHaveBeenCalledWith("san-francisco");
  expect(city).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("status")).toHaveTextContent(
    "San Francisco is now the home city",
  );
});
