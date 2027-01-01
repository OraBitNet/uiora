import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Timeline",
  description:
    "A compact multi-agent run timeline with parallel lanes, thinking, tool and wait spans, inferred handoff paths, continuous replay, a scrubbable axis, focusable span cards, cost, tokens, failure and retry states.",
  descriptionZh:
    "紧凑的多代理运行时间线：并行泳道、思考、工具与等待区间、自动推断的交接路径、连续回放、可拖动时间轴、可聚焦区间详情卡、成本、Token、失败与重试状态。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "Run history, trace viewers, and debugging panels that need to compare when orchestrated agents worked and how work moved between them. Use `agent-orchestrator` for full agent lanes with messages and outputs.",
  whenToUseZh:
    "运行历史、追踪查看器或调试面板需要比较编排代理的执行时序及工作流转时使用。包含消息与输出细节的完整代理泳道用 agent-orchestrator。",
} satisfies ComponentDefinition;
