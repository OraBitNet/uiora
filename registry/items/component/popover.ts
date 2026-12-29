import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Popover",
  description:
    "Small floating panel anchored beside the trigger, opened by click and non-modal, pushed in from the trigger edge and flipping sides when space runs out.",
  descriptionZh:
    "锚定在触发元素旁的小型浮层，点击打开、非模态，面板从触发边轻推入场，空间不足时自动换边。",
  dependencies: ["@radix-ui/react-popover"],
  registryDependencies: [],
  whenToUse:
    "Non-modal panels with interactive content, such as share settings or lightweight filter forms. Use `tooltip` for short hover labels; use `hover-card` for read-only previews; use `dialog` for choices that must block the page, and `dropdown-menu` for command lists.",
  whenToUseZh:
    "分享设置、轻量筛选表单等包含交互内容的非模态面板。短悬停标签用 tooltip；只读预览用 hover-card；必须阻断页面的选择用 dialog，命令列表用 dropdown-menu。",
} satisfies ComponentDefinition;
