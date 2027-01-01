import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Tasks",
  description:
    "A single-panel background coding-agent queue with repository, branch, and model pickers; live task rows; step logs; changed files; check summaries; pull requests; retries; and undoable archiving.",
  descriptionZh:
    "单面板后台编程代理任务队列：支持仓库、分支与模型选择，并在连续任务行中展示实时步骤、变更文件、检查结果、拉取请求、重试与可撤销归档。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: [
    "@radix-ui/react-dropdown-menu",
    "lucide-react",
    "motion",
  ],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/kbd",
    "@uiora/motion-tokens",
    "@uiora/segmented-control",
    "@uiora/text-shimmer",
    "@uiora/tooltip",
  ],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "A dashboard for handing one-off repository jobs to background agents and returning later to review, retry, merge, or archive them. Use `agent-routines` for recurring schedules and `agent-run` for a detailed live transcript.",
  whenToUseZh:
    "把一次性仓库任务交给后台代理，之后回来审阅、重试、合并或归档时使用。周期安排用 agent-routines；详细实时过程用 agent-run。",
} satisfies ComponentDefinition;
