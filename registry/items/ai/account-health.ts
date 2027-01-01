import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Account Health",
  description:
    "A customer success card with a health gauge, renewal countdown, sourced signals and sparklines, an AI risk summary, and one recommended next step.",
  descriptionZh:
    "客户成功卡片：健康分仪表、续约倒计时、带来源的指标与迷你趋势、AI 风险摘要，以及一个推荐下一步。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/text-shimmer",
  ],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "A customer success, renewal, or account page about one customer where the score, evidence, AI summary, and next action belong together. Use `metric-card` for a standalone KPI and a full chart when deep metric exploration is the job.",
  whenToUseZh:
    "单个客户的客户成功、续约或账户页面，需要把分数、证据、AI 摘要和下一步放在一起时使用。独立 KPI 用 metric-card；深度指标探索用完整图表。",
} satisfies ComponentDefinition;

