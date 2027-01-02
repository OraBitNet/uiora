import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Composer",
  description:
    "A centered assistant stage with an autosizing prompt, commands, mention tokens, image and file attachments, upload progress, model and effort controls, search and thinking toggles, dictation, streamed replies and a clean new-chat state.",
  descriptionZh:
    "居中的 AI 助手舞台：可自动增高的输入器支持命令、提及 token、图片与文件附件、上传进度、模型与推理强度、搜索和思考开关、听写、流式回复及新会话状态。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["ai-stream.tsx", "use-copy-feedback.ts"],
  whenToUse:
    "Use for the prompt surface of an assistant or agent, especially when textarea behavior must stay native while commands, mentions, files and streaming send and stop controls are present.",
  whenToUseZh:
    "助手或智能体的输入界面需要保留原生文本输入体验，同时提供命令、提及、文件和流式发送与停止控制时使用。",
} satisfies ComponentDefinition;
