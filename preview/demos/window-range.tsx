/**
 * WindowRange 演示（预览专用，不进 registry files）。
 * 演示外壳沿用站点的 s-demo 类，视觉与站点版逐字一致。
 */
import * as React from "react";
import { WindowRange } from "../../registry/uiora/window-range/window-range";

const visits = Array.from({ length: 90 }, (_, index) =>
  Math.round(1240 + Math.sin(index / 4) * 420 + Math.cos(index / 9) * 260 + index * 6),
);

const ticks = [
  { value: 0, label: "8 月 1 日" },
  { value: 30, label: "9 月 1 日" },
  { value: 60, label: "10 月 1 日" },
  { value: 89, label: "10 月 30 日" },
];

const dayLabel = (index: number) => `${8 + Math.floor(index / 30)} 月 ${(index % 30) + 1} 日`;

const windowSpans = [
  { id: "7d", label: "7 天", value: [83, 89] as [number, number] },
  { id: "30d", label: "30 天", value: [60, 89] as [number, number] },
  { id: "90d", label: "90 天", value: [0, 89] as [number, number] },
];

// 指标跟随所选窗口：总量取窗口内访问量之和，百分比对比紧邻的前一个等长窗口。
function windowMetrics([start, end]: [number, number]) {
  const from = Math.max(0, Math.round(start));
  const to = Math.min(visits.length - 1, Math.round(end));
  const days = Math.max(1, to - from + 1);
  const total = visits.slice(from, to + 1).reduce((sum, value) => sum + value, 0);
  const previousTo = from - 1;
  const previousFrom = previousTo - days + 1;
  const previous =
    previousFrom >= 0
      ? visits.slice(previousFrom, previousTo + 1).reduce((sum, value) => sum + value, 0)
      : null;
  const change = previous && previous > 0 ? ((total - previous) / previous) * 100 : null;
  return { total, days, change };
}

export function Report() {
  const [span, setSpan] = React.useState("30d");
  const [range, setRange] = React.useState<[number, number]>([60, 89]);
  const { total, days, change } = windowMetrics(range);

  function choose(item: { id: string; value: [number, number] }) {
    setSpan(item.id);
    setRange(item.value);
  }

  return (
    <div className="s-demo">
      <div className="s-demo-card">
        <div className="s-demo-head">
          <div className="s-demo-metric">
            <span className="s-demo-label">访问量</span>
            <span className="s-demo-total">{total.toLocaleString("en-US")}</span>
            <span
              className="s-demo-change"
              data-trend={change === null ? undefined : change >= 0 ? "up" : "down"}
            >
              <b>{change === null ? "—" : `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`}</b>
              {change === null ? "无可比区间" : `相比前 ${days} 天`}
            </span>
          </div>
          <div className="s-demo-seg">
            {windowSpans.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={span === item.id}
                onClick={() => choose(item)}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
        <WindowRange
          label="访问量"
          data={visits}
          value={range}
          onValueChange={setRange}
          minSpan={6}
          format={dayLabel}
          formatSpan={(value) => `${value + 1} 天`}
          ticks={ticks}
          live
        />
      </div>
    </div>
  );
}
