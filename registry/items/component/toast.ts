import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Toast",
  description:
    "Single swipeable confirmation toast that draws a check on entry and morphs in place as content changes, with auto-dismiss and horizontal fling to close.",
  descriptionZh:
    "单条可滑走的确认提示：入场时绘制勾选、内容变化时原地形变，支持自动消失与横向甩出关闭。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single success confirmation controlled by local state, such as save, copy, or sync complete. Use `toast-stack` for an app-level notification queue; use `alert` for in-page notices that must persist; placement is left to the caller.",
  whenToUseZh:
    "由本地状态控制的单条成功确认，例如保存、复制或同步完成。应用级的通知队列用 toast-stack；需要长期停留的页内提示用 alert；放置位置由调用方决定。",
} satisfies ComponentDefinition;
