import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Timeline",
  description:
    "Activity feed grouped by day, newest first, with sticky date labels, inline expandable detail, avatars or icons, and relative plus absolute times.",
  descriptionZh:
    "按天分组、最新在上的活动流，日期标签吸附滚动区，详情原地展开，行内显示头像或图标、相对时间与完整时间。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Showing who changed what over time on a project, ticket, or order, where the newest entry matters most. Use `comment-thread` when entries are replies people write to each other.",
  whenToUseZh:
    "展示项目、工单或订单上随时间发生的变更，最新一条最重要。条目是人与人之间的回复时用 comment-thread。",
} satisfies ComponentDefinition;
