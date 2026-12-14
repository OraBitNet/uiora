/**
 * SplitButton 演示（预览专用，不进 registry files）。
 */
import { SplitButton } from "../../registry/uiora/split-button/split-button";

const splitActions = [
  { label: "压缩合并", onSelect: () => {} },
  { label: "变基合并", onSelect: () => {} },
  { label: "创建合并提交", onSelect: () => {} },
];

export function Merge() {
  return <SplitButton label="合并" actions={splitActions} onClick={() => {}} />;
}
