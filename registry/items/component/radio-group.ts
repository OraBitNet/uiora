import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Radio Group",
  description:
    "A set of always visible radio options with a highlight bar gliding between them.",
  descriptionZh:
    "一组始终可见的单选，高亮条在选项之间滑行。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Two to five visible, mutually exclusive options that need explanation. Use `select` and `combobox` when there are many options or filtering by typing is needed; use `radio-cards` when prices or icons are needed.",
  whenToUseZh:
    "2 到 5 个互斥且需要说明的可见选项。选项很多或需要输入筛选时用 select 与 combobox；需要价格或图标时用 radio-cards。",
} satisfies ComponentDefinition;
