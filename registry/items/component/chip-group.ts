import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Chip Group",
  description:
    "Filter chips that toggle anytime, with a check morph when selected and long lists folded into +N more.",
  descriptionZh:
    "可随时开关的筛选 chip：选中时勾选形变，长列表折叠为 +N more。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Faceted filters that stay visible, such as topics, status, or tags. Use `multi-select` when space is tight and options belong in a popover; use `checkbox` for multiple checks submitted in a form.",
  whenToUseZh:
    "主题、状态、标签等常驻可见的多面筛选。空间紧张、选项需要收进弹层时用 multi-select；表单里需要提交的多个勾选用 checkbox。",
} satisfies ComponentDefinition;
