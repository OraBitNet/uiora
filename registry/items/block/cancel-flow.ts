import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Cancel Flow",
  description:
    "A three step cancellation flow: pick a reason, review a tailored offer or pause instead, then hold to confirm.",
  descriptionZh:
    "三步取消流程：选择原因、查看针对性挽留方案或暂停订阅，最后按住确认。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/animated-counter",
    "@uiora/avatar",
    "@uiora/badge",
    "@uiora/button",
    "@uiora/hold-to-confirm",
    "@uiora/textarea",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A subscription cancellation flow that needs a reason, a save offer or pause option, and an irreversible final confirmation. Use `confirm-morph` for a single destructive action and `billing-overview` for plan management.",
  whenToUseZh:
    "需要原因、挽留方案或暂停选项，以及不可逆最终确认的订阅取消流程。单个破坏性动作用 confirm-morph；套餐管理用 billing-overview。",
} satisfies BlockDefinition;
