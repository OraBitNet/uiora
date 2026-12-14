/**
 * ElasticSlider 演示（预览专用，不进 registry files）。
 */
import { ElasticSlider } from "../../registry/uiora/elastic-slider/elastic-slider";

export function Single() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <ElasticSlider label="亮度" defaultValue={65} format={(value) => `${value}%`} />
    </div>
  );
}

export function Marks() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <ElasticSlider
        label="强度"
        defaultValue={40}
        marks={[
          { value: 0, label: "关闭" },
          { value: 50, label: "中" },
          { value: 100, label: "满" },
        ]}
      />
    </div>
  );
}
