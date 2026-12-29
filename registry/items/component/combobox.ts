import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Combobox",
  description:
    "Single-select field that can search and select directly in the input, with result height changing smoothly.",
  descriptionZh:
    "可以在输入框里直接搜索并选择的单选字段，结果高度随之平滑变化。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single selection from long lists such as time zones, cities, or members where users prefer typing a keyword. Use `select` for a dozen fixed options without typing; use `input` for free text.",
  whenToUseZh:
    "时区、城市、成员等长列表的单选，用户更愿意输入关键字。只有十来个固定选项且无需输入时用 select；自由文本用 input。",
} satisfies ComponentDefinition;
