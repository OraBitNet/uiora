import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Routines",
  description:
    "A scheduled-agent card where each routine reads as a sentence, opens in place to its latest report and schedule editor, shows a calm run history, and can be created from natural language.",
  descriptionZh:
    "计划代理卡片：每个计划像一句话一样展示，可在原位展开最新报告与日程编辑，带运行历史，并支持用自然语言创建。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/popover",
    "@uiora/segmented-control",
    "@uiora/switch",
    "@uiora/text-shimmer",
    "@uiora/tooltip",
  ],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "Automation settings and dashboards where recurring agents need to show their schedule, health, recent outcomes, and destination. Use `agent-tasks` for one-off jobs and `agent-run` to inspect a single live execution.",
  whenToUseZh:
    "自动化设置或仪表盘需要展示周期任务的安排、健康状态、近期结果和输出目的地时使用。一次性任务用 agent-tasks；查看单次实时执行用 agent-run。",
} satisfies ComponentDefinition;
