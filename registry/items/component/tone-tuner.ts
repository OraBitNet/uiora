import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tone Tuner",
  description:
    "Brand voice card with Friendly, Confident and Empathetic presets, formality and detail sliders, debounced rewrites, sentence crossfades, changed-word highlights and copy feedback.",
  descriptionZh:
    "品牌语气调节卡，包含 Friendly、Confident 与 Empathetic 预设、正式度与详细度滑杆、防抖改写、句子级交叉淡入、变更词高亮与复制反馈。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/copy-button",
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/slider",
    "@uiora/switch",
  ],
  whenToUse:
    "Adjusting the voice and length of an AI reply or reusable copy before it is sent, with a live preview of the edited message. Use `segmented-control` for compact view switching; use `radio-cards` when the choices require longer explanations and no live copy preview.",
  whenToUseZh:
    "在 AI 回复或复用文案发送前调整语气与篇幅，并实时查看改写后的消息。紧凑视图切换用 segmented-control；需要较长说明但没有实时文案预览时用 radio-cards。",
} satisfies ComponentDefinition;
