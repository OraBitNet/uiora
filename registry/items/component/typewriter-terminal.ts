import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Typewriter Terminal",
  description:
    "A scripted CLI terminal with deterministic typing cadence, streamed output, syntax colour, progress, pause, replay, and a scrubber.",
  descriptionZh:
    "按确定性节奏逐字播放的脚本终端，支持流式输出、语法着色、进度、暂停、重播与时间轴寻址。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "Developer-tool heroes, install sections, launch posts, and quick starts where a short command session should show what it produces. Use `code-block` when people need to copy code immediately and `realtime-stream` for actual live process output.",
  whenToUseZh:
    "开发者工具首屏、安装区、发布文章或快速开始中，需要展示一小段命令执行结果时使用。需要立即复制阅读的代码用 code-block；真实进程日志用 realtime-stream。",
} satisfies ComponentDefinition;
