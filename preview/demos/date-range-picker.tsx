/**
 * DateRangePicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { DateRangePicker } from "../../registry/uiora/date-range-picker/date-range-picker";
import type { DateRange } from "../../registry/uiora/date-range-picker/date-range-picker";

const shiftDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const reportPresets = [
  { label: "今天", range: (today: Date) => ({ start: today, end: today }) },
  {
    label: "最近 7 天",
    range: (today: Date) => ({ start: shiftDays(today, -6), end: today }),
  },
  {
    label: "最近 30 天",
    range: (today: Date) => ({ start: shiftDays(today, -29), end: today }),
  },
  {
    label: "本月",
    range: (today: Date) => ({
      start: new Date(today.getFullYear(), today.getMonth(), 1),
      end: today,
    }),
  },
  {
    label: "年初至今",
    range: (today: Date) => ({
      start: new Date(today.getFullYear(), 0, 1),
      end: today,
    }),
  },
];

export function ReportRangePicker() {
  const [range, setRange] = React.useState<DateRange | null>(null);

  return (
    <div style={{ width: "100%", maxWidth: 720 }}>
      <DateRangePicker
        label="报表区间"
        value={range}
        onChange={setRange}
        presets={reportPresets}
      />
    </div>
  );
}
