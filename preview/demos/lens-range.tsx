/**
 * LensRange 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { LensRange } from "../../registry/uiora/lens-range/lens-range";

const salaryPresets = [
  { value: 62_000, label: "入门" },
  { value: 82_000, label: "中位" },
  { value: 104_000, label: "上游" },
];

// 一组固定的报价样本，用来让注释里的两个百分比随区间实时变化。
const salaryOffers = Array.from({ length: 240 }, (_, index) => {
  const wave = Math.sin(index / 6) * 0.2 + Math.cos(index / 2.7) * 0.08;
  return Math.round(82_000 * Math.exp(wave + ((index % 13) - 6) * 0.03));
});

export function Reference() {
  const [band, setBand] = React.useState<[number, number]>([74_000, 96_000]);
  const [monthly, setMonthly] = React.useState(false);
  const above = Math.round(
    (salaryOffers.filter((value) => value <= band[1]).length / salaryOffers.length) * 100,
  );
  const covered = Math.round(
    (salaryOffers.filter((value) => value >= band[0] && value <= band[1]).length /
      salaryOffers.length) *
      100,
  );

  // 切换年月只改读数的写法，定义域与预设不变，节点和滑钮因此不会移动。
  return (
    <div className="s-demo s-demo-narrow">
      <div className="s-demo-card">
        <div className="s-demo-head">
          <div className="s-demo-role">
            <h3 className="s-demo-title">高级产品设计师</h3>
            <span className="s-demo-meta">柏林，全职</span>
          </div>
          <div className="s-demo-seg">
            <button type="button" aria-pressed={!monthly} onClick={() => setMonthly(false)}>
              <span>按年</span>
            </button>
            <button type="button" aria-pressed={monthly} onClick={() => setMonthly(true)}>
              <span>按月</span>
            </button>
          </div>
        </div>
        <LensRange
          label="薪资区间"
          min={40_000}
          max={160_000}
          step={1_000}
          value={band}
          onValueChange={setBand}
          presets={salaryPresets}
          format={(amount) =>
            monthly
              ? `¥${Math.round(amount / 12).toLocaleString("en-US")}`
              : `¥${Math.round(amount / 1_000)}k`
          }
          thumbLabels={["最低薪资", "最高薪资"]}
        />
        <p className="s-demo-note">
          该区间的上限高于这一职位 <span className="s-demo-figure">{above}%</span> 的报价，并覆盖市场{" "}
          <span className="s-demo-figure">{covered}%</span> 的区间。
        </p>
      </div>
    </div>
  );
}
