import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tree View",
  description:
    "Tree view: an expandable file tree where children unfold with a short stagger, the selection highlight glides between rows, and arrow keys move focus through the hierarchy.",
  descriptionZh:
    "树形视图：可展开的文件树，子级带轻微交错展开，选中高亮在行间滑行，方向键在层级中移动焦点。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Browsing nested content where only names matter, such as files, folders, or sections. Use `tree-table` when each row also needs columns; use `accordion` for one stack of sections rather than a hierarchy.",
  whenToUseZh:
    "浏览只关心名称的嵌套内容，例如文件、文件夹或章节。每行还需要列信息时用 tree-table；单层可堆叠的章节用 accordion。",
} satisfies ComponentDefinition;
