import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Branch Graph",
  description:
    "Git commit graph with colored branch lanes, merging edges, rebase lifts, and a strategy picker that previews the resulting main.",
  descriptionZh:
    "Git 提交图：彩色分支车道、合并连线、rebase 抬升，以及预览 main 结果的策略选择器。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A merge strategy picker in a code review or pull request screen, or a commit history panel in a developer tool with hover details and keyboard browsing. Use `timeline` for non-git event history and a plain diff for large file review.",
  whenToUseZh:
    "代码评审或拉取请求页中的合并策略选择器，或开发者工具里的提交历史面板，支持悬停详情与键盘浏览。非 Git 的事件历史用 timeline；大型文件评审用普通 diff。",
} satisfies ComponentDefinition;
