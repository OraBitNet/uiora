import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Status",
  description:
    "A compact live agent status pill with an animated model ring, shimmering activity, elapsed time, inline decisions, and a segmented run panel.",
  descriptionZh:
    "紧凑的实时代理状态胶囊：包含动态模型环、扫光活动文案、耗时、就地决策，以及可展开的分段运行面板。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/text-shimmer",
  ],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "An app header, composer toolbar, or floating control that should show what an agent is doing without taking over the page. Use `agent-run` when the complete step log and result need room.",
  whenToUseZh:
    "应用顶栏、输入区工具栏或浮动控件需要在不占据页面的情况下显示代理当前活动时使用。完整步骤和结果需要空间时用 agent-run。",
} satisfies ComponentDefinition;
