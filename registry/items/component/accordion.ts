import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Accordion",
  description:
    "A column of collapsible sections that expands one at a time, with the header arrow rotating with state and a smooth height transition.",
  descriptionZh:
    "一列可折叠的分区，同一时间只展开一项，标题箭头随展开状态旋转，带平滑高度过渡。",
  dependencies: ["@radix-ui/react-accordion", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A column of collapsible content such as FAQs or settings groups that expands one at a time. Use expandable cards to expand several at once; lay out directly when content is too short to collapse.",
  whenToUseZh:
    "常见问题、设置分组等一列可折叠内容，同一时间只展开一项。需要同时展开多项时用可展开卡片；内容很短无需折叠时直接排版。",
} satisfies ComponentDefinition;
