import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Empty State",
  description:
    "Empty state: the icon settles and stays quiet, title and description rise from below as copy changes, and container height transitions on a spring.",
  descriptionZh:
    "空状态：图标落位后保持安静，标题与说明换文案时从下方升起，容器高度跟着弹簧过渡。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "When a list, search result, or panel has no content, explain the reason in one line and offer the next action. Use `metric-card` when content exists but the metric is zero; use `skeleton` for the loading placeholder.",
  whenToUseZh:
    "列表、搜索结果或面板没有内容时，用一句话说明原因并给出下一步动作。内容存在但指标为零时用 metric-card；加载中骨架用 skeleton。",
} satisfies ComponentDefinition;
