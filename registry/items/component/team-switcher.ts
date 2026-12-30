import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Team Switcher",
  description:
    "A workspace switcher like Linear, Vercel or Slack: a branded trigger, a searchable menu with roles and number shortcuts, a gliding highlight, and inline create or join flows.",
  descriptionZh:
    "类似 Linear、Vercel 或 Slack 的工作区切换器：品牌标识触发器、可搜索菜单、角色与数字快捷键、滑动高亮，以及内联创建或加入流程。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Changing the shared team or workspace context in an application header or sidebar. Use `user-menu` for personal account actions; use `dropdown-menu` when the choices are commands rather than a persistent context.",
  whenToUseZh:
    "在应用顶栏或侧栏切换共享团队或工作区上下文。个人账户操作用 user-menu；选项是一组命令而不是持久上下文时用 dropdown-menu。",
} satisfies ComponentDefinition;
