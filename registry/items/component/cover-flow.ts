import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Cover Flow",
  description:
    "Depth rail of images you can throw, with soft grounded shadows, a quiet reflection, and keyboard browsing.",
  descriptionZh:
    "可甩动的景深图片轨道，带柔和落地阴影、安静倒影与键盘浏览。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A visual collection such as albums, photos, or covers where a depth rail makes browsing feel physical. Use `carousel` for flat slides and `product-gallery` when thumbnails and variants matter more than depth.",
  whenToUseZh:
    "专辑、照片或封面等图片集合，用景深轨道让浏览更有实体感。平面轮播用 carousel；缩略图与款式比景深更重要时用 product-gallery。",
} satisfies ComponentDefinition;
