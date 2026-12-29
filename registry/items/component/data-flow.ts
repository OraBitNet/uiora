import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Data Flow",
  description:
    "Data flow illustration with sources, a live processing core, destinations, and packets travelling along curved paths.",
  descriptionZh:
    "数据流示意图：源、带实时计数的处理核心、目的地，以及沿曲线路径传输的数据包。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "An integration or pipeline overview where people should understand how sources feed a processor and where the results go. Use `sankey-flow` when quantities split and merge and `branch-graph` for commit history.",
  whenToUseZh:
    "需要说明数据源如何进入处理器、结果流向何处的集成或管道概览。数量分流与合并用 sankey-flow；提交历史用 branch-graph。",
} satisfies ComponentDefinition;
