import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Wallet Stack",
  description:
    "Layered payment cards with hover fanning, pointer tilt, drag inertia, keyboard cycling, count-up balances, and recent account activity.",
  descriptionZh:
    "分层支付卡堆，支持悬停扇形展开、指针倾光、惯性拖拽、键盘切换、余额计数与近期账户活动。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A small wallet of payment cards, passes, or memberships where one card opens to show its balance and recent activity. Use `card-stack` for generic sequential decisions and a data grid for many accounts.",
  whenToUseZh:
    "少量支付卡、通行证或会员卡需要逐张打开查看余额和近期活动时使用。通用逐项决策用 card-stack；账户很多时用数据网格。",
} satisfies ComponentDefinition;
