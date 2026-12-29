import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tooltip",
  description:
    "One-line hint for icon buttons and truncated text that appears after a delay, then switches instantly between hints, with the bubble resizing elastically as the text changes.",
  descriptionZh:
    "图标按钮与截断文本的一行提示，首次延迟出现，之后在提示之间即时切换，文本变化时气泡弹性调整尺寸。",
  dependencies: ["@radix-ui/react-tooltip", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Short labels for toolbar icon buttons, or full text revealed on hover or focus. Use `popover` for content with links and controls; use `hover-card` for rich previews; information invisible on touch devices should not live only here.",
  whenToUseZh:
    "工具栏图标按钮的短标签，或悬停/聚焦时展开完整文本。含链接与控件的内容用 popover；丰富预览用 hover-card；触摸设备上看不到的信息不应只放在这里。",
} satisfies ComponentDefinition;
