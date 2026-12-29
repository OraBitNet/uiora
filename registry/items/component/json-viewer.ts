import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "JSON Viewer",
  description:
    "JSON viewer: collapsible branches colored by type, search that expands matching paths and steps through hits, paged loading, value or path copying, and a 400-row fallback that skips row animation.",
  descriptionZh:
    "JSON 查看器：按类型着色的可折叠分支，搜索会自动展开命中路径并逐条跳转，分页加载，可复制值或路径，超过 400 行时跳过行动画。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  sharedFiles: ["use-copy-feedback.ts"],
  whenToUse:
    "Inspecting an API response or config object inside a panel, where users need to expand, search, and copy values. Use `code-block` for source code; use `tree-view` for content that is not JSON.",
  whenToUseZh:
    "在面板里查看接口响应或配置对象，需要展开、搜索与复制取值。源码用 code-block；非 JSON 的内容用 tree-view。",
} satisfies ComponentDefinition;
