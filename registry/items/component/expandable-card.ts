import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Expandable Card",
  description:
    "A card whose header expands in place to reveal details, growing wider and taller and returning to a compact shape when collapsed.",
  descriptionZh:
    "一张卡片，点击标题区就地展开补充详情，卡片随之变宽变高，收起时恢复紧凑外形。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "List items that expand more information in place without navigating, such as members, invoices, or tasks. Navigate instead when details need a separate page; use expandable text for plain text collapsing.",
  whenToUseZh:
    "列表里需要就地展开更多信息而不跳转的条目，例如成员、账单或任务。详情需要独立页面时改为跳转；纯文本折叠用可展开文本。",
} satisfies ComponentDefinition;
