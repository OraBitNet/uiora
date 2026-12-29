import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Dialog",
  description:
    "Focused modal dialog where scrim and panel soften in and title and description cross-fade in place on change, suited to interrupting decisions and short forms.",
  descriptionZh:
    "聚焦的模态对话框，遮罩与面板柔入，标题与说明在切换时原地交叉淡入，适合必须打断的决策与短表单。",
  status: "stable",
  dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Short decisions and short forms that must interrupt the current flow, such as confirm, rename, or invite. Use `drawer` for long forms or when page context must be preserved; use `bottom-sheet` for mobile-first secondary tasks; use `popover` for lightweight non-modal content.",
  whenToUseZh:
    "确认、重命名、邀请等需要打断当前流程的短决策与短表单。长篇表单或需要保留页面上下文时改用 drawer；移动优先的次要任务用 bottom-sheet；轻量非模态内容用 popover。",
} satisfies ComponentDefinition;
