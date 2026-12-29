import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Photo Grid",
  description:
    "A zoomable photo library with favorite counts, an in-place viewer and a scrubbable filmstrip.",
  descriptionZh:
    "支持捏合切换列数的相册，带收藏计数、原位展开的查看器和可拖动胶片条。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/animated-counter"],
  whenToUse:
    "Browse a dense collection at several scales. Use lightbox-gallery for masonry or carousel for a single row.",
  whenToUseZh:
    "适合按不同密度浏览旅行或作品相册。瀑布流用 lightbox-gallery，单行轮播用 carousel。",
} satisfies ComponentDefinition;
