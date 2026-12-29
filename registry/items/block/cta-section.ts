import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "CTA Section",
  description:
    "A closing call-to-action in three layouts — centered with faces, split beside a setup card, or a dismissible banner.",
  descriptionZh:
    "三种布局的收尾行动号召：带头像的居中版、与安装步骤卡并排的分栏版，以及可关闭的横幅版。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/segmented-control",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "The end of a marketing page that asks the reader to start, book a demo, or learn more. Use `faq-section` for questions before the close and `plan-comparison` for pricing.",
  whenToUseZh:
    "营销页末尾，邀请读者开始、预约演示或了解更多。收尾前的问题用 faq-section；定价用 plan-comparison。",
} satisfies BlockDefinition;
