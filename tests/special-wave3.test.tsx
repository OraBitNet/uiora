import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { ActivityRings } from "../registry/uiora/activity-rings/activity-rings";
import { BranchGraph } from "../registry/uiora/branch-graph/branch-graph";
import { ChargeSession } from "../registry/uiora/charge-session/charge-session";
import { DataFlow } from "../registry/uiora/data-flow/data-flow";
import { setReducedMotion } from "./test-utils";

const ringMetrics = [
  { id: "move", label: "Move", unit: "kcal", goal: 520 },
  { id: "exercise", label: "Exercise", unit: "min", goal: 30 },
  { id: "stand", label: "Stand", unit: "hr", goal: 10 },
];

const ringDays = [
  {
    id: "mon",
    label: "Monday, March 16",
    short: "Mon",
    values: { move: 380, exercise: 22, stand: 8 },
  },
  {
    id: "tue",
    label: "Tuesday, March 17",
    short: "Tue",
    values: { move: 540, exercise: 36, stand: 11 },
  },
  {
    id: "wed",
    label: "Wednesday, March 18",
    short: "Wed",
    values: { move: 610, exercise: 48, stand: 12 },
  },
];

const graphCommits = [
  {
    id: "s3",
    hash: "b81f2e0",
    message: "Rank results by recency",
    branch: "feat/search",
    parents: ["s2"],
    author: "Ada Park",
    time: "1 hour ago",
  },
  {
    id: "s2",
    hash: "e27d4b3",
    message: "Index docs on publish",
    branch: "feat/search",
    parents: ["m1"],
    author: "Ada Park",
    time: "Yesterday",
  },
  {
    id: "m2",
    hash: "4a0c9d1",
    message: "Upgrade the docs runtime",
    branch: "main",
    parents: ["m1"],
    author: "Rae Ortiz",
    time: "3 hours ago",
  },
  {
    id: "m1",
    hash: "93c5a07",
    message: "Launch the docs site",
    branch: "main",
    parents: [],
    author: "Rae Ortiz",
    time: "2 days ago",
  },
];

const graphBranches = [{ name: "main" }, { name: "feat/search" }];

const flowSources = [
  { label: "App", meta: "Web and iOS" },
  { label: "Database", meta: "Order store" },
  { label: "Events", meta: "Webhooks" },
];

const flowDestinations = [
  { label: "Warehouse", meta: "Every record" },
  { label: "Dashboard", meta: "Live metrics" },
  { label: "Alerts", meta: "On-call" },
];

