import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Hover Card",
  description:
    "Read-only preview card that appears on hover or keyboard focus, with the pointer able to move into the card to keep reading, previewing people, links, and references without leaving the page.",
  descriptionZh:
    "悬停或键盘聚焦后出现的只读预览卡，指针可移入卡片继续阅读，人物、链接与引用都可在不离开页面的情况下预览。",
  dependencies: ["@radix-ui/react-popover", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Previews of mentions, avatars, author names, or links where clicks are still reserved for navigation. Use `tooltip` for plain text labels; use `popover` when content contains buttons or inputs; use `user-menu` for your own account entry.",
  whenToUseZh:
    "提及、头像、作者名或链接的预览，点击仍需保留用于导航。纯文本标签用 tooltip；内容含按钮或输入时用 popover；自己的账号入口用 user-menu。",
} satisfies ComponentDefinition;
