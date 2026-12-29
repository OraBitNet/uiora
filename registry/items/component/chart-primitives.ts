import type { AssetDefinition } from "../../core.ts";

export const item = {
  title: "Chart primitives",
  description:
    "Internal building blocks for charts: scales, paths, stacking, density estimation, treemap layout, tooltips, and rolling numbers. Installed automatically with every chart.",
  descriptionZh:
    "图表的内部构件：刻度、路径、堆叠、密度估计、树图布局、提示气泡与滚动数字。随每个图表组件自动安装。",
  type: "registry:lib",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  files: [
    { path: "chart-primitives/chart-primitives.tsx", type: "registry:lib" },
    { path: "chart-primitives/chart-primitives.module.css", type: "registry:file" },
  ],
} satisfies AssetDefinition;
