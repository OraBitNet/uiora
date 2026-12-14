/**
 * ActionSwap 演示（预览专用，不进 registry files）。
 */
import { Check, Heart } from "lucide-react";
import { ActionSwap } from "../../registry/uiora/action-swap/action-swap";

const swapStates = [
  { id: "idle", label: "关注", icon: <Heart size={14} /> },
  {
    id: "following",
    label: "已关注",
    icon: <Check size={14} />,
    tone: "accent" as const,
  },
];

export function Follow() {
  return <ActionSwap states={swapStates} />;
}
