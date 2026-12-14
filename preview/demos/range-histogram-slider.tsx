/**
 * RangeHistogramSlider 演示（预览专用，不进 registry files）。
 */
import { RangeHistogramSlider } from "../../registry/uiora/range-histogram-slider/range-histogram-slider";

// 一组固定的报价样本，让直方图每次渲染都一致。
const prices = Array.from({ length: 160 }, (_, index) =>
  80 + Math.round(Math.abs(Math.sin(index / 3.1)) * 620 + (index % 7) * 24),
);

export function Distribution() {
  return (
    <div style={{ width: "100%", maxWidth: 420 }}>
      <RangeHistogramSlider
        label="价格"
        data={prices}
        min={0}
        max={900}
        step={10}
        defaultValue={[300, 700]}
        format={(value) => `¥${value}`}
      />
    </div>
  );
}
