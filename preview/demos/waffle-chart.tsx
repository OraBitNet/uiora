/**
 * WaffleChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { WaffleChart } from "../../registry/uiora/waffle-chart/waffle-chart";
import type { WaffleCategory } from "../../registry/uiora/waffle-chart/waffle-chart";

const waffleCategories: Array<Omit<WaffleCategory, "value">> = [
  { key: "wind-solar", label: "Wind and solar" },
  { key: "hydro", label: "Hydro" },
  { key: "nuclear", label: "Nuclear" },
  { key: "gas", label: "Gas" },
  { key: "coal", label: "Coal" },
  { key: "other", label: "Other" },
];

const waffleSources = {
  de: { total: 507, shares: [43, 4, 1, 15, 26, 11] },
  fr: { total: 494, shares: [14, 12, 65, 6, 0.5, 2.5] },
  uk: { total: 285, shares: [34, 2, 14, 35, 1, 14] },
  us: { total: 4178, shares: [14.5, 6, 18.5, 43, 16, 2] },
};

const waffleCountryNames = {
  de: "Germany",
  fr: "France",
  uk: "United Kingdom",
  us: "United States",
};

const waffleCountryOptions = [
  { value: "de", label: "DE" },
  { value: "fr", label: "FR" },
  { value: "uk", label: "UK" },
  { value: "us", label: "US" },
];

const waffleData = (country: keyof typeof waffleSources): WaffleCategory[] =>
  waffleCategories.map((category, index) => ({
    ...category,
    value:
      Math.round(
        waffleSources[country].total *
          waffleSources[country].shares[index],
      ) / 100,
  }));

const waffleNumbers = {
  de: waffleData("de"),
  fr: waffleData("fr"),
  uk: waffleData("uk"),
  us: waffleData("us"),
};

const waffleFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function ElectricityGeneration() {
  const labelId = React.useId();
  const [country, setCountry] = React.useState<keyof typeof waffleSources>(
    "de",
  );
  const countryName = waffleCountryNames[country];

  return (
    <section
      className="s-demo-card s-demo-card-waffle"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top s-demo-top-start">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Electricity generation, 2023
          </h3>
          <p className="s-demo-meta">
            {countryName}, {waffleFormat.format(waffleSources[country].total)}{" "}
            TWh
          </p>
        </div>
        <SegmentedControl
          label="Country"
          options={waffleCountryOptions}
          value={country}
          onValueChange={(next) =>
            setCountry(next as keyof typeof waffleSources)
          }
        />
      </div>
      <WaffleChart
        data={waffleNumbers[country]}
        label={`Electricity generation by source, ${countryName}, 2023`}
        unit="TWh"
        formatValue={waffleFormat.format}
      />
    </section>
  );
}
