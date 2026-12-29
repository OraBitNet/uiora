import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Alert",
  description:
    "Persistent notice inside a page or form: status icon, title, and description, with the icon morphing, copy swapping, and height adapting elastically when the tone changes, folding away on dismiss.",
  descriptionZh:
    "页面或表单里的持久提示：状态图标、标题与说明，切换语气时图标形变、文案更替且高度弹性适配，关闭时折叠收起。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Notices that must stay in the content flow, such as cards about to expire, form-level errors, or dismissible site notices. Use `toast` to report a one-off action result; use the empty state when there is no content to show; use `dialog` when the user must answer before continuing.",
  whenToUseZh:
    "需要一直留在内容流里的提示，例如即将到期的卡片、表单级错误或可关闭的站点通知。只汇报一次动作结果时用 toast；没有内容可展示时用空状态；必须先作答才能继续时用 dialog。",
} satisfies ComponentDefinition;
