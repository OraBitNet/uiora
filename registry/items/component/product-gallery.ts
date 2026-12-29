import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Product Gallery",
  description:
    "Product photos with a magnifying lens, fullscreen viewer, thumbnail rail and color-dependent sizes.",
  descriptionZh:
    "商品图库，提供局部放大镜、全屏查看、缩略图轨道及颜色与尺码的库存联动。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Inspect a product and choose an available variant. Use carousel for a sequence of independent slides.",
  whenToUseZh:
    "适合需要查看材质细节、选择颜色和尺码的商品详情。独立的幻灯片用 carousel。",
} satisfies ComponentDefinition;
