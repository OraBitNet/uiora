import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Carousel",
  description:
    "Slide track where each child is a slide, with drag and flick, arrow keys, dots, optional autoplay that pauses on hover, focus, and drag, and a neighbour peeking in to hint at more.",
  descriptionZh:
    "子节点即 slide 的轨道，支持拖拽与甩动、方向键、圆点与箭头，可选自动播放在悬停、聚焦、拖动时暂停，邻页露出提示还有内容。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Browsing a small set of images or products side by side inside a page. Use `card-stack` when the user must decide on each item; use `image-compare` for a paired before and after.",
  whenToUseZh:
    "在页面内横向浏览少量图片或商品。需要逐张做决定时用 card-stack；成对比较前后用 image-compare。",
} satisfies ComponentDefinition;
