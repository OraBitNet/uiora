import { cleanup } from "@testing-library/react";
import { afterEach, expect, vi } from "vitest";
import "vitest-axe/extend-expect";
import * as matchers from "vitest-axe/matchers";
import "@testing-library/jest-dom/vitest";
import { installDomMocks, setReducedMotion } from "./test-utils";

expect.extend(matchers);
installDomMocks();

afterEach(() => {
  cleanup();
  setReducedMotion(false);
  vi.restoreAllMocks();
});
