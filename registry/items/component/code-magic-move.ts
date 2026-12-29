import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Code Magic Move",
  description:
    "Code block that glides unchanged tokens between versions, types in additions, and steps through changes.",
  descriptionZh:
    "代码块在不同版本间滑动未变化的 token、逐字输入新增内容，并可逐步浏览变更。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A docs page or landing section that teaches an API by building a snippet step by step, or a changelog that shows exactly what changed between versions. Use `code-block` for a single copyable snippet and a proper diff view for large files.",
  whenToUseZh:
    "通过逐步构建代码片段来教授 API 的文档或落地页，或精确展示版本差异的更新日志。单段可复制的代码用 code-block；大型文件用正式的 diff 视图。",
} satisfies ComponentDefinition;
