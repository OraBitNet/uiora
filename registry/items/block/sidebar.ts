import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Sidebar",
  description:
    "A set of four application sidebars: a compact navigation rail, a workspace navigator, an inbox, and a documentation tree with an outline.",
  descriptionZh:
    "用于搭建应用外壳的四种侧栏，涵盖紧凑导航、工作区、收件箱和带文章大纲的文档树。",
  preview: { strategy: "isolated" },
  contract: "contracts/sidebar.contract.json",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  extraFiles: [
    "sidebar-primitives.tsx",
    "sidebar-rail.tsx",
    "workspace-sidebar.tsx",
    "inbox-sidebar.tsx",
    "docs-sidebar.tsx",
  ],
  whenToUse:
    "Persistent application navigation across a workspace: choose the rail for compact global navigation, the workspace sidebar for projects and favorites, the inbox for message triage, and the docs sidebar for a documentation tree with an article outline.",
  whenToUseZh:
    "工作区中的常驻应用导航：全局导航用紧凑栏，项目与收藏用工作区侧栏，消息处理用收件箱，文档阅读用带文章大纲的文档树。",
} satisfies BlockDefinition;
