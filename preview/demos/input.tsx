/**
 * Input 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Input } from "../../registry/uiora/input/input";

export function LiveCount() {
  const [name, setName] = React.useState("季度产品评审");

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Input
        label="项目名称"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        description={`还可输入 ${40 - name.length} 个字符`}
      />
    </div>
  );
}

export function ErrorState() {
  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Input
        label="邮箱"
        defaultValue="linqing@"
        error="请输入完整的邮箱地址"
      />
    </div>
  );
}
