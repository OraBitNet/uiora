import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Live Visitors",
  description:
    "A realtime visitors card with rolling counts, arrival pings on a dotted world map, ranked pages, and conversion events.",
  descriptionZh:
    "实时访客卡片，包含滚动人数、点阵世界地图到访波纹、热门页面排行与转化事件。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  extraFiles: ["live-visitors-world.ts"],
  whenToUse:
    "A realtime site or app dashboard that answers who is here now and what just happened. Use charts for historical trends and a table for precise geographic reporting.",
  whenToUseZh:
    "需要即时了解当前在线人数与刚发生事件的站点或应用仪表盘。历史趋势用图表；精确地区报表用表格。",
} satisfies ComponentDefinition;
