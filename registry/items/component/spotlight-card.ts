import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Spotlight Card",
  description:
    "A card whose surface follows the pointer with a soft accent spotlight.",
  descriptionZh:
    "表面跟随指针移动、带柔和强调色聚光的卡片。",
  contract: "contracts/spotlight-card.contract.json",
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A small number of premium surfaces that need to feel alive, such as a pricing highlight or a featured case study. Use `card` for static content and lists; do not use the spotlight on every card, because constant motion competes with the content.",
  whenToUseZh:
    "少量需要“活起来”的重点面板，例如定价高亮、精选案例。静态内容与列表用 card；不要给每张卡片都加聚光，持续运动会和内容抢注意力。",
} satisfies ComponentDefinition;
