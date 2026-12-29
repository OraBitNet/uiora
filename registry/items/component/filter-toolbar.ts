import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Filter Toolbar",
  description:
    "Filter toolbar: active filters as chips that spring in and out, a two-step menu that slides from field to value and flips when it would overflow, and a clear-all that appears only when filters exist.",
  descriptionZh:
    "筛选工具条：已选条件以 chip 弹簧进出，两步菜单从字段滑到取值，空间不足时翻转，清空按钮只在有筛选时出现。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Narrowing a list by several fields at once, above a table or search result, with the active filters staying visible. Use `select` for one value; use `search-field` when a single keyword is enough.",
  whenToUseZh:
    "在表格或搜索结果上方按多个字段同时收窄列表，并让已选条件保持可见。只需要一个取值时用 select；一个关键词就够时用 search-field。",
} satisfies ComponentDefinition;
