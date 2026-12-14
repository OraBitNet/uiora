/**
 * CopyButton 演示（预览专用，不进 registry files）。
 */
import { CopyButton } from "../../registry/uiora/copy-button/copy-button";

export function CopyInline() {
  return (
    <div className="s-row">
      <CopyButton value="npm i uiora" />
      <CopyButton value="https://ui.orabit.net" label="复制链接" iconOnly />
    </div>
  );
}
