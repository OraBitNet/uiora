import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Bottom Sheet",
  description:
    "Mobile-first bottom panel that follows the finger between detent heights, settling or closing by velocity on release, with a grab handle usable by keyboard.",
  descriptionZh:
    "移动优先的底部面板，在多个停靠高度之间跟随手指移动，松手后按速度落位或关闭，抓取条支持键盘操作。",
  dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Secondary tasks on phones such as details, filters, or share, peeking at a peek height before expanding near full screen. Use `dialog` for decisions that must interrupt at any size; use `drawer` for wide side panels; use `popover` for small content that should not dim the page.",
  whenToUseZh:
    "手机上的详情、筛选、分享等次要任务，先露出 peek 高度再展开到接近全屏。任何尺寸都需要打断的决策用 dialog；宽屏侧面板用 drawer；不应压暗页面的小内容用 popover。",
} satisfies ComponentDefinition;
