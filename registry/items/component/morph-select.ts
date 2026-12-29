import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Morph Select",
  description:
    "Select whose trigger expands into an options panel, with a gliding highlight, groups, type-ahead, and optional search.",
  descriptionZh:
    "触发器展开成选项面板的选择器，带滑行高亮、分组、type-ahead 与可选搜索。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Grouped selection with dozens to hundreds of options in property panels or settings, where the expand motion itself should make spatial relationships clear. Use `select` for few options; use `combobox` when typing is the main way to find results.",
  whenToUseZh:
    "属性面板、设置项里几十到几百个选项的分组选择，希望展开动作本身有明确的空间关系。选项少用 select；主要靠打字检索时用 combobox。",
} satisfies ComponentDefinition;
