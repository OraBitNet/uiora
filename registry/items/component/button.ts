import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Button",
  description:
    "Triggers an action, with press feedback and label width morph. Keep one primary per view.",
  descriptionZh:
    "触发单个动作的按钮，带按压反馈与标签宽度形变。一个界面只保留一个 primary。",
  dependencies: ["motion", "@radix-ui/react-slot"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single actions such as submit, confirm, or create. primary fills with the foreground color and destructive actions use an outlined danger; use `action-button` when you only need to show an async result inside the button.",
  whenToUseZh:
    "提交、确认、创建等单一动作。primary 使用前景色填充，破坏性动作用描边的 danger；只需要在按钮内显示异步结果时用 action-button。",
} satisfies ComponentDefinition;
