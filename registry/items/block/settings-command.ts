import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Settings Command",
  description:
    "Workspace settings with a search field that grows into a command palette, grouped results, suggested changes, and inline controls.",
  descriptionZh:
    "工作区设置：搜索框展开为命令面板，分组结果、推荐修改与就地控件。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/avatar",
    "@uiora/button",
    "@uiora/kbd",
    "@uiora/switch",
    "@uiora/motion-tokens",
    "@uiora/cx",
  ],
  whenToUse:
    "A workspace settings surface with dozens of options where search and keyboard access matter more than browsing. Use `settings-page` for a compact account page; use `notification-preferences` for per-event delivery.",
  whenToUseZh:
    "设置项很多、搜索与键盘操作比浏览更重要的工区设置页。紧凑的账户页用 settings-page；逐事件投递设置用 notification-preferences。",
} satisfies BlockDefinition;
