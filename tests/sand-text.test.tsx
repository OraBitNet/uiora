import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { axe } from "vitest-axe";
import { SandText } from "../registry/uiora/sand-text/sand-text";

it("keeps a semantic heading across keyboard word changes and allows focus to pass", async () => {
  const { container, rerender } = render(
    <>
      <SandText text="Dunes" as="h1" />
      <button type="button">Shore</button>
    </>,
  );
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("button")).toHaveFocus();
  rerender(
    <>
      <SandText text="Shore" as="h1" />
      <button type="button">Shore</button>
    </>,
  );
  expect(screen.getByRole("heading", { name: "Shore", level: 1 })).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});
