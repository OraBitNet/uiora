import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Wave Text",
  description:
    "Letters ride a springy travelling wave on hover or in view, with wave, bounce, and scatter variants.",
  descriptionZh:
    "悬停或进入视口时，字母沿着弹簧般的行进波起伏，提供 wave、bounce 与 scatter 三种形状。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Section titles, hero lines, and wordmarks that should feel alive on hover, plus celebration moments where `play()` fires after a success. Use `text-shimmer` for ongoing work; avoid it on body copy or long headings.",
  whenToUseZh:
    "悬停时应该显得有活力的区块标题、首屏标题与字标，以及成功后调用 play() 的庆祝时刻。进行中的工作用 text-shimmer；正文与长标题不要用。",
} satisfies ComponentDefinition;
