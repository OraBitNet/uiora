import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Code Block",
  description:
    "Code block: a filename header with language and copy, syntax coloring from theme tokens, long lines scrolling inside the block, and a spring that expands the block to full height.",
  descriptionZh:
    "代码块：头部显示文件名、语言与复制，主题 token 提供语法着色，长行在块内滚动，展开时高度以弹簧过渡。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/copy-button"],
  whenToUse:
    "Showing a short snippet that readers may copy or expand, in docs and settings. Use `rich-text-editor` when the content must be edited; use `json-viewer` when the payload is structured data.",
  whenToUseZh:
    "在文档与设置页展示可复制、可展开的短代码片段。需要编辑内容时用 rich-text-editor；内容是结构化数据时用 json-viewer。",
} satisfies ComponentDefinition;
