import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Toast Stack",
  description:
    "App-level notification queue: notifications rise from the bottom, older ones fold into a staircase and expand on hover or focus, with types, actions, in-place updates, and swipe-to-dismiss.",
  descriptionZh:
    "应用级通知队列：通知从底边升起、旧通知收拢成阶梯、悬停或聚焦时展开，支持类型、操作、原地更新与滑走关闭。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "App-level notifications such as async results, errors, and undo, or a loading toast that turns success/failure in place. Use `toast` for a single local confirmation; use `alert` for in-page notices that must persist; use a notification center when history must be reviewable.",
  whenToUseZh:
    "异步结果、错误与撤销等应用级通知，或 loading 提示完成后原地变成成功/失败。单条本地确认用 toast；需要长期停留的页内提示用 alert；需要可回看历史时用通知中心。",
} satisfies ComponentDefinition;
