import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Drawer",
  description:
    "Side panel sliding from any edge, whose title bar doubles as a drag handle, closing past one third or with a quick fling while the scrim fades with position.",
  descriptionZh:
    "从任一边缘滑出的侧面板，标题栏兼作拖拽把手，越过三分之一或快速甩动即关闭，遮罩随位置淡变。",
  dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Long forms or side panels that must preserve page context, such as filters, settings, or record details. Use `dialog` for short decisions; use `bottom-sheet` for mobile-first panels that need detents; use `popover` for small panels without a scrim.",
  whenToUseZh:
    "筛选、设置、记录详情等需要保留页面上下文的长表单或侧面板。短决策用 dialog；移动优先且需要停靠点的面板用 bottom-sheet；无需遮罩的小面板用 popover。",
} satisfies ComponentDefinition;
