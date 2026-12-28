import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import {
  MorphLoader,
  morphLoaderPath,
  morphLoaderTargets,
} from "../registry/uiora/morph-loader/morph-loader";
import { setReducedMotion } from "./test-utils";

describe("MorphLoader", () => {
  it("builds four continuous stroke descriptors for every loading shape", () => {
    const dots = morphLoaderTargets("dots", 0);
    const bars = morphLoaderTargets("bars", 0);
    const ring = morphLoaderTargets("ring", 0);
    const squareStart = morphLoaderTargets("square", 0);
    const squareMiddle = morphLoaderTargets("square", 460);

    expect(dots).toHaveLength(4);
    expect(dots.map((stroke) => stroke.centerX)).toEqual([5, 12, 12, 19]);
    expect(dots.every((stroke) => stroke.length < 0.1)).toBe(true);
    expect(dots.every((stroke) => stroke.draw === 1)).toBe(true);
    expect(bars.every((stroke) => stroke.angle === 90)).toBe(true);
    expect(ring.every((stroke) => stroke.bend < 0)).toBe(true);
    expect(ring.every((stroke) => stroke.length === ring[0].length)).toBe(true);
    expect(morphLoaderTargets("ring", 335)[0].length).toBeCloseTo(9);
    expect(morphLoaderTargets("ring", 1005)[0].length).toBeCloseTo(5.8);
    expect(
      ring.every(
        (stroke) =>
          Math.abs(Math.hypot(stroke.centerX - 12, stroke.centerY - 12) - 7.21) < 0.01,
      ),
    ).toBe(true);
    expect(ring.every((stroke) => stroke.draw === 1)).toBe(true);
    expect(squareStart.every((stroke) => stroke.length === 14)).toBe(true);
    expect(squareMiddle.every((stroke) => stroke.length === 6)).toBe(true);
    expect(morphLoaderTargets("square", 920)).toEqual(squareStart);
    expect(squareStart.every((stroke) => stroke.bend === 0)).toBe(true);
    expect(squareMiddle.every((stroke) => stroke.bend === 0)).toBe(true);
    const ringStroke = ring[0];
    expect(ringStroke ? morphLoaderPath(ringStroke) : "").toContain(" C");
  });

  it("reuses the same four strokes when recovering from a result without residue", async () => {
    setReducedMotion(true);
    const { container, rerender } = render(
      <MorphLoader variant="square" status="success" />,
    );
    expect(container.querySelectorAll("path")).toHaveLength(4);

    rerender(<MorphLoader variant="square" status="loading" />);
    const strokes = Array.from(container.querySelectorAll("path"));
    expect(strokes).toHaveLength(4);
    expect(
      strokes.every((stroke) => Number(stroke.getAttribute("opacity")) === 1),
    ).toBe(true);
    expect(strokes.every((stroke) => stroke.getAttribute("stroke-dashoffset") === "0")).toBe(true);
    expect(strokes.every((stroke) => stroke.getAttribute("stroke-dasharray") === "none")).toBe(true);
  });

  it("announces loading and result states and passes accessibility checks", async () => {
    setReducedMotion(true);
    const { container, rerender } = render(<MorphLoader label="Preparing the file" />);

    expect(screen.getByRole("status")).toHaveTextContent("Preparing the file");
    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <MorphLoader
        variant="ring"
        status="success"
        successLabel="Import complete"
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Import complete");

    rerender(
      <MorphLoader
        variant="square"
        status="error"
        errorLabel="Import failed"
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Import failed");
  });

  it("stays out of the keyboard order while surrounding controls remain reachable", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(
      <>
        <MorphLoader decorative />
        <button type="button">Continue</button>
      </>,
    );

    expect(container.querySelector("svg")?.closest("[aria-hidden='true']")).toBeInTheDocument();
    await user.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();
  });
});
