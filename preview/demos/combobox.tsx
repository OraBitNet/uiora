/**
 * Combobox 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Combobox } from "../../registry/uiora/combobox/combobox";

const options = [
  { value: "shanghai", label: "上海", keywords: ["china", "asia"] },
  { value: "tokyo", label: "东京", keywords: ["japan", "asia"] },
  { value: "singapore", label: "新加坡", keywords: ["asia"] },
  { value: "berlin", label: "柏林", keywords: ["germany", "europe"] },
  { value: "london", label: "伦敦", keywords: ["uk", "europe"] },
  { value: "new-york", label: "纽约", keywords: ["us", "america"] },
];

export function Timezone() {
  const [zone, setZone] = React.useState("shanghai");

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Combobox
        label="时区"
        value={zone}
        onValueChange={setZone}
        options={options}
        description="输入城市或缩写筛选"
      />
    </div>
  );
}