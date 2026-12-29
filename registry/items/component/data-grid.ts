import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Data Grid",
  description:
    "Spreadsheet-style data grid with custom cell rendering, range selection, inline editing, fill handle, undo and redo, sorting, filtering, grouping, pinned columns, server blocks, and CSV or XLSX export.",
  descriptionZh:
    "电子表格式数据网格：支持自定义单元格、区域选择、就地编辑、填充柄、撤销重做、排序、筛选、分组、固定列、服务端分块加载与 CSV/XLSX 导出。",
  dependencies: ["lucide-react"],
  extraFiles: ["data-grid-model.ts", "data-grid-xlsx.ts"],
  whenToUse:
    "Editing and comparing dense tabular data with spreadsheet behaviors such as range selection, fill, paste, and export. Use `sortable-data-table` for read-mostly records; use `tree-table` when rows form a hierarchy.",
  whenToUseZh:
    "需要编辑和比较密集表格数据，并且要用区域选择、填充、粘贴与导出等电子表格行为时使用。以阅读为主的记录用 sortable-data-table；行有层级时用 tree-table。",
} satisfies ComponentDefinition;
