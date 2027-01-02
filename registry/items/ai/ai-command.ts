import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Command",
  description:
    "A fixed-size command palette with search and Ask AI modes, streamed answers, numbered sources, runnable next steps, full keyboard control and an optional global shortcut.",
  descriptionZh:
    "固定尺寸的命令面板，支持搜索与 AI 提问、流式回答、编号来源、可执行后续动作、完整键盘控制和可选全局快捷键。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["ai-marks.tsx", "ai-stream.tsx"],
  whenToUse:
    "Use for a product-wide command surface that finds pages and actions, then lets people ask a question, read cited evidence and run a next step without leaving the palette.",
  whenToUseZh:
    "产品级命令入口需要查找页面和动作，并在不离开面板的情况下继续提问、阅读引用证据和执行下一步时使用。",
} satisfies ComponentDefinition;
