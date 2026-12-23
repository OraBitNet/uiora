import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { Beeswarm } from "../registry/uiora/beeswarm/beeswarm";
import { ChordDiagram } from "../registry/uiora/chord-diagram/chord-diagram";
import { FunnelChart } from "../registry/uiora/funnel-chart/funnel-chart";
import { RaceBarChart } from "../registry/uiora/race-bar-chart/race-bar-chart";
import { RadarChart } from "../registry/uiora/radar-chart/radar-chart";
import { RealtimeStream } from "../registry/uiora/realtime-stream/realtime-stream";
import { SankeyFlow } from "../registry/uiora/sankey-flow/sankey-flow";
import { Sunburst } from "../registry/uiora/sunburst/sunburst";
import { setReducedMotion } from "./test-utils";

const beeItems = [
  {
    id: "alpha",
    label: "Alpha",
    category: "core",
    values: { score: 10 },
  },
  {
    id: "beta",
    label: "Beta",
    category: "core",
    values: { score: 24 },
  },
  {
    id: "gamma",
    label: "Gamma",
    category: "growth",
    values: { score: 42 },
  },
];

const beeMetrics = [{ key: "score", label: "Score" }];
const beeCategories = [
  { key: "core", label: "Core" },
  { key: "growth", label: "Growth" },
];

describe("beeswarm", () => {
  it("moves through sorted items with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <Beeswarm
        data={beeItems}
        metrics={beeMetrics}
        metric="score"
        categories={beeCategories}
        label="Scores"
      />,
    );
    const plot = screen.getByRole("application", { name: /Scores/ });

    plot.focus();
    fireEvent.focus(plot);
    expect(within(plot).getByText("Alpha")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(within(plot).getByText("Beta")).toBeInTheDocument();
    await user.keyboard("{End}");
    expect(within(plot).getByText("Gamma")).toBeInTheDocument();
    await user.keyboard("{Home}");
    expect(within(plot).getByText("Alpha")).toBeInTheDocument();
  });

  it("summarizes the default brush and restores only visible items on Escape", () => {
    setReducedMotion(true);
    const summarize = vi.fn(() => "Summary");
    const onBrushChange = vi.fn();
    render(
      <Beeswarm
        data={beeItems}
        metrics={beeMetrics}
        metric="score"
        categories={beeCategories}
        label="Scores"
        defaultHiddenCategories={["growth"]}
        defaultBrush={[24, 42]}
        summarize={summarize}
        onBrushChange={onBrushChange}
      />,
    );

    expect(summarize).toHaveBeenLastCalledWith([beeItems[1]], true);
    fireEvent.keyDown(screen.getByRole("application"), { key: "Escape" });
    const visible = [beeItems[0], beeItems[1]];
    expect(onBrushChange).toHaveBeenCalledWith(null, visible);
    expect(summarize).toHaveBeenLastCalledWith(visible, false);
  });

  it("keeps category visibility controlled and reports changes", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onHiddenCategoriesChange = vi.fn();
    render(
      <Beeswarm
        data={beeItems}
        metrics={beeMetrics}
        metric="score"
        categories={beeCategories}
        label="Scores"
        hiddenCategories={["core"]}
        onHiddenCategoriesChange={onHiddenCategoriesChange}
      />,
    );

    expect(screen.queryByText("Nothing to show")).not.toBeInTheDocument();
    expect(document.querySelectorAll("[data-bee-id]")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /Growth/ }));
    expect(onHiddenCategoriesChange).toHaveBeenCalledWith(["core", "growth"]);
  });

  it("shows its empty state and removes the plot from the tab order", () => {
    setReducedMotion(true);
    render(
      <Beeswarm
        data={[]}
        metrics={beeMetrics}
        metric="score"
        categories={beeCategories}
        label="Scores"
      />,
    );

    expect(screen.getByText("Nothing to show")).toBeInTheDocument();
    expect(screen.getByRole("application", { name: /Scores/ })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });
});

const chordGroups = [
  { id: "alpha", label: "Alpha" },
  { id: "beta", label: "Beta" },
  { id: "gamma", label: "Gamma" },
];
const chordMatrix = [
  [0, 10, 5],
  [8, 0, 4],
  [2, 3, 0],
];

