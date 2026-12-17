import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "../registry/uiora/input/input";
import { setReducedMotion } from "./test-utils";

// Motion caches the OS preference on first use. Keep this in its own file so it
// runs against a fresh module graph and can assert the matchMedia wiring.
describe("prefers-reduced-motion", () => {
  it("reads the reduced-motion media query before the first animation", () => {
    setReducedMotion(true);
    render(<Input label="Name" description="Helper copy" />);

    expect(window.matchMedia).toHaveBeenCalledWith(
      "(prefers-reduced-motion)",
    );
  });
});
