import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Breadcrumb",
  description:
    "Hierarchy path navigation where the last item is the current page and new levels slide in from the left.",
  descriptionZh:
    "层级路径导航，最后一项为当前页，新增层级从左侧滑入。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Showing where a page sits in the hierarchy, or client paths that drill down in place such as file browsing. Use tree-view to browse a whole hierarchy; use `tabs` to switch peer views.",
  whenToUseZh:
    "展示页面在层级中的位置，或文件浏览这类需要在原地下钻的客户端路径。浏览整棵层级用 tree-view；切换同级视图用 tabs。",
} satisfies ComponentDefinition;
