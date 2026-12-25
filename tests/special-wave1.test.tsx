import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { ActionMorph } from "../registry/uiora/action-morph/action-morph";
import { BookingPill } from "../registry/uiora/booking-pill/booking-pill";
import { CelebrateButton } from "../registry/uiora/celebrate-button/celebrate-button";
import { setReducedMotion } from "./test-utils";

const actions = [
  {
    id: "task",
    label: "New task",
    description: "Add a quick item",
    fields: [
      { name: "title", label: "Task", placeholder: "What needs doing?", required: true },
      { name: "due", label: "Due", type: "select" as const, options: ["Today", "Tomorrow"] },
    ],
  },
  {
    id: "note",
    label: "New note",
    description: "Capture a thought",
    fields: [{ name: "note", label: "Note", type: "textarea" as const }],
  },
];

describe("action morph", () => {
  it("opens the menu, moves with the keyboard, and submits a form", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => undefined);
    render(<ActionMorph label="Create" actions={actions} onSubmit={onSubmit} />);

    const trigger = screen.getByRole("button", { name: "Create" });
    await user.click(trigger);
    expect(screen.getByRole("menu", { name: "Create" })).toBeInTheDocument();
    const first = screen.getByRole("menuitem", { name: /New task/ });
    await waitFor(() => expect(first).toHaveFocus());

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: /New note/ })).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: "Create" })).toHaveFocus());

    await user.click(screen.getByRole("button", { name: "Create" }));
    await user.click(screen.getByRole("menuitem", { name: /New task/ }));
    const field = screen.getByLabelText(/Task/);
    await user.type(field, "Plan launch");
    await user.click(screen.getByRole("button", { name: "New task" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        actionId: "task",
        values: { title: "Plan launch", due: "Today" },
      }),
    );
    expect(screen.getByRole("button", { name: /Create done/ })).toBeInTheDocument();
  });

  it("renders without motion and keeps the trigger accessible", () => {
    setReducedMotion(true);
    render(<ActionMorph actions={actions} />);
    expect(screen.getByRole("button", { name: "New" })).toHaveAttribute("aria-haspopup", "menu");
  });
});

describe("celebrate button", () => {
  it("runs an async action, announces pending, and lands on success", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    let resolveAction: (() => void) | undefined;
    const onAction = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );
    render(
      <CelebrateButton onAction={onAction} pendingLabel="Publishing" successLabel="Published">
        Publish site
      </CelebrateButton>,
    );

    const button = screen.getByRole("button", { name: "Publish site" });
    await user.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Publishing" })).toBeInTheDocument();

    resolveAction?.();
    await waitFor(() => expect(screen.getByRole("button", { name: "Published" })).toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent("Published");
  });

  it("runs from the keyboard and refuses a second press while pending", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    let resolveAction: (() => void) | undefined;
    const onAction = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );
    render(<CelebrateButton onAction={onAction}>Send invoice</CelebrateButton>);

    const button = screen.getByRole("button", { name: "Send invoice" });
    button.focus();
    await user.keyboard("{Enter}");
    expect(onAction).toHaveBeenCalledTimes(1);
    await user.keyboard("{Enter}");
    expect(onAction).toHaveBeenCalledTimes(1);
    resolveAction?.();
  });
});

describe("booking pill", () => {
  it("walks party, date, time, and ticket with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <BookingPill
        venue="Olea"
        venueDetail="12 Harbour Street"
        startDate="2026-01-02"
        days={7}
        times={["18:00", "18:30", "19:00"]}
        preferredTime="18:30"
        hourCycle={24}
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Book a table at Olea" }));
    expect(screen.getByText("guests").parentElement).toHaveTextContent(/2\s*guests/);
    await user.click(screen.getByRole("button", { name: "More guests" }));
    expect(screen.getByText("guests").parentElement).toHaveTextContent(/3\s*guests/);
    await user.click(screen.getByRole("button", { name: "Next, choose a date" }));

    const slider = screen.getByRole("slider", { name: /Choose a date/ });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(slider).toHaveAttribute("aria-valuenow", "1");
    await user.keyboard("{Enter}");

    const times = screen.getByRole("radiogroup", { name: "Available times" });
    expect(times).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "18:30" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("button", { name: "Review booking" }));

    expect(screen.getByText("12 Harbour Street")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));
    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith({
        date: "2026-01-03",
        time: "18:30",
        partySize: 3,
      }),
    );
    expect(screen.getByRole("button", { name: /Booked at Olea/ })).toBeInTheDocument();
  });

  it("renders the resting pill in reduced motion", () => {
    setReducedMotion(true);
    render(<BookingPill venue="Olea" startDate="2026-01-02" />);
    expect(screen.getByRole("button", { name: "Book a table at Olea" })).toBeInTheDocument();
  });
});

describe("special batch accessibility", () => {
  it("has no axe violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <ActionMorph label="Create" actions={actions} />
        <CelebrateButton onAction={() => undefined}>Publish site</CelebrateButton>
        <BookingPill
          venue="Olea"
          venueDetail="12 Harbour Street"
          startDate="2026-01-02"
          times={["18:00", "18:30"]}
        />
      </div>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
