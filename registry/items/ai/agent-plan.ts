import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Plan",
  description:
    "An editable agent plan that becomes a live checklist: rename, reorder, add or remove draft steps, approve them, then follow progress, failures and a final summary.",
  descriptionZh:
    "可编辑的代理计划，并在批准后成为实时清单：草稿中改名、重排、增删步骤，批准后跟踪进度、失败和最终摘要。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "An agent should show its ordered plan before acting and let a person adjust and approve it, then track the same steps through completion. Use `agent-approvals` for individual risky tool calls and `agent-console` for a detailed run transcript.",
  whenToUseZh:
    "代理执行前需要展示有序计划，允许用户调整并批准，再跟踪同一组步骤完成时使用。单个高危工具调用审批用 agent-approvals；详细运行记录用 agent-console。",
} satisfies ComponentDefinition;

