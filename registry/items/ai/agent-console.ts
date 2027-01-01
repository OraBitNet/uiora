import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Console",
  description:
    "A live agent run console where thoughts, tool calls, results, and the final answer fold into a readable, auto-following log.",
  descriptionZh:
    "实时代理运行控制台，把思考、工具调用、结果与最终回答折叠成可读且自动跟随的日志。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "Watching or reviewing one autonomous agent run with tool calls and outputs. Use `agent-plan` for an editable checklist before execution and `agent-orchestrator` when several workers run in parallel.",
  whenToUseZh:
    "查看或复盘一次包含工具调用与输出的自主代理运行。执行前可编辑的步骤清单用 agent-plan；多个工作代理并行时用 agent-orchestrator。",
} satisfies ComponentDefinition;

