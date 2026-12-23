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
import { Switch } from "../../registry/uiora/switch/switch";
import "./chart.demo.css";

const segments: FunnelSegment[] = [
  { key: "mobile", label: "Mobile" },
  { key: "desktop", label: "Desktop" },
];

const stages: FunnelStage[] = [
  { key: "visits", label: "Visits", values: { mobile: 68420, desktop: 31580 } },
  { key: "product", label: "Product views", values: { mobile: 39710, desktop: 21460 } },
  { key: "cart", label: "Cart", values: { mobile: 9140, desktop: 7280 } },
  { key: "checkout", label: "Checkout", values: { mobile: 4310, desktop: 4090 } },
  { key: "orders", label: "Orders", values: { mobile: 1540, desktop: 2050 } },
];

const audienceOptions = [
  { value: "total", label: "All" },
  ...segments.map(({ key, label }) => ({ value: key, label })),
];

export function CheckoutFunnel() {
  const titleId = React.useId();
  const [view, setView] = React.useState<FunnelView>("total");
  const [flow, setFlow] = React.useState(true);
  const split = view === "split";
  const count = (stage: FunnelStage) => view === "total" || split
    ? Object.values(stage.values ?? {}).reduce((sum, value) => sum + value, 0)
    : stage.values?.[view] ?? 0;
  const conversion = count(stages[stages.length - 1]) / count(stages[0]);

  return (
    <section className="uiora-example-card uiora-example-card-funnel" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <div className="uiora-example-heading">
          <h3 id={titleId} className="uiora-example-title">Checkout funnel</h3>
          <p className="uiora-example-meta">{(conversion * 100).toFixed(1)}% conversion</p>
        </div>
        <div className="uiora-example-controls">
          <SegmentedControl
            label="Audience"
            options={audienceOptions}
            value={split ? "total" : view}
            onValueChange={setView}
          />
          <div className="uiora-example-controls">
            <Switch label="Split" checked={split} onCheckedChange={(on) => setView(on ? "split" : "total")} />
            <Switch label="Flow" checked={flow} onCheckedChange={setFlow} />
          </div>
        </div>
      </div>
      <FunnelChart
        stages={stages}
        segments={segments}
        label="Checkout funnel, last 30 days"
        unit="sessions"
        view={view}
        flow={flow}
      />
    </section>
  );
}
