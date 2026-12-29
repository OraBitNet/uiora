import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Notification Preferences",
  description:
    "A notification routing matrix of events by channel with column ripple toggles, per-row mute, debounced autosave with undo, a project overrides drawer, and a live preview of every enabled channel.",
  descriptionZh:
    "按事件与通道排列的通知路由矩阵：整列涟漪切换、逐行静音、防抖自动保存与撤销、项目覆盖抽屉，以及每个已启用通道的实时预览。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/avatar",
    "@uiora/button",
    "@uiora/drawer",
    "@uiora/select",
    "@uiora/cx",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A dedicated notifications screen with many event types across several channels, per-project exceptions, and a preview of what each channel will send. Use `settings-page` for a few notification switches; use `settings-command` for searchable workspace settings.",
  whenToUseZh:
    "事件类型多、通道多，需要按项目设例外并预览各通道效果的独立通知页。少量通知开关用 settings-page；可搜索的工作区设置用 settings-command。",
} satisfies BlockDefinition;
