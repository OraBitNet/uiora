import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Textarea",
  description:
    "Multiline text input for notes, bios, and longer content, with optional live character count.",
  descriptionZh:
    "多行文本输入，用于备注、简介与较长内容，可带实时字数统计。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Free-form multiline text such as bios, notes, or feedback, especially suited to a live character count. Use `input` for single-line values; use the multiline mode of `inline-edit` for paragraphs edited in place on the page.",
  whenToUseZh:
    "简介、备注、反馈等自由多行文本，尤其适合实时字数统计。单行取值用 input；页面上就地编辑的段落用 inline-edit 的多行模式。",
} satisfies ComponentDefinition;
