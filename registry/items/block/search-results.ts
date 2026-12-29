import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Search Results",
  description:
    "A faceted workspace search page with suggestions, filter chips, mixed doc, person and file results, keyboard navigation and a preview pane.",
  descriptionZh:
    "带搜索建议、筛选标签、文档/成员/文件混合结果、键盘导航与预览面板的工作区搜索页。",
  preview: { strategy: "isolated" },
  contract: "contracts/search-results.contract.json",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A full search page for a workspace or knowledge base that returns several kinds of content at once and lets people narrow by type, team and edit date before opening a result.",
  whenToUseZh:
    "需要同时返回多种内容的工作区或知识库完整搜索页；可按类型、团队与编辑时间收窄范围，并在打开前预览结果。",
} satisfies BlockDefinition;
