import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Command Palette",
  description:
    "A complete keyboard-driven action surface with search, grouped results, icons, and shortcuts.",
  descriptionZh:
    "完整的键盘驱动命令面板，带搜索、分组结果、图标与快捷键。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/kbd", "@uiora/motion-tokens"],
  whenToUse:
    "App-wide command search opened with Cmd or Ctrl plus K, quick navigation, and actions from one input. Use combobox for form values and dropdown-menu for a short action list.",
  whenToUseZh:
    "用 Cmd 或 Ctrl 加 K 打开的应用级命令搜索，在同一个输入框中跳转和操作。表单取值用 combobox；少量动作列表用 dropdown-menu。",
} satisfies BlockDefinition;
