import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Select",
  description:
    "Compact dropdown select where the current value scrolls with the list direction and the menu matches the trigger width.",
  descriptionZh:
    "紧凑的下拉选择：当前值随列表方向滚动，菜单贴合触发器宽度。",
  status: "stable",
  dependencies: ["@radix-ui/react-select", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single selection from short fixed lists such as region, sort, or status, submitted natively with the form. Use `combobox` for long lists or type-to-filter; use `multi-select` when multiple values are allowed.",
  whenToUseZh:
    "地区、排序、状态等固定短列表的单选，且需要随表单原生提交。列表很长或需要输入筛选时用 combobox；可以多选时用 multi-select。",
} satisfies ComponentDefinition;
