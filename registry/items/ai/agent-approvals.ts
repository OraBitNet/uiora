import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Approvals",
  description:
    "A human-in-the-loop approval card for agent tool calls, with editable arguments, risk states, standing rules, keyboard decisions, and an audit log.",
  descriptionZh:
    "面向代理工具调用的人工审批卡片，支持就地编辑参数、风险状态、长期规则、键盘决策与审计日志。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: [
    "@radix-ui/react-dropdown-menu",
    "@radix-ui/react-popover",
    "lucide-react",
    "motion",
  ],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "Agents that call tools with side effects and need one person to approve, deny, edit, or turn repeated calls into a standing rule. Use `agent-plan` to approve a whole plan and `agent-console` to inspect a run without gating each call.",
  whenToUseZh:
    "代理调用具有副作用的工具时，需要人工批准、拒绝、修改参数，或把重复调用变成长期规则。整份计划审批用 agent-plan；只查看运行过程而不逐项拦截用 agent-console。",
} satisfies ComponentDefinition;

