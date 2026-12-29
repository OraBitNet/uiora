import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Radar Chart",
  description:
    "Radar chart: two or three profiles on one shared web, with morphing shapes, an optional sweep, axis-by-axis keyboard reading, legend toggles, and a hidden comparison table.",
  descriptionZh:
    "雷达图：两到三个画像共享一张多维网，切换时形状形变，可选扫描线，逐轴键盘读数，图例开关与隐藏对比表。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Comparing a few profiles across the same four to eight normalized dimensions, such as cities or plans. Use `bar-chart` when comparing exact values on one dimension; avoid radar when axes cannot share a meaningful scale.",
  whenToUseZh:
    "在相同的四到八个归一化维度上比较少量画像，例如城市或套餐。单个维度比较精确值时用 bar-chart；各轴无法共享有意义尺度时不要用雷达图。",
} satisfies ComponentDefinition;
