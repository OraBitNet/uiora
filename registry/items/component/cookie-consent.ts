import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Cookie Consent",
  description:
    "Consent bar that can grow into a preferences panel and fold back into a small reopen button: per-category toggles, remembered choices, controlled mode, and re-asking when the version expires.",
  descriptionZh:
    "同意条可以长成偏好面板，再折叠成小型重开按钮：按类别开关、记住选择、支持受控与版本失效重问。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/button", "@uiora/switch"],
  whenToUse:
    "First-time cookie and tracking consent on marketing sites or apps that needs per-category choices and can be reopened later. Use `announcement-bar` for site-wide notices without choices; use `toast` for one-off auto-dismissing hints; use `dialog` when the page must be blocked until a decision.",
  whenToUseZh:
    "营销站或应用首次征求 cookie 与追踪同意，且需要按类别选择、日后可重新打开。无需选择的全站通告用 announcement-bar；一次性自动消失的提示用 toast；必须阻断页面直至决定时用 dialog。",
} satisfies ComponentDefinition;
