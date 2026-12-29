import type { ScreenDefinition } from "../../core.ts";

export const item = {
  title: "CRM Contacts",
  description:
    "An Arc-style CRM workspace with a dense people grid, saved views, companies, a deal pipeline, follow-up tasks, and an inline record panel.",
  descriptionZh:
    "Arc 风格的完整 CRM 工作区：高密度联系人表格、保存视图、公司、交易管线、跟进任务与内嵌记录面板。",
  preview: { strategy: "screen" },
  contract: "contracts/crm-contacts.contract.json",
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/avatar", "@uiora/copy-button"],
  extraFiles: [
    "crm-shell.tsx",
    "crm-people-page.tsx",
    "crm-companies-page.tsx",
    "crm-deals-page.tsx",
    "crm-tasks-page.tsx",
    "crm-record-panel.tsx",
    "crm-context.tsx",
    "crm-primitives.tsx",
  ],
  sampleData: ["crm.data.ts"],
  whenToUse:
    "A contact-first CRM workspace where a team manages people, companies, pipeline, follow-up tasks and relationship history without leaving one screen. Use `data-table` for a standalone sortable table and `sidebar` when only navigation is needed.",
  whenToUseZh:
    "以联系人为中心、团队需要在一个屏幕内管理人员、公司、销售管线、跟进任务与关系历史的 CRM 工作区。独立可排序表格用 data-table；只需要导航时用 sidebar。",
} satisfies ScreenDefinition;
