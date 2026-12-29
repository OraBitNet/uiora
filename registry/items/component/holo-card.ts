import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Holo Card",
  description:
    "A member card that tilts toward you with a holographic foil and flips to its back.",
  descriptionZh:
    "随指针倾斜、带全息箔层并可翻到背面的会员卡。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "One hero object such as a membership card, badge, achievement, or gift card reveal. Use `card` for ordinary content and avoid it for text people need to read carefully.",
  whenToUseZh:
    "会员卡、徽章、成就或礼品卡揭示等单个主角对象。普通内容用 card；需要认真阅读的文字不要放在全息卡片上。",
} satisfies ComponentDefinition;
