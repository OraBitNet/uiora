import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Run",
  description:
    "A single coding-agent run with streaming steps, expandable tool calls, a reviewable diff, approval and rejection, result checks, and pull-request actions.",
  descriptionZh:
    "单次编程代理运行：逐步展示执行过程，可展开工具调用、审阅差异、批准或驳回、查看校验结果并发起拉取请求。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/text-shimmer",
    "@uiora/tooltip",
  ],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "A focused surface that follows one coding or research agent through planning, tools, a human approval gate, and a final result. Use `agent-status` for a compact header indicator and `agent-approvals` for a queue of pending tool calls.",
  whenToUseZh:
    "集中查看一个编程或研究代理从规划、工具调用、人工审批到最终结果的全过程。顶栏紧凑状态用 agent-status；集中处理待审批工具调用用 agent-approvals。",
} satisfies ComponentDefinition;
