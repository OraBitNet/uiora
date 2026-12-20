import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { EmptyStates } from "../registry/uiora/blocks/empty-states/empty-states";
import { setReducedMotion } from "./test-utils";

describe("EmptyStates", () => {
  it("moves through scenes with wrapping arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<EmptyStates />);

    const noResults = screen.getByRole("tab", { name: "No results" });
    noResults.focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("heading", { name: "No results for “Q3 roadmap”" })).toBeInTheDocument();
  });

  it("jumps to the first and last scene with Home and End", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<EmptyStates />);
    const noResults = screen.getByRole("tab", { name: "No results" });

    noResults.focus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Not found" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "No results" })).toHaveAttribute("aria-selected", "true");
  });

  it("runs the current scene action and announces the result", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<EmptyStates />);

    await user.click(screen.getByRole("tab", { name: "Offline" }));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("status")).toHaveTextContent("Still offline");
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(<EmptyStates />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
