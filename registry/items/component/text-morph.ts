import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Text Morph",
  description:
    "Morphs one short label into the next in place: shared letters glide, new ones sharpen in, removed ones blur away, and the width springs to fit.",
  descriptionZh:
    "把一个短标签就地逐字符形变到下一个状态：共享字符滑动、新字符锐化进入、消失字符模糊退出，宽度弹簧跟随。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Short status labels that change a few letters at a time, such as Follow and Following, or a button label without the rest of the button; keep it to one line.",
  whenToUseZh:
    "几个字符变化的短状态标签，如 Follow 与 Following，或只需要标签形变的按钮；保持单行。",
} satisfies ComponentDefinition;
