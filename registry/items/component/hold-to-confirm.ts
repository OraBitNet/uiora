import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Hold to Confirm",
  description:
    "Submits only while held, with the fill tracking press progress and reverting on early release.",
  descriptionZh:
    "按住才提交，填充跟随按住进度，提前松开则回退。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Destructive actions such as delete or revoke whose consequences are already visible on screen. Do not use it when instructions must be read first; use `button` for safe, reversible actions.",
  whenToUseZh:
    "删除、撤销等破坏性动作，且后果已经在屏幕上可见。需要先阅读说明时不要用它；安全且可撤销的动作用 button。",
} satisfies ComponentDefinition;
