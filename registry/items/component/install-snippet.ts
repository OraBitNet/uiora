import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Install Snippet",
  description:
    "A get-started card with framework tabs, three numbered steps, highlighted snippets, and an API key that wipes into place.",
  descriptionZh:
    "快速开始卡片：框架标签、三步编号指引、高亮代码片段，以及擦入占位符的 API Key。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/copy-button", "@uiora/cx"],
  whenToUse:
    "An SDK, API, or CLI quickstart that must work across frameworks and includes creating an API key. Use `code-block` for one sample and link to full docs when setup has many branches.",
  whenToUseZh:
    "需要覆盖多个框架并包含创建 API Key 的 SDK、API 或 CLI 快速开始。单个代码示例用 code-block；设置流程分支很多时链接到完整文档。",
} satisfies ComponentDefinition;
