import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { BlackHole } from "../registry/uiora/black-hole/black-hole";
import type { BlackHoleHandle } from "../registry/uiora/black-hole/black-hole";
import { CardMirrorForm } from "../registry/uiora/card-mirror-form/card-mirror-form";
import { CodeMagicMove } from "../registry/uiora/code-magic-move/code-magic-move";
import { CursorTrailDraw } from "../registry/uiora/cursor-trail-draw/cursor-trail-draw";
import { setReducedMotion } from "./test-utils";

const blackHoleHandle = { current: null as BlackHoleHandle | null };

function BlackHoleDemo({ onReady }: { onReady: (value: BlackHoleHandle) => void }) {
  const hole = useRef<BlackHoleHandle>(null);
  useEffect(() => {
    if (hole.current) onReady(hole.current);
  }, [onReady]);
  return (
    <BlackHole ref={hole}>
      <ul>
        <li>Invoice</li>
      </ul>
    </BlackHole>
  );
}

describe("black hole", () => {
  it("hides swallowed rows and restores them on release", async () => {
    setReducedMotion(true);
    render(<BlackHoleDemo onReady={value => { blackHoleHandle.current = value; }} />);
    const row = screen.getByText("Invoice");
    await act(async () => {
      await blackHoleHandle.current?.swallow([row]);
    });
    expect(row.style.visibility).toBe("hidden");
    await act(async () => {
      await blackHoleHandle.current?.release([row]);
    });
    expect(row.style.visibility).toBe("");
  });
});

describe("cursor trail draw", () => {
  it("supports keyboard drawing and reports the finished stroke", () => {
    setReducedMotion(true);
    const onChange = vi.fn();
    render(<CursorTrailDraw label="Board" intro={false} onChange={onChange} />);
    const surface = screen.getByRole("application", { name: /Board drawing surface/ });
    surface.focus();
    fireEvent.keyDown(surface, { key: " " });
    fireEvent.keyDown(surface, { key: "ArrowRight" });
    fireEvent.keyDown(surface, { key: "ArrowDown" });
    fireEvent.keyDown(surface, { key: " " });
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByRole("toolbar", { name: /Board tools/ })).toBeInTheDocument();
  });
});

describe("card mirror form", () => {
  it("detects a visa number and announces it", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<CardMirrorForm />);
    const number = screen.getByLabelText("Card number");
    await user.type(number, "4242424242424242");
    expect(screen.getByText(/Visa detected/)).toBeInTheDocument();
  });

  it("moves focus from a printed card field to its matching input", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<CardMirrorForm />);

    await user.click(
      screen.getByRole("button", { name: /Card holder/, hidden: true }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Name on card")).toHaveFocus(),
    );
  });
});

describe("code magic move", () => {
  it("steps through versions with the arrow keys", () => {
    setReducedMotion(true);
    render(
      <CodeMagicMove
        label="Quickstart"
        steps={[
          { title: "Create the client", code: "const client = new Client();" },
          { title: "Add your key", code: "const client = new Client({ apiKey: key });" },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: /Quickstart, step 1 of 2/ });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByText("Add your key")).toBeInTheDocument();
  });
});

describe("special wave 4 accessibility", () => {
  it("has no axe violations across the canvas batch", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <BlackHole>
          <ul>
            <li>Row</li>
          </ul>
        </BlackHole>
        <CursorTrailDraw label="Sketch" intro={false} />
        <CardMirrorForm title="Pay" />
        <CodeMagicMove label="Walkthrough" steps={[{ title: "One", code: "const a = 1;" }]} />
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
