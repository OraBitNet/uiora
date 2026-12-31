import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TicketTear } from "../registry/uiora/ticket-tear/ticket-tear";

function Demo({ onTornChange }: { onTornChange?: (torn: boolean) => void }) {
  const [torn, setTorn] = useState(false);
  return (
    <div>
      <TicketTear
        torn={torn}
        onTornChange={(next) => {
          setTorn(next);
          onTornChange?.(next);
        }}
        label="Tear off stub to check in"
        stub={<span>Row F, Seat 12</span>}
      >
        <p>Northline Conf</p>
      </TicketTear>
      <button type="button" onClick={() => setTorn(false)}>New ticket</button>
    </div>
  );
}

it("tears from the keyboard, announces completion, and restores the stub", async () => {
  const change = vi.fn();
  const { container } = render(<Demo onTornChange={change} />);
  const stub = screen.getByRole("button", { name: "Tear off stub to check in" });

  stub.focus();
  fireEvent.keyDown(stub, { key: "Enter" });

  await waitFor(() => expect(change).toHaveBeenCalledWith(true));
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Stub torn off"),
  );
  expect(
    screen.queryByRole("button", { name: "Tear off stub to check in" }),
  ).not.toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole("button", { name: "New ticket" }));
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Tear off stub to check in" }),
    ).toBeInTheDocument(),
  );
  expect(await axe(container)).toHaveNoViolations();
});

it("commits after the stub is pulled past the tear threshold", () => {
  const change = vi.fn();
  render(<Demo onTornChange={change} />);
  const stub = screen.getByRole("button", { name: "Tear off stub to check in" });

  fireEvent.pointerDown(stub, {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    clientX: 0,
    clientY: 0,
  });
  fireEvent.pointerMove(stub, {
    pointerId: 1,
    pointerType: "mouse",
    clientX: 0,
    clientY: 160,
  });

  expect(change).toHaveBeenCalledWith(true);
  expect(screen.queryByRole("button", { name: "Tear off stub to check in" })).not.toBeInTheDocument();
});
