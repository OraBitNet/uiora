import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Card to Article",
  description:
    "Story cards that open into full articles with one seamless morph and shrink back into their exact slot.",
  descriptionZh:
    "故事卡片以无缝形变展开为完整文章，关闭时缩回原来的位置。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Blogs, journals, and changelogs where each entry has a strong image, or case study and portfolio grids. Use `expandable-card` for a small inline reveal and `lightbox-gallery` for photos without article copy.",
  whenToUseZh:
    "每条内容都有强图片的博客、日志与更新记录，或案例研究与作品集网格。小范围就地展开用 expandable-card；只有照片、没有文章正文时用 lightbox-gallery。",
} satisfies ComponentDefinition;
