/**
 * HoldToConfirm 演示（预览专用，不进 registry files）。
 */
import { HoldToConfirm } from "../../registry/uiora/hold-to-confirm/hold-to-confirm";

export function HoldRevoke() {
  return (
    <HoldToConfirm label="按住撤销访问" confirmedLabel="已撤销" onConfirm={() => {}} />
  );
}
