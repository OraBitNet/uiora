import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Badge",
  description:
    "Badge: springs open as text width changes, with icon and text cross-fading; supports neutral, accent, success, warning, and danger tones, outline, dot, and small sizes.",
  descriptionZh:
    "徽标：文本宽度变化时以弹簧展开，图标与文字交叉淡入；支持中性、强调、成功、警告与危险等色调、描边、圆点与小尺寸。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Adding short status, counts, or categories beside titles, list items, or avatars. Use `chip-group` when clicking filters; use `alert` or `toast` for full notifications; put online status directly on the avatar status dot instead of duplicating it as two signals.",
  whenToUseZh:
    "在标题、列表项或头像旁补充简短状态、计数或分类。需要点击筛选时用 chip-group；完整通知用 alert 或 toast；在线状态直接放在 avatar 的状态点上，不要重复成两个信号。",
} satisfies ComponentDefinition;
