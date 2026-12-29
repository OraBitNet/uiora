import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Lightbox Gallery",
  description:
    "A masonry photo gallery whose images grow from their grid slot into a gesture-driven full-screen viewer.",
  descriptionZh:
    "瀑布流照片图库；点击照片会从网格原位移入支持滑动、缩放与拖拽关闭的全屏查看器。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Photo collections people browse and inspect up close, such as trips, portfolios, or listings. Use `carousel` for one inline row without a viewer and `dialog` for arbitrary content.",
  whenToUseZh:
    "适合需要逐张放大查看的照片集，例如旅行、作品集或房源。只需要单行浏览时用 carousel；任意内容用 dialog。",
} satisfies ComponentDefinition;
