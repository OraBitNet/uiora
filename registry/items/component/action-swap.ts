import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Action Swap",
  description:
    "Capsule button that cycles through states and shows pending and failure during async work.",
  descriptionZh:
    "在多个状态间循环的胶囊按钮，异步工作时显示 pending 与失败。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "States that switch long-term, such as follow and followed, or send and sent. Use `action-button` for a one-time save result; use `button` when the label does not change.",
  whenToUseZh:
    "关注与已关注、发送与已发送等会长期切换的状态。单次保存结果用 action-button；标签不变时用 button。",
} satisfies ComponentDefinition;