describe("chord diagram", () => {
  it("steps through groups with arrow keys", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <ChordDiagram
        groups={chordGroups}
        matrix={chordMatrix}
        label="Handoffs"
        defaultActive="alpha"
      />,
    );
    const plot = screen.getByRole("slider", {
      name: /Handoffs, explore groups/,
    });

    plot.focus();
    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Alpha: sends 15, receives 10",
    );
    await user.keyboard("{ArrowRight}");
    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Beta: sends 12, receives 13",
    );
  });

  it("respects a controlled active group", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    render(
      <ChordDiagram
        groups={chordGroups}
        matrix={chordMatrix}
        label="Handoffs"
        active="beta"
        onActiveChange={onActiveChange}
      />,
    );
    const plot = screen.getByRole("slider", {
      name: /Handoffs, explore groups/,
    });

    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Beta: sends 12, receives 13",
    );
    plot.focus();
    await user.keyboard("{End}");
    expect(onActiveChange).toHaveBeenCalledWith("gamma");
    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Beta: sends 12, receives 13",
    );
  });

  it("renders an empty state for a zero matrix", () => {
    setReducedMotion(true);
    render(
      <ChordDiagram
        groups={chordGroups}
        matrix={[
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ]}
        label="Handoffs"
      />,
    );
    expect(screen.getByText("No flows yet")).toBeInTheDocument();
  });
});

const funnelStages = [
  { key: "visited", label: "Visited", value: 1000 },
  { key: "signup", label: "Signed up", value: 420 },
  { key: "paid", label: "Paid", value: 180 },
];

describe("funnel chart", () => {
  it("moves focus between stages and reports active changes", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    render(
      <FunnelChart
        stages={funnelStages}
        label="Checkout"
        onActiveChange={onActiveChange}
      />,
    );
    const plot = screen.getByRole("slider", {
      name: /Checkout, explore steps/,
    });

    plot.focus();
    fireEvent.focus(plot);
    expect(plot).toHaveAttribute("aria-valuetext", "Visited: 1,000");
    await user.keyboard("{ArrowRight}");
    expect(plot).toHaveAttribute("aria-valuetext", "Signed up: 420");
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
  });

  it("honours a controlled active stage", () => {
    setReducedMotion(true);
    render(
      <FunnelChart
        stages={funnelStages}
        label="Checkout"
        activeIndex={2}
      />,
    );
    expect(
      screen.getByRole("slider", { name: /Checkout, explore steps/ }),
    ).toHaveAttribute("aria-valuetext", "Paid: 180");
  });

  it("renders an empty state", () => {
    setReducedMotion(true);
    render(<FunnelChart stages={[]} label="Checkout" />);
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});

const raceItems = [
  { id: "north", label: "North" },
  { id: "south", label: "South" },
];
const raceFrames = [
  { period: "Jan", values: { north: 40, south: 30 } },
  { period: "Feb", values: { north: 55, south: 62 } },
];

describe("race bar chart", () => {
  it("supports controlled frame and playback state", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onFrameChange = vi.fn();
    const onPlayingChange = vi.fn();
    render(
      <RaceBarChart
        items={raceItems}
        frames={raceFrames}
        label="Rankings"
        frame={1}
        onFrameChange={onFrameChange}
        playing={false}
        onPlayingChange={onPlayingChange}
        autoPlay={false}
      />,
    );
    const timeline = screen.getByRole("slider", { name: /Rankings period/ });

    expect(timeline).toHaveValue("1");
    expect(timeline).toHaveAttribute("aria-valuetext", "Feb");
    fireEvent.change(timeline, { target: { value: "0" } });
    expect(onFrameChange).toHaveBeenCalledWith(0);
    expect(timeline).toHaveValue("1");

    await user.click(screen.getByRole("button", { name: "Play ranking" }));
    expect(onPlayingChange).toHaveBeenCalledWith(true);
  });

  it("renders an empty state when no frames exist", () => {
    setReducedMotion(true);
    render(
      <RaceBarChart items={raceItems} frames={[]} label="Rankings" />,
    );
    expect(screen.getByText("No ranking data")).toBeInTheDocument();
  });
});

const radarAxes = [
  { key: "cost", label: "Cost" },
  { key: "climate", label: "Climate" },
  { key: "food", label: "Food" },
];
const radarSeries = [
  {
    key: "lisbon",
    label: "Lisbon",
    values: { cost: 80, climate: 92, food: 88 },
  },
  {
    key: "berlin",
    label: "Berlin",
    values: { cost: 60, climate: 72, food: 83 },
  },
];

describe("radar chart", () => {
  it("steps across axes and respects a controlled axis", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <RadarChart
        axes={radarAxes}
        series={radarSeries}
        label="Cities"
        activeAxis="food"
      />,
    );
    const plot = screen.getByRole("slider", {
      name: /Cities, explore axes/,
    });

    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Food: Lisbon 88, Berlin 83",
    );
    await user.keyboard("{ArrowRight}");
    expect(plot).toHaveAttribute(
      "aria-valuetext",
      "Food: Lisbon 88, Berlin 83",
    );
  });

  it("renders an empty state when fewer than three axes exist", () => {
    setReducedMotion(true);
    render(
      <RadarChart
        axes={radarAxes.slice(0, 2)}
        series={radarSeries}
        label="Cities"
      />,
    );
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});

