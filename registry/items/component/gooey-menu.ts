import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Gooey Menu",
  description:
    "A floating action button whose actions bud off like liquid and merge back in.",
  descriptionZh:
    "悬浮操作按钮：动作像液体一样从按钮上生长、分离，并在关闭时重新融合。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A floating create action on a mobile, canvas, or map screen with three to five quick choices. Use `dropdown-menu` for longer lists with descriptions and a plain button when there is only one action.",
  whenToUseZh:
    "移动端、画布或地图界面上带三到五个快捷动作的悬浮创建按钮。更长、需要说明的列表用 dropdown-menu；只有一个动作时用普通按钮。",
} satisfies ComponentDefinition;
