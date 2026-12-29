import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Expanding Button Group",
  description:
    "Compact icon group that reveals labels on hover or focus and confirms inside the button after an action completes.",
  descriptionZh:
    "紧凑图标组，悬停或聚焦时展开标签，动作完成后在按钮内确认。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Message, file, or card action bars with tight space where labels still need to be visible at a glance. Use plain buttons for one or two actions; use a menu beyond about six actions.",
  whenToUseZh:
    "空间紧张但标签需要一眼可见的消息、文件或卡片操作条。只有一两个动作时用普通按钮；超过约六个动作时用菜单。",
} satisfies ComponentDefinition;