const streamPoints = [
  { t: 0, value: 120 },
  { t: 1000, value: 128 },
  { t: 2000, value: 132, anomaly: true },
];

describe("realtime stream", () => {
  it("toggles pause state in uncontrolled and controlled modes", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onPausedChange = vi.fn();
    const { rerender } = render(
      <RealtimeStream
        points={streamPoints}
        label="Latency"
        paused={false}
        onPausedChange={onPausedChange}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Pause live stream" }),
    );
    expect(onPausedChange).toHaveBeenCalledWith(true);
    expect(
      screen.getByRole("button", { name: "Pause live stream" }),
    ).toBeInTheDocument();

    rerender(<RealtimeStream points={streamPoints} label="Latency" />);
    const plot = screen.getByRole("application", { name: /Latency, live window/ });
    plot.focus();
    await user.keyboard(" ");
    expect(
      screen.getByRole("button", { name: "Resume live stream" }),
    ).toBeInTheDocument();
  });

  it("renders an empty state", () => {
    setReducedMotion(true);
    render(<RealtimeStream points={[]} label="Latency" />);
    expect(screen.getByText("Waiting for readings")).toBeInTheDocument();
  });
});

const sankeyNodes = [
  { id: "start", label: "Start" },
  { id: "middle", label: "Middle" },
  { id: "end", label: "End" },
];
const sankeyLinks = [
  { source: "start", target: "middle", value: 100 },
  { source: "middle", target: "end", value: 80 },
];

describe("sankey flow", () => {
  it("navigates nodes with the keyboard and reports controlled particles", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onParticlesChange = vi.fn();
    render(
      <SankeyFlow
        nodes={sankeyNodes}
        links={sankeyLinks}
        label="Journey"
        particles={false}
        onParticlesChange={onParticlesChange}
        totalLabel="all visitors"
      />,
    );
    const plot = screen.getByRole("application", { name: /Journey/ });

    plot.focus();
    expect(screen.getByText(/of all visitors/)).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Middle", { selector: "strong" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Flow/ }));
    expect(onParticlesChange).toHaveBeenCalledWith(true);
  });

  it("renders an empty state", () => {
    setReducedMotion(true);
    render(
      <SankeyFlow
        nodes={sankeyNodes}
        links={[]}
        label="Journey"
      />,
    );
    expect(screen.getByText("No flows yet")).toBeInTheDocument();
  });
});

const cloudSpend = {
  id: "cloud",
  label: "Cloud spend",
  children: [
    {
      id: "compute",
      label: "Compute",
      children: [
        { id: "instances", label: "Instances", value: 1200 },
        { id: "functions", label: "Functions", value: 400 },
      ],
    },
    {
      id: "storage",
      label: "Storage",
      children: [
        { id: "object", label: "Object storage", value: 800 },
        { id: "archive", label: "Archives", value: 200 },
      ],
    },
  ],
};

describe("sunburst", () => {
  it("drills into a branch and respects a controlled focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <Sunburst data={cloudSpend} label="Cloud spend" defaultFocus="cloud" />,
    );
    const plot = screen.getByRole("application", {
      name: /Cloud spend, explore levels/,
    });

    plot.focus();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("button", { name: "Back to Cloud spend" }),
    ).toBeInTheDocument();
  });

  it("shows a controlled branch in the centre", () => {
    setReducedMotion(true);
    render(
      <Sunburst data={cloudSpend} label="Cloud spend" focus="storage" />,
    );
    expect(
      screen.getByRole("button", { name: "Back to Cloud spend" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Storage", { selector: "span" })).toBeInTheDocument();
  });

  it("renders an empty state for a zero-value root", () => {
    setReducedMotion(true);
    render(
      <Sunburst
        data={{ id: "empty", label: "Cloud spend", value: 0 }}
        label="Cloud spend"
      />,
    );
    expect(screen.getByText("No data yet")).toBeInTheDocument();
  });
});

describe("chart accessibility", () => {
  it("has no axe violations across the chart batch", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <Beeswarm
          data={beeItems}
          metrics={beeMetrics}
          metric="score"
          categories={beeCategories}
          label="Scores"
        />
        <ChordDiagram
          groups={chordGroups}
          matrix={chordMatrix}
          label="Handoffs"
        />
        <FunnelChart stages={funnelStages} label="Checkout" />
        <RaceBarChart
          items={raceItems}
          frames={raceFrames}
          label="Rankings"
          autoPlay={false}
        />
        <RadarChart
          axes={radarAxes}
          series={radarSeries}
          label="Cities"
        />
        <RealtimeStream points={streamPoints} label="Latency" />
        <SankeyFlow
          nodes={sankeyNodes}
          links={sankeyLinks}
          label="Journey"
        />
        <Sunburst data={cloudSpend} label="Cloud spend" />
      </div>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
