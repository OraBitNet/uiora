import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Resizable Panels",
  description:
    "Draggable multi-column layout with adjustable, collapsible columns, a separator that supports keyboard resizing, and live size hints.",
  descriptionZh:
    "可拖拽分隔的多栏布局，栏宽可调、可折叠，分隔条支持键盘调整并带实时尺寸提示。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Workbenches such as mail clients, editors, or inspectors that need user-defined column widths. Use a plain grid for fixed widths; use tabs or collapsible panels when there are many columns and the whole layout must rearrange.",
  whenToUseZh:
    "邮件客户端、编辑器、检查器这类需要用户自定栏宽的工作台。固定栏宽用普通网格；栏数很多、需要整体重排时用标签或折叠面板。",
} satisfies ComponentDefinition;
