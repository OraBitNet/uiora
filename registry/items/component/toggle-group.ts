import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Toggle Group",
  description:
    "Single-row icon or text toggles whose press fill glides between options or fades in individually.",
  descriptionZh:
    "单行图标或文字开关，按压填充在选项之间滑行或各自淡入。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Editor toolbar actions that stay pressed, such as bold or align. Use `segmented-control` for mutually exclusive view switching; use `button` for one-time commands.",
  whenToUseZh:
    "编辑器工具条里的加粗、对齐等可保持按下的动作。互斥的视图切换用 segmented-control；一次性命令用 button。",
} satisfies ComponentDefinition;
