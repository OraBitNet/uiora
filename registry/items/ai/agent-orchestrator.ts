import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Orchestrator",
  description:
    "A lead agent plans a goal, fans work out to parallel model lanes, shows tools, retries and usage, then merges the results into a summary.",
  descriptionZh:
    "主代理拆分目标并分发给并行模型泳道，展示工具、重试与用量，最后把结果合并为摘要。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/copy-button",
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/segmented-control",
    "@uiora/text-shimmer",
  ],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "A multi-agent run where one lead plans and several workers execute in parallel, and people need to see per-lane status, cost, failures, retries, and the final merged result. Use `agent-console` for one agent and `agent-plan` for a single ordered plan.",
  whenToUseZh:
    "一个主代理规划、多个工作代理并行执行的多代理运行，需要查看各泳道状态、成本、失败、重试与最终合并结果时使用。单个代理用 agent-console；单一有序计划用 agent-plan。",
} satisfies ComponentDefinition;

