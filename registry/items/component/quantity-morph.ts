import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Quantity Morph",
  description:
    "Add button that expands into a quantity stepper under the pointer, rolls each digit, keeps the plus anchored, bounds the value, and removes smoothly at minimum.",
  descriptionZh:
    "加入按钮在原地展开为数量步进器，逐位滚动数字，加号保持锚定，限制最小与最大值，并在最小值时平滑移除。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A compact add-to-order control where the first press reveals quantity and later presses adjust it in place. Use `cart-fly` when the item needs to fly to a cart; use `number-field` when the value is entered as form data rather than selected from a menu.",
  whenToUseZh:
    "紧凑的加入订单控件，第一次按下后显露数量，后续按下在原地调整。需要飞入购物车时用 cart-fly；把数量作为表单数据输入而不是从菜单选择时用 number-field。",
} satisfies ComponentDefinition;
