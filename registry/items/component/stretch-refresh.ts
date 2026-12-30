import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Stretch Refresh",
  description:
    "Pull-to-refresh activity feed with a fixed header, a rubber-banded content surface, and a stretch meter that tells you when to release, then slides new entries into place.",
  descriptionZh:
    "下拉刷新的活动流：头部固定，内容面像橡皮筋一样拉伸，用线条和文案提示松手时机，刷新完成后把新条目弹性送入列表。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Mobile-style feeds, inboxes, activity lists, and panels where refresh is an occasional top-of-list gesture on touch, mouse drag, or a trackpad's upward overscroll. Use `button` plus a dedicated loading state when refresh must remain an always-visible primary action.",
  whenToUseZh:
    "移动端信息流、收件箱、活动列表或面板，刷新是列表顶部偶尔发生的触摸、鼠标拖拽或触控板向上回弹手势。刷新必须始终作为显眼主操作时，使用 button 配合明确的加载状态。",
} satisfies ComponentDefinition;
