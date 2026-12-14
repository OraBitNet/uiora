/**
 * Ridgeline 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Ridgeline } from "../../registry/uiora/ridgeline/ridgeline";
import type { RidgelineSeries } from "../../registry/uiora/ridgeline/ridgeline";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const ridgeMonths = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const ridgeDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const ridgeCities = {
  zurich: {
    name: "Zurich",
    mean: [3.4, 5.6, 10.5, 14.6, 18.8, 22.4, 24.4, 23.9, 19.6, 14.3, 8.2, 4.2],
    sd: [3.5, 4, 4.2, 4.2, 4, 3.8, 3.5, 3.5, 3.5, 3.5, 3.5, 3.2],
    snaps: [] as number[],
  },
  lisbon: {
    name: "Lisbon",
    mean: [
      14.8, 16.2, 18.4, 19.9, 22.4, 26.1, 28.3, 28.7, 26.9, 22.9, 18.3, 15.4,
    ],
    sd: [1.8, 2, 2.4, 2.7, 3, 3.3, 3.2, 3, 2.8, 2.4, 2, 1.8],
    snaps: [] as number[],
  },
  denver: {
    name: "Denver",
    mean: [
      7.4, 7.9, 12.3, 15.8, 21.3, 27.9, 31.4, 29.9, 25.5, 18.4, 11.4, 6.6,
    ],
    sd: [4.5, 5, 6, 5.5, 4.5, 4, 2.8, 3, 4.5, 5.5, 5, 4.5],
    snaps: [0, 1, 10, 11],
  },
};

function ridgeRandom(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

function buildRidge(city: keyof typeof ridgeCities, seed: number) {
  const random = ridgeRandom(seed);
  const { mean, sd, snaps } = ridgeCities[city];
  const gaussian = () =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

  return ridgeMonths.map((month, index) => ({
    id: month.toLowerCase(),
    label: month,
    values: Array.from({ length: ridgeDays[index] }, () =>
      Math.round(
        (snaps.includes(index) && random() < 0.3
          ? mean[index] - 7 + 3 * gaussian()
          : mean[index] +
            2.5 * Number(snaps.includes(index)) +
            gaussian() * sd[index]) * 10,
      ) / 10,
    ),
  }));
}

const ridgeNumbers: Record<keyof typeof ridgeCities, RidgelineSeries[]> = {
  zurich: buildRidge("zurich", 11),
  lisbon: buildRidge("lisbon", 23),
  denver: buildRidge("denver", 37),
};

const ridgeCityOptions = Object.keys(ridgeCities).map((key) => ({
  value: key,
  label: ridgeCities[key as keyof typeof ridgeCities].name,
}));

export function DailyHighs() {
  const labelId = React.useId();
  const [city, setCity] = React.useState<keyof typeof ridgeCities>("zurich");
  const name = ridgeCities[city].name;

  return (
    <section
      className="s-demo-card s-demo-card-ridgeline"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Daily highs
          </h3>
          <p className="s-demo-meta">{name}, 2025</p>
        </div>
        <SegmentedControl
          label="City"
          options={ridgeCityOptions}
          value={city}
          onValueChange={(next) =>
            setCity(next as keyof typeof ridgeCities)
          }
        />
      </div>
      <Ridgeline
        series={ridgeNumbers[city]}
        label={`Daily high temperatures in ${name}, 2025`}
        unit="°"
        domain={[-10, 40]}
      />
    </section>
  );
}
