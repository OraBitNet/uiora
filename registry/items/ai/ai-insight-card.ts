import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Insight Card",
  description:
    "A KPI card that explains its own change with a keyboard-readable sparkline, streamed narrative, contribution-ranked drivers, synchronized chart annotations and follow-up questions.",
  descriptionZh:
    "能解释自身变化的 KPI 卡片，包含可键盘读取的趋势图、流式说明、贡献度排序驱动项、同步图表标注和追问。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/motion-tokens",
    "@uiora/text-shimmer",
  ],
  sharedFiles: ["ai-stream.tsx"],
  whenToUse:
    "Use next to a metric that readers already trust when the number needs a concise why, a visual account of the main drivers and one or two immediate follow-up questions.",
  whenToUseZh:
    "已有可信指标需要补充简洁原因、主要驱动因素的可视化说明以及一两个直接追问时使用。",
} satisfies ComponentDefinition;
