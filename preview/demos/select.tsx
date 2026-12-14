/**
 * Select 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Select } from "../../registry/uiora/select/select";

const options = [
  { value: "cn", label: "中国" },
  { value: "us", label: "美国" },
  { value: "eu", label: "欧洲" },
  { value: "ap", label: "亚太（暂不可用）", disabled: true },
];

export function Region() {
  const [region, setRegion] = React.useState("cn");

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Select
        label="地区"
        value={region}
        onValueChange={setRegion}
        options={options}
        description="影响结算货币与合规提示"
      />
    </div>
  );
}