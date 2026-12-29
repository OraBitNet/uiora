import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Dot Grid",
  description:
    "A dot field that bulges around the pointer like a lens and ripples from every click.",
  descriptionZh:
    "随指针像透镜一样隆起、并在每次点击时荡开涟漪的点阵背景。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A hero, empty state, or sign in panel that should feel alive without video. Use a static dot pattern when nothing should move, and avoid placing it behind dense reading or data.",
  whenToUseZh:
    "首屏、空状态或登录面板需要不靠视频也显得有生命力时使用。不需要运动时用静态点阵；不要放在密集阅读或数据内容背后。",
} satisfies ComponentDefinition;
