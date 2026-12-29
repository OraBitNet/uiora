import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ProductGallery } from "../registry/uiora/product-gallery/product-gallery";

it("clears sizes unavailable in the new color and restores focus after zoom", async () => {
  const change = vi.fn();
  const colors = ["Oat", "Forest"].map((label) => ({
    value: label,
    label,
    swatch: "green",
    images: [{ src: "/a", alt: `${label} duvet` }],
  }));
  const { container } = render(
    <ProductGallery
      colors={colors}
      sizes={[{ value: "l", label: "Large", soldOut: ["Forest"] }]}
      defaultSize="l"
      onSizeChange={change}
    />,
  );
  const user = userEvent.setup();
  screen.getByRole("radio", { name: "Oat" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(change).toHaveBeenCalledWith(null);
  const open = screen.getByRole("button", { name: /Open fullscreen/ });
  await user.click(open);
  await user.click(screen.getByRole("button", { name: /Zoom in/ }));
  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(open).toHaveFocus());
  expect(await axe(container)).toHaveNoViolations();
});
