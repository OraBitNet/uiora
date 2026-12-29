import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Page Header",
  description:
    "A project page header that folds into a compact bar as you scroll, with tabs whose counts roll.",
  descriptionZh:
    "随滚动折叠为紧凑栏的项目页头，带计数滚动的标签页与完整项目元数据。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: [
    "motion",
    "lucide-react",
    "@radix-ui/react-tabs",
    "@radix-ui/react-dropdown-menu",
  ],
  registryDependencies: [
    "@uiora/animated-counter",
    "@uiora/avatar",
    "@uiora/avatar-group",
    "@uiora/badge",
    "@uiora/button",
    "@uiora/progress",
    "@uiora/motion-tokens",
  ],
  sharedFiles: ["use-copy-feedback.ts"],
  whenToUse:
    "The top of a project, repository, or record page with status, people, progress, and tabs. Use standalone tabs or breadcrumb when the page only needs navigation.",
  whenToUseZh:
    "需要状态、成员、进度和标签页的项目、仓库或记录页顶部。只需要导航时用独立的 tabs 或 breadcrumb。",
} satisfies BlockDefinition;
