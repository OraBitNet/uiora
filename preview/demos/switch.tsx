/**
 * Switch 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Switch } from "../../registry/uiora/switch/switch";

export function Notifications() {
  const [updates, setUpdates] = React.useState(true);
  const [security, setSecurity] = React.useState(true);
  const [digest, setDigest] = React.useState(false);

  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <Switch label="产品更新" checked={updates} onCheckedChange={setUpdates} />
      <Switch label="安全提醒" checked={security} onCheckedChange={setSecurity} />
      <Switch label="每周摘要" checked={digest} onCheckedChange={setDigest} />
      <Switch label="短信通知（暂不可用）" disabled />
    </div>
  );
}