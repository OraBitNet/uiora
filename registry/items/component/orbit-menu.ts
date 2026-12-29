import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Orbit Menu",
  description:
    "A radial action menu that opens from a press or drag and lets people choose an action by angle.",
  descriptionZh:
    "径向操作菜单，可按住拖选或点击展开，并通过角度与磁吸提示确定动作。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "Three to six spatial actions on a canvas, photo, or touch surface where press and drag is faster than a list. Use `dropdown-menu` for text-heavy commands and `gooey-menu` for linear quick actions.",
  whenToUseZh:
    "画布、照片或触控界面上的三到六个空间化操作，按住拖选比列表更快时使用。文字较多的命令用 dropdown-menu；线性快捷操作用 gooey-menu。",
} satisfies ComponentDefinition;
