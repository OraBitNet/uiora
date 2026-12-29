import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Folder Stack",
  description:
    "A folder that falls open and fans its photos out like a hand of cards, with a fly-out preview.",
  descriptionZh:
    "会翻开并把照片像手牌一样扇形展开的文件夹，点击照片飞入预览。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A small set of images that belong together, such as a moodboard, album, project assets, or message attachments. Use a plain grid or `infinite-moodboard` for large galleries and a table for files people scan.",
  whenToUseZh:
    "属于同一组的小批图片，例如情绪板、相册、项目素材或消息附件。大片图库用普通网格或 infinite-moodboard；需要浏览大量文件时用表格。",
} satisfies ComponentDefinition;
