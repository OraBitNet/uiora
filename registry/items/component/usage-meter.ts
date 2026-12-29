import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Usage Meter",
  description:
    "Quota usage bar: segments stack by category, over-limit amounts show with hatching, hovering or focusing previews one category, and crossing a threshold switches to a warning state.",
  descriptionZh:
    "配额使用条：分段按类别堆叠、超出限额以斜纹提示，悬停或聚焦预览单类用量，达阈值切换警示状态。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Usage displays such as storage, seats, or quota that sum several categories and are compared against a limit. Use `progress` for a single task; use an ordinary chart for uncapped category shares; plain descriptive text is enough for a single number.",
  whenToUseZh:
    "存储、席位或额度这类由多类消费合计、需要对照上限的用量展示。单一任务进度用 progress；无上限的分项占比用普通图表；纯数值用描述文本即可。",
} satisfies ComponentDefinition;
