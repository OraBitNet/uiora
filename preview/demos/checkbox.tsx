/**
 * Checkbox 演示（预览专用，不进 registry files）。
 */
import { Checkbox } from "../../registry/uiora/checkbox/checkbox";

export function Archived() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <Checkbox label="包含归档项目" defaultChecked />
      <Checkbox
        label="全选"
        checked="indeterminate"
        description="3 项中已选 2 项"
      />
      <Checkbox label="发送邮件通知" description="仅在有人提到你时通知" />
      <Checkbox label="同步到团队空间" disabled />
    </div>
  );
}