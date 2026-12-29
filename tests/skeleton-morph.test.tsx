import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { axe } from "vitest-axe";
import { SkeletonMorph, MorphBlock } from "../registry/uiora/skeleton-morph/skeleton-morph";

it("does not expose interactive content during loading or a rapid reload", async () => {
  const renderCard = (loading: boolean) => (
    <SkeletonMorph loading={loading}>
      <MorphBlock lines={2}>
        <button type="button">Follow</button>
      </MorphBlock>
    </SkeletonMorph>
  );
  const { container, rerender } = render(renderCard(true));
  expect(screen.queryByRole("button")).toBeNull();
  rerender(renderCard(false));
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("button")).toHaveFocus();
  rerender(renderCard(true));
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("Loading");
  expect(await axe(container)).toHaveNoViolations();
});
