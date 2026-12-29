import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Pagination",
  description:
    "Five-page window with previous and next, where the current-page marker moves with the selection.",
  descriptionZh:
    "五格页码窗口与前后翻页，当前页标记随选择移动。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Paginated server results and long tables. Use carousel for slideshows; timelines with continuous scroll do not page.",
  whenToUseZh:
    "分页的服务端结果与长表格。浏览幻灯片用 carousel；连续滚动的时间线不翻页。",
} satisfies ComponentDefinition;
