import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Skeleton",
  description:
    "Placeholder skeleton before content loads: avatars and multiline text pulse in sequence and cross-fade out as real content arrives.",
  descriptionZh:
    "内容加载前的占位骨架：头像与多行文本逐拍脉冲，进入真实内容时交叉淡出。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Placeholders while a list or detail of known shape is being fetched. Use `progress` for loading with a definite percentage; use `toast` for brief action feedback; use the empty state to explain a confirmed empty state.",
  whenToUseZh:
    "已知内容形状、正在拉取列表或详情时的占位。有明确百分比的加载用 progress；操作结果的短暂反馈用 toast；已经确定无需提示的空态用空状态说明。",
} satisfies ComponentDefinition;
