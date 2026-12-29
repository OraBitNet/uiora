import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Mention Input",
  description:
    "Multiline input that supports @ people and # channels, with mentions kept as whole tokens that can be serialized.",
  descriptionZh:
    "支持 @ 人与 # 频道的多行输入，提及作为整体 token 并可序列化。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Inputs for comments, replies, or task descriptions that need @ people and # channels while preserving reference ids. Use `textarea` for plain notes; use `tag-input` for a standalone list of tags.",
  whenToUseZh:
    "评论、回复、任务描述里需要 @ 人、# 频道并保留引用 id 的输入。纯文本备注用 textarea；独立的一串标签用 tag-input。",
} satisfies ComponentDefinition;
