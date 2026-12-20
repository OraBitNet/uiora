import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { PageHeader } from "../registry/uiora/blocks/page-header/page-header";
import { setReducedMotion } from "./test-utils";

describe("PageHeader", () => {
  it("switches tabs with pointer and arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<PageHeader />);

    const overview = screen.getByRole("tab", { name: /Overview/ });
    overview.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Issues/ })).toHaveAttribute("data-state", "active");

    await user.click(screen.getByRole("tab", { name: /Updates/ }));
    expect(screen.getByRole("tab", { name: /Updates/ })).toHaveAttribute("data-state", "active");
    expect(screen.getByText(/Saved payment methods reached every iOS customer/)).toBeInTheDocument();
  });

  it("condenses after the inner content scrolls", async () => {
    setReducedMotion(true);
    const { container } = render(<PageHeader />);
    const scroller = container.querySelector('[class*="scroller"]');
    const compact = screen.getByRole("button", { name: "Checkout redesign, back to top" });

    expect(scroller).not.toBeNull();
    expect(compact).toHaveAttribute("inert");
    if (!scroller) throw new Error("Expected a scroller element");
    fireEvent.scroll(scroller, { target: { scrollTop: 24 } });
    expect(compact).not.toHaveAttribute("inert");
  });

  it("moves secondary actions into the overflow menu on narrow widths", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<PageHeader />);

    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Copy link" }));

    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(<PageHeader />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
