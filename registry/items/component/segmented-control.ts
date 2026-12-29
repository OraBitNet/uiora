import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Segmented Control",
  description:
    "2 to 5 segment control for switching views, with the selection block gliding with the choice.",
  descriptionZh:
    "2 到 5 个视图之间切换的分段控件，选中块随选择滑行。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A few views of the same data, such as list and grid. Use `tabs` when the whole content is replaced; use `toggle-group` for independent pressable actions.",
  whenToUseZh:
    "同一份数据的少量视图切换，例如列表与网格。整块内容需要替换时用 tabs；独立的可按下动作用 toggle-group。",
} satisfies ComponentDefinition;
