/**
 * SlopeChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { SlopeChart } from "../../registry/uiora/slope-chart/slope-chart";
import type { SlopeItem } from "../../registry/uiora/slope-chart/slope-chart";

const slopeChannels = [
  { key: "email", label: "Email" },
  { key: "search", label: "Organic search" },
  { key: "direct", label: "Direct" },
  { key: "referral", label: "Referral" },
  { key: "paid-search", label: "Paid search" },
  { key: "social", label: "Paid social" },
];

const slopeRates = {
  na: {
    email: [3.1, 4.6],
    search: [3.4, 3.6],
    direct: [3.9, 3.7],
    referral: [2.6, 3.2],
    "paid-search": [2.8, 2.5],
    social: [1.9, 1.3],
  },
  eu: {
    email: [2.7, 4.1],
    search: [3, 3.3],
    direct: [3.5, 3.4],
    referral: [2.9, 2.8],
    "paid-search": [2.2, 2.4],
    social: [1.6, 1.1],
  },
  apac: {
    email: [2.2, 3.4],
    search: [2.5, 2.4],
    direct: [3.1, 3.3],
    referral: [1.8, 2.6],
    "paid-search": [2.6, 2.1],
    social: [2.3, 1.7],
  },
};

const slopeRegionOptions = [
  { value: "na", label: "Americas" },
  { value: "eu", label: "Europe" },
  { value: "apac", label: "Asia Pacific" },
];

const slopeData = (region: keyof typeof slopeRates): SlopeItem[] =>
  slopeChannels.map((channel) => ({
    ...channel,
    start: slopeRates[region][channel.key as keyof (typeof slopeRates)["na"]][0],
    end: slopeRates[region][channel.key as keyof (typeof slopeRates)["na"]][1],
  }));

const slopeNumbers = {
  na: slopeData("na"),
  eu: slopeData("eu"),
  apac: slopeData("apac"),
};

export function ConversionByChannel() {
  const labelId = React.useId();
  const [region, setRegion] = React.useState<keyof typeof slopeRates>("na");
  const regionLabel = slopeRegionOptions.find(
    (option) => option.value === region,
  )?.label;

  return (
    <section className="s-demo-card s-demo-card-slope" aria-labelledby={labelId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Conversion by channel
          </h3>
          <p className="s-demo-meta">Q1 to Q2 2026</p>
        </div>
        <SegmentedControl
          label="Region"
          options={slopeRegionOptions}
          value={region}
          onValueChange={(next) =>
            setRegion(next as keyof typeof slopeRates)
          }
        />
      </div>
      <SlopeChart
        data={slopeNumbers[region]}
        label={`Conversion rate by channel, ${regionLabel}`}
        startLabel="Q1"
        endLabel="Q2"
        highlightKey="email"
        formatValue={(value) => `${value.toFixed(1)}%`}
        formatChange={(value) =>
          `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(1)} pts`
        }
      />
    </section>
  );
}
