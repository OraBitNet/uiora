import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Radio Cards",
  description:
    "Selectable option cards with a selection ring gliding between cards and slots for price and description.",
  descriptionZh:
    "可选择的选项卡片，选中环在卡片之间滑行，带价格与说明槽位。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single selection that needs price, icon, or multiline description, such as plans or delivery methods. Use `radio-group` when there is only one line of text; use `chip-group` when multiple selection is allowed.",
  whenToUseZh:
    "套餐、配送方式等需要价格、图标或多行说明的单选。只有一行文字时用 radio-group；可多选时用 chip-group。",
} satisfies ComponentDefinition;
