import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import {
  LiveVisitors,
  liveVisitorPoint,
  useLiveVisitorsSimulation,
  type LiveVisitorEvent,
  type LiveVisitorPing,
  type LivePage,
} from "../registry/uiora/live-visitors/live-visitors";
import { setReducedMotion } from "./test-utils";

const pages: LivePage[] = [
  { path: "/pricing", visitors: 31 },
  { path: "/", visitors: 48 },
];
const visitors: LiveVisitorPing[] = [
  { id: "a", lat: 52.52, lon: 13.4 },
  { id: "b", lat: 35.68, lon: 139.69, kind: "event" },
];
const events: LiveVisitorEvent[] = [
  { id: "one", label: "Signed up", city: "Berlin", country: "DE", at: 0 },
  { id: "two", label: "Upgraded to Pro", city: "Tokyo", country: "JP", at: -4_500 },
];

describe("LiveVisitors", () => {
  it("renders the detailed 600 by 216 dotted world map with aligned coordinates", async () => {
    setReducedMotion(true);
    const { container } = render(
      <LiveVisitors count={128} pages={pages} visitors={visitors} events={events} />,
    );
    const map = container.querySelector("svg[viewBox='0 0 600 216']");
    const land = map?.querySelector("path");
    expect(land?.getAttribute("d")?.match(/M/g)).toHaveLength(1100);
    expect(liveVisitorPoint(52.52, 13.4).x).toBeCloseTo(322.33, 1);
    expect(liveVisitorPoint(35.68, 139.69).x).toBeCloseTo(532.82, 1);
    expect(liveVisitorPoint(35.68, 139.69).y).toBeCloseTo(74.91, 1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("presents supplied data and pauses from the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(
      <LiveVisitors
        count={128}
        pages={pages}
        visitors={visitors}
        events={events}
      />,
    );

    expect(screen.getByText("128 people on the site now")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause live updates" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await user.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "Pause live updates" })).toHaveFocus();
    await user.keyboard(" ");

    expect(screen.getByRole("button", { name: "Resume live updates" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Paused")).toBeInTheDocument();
  });

  it("holds the last snapshot while controlled data keeps changing during a pause", () => {
    setReducedMotion(true);
    const { rerender } = render(
      <LiveVisitors
        count={10}
        paused
        pages={pages}
        events={events}
      />,
    );

    rerender(
      <LiveVisitors
        count={20}
        paused
        pages={pages}
        events={events}
      />,
    );

    expect(screen.getByText("10 people on the site now")).toBeInTheDocument();
    expect(screen.queryByText("20 people on the site now")).not.toBeInTheDocument();
  });

  it("advances the built-in simulation only while active", () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(
        ({ active }) => useLiveVisitorsSimulation({ active }),
        { initialProps: { active: true } },
      );
      const initialCount = result.current.count;
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(result.current.count).not.toBe(initialCount);

      const heldCount = result.current.count;
      rerender({ active: false });
      act(() => {
        vi.advanceTimersByTime(1200);
      });
      expect(result.current.count).toBe(heldCount);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps content while reconnecting and reports the state in words", async () => {
    setReducedMotion(true);
    const { container } = render(
      <LiveVisitors
        count={48}
        connection="reconnecting"
        pages={pages}
        visitors={visitors}
        events={events}
      />,
    );

    await waitFor(() => expect(screen.getByText("Reconnecting")).toBeInTheDocument());
    expect(screen.getByText("48 people on the site now")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
