import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Observability Trace",
  description:
    "A distributed trace that builds a span waterfall and service map together, calling out slow paths and failures.",
  descriptionZh:
    "分布式追踪视图，会同步构建 span 瀑布图与服务关系图，并标出慢路径和失败节点。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A request detail, incident, or debugging panel that explains one distributed trace and its slowest or failed hop. Use a metrics chart for aggregate trends and a log table for raw events.",
  whenToUseZh:
    "请求详情、事故或调试面板需要解释单条分布式链路及最慢或失败环节时使用。聚合趋势用指标图表；原始事件用日志表格。",
} satisfies ComponentDefinition;
