import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Cart Fly",
  description:
    "Add-to-cart flow that lifts a copy of the product image from its card, arcs it into the cart, updates the count, confirms in place, and falls back cleanly for reduced motion.",
  descriptionZh:
    "加入购物车流程：从商品卡片抬起图片副本，沿弧线飞入购物车，更新数量，在按钮内确认，并为减少动态效果提供直接反馈。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Product cards or menus where adding an item should visibly connect the chosen object to a persistent cart target. Use `quantity-morph` for changing quantity after an item is already selected; use `action-button` when no spatial handoff is needed.",
  whenToUseZh:
    "商品卡片或菜单中，加入动作需要把所选对象与固定的购物车目标产生可见联系时使用。商品已选中后调整数量用 quantity-morph；不需要空间交接时用 action-button。",
} satisfies ComponentDefinition;
