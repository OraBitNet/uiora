import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sand Text",
  description:
    "A granular headline that pours into place, scatters under a pointer and settles back into the letters.",
  descriptionZh:
    "沙粒汇聚成文字，指针可拨散颗粒，静置后字形自动修复。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "Give one short title a tactile entrance. Use text-reveal for paragraphs or a plain heading for long copy.",
  whenToUseZh:
    "适合单行短标题的粒子动效。段落入场用 text-reveal，长文用普通标题。",
} satisfies ComponentDefinition;
