import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Onboarding Survey",
  description:
    "A one-question-at-a-time onboarding survey that personalizes a setup checklist, supports keyboard answers, and ends with an editable summary.",
  descriptionZh:
    "逐题式新手引导问卷：根据回答生成个性化清单，支持键盘作答，并以可编辑的总结收尾。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/kbd",
    "@uiora/text-shimmer",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A first-run survey that turns a few answers into a personalized checklist before the workspace opens. Use `onboarding-checklist` for a checklist without questions and `multi-step-form` for data collection that needs Back and Continue.",
  whenToUseZh:
    "首次进入时用几个问题生成个性化清单的引导问卷。不需要提问的清单用 onboarding-checklist；需要返回与继续的信息采集用 multi-step-form。",
} satisfies BlockDefinition;
