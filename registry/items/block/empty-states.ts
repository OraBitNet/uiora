import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Empty States",
  description:
    "Four empty states in one morphing illustration, switched with keyboard-accessible tabs.",
  descriptionZh:
    "同一幅插画在四个空状态间形变，并用可键盘操作的标签页切换。",
  status: "stable",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/motion-tokens"],
  extraFiles: ["empty-states-art.ts"],
  whenToUse:
    "No results, offline, inbox zero, and missing-page moments with one illustration language. Use empty-state for a simpler single state and skeleton while content is loading.",
  whenToUseZh:
    "需要统一插画语言的搜索无结果、离线、收件箱清零与页面不存在场景。更简单的单一空态用 empty-state；内容加载中用 skeleton。",
} satisfies BlockDefinition;
