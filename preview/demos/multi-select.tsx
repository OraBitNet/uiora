/**
 * MultiSelect 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { MultiSelect } from "../../registry/uiora/multi-select/multi-select";

const options = [
  { value: "bug", label: "缺陷" },
  { value: "feature", label: "功能" },
  { value: "docs", label: "文档" },
  { value: "design", label: "设计" },
  { value: "infra", label: "基础设施" },
];

export function Labels() {
  const [labels, setLabels] = React.useState(["bug", "docs"]);

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <MultiSelect
        label="标签"
        value={labels}
        onValueChange={setLabels}
        options={options}
        maxVisible={2}
        description="超出部分收进 +N"
      />
    </div>
  );
}