describe("activity rings", () => {
  it("renders the ring summary and steps the week picker with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onDayChange = vi.fn();
    const onRingClose = vi.fn();
    render(
      <ActivityRings
        metrics={ringMetrics}
        days={ringDays}
        defaultDay="mon"
        label="Maya's activity"
        onDayChange={onDayChange}
        onRingClose={onRingClose}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Maya's activity" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Move, 380 of 520 kcal, 73 percent/ }),
    ).toBeInTheDocument();
    const monday = screen.getByRole("radio", { name: /Monday/ });
    expect(monday).toHaveAttribute("aria-checked", "true");

    monday.focus();
    await user.keyboard("{ArrowRight}");
    expect(onDayChange).toHaveBeenLastCalledWith("tue");
    expect(screen.getByRole("radio", { name: /Tuesday/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(onRingClose).toHaveBeenCalledWith("move", "tue");
  });

  it("isolates a goal from the legend", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onFocusedChange = vi.fn();
    render(
      <ActivityRings
        metrics={ringMetrics}
        days={ringDays}
        defaultDay="tue"
        label="Maya's activity"
        onFocusedChange={onFocusedChange}
      />,
    );

    const move = screen.getByRole("button", {
      name: /Move, 540 of 520 kcal, 104 percent/,
    });
    await user.click(move);
    expect(onFocusedChange).toHaveBeenLastCalledWith("move");
    expect(move).toHaveAttribute("aria-pressed", "true");
  });
});

describe("branch graph", () => {
  it("moves through strategies and commit options with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onStrategyChange = vi.fn();
    render(
      <BranchGraph
        commits={graphCommits}
        branches={graphBranches}
        pullRequest={{
          number: 1207,
          title: "Instant search",
          branch: "feat/search",
        }}
        autoplay={false}
        onStrategyChange={onStrategyChange}
      />,
    );

    const group = screen.getByRole("radiogroup", { name: "Merge strategy" });
    const open = within(group).getByRole("radio", { name: "Before" });
    expect(open).toHaveAttribute("aria-checked", "true");
    open.focus();
    await user.keyboard("{ArrowRight}");
    expect(onStrategyChange).toHaveBeenLastCalledWith("merge");
    expect(
      within(group).getByRole("radio", { name: "Merge" }),
    ).toHaveAttribute("aria-checked", "true");

    const list = screen.getByRole("listbox", { name: "Commits" });
    list.focus();
    const options = within(list).getAllByRole("option");
    expect(options).toHaveLength(graphCommits.length + 1);
    expect(
      options.some((option) => option.id === list.getAttribute("aria-activedescendant")),
    ).toBe(true);
    expect(options[0]).toHaveTextContent(/Merge pull request #1207/);
    fireEvent.keyDown(list, { key: "End" });
    expect(list.getAttribute("aria-activedescendant")).toBe(options.at(-1)?.id);
  });

  it("collapses the branch into one commit for squash", () => {
    setReducedMotion(true);
    render(
      <BranchGraph
        commits={graphCommits}
        branches={graphBranches}
        pullRequest={{
          number: 1207,
          title: "Instant search",
          branch: "feat/search",
        }}
        defaultStrategy="squash"
        autoplay={false}
      />,
    );

    const list = screen.getByRole("listbox", { name: "Commits" });
    expect(within(list).getAllByRole("option")).toHaveLength(3);
    expect(
      within(list).getByRole("option", { name: /Instant search/ }),
    ).toBeInTheDocument();
  });

  it("shows commit stats in the hover card", async () => {
    setReducedMotion(true);
    render(
      <BranchGraph
        commits={graphCommits.map((commit, index) =>
          index === 0
            ? { ...commit, additions: 184, deletions: 32, files: 6 }
            : commit,
        )}
        branches={graphBranches}
        pullRequest={{
          number: 1207,
          title: "Instant search",
          branch: "feat/search",
        }}
        autoplay={false}
      />,
    );

    const [firstOption] = screen.getAllByRole("option");
    expect(firstOption).toBeDefined();
    if (firstOption) fireEvent.pointerEnter(firstOption);
    expect(screen.getByText("+184")).toBeInTheDocument();
    expect(screen.getByText("−32")).toBeInTheDocument();
    expect(screen.getByText("6 files")).toBeInTheDocument();
  });
});

describe("data flow", () => {
  it("describes the whole pipeline as one image with no tab stops", () => {
    setReducedMotion(true);
    const { container } = render(
      <DataFlow
        sources={flowSources}
        destinations={flowDestinations}
        core={{ label: "Transform", countLabel: "records processed" }}
        caption="Records are routed to every destination."
      />,
    );

    expect(
      screen.getByRole("img", {
        name: /Data flows from App, Database, Events through Transform to Warehouse, Dashboard, Alerts/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Records are routed to every destination."),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(0);
  });

  it("renders an empty state when a side has no nodes", () => {
    setReducedMotion(true);
    render(
      <DataFlow
        sources={[]}
        destinations={flowDestinations}
        label="Empty pipeline"
      />,
    );
    expect(screen.getByText("No pipeline to display")).toBeInTheDocument();
  });
});

describe("charge session", () => {
  it("exposes a named limit slider and pauses the session", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onLimitChange = vi.fn();
    const onStateChange = vi.fn();
    render(
      <ChargeSession
        title="Charging session"
        location="North yard"
        startCharge={18}
        defaultLimit={80}
        onLimitChange={onLimitChange}
        onStateChange={onStateChange}
      />,
    );

    expect(
      screen.getByRole("group", { name: "Charging session" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Charging session" }),
    ).toBeInTheDocument();
    const slider = screen.getByRole("slider", { name: "Charge limit" });
    expect(slider).toHaveAttribute("aria-valuemin", "50");
    expect(slider).toHaveAttribute("aria-valuemax", "100");
    expect(slider).toHaveAttribute("aria-valuenow", "80");
    expect(slider.getAttribute("aria-valuetext")).toMatch(/Charge limit 80%/);

    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(onLimitChange).toHaveBeenLastCalledWith(81);
    expect(slider).toHaveAttribute("aria-valuenow", "81");

    await user.click(screen.getByRole("button", { name: "Stop charging" }));
    expect(onStateChange).toHaveBeenLastCalledWith("paused");
    expect(
      screen.getByRole("button", { name: "Resume charging" }),
    ).toBeInTheDocument();
  });
});

describe("special wave 3 accessibility", () => {
  it("has no axe violations across the four components", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <ActivityRings
          metrics={ringMetrics}
          days={ringDays}
          defaultDay="wed"
          label="Maya's activity"
        />
        <BranchGraph
          commits={graphCommits}
          branches={graphBranches}
          pullRequest={{
            number: 1207,
            title: "Instant search",
            branch: "feat/search",
          }}
          autoplay={false}
        />
        <DataFlow
          sources={flowSources}
          destinations={flowDestinations}
          core={{ label: "Transform" }}
          caption="Records are routed to every destination."
        />
        <ChargeSession title="Charging session" location="North yard" />
      </div>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
