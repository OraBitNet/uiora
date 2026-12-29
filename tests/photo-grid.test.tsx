import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PhotoGrid } from "../registry/uiora/photo-grid/photo-grid";

it("keeps the active photo through density, paging and favorite changes", async () => {
  const change = vi.fn();
  const photos = ["Pool", "Sunset", "Palms"].map((title) => ({
    title,
    id: title,
    alt: title,
    width: 320,
    height: 320,
    src: `/${title}`,
  }));
  const { container } = render(<PhotoGrid title="Trip" photos={photos} onFavoriteChange={change} />);
  const user = userEvent.setup();
  screen.getByRole("button", { name: "Pool" }).focus();
  await user.keyboard("{ArrowRight}+{Enter}");
  expect(screen.getByRole("button", { name: "2 photos per row", hidden: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.keyboard("{End}");
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Palms");
  await user.click(screen.getByRole("button", { name: "Favorite" }));
  expect(change).toHaveBeenCalledWith("Palms", true);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.getByRole("button", { name: "Palms, favorite" })).toHaveFocus());
  expect(await axe(container)).toHaveNoViolations();
});
