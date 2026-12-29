import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Search Field",
  description:
    "Controlled search input where the clear button scales in within a fixed slot so the field width does not jump.",
  descriptionZh:
    "受控搜索输入，清空按钮在固定槽位内缩放出现，字段宽度不跳动。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Filtering the visible list, table, or board in place. Use `expanding-search` for tight page-header search; use a dropdown or combobox when search determines a form value.",
  whenToUseZh:
    "就地过滤可见的列表、表格或看板。空间紧张的页头搜索用 expanding-search；搜索用于确定表单取值时用下拉或组合框。",
} satisfies ComponentDefinition;
