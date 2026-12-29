import type { AssetDefinition } from "../../core.ts";

export const item = {
  title: "Foundation",
  description:
    "All design tokens: color, type, spacing, radius, shadow, motion, and focus ring. Import once per project.",
  descriptionZh:
    "全部设计 token：颜色、字体、间距、圆角、阴影、动效与焦点环。每个项目只导入一次。",
  type: "registry:file",
  files: [
    { path: "foundation.css", type: "registry:file" },
  ],
} satisfies AssetDefinition;
