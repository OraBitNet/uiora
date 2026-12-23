/**
 * FunnelChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { FunnelChart } from "../../registry/uiora/funnel-chart/funnel-chart";
import type {
  FunnelSegment,
  FunnelStage,
  FunnelView,
} from "../../registry/uiora/funnel-chart/funnel-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const segments: FunnelSegment[] = [
  { key: "mobile", label: "Mobile" },
  { key: "desktop", label: "Desktop" },
];

const stages: FunnelStage[] = [
  { key: "visited", label: "Visited store", values: { mobile: 11230, desktop: 7190 } },
  { key: "product", label: "Viewed product", values: { mobile: 6120, desktop: 3740 } },
  { key: "cart", label: "Added to cart", values: { mobile: 3850, desktop: 2390 } },
  { key: "checkout", label: "Started checkout", values: { mobile: 2480, desktop: 1640 } },
  { key: "purchased", label: "Purchased", values: { mobile: 1640, desktop: 1140 } },
];

const audienceOptions = [
  { value: "all", label: "All" },
  { value: "mobile", label: "Mobile" },
  { value: "desktop", label: "Desktop" },
];

const number = new Intl.NumberFormat("en-US");

export function CheckoutFunnel() {
  const titleId = React.useId();
  const [audience, setAudience] = React.useState("all");
  const [flow, setFlow] = React.useState(true);
  const view: FunnelView = audience === "all" ? "split" : audience;
  const visited = stages[0]?.values ?? {};
  const purchased = stages.at(-1)?.values ?? {};
  const totalVisited = Object.values(visited).reduce((sum, value) => sum + value, 0);
  const totalPurchased = Object.values(purchased).reduce((sum, value) => sum + value, 0);
  const conversion = (totalPurchased / totalVisited) * 100;

  return (
    <section className="s-demo-card s-demo-card-funnel" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">Checkout funnel</h3>
          <p className="s-demo-meta">
            {number.format(totalPurchased)} purchases · {conversion.toFixed(1)}% conversion
          </p>
        </div>
        <div className="s-demo-controls s-demo-controls-tight">
          <SegmentedControl
            label="Audience"
            options={audienceOptions}
            value={audience}
            onValueChange={setAudience}
          />
          <div className="s-demo-seg">
            <button type="button" aria-pressed={flow} onClick={() => setFlow((value) => !value)}>
              <span>Flow</span>
            </button>
          </div>
        </div>
      </div>
      <FunnelChart
        stages={stages}
        segments={segments}
        label="Checkout funnel"
        unit="sessions"
        view={view}
        flow={flow}
        formatValue={(value) => number.format(value)}
      />
    </section>
  );
}
