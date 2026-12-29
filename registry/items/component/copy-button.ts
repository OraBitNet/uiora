import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Copy Button",
  description:
    "Copies text and shows Copied or a failure in place, with icon and text feedback together.",
  descriptionZh:
    "复制文本并在原位显示 Copied 或失败，图标与文字一起给出反馈。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["use-copy-feedback.ts"],
  whenToUse:
    "Next to API keys, install commands, links, or code snippets. Use `split-button` when copying has several variants; use code-block for full code blocks.",
  whenToUseZh:
    "API key、安装命令、链接或代码片段旁。复制有多个变体时用 split-button；完整代码块用 code-block。",
} satisfies ComponentDefinition;
