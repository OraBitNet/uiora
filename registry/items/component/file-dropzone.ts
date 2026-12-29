import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "File Dropzone",
  description:
    "Upload area for dropping, selecting, or pasting files, with per-file progress, retry, and a collapsible list.",
  descriptionZh:
    "拖放、选择或粘贴文件的上传区，带逐文件进度、重试与折叠列表。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Attachments, receipts, or bulk assets that need upload progress. Use a native input type=file when only opening the system picker once; use `empty-state` for the sole call to action on an empty page.",
  whenToUseZh:
    "附件、凭证、批量素材等需要上传进度的场景。只弹一次系统选择框时用原生 input type=file；空页面上唯一的行动入口用 empty-state。",
} satisfies ComponentDefinition;